// =============================================
// IndexedDB Data Layer — UPI Expense Tracker
// =============================================

const DB_NAME = 'upi_expense_tracker';
const DB_VERSION = 1;

const STORES = {
  EXPENSES: 'expenses',
  BUDGETS: 'budgets',
  SETTINGS: 'settings',
};

const VALID_BUDGET_TYPES = new Set(['daily', 'weekly', 'monthly']);

function parsePositiveAmount(value, label = 'Amount') {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    throw new Error(`${label} must be a positive number`);
  }
  return num;
}

class ExpenseDB {
  constructor() {
    this.db = null;
  }

  async open() {
    if (this.db) return this.db;
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        // Expenses store
        if (!db.objectStoreNames.contains(STORES.EXPENSES)) {
          const expenseStore = db.createObjectStore(STORES.EXPENSES, {
            keyPath: 'id',
            autoIncrement: true,
          });
          expenseStore.createIndex('date', 'date', { unique: false });
          expenseStore.createIndex('category', 'category', { unique: false });
          expenseStore.createIndex('upiApp', 'upiApp', { unique: false });
        }

        // Budgets store
        if (!db.objectStoreNames.contains(STORES.BUDGETS)) {
          db.createObjectStore(STORES.BUDGETS, { keyPath: 'type' });
        }

        // Settings store
        if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
          db.createObjectStore(STORES.SETTINGS, { keyPath: 'key' });
        }
      };

      request.onsuccess = (event) => {
        this.db = event.target.result;
        resolve(this.db);
      };

      request.onerror = (event) => {
        reject(event.target.error);
      };
    });
  }

  // ---------- Expense CRUD ----------

  async addExpense(expense) {
    if (!expense || typeof expense !== 'object') {
      throw new Error('Expense record must be an object');
    }
    const amount = parsePositiveAmount(expense.amount);
    const db = await this.open();
    const now = new Date();
    const record = {
      ...expense,
      amount,
      date: expense.date || now.toISOString().split('T')[0],
      time: expense.time || now.toTimeString().split(' ')[0].substring(0, 5),
      createdAt: now.toISOString(),
    };

    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.EXPENSES, 'readwrite');
      const store = tx.objectStore(STORES.EXPENSES);
      const request = store.add(record);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
    });
  }

  async updateExpense(id, updates) {
    if (!updates || typeof updates !== 'object') {
      throw new Error('Updates must be an object');
    }
    if (updates.amount !== undefined) {
      parsePositiveAmount(updates.amount);
    }
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.EXPENSES, 'readwrite');
      const store = tx.objectStore(STORES.EXPENSES);
      const getReq = store.get(id);
      getReq.onsuccess = () => {
        const existing = getReq.result;
        if (!existing) return reject(new Error('Not found'));
        const updated = { ...existing, ...updates, id };
        if (updates.amount !== undefined) updated.amount = parsePositiveAmount(updates.amount);
        const putReq = store.put(updated);
        putReq.onsuccess = () => resolve(updated);
        putReq.onerror = () => reject(putReq.error);
      };
      getReq.onerror = () => reject(getReq.error);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
    });
  }

  async deleteExpense(id) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.EXPENSES, 'readwrite');
      const store = tx.objectStore(STORES.EXPENSES);
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getExpense(id) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.EXPENSES, 'readonly');
      const store = tx.objectStore(STORES.EXPENSES);
      const request = store.get(id);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async getAllExpenses() {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.EXPENSES, 'readonly');
      const store = tx.objectStore(STORES.EXPENSES);
      const request = store.getAll();
      request.onsuccess = () => {
        const sorted = request.result.sort((a, b) => {
          const dateComp = b.date.localeCompare(a.date);
          if (dateComp !== 0) return dateComp;
          return (b.time || '').localeCompare(a.time || '');
        });
        resolve(sorted);
      };
      request.onerror = () => reject(request.error);
    });
  }

  async getExpensesByDateRange(startDate, endDate) {
    const all = await this.getAllExpenses();
    return all.filter((e) => e.date >= startDate && e.date <= endDate);
  }

  async getExpensesByDate(date) {
    return this.getExpensesByDateRange(date, date);
  }

  async getTodayExpenses() {
    const today = new Date().toISOString().split('T')[0];
    return this.getExpensesByDate(today);
  }

  async getWeekExpenses() {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const monday = new Date(today);
    monday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
    const startDate = monday.toISOString().split('T')[0];
    const endDate = today.toISOString().split('T')[0];
    return this.getExpensesByDateRange(startDate, endDate);
  }

  async getMonthExpenses() {
    const today = new Date();
    const startDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`;
    const endDate = today.toISOString().split('T')[0];
    return this.getExpensesByDateRange(startDate, endDate);
  }

  // ---------- Budget CRUD ----------

  async setBudget(type, amount) {
    if (!VALID_BUDGET_TYPES.has(type)) {
      throw new Error(`Invalid budget type: ${type}`);
    }
    const parsedAmount = parsePositiveAmount(amount, 'Budget amount');
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.BUDGETS, 'readwrite');
      const store = tx.objectStore(STORES.BUDGETS);
      const record = { type, amount: parsedAmount, updatedAt: new Date().toISOString() };
      const request = store.put(record);
      request.onsuccess = () => resolve(record);
      request.onerror = () => reject(request.error);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
    });
  }

  async getBudget(type) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.BUDGETS, 'readonly');
      const store = tx.objectStore(STORES.BUDGETS);
      const request = store.get(type);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async getAllBudgets() {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.BUDGETS, 'readonly');
      const store = tx.objectStore(STORES.BUDGETS);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // ---------- Settings ----------

  async setSetting(key, value) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.SETTINGS, 'readwrite');
      const store = tx.objectStore(STORES.SETTINGS);
      const request = store.put({ key, value });
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getSetting(key) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.SETTINGS, 'readonly');
      const store = tx.objectStore(STORES.SETTINGS);
      const request = store.get(key);
      request.onsuccess = () => resolve(request.result?.value);
      request.onerror = () => reject(request.error);
    });
  }

  // ---------- Data Export/Import ----------

  async exportData() {
    const expenses = await this.getAllExpenses();
    const budgets = await this.getAllBudgets();
    return JSON.stringify({ expenses, budgets, exportedAt: new Date().toISOString() }, null, 2);
  }

  async importData(jsonString) {
    const data = JSON.parse(jsonString);
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('Backup file must be a JSON object');
    }
    if (data.expenses !== undefined && !Array.isArray(data.expenses)) {
      throw new Error('Backup expenses field must be an array');
    }
    if (data.budgets !== undefined && !Array.isArray(data.budgets)) {
      throw new Error('Backup budgets field must be an array');
    }

    const db = await this.open();

    if (data.expenses) {
      const tx = db.transaction(STORES.EXPENSES, 'readwrite');
      const store = tx.objectStore(STORES.EXPENSES);
      for (const expense of data.expenses) {
        const record = { ...expense, amount: parsePositiveAmount(expense.amount) };
        delete record.id;
        store.add(record);
      }
      await new Promise((res, rej) => {
        tx.oncomplete = res;
        tx.onerror = () => rej(tx.error);
        tx.onabort = () => rej(tx.error || new Error('Import aborted'));
      });
    }

    if (data.budgets) {
      const tx = db.transaction(STORES.BUDGETS, 'readwrite');
      const store = tx.objectStore(STORES.BUDGETS);
      for (const budget of data.budgets) {
        if (!VALID_BUDGET_TYPES.has(budget.type)) {
          throw new Error(`Invalid budget type: ${budget.type}`);
        }
        store.put({ ...budget, amount: parsePositiveAmount(budget.amount, 'Budget amount') });
      }
      await new Promise((res, rej) => {
        tx.oncomplete = res;
        tx.onerror = () => rej(tx.error);
        tx.onabort = () => rej(tx.error || new Error('Import aborted'));
      });
    }
  }
}

// Singleton
const db = new ExpenseDB();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ExpenseDB, STORES, VALID_BUDGET_TYPES, parsePositiveAmount };
}
