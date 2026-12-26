const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { ExpenseDB, parsePositiveAmount, VALID_BUDGET_TYPES } = require('../db.js');
const { BudgetNotifier, getAlertThreshold, ALERT_STORAGE_KEY } = require('../notifications.js');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('parsePositiveAmount accepts valid numbers and numeric strings', () => {
  assert.equal(parsePositiveAmount(100), 100);
  assert.equal(parsePositiveAmount('49.50'), 49.5);
});

test('parsePositiveAmount rejects zero, negative, NaN, and Infinity', () => {
  for (const bad of [0, -10, '', 'abc', NaN, Infinity, null, undefined]) {
    assert.throws(() => parsePositiveAmount(bad), /positive number/);
  }
});

test('VALID_BUDGET_TYPES contains daily, weekly, and monthly only', () => {
  assert.deepEqual([...VALID_BUDGET_TYPES].sort(), ['daily', 'monthly', 'weekly']);
});

test('ExpenseDB validates inputs before opening IndexedDB', async () => {
  const store = new ExpenseDB();
  await assert.rejects(() => store.addExpense(null), /object/);
  await assert.rejects(() => store.addExpense({ amount: -5 }), /positive number/);
  await assert.rejects(() => store.updateExpense(1, { amount: 0 }), /positive number/);
  await assert.rejects(() => store.setBudget('yearly', 1000), /Invalid budget type/);
  await assert.rejects(() => store.setBudget('daily', -1), /positive number/);
  await assert.rejects(() => store.importData('[]'), /JSON object/);
  await assert.rejects(() => store.importData('{"expenses":"bad"}'), /array/);
});

test('getAlertThreshold maps percentages to distinct thresholds', () => {
  assert.equal(getAlertThreshold(0), null);
  assert.equal(getAlertThreshold(74.9), null);
  assert.equal(getAlertThreshold(75), 75);
  assert.equal(getAlertThreshold(89.9), 75);
  assert.equal(getAlertThreshold(90), 90);
  assert.equal(getAlertThreshold(99.9), 90);
  assert.equal(getAlertThreshold(100), 100);
  assert.equal(getAlertThreshold(140), 100);
});

test('BudgetNotifier persists alert suppression and resetAlerts clears it', () => {
  const storage = createMemoryStorage();
  const n1 = new BudgetNotifier(storage);
  n1.lastAlerts['daily-75'] = true;
  n1._saveAlerts();

  const n2 = new BudgetNotifier(storage);
  assert.equal(n2.lastAlerts['daily-75'], true);
  assert.ok(storage.getItem(ALERT_STORAGE_KEY));

  n2.resetAlerts();
  const n3 = new BudgetNotifier(storage);
  assert.deepEqual(n3.lastAlerts, {});
});

test('BudgetNotifier checkBudgets suppresses duplicate alerts per threshold', async () => {
  const storage = createMemoryStorage();
  const sent = [];
  const origDb = global.db;
  global.db = {
    getAllBudgets: async () => [{ type: 'daily', amount: 100 }],
    getTodayExpenses: async () => [{ amount: 80 }],
    getWeekExpenses: async () => [],
    getMonthExpenses: async () => [],
  };

  try {
    const n = new BudgetNotifier(storage);
    n.sendNotification = (title, body, tag) => sent.push({ title, body, tag });

    await n.checkBudgets();
    await n.checkBudgets();
    assert.equal(sent.length, 1);
    assert.equal(sent[0].tag, 'alert75-daily');

    // Moving to 90% must trigger a separate alert (regression check for old key collision)
    global.db.getTodayExpenses = async () => [{ amount: 95 }];
    await n.checkBudgets();
    assert.equal(sent.length, 2);
    assert.equal(sent[1].tag, 'alert90-daily');
  } finally {
    global.db = origDb;
  }
});

test('BudgetNotifier getBudgetStatus computes spent, remaining, percentage, exceeded', async () => {
  const origDb = global.db;
  global.db = {
    getAllBudgets: async () => [{ type: 'monthly', amount: 1000 }],
    getTodayExpenses: async () => [],
    getWeekExpenses: async () => [],
    getMonthExpenses: async () => [{ amount: 750 }, { amount: 400 }],
  };

  try {
    const n = new BudgetNotifier(createMemoryStorage());
    const [status] = await n.getBudgetStatus();
    assert.equal(status.spent, 1150);
    assert.equal(status.remaining, 0);
    assert.equal(status.percentage, 100);
    assert.equal(status.exceeded, true);
  } finally {
    global.db = origDb;
  }
});

test('sw.js precache ASSETS all exist on disk', () => {
  const root = path.resolve(__dirname, '..');
  const swSource = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const match = swSource.match(/const ASSETS = \[([\s\S]*?)\];/);
  assert.ok(match, 'ASSETS array not found in sw.js');

  const entries = [...match[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.ok(entries.length > 0, 'ASSETS array is empty');

  for (const entry of entries) {
    if (entry === './') continue;
    const filePath = path.join(root, entry.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(filePath), `Missing precached asset: ${entry}`);
  }
});
