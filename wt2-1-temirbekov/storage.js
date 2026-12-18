const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const DATA_DIR = path.join(__dirname, '..', 'data');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');

let queue = Promise.resolve();

function enqueue(task) {
  const next = queue.then(task, task);
  queue = next.catch(() => {});
  return next;
}

async function readAllHistory() {
  try {
    const content = await fs.readFile(HISTORY_FILE, 'utf8');
    if (content.trim() === '') {
      return [];
    }
    const parsed = JSON.parse(content);
    if (!Array.isArray(parsed)) {
      const err = new Error('History file root is not an array');
      err.code = 'CORRUPT_HISTORY';
      throw err;
    }
    return parsed;
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      return [];
    }
    if (err instanceof SyntaxError || err.code === 'CORRUPT_HISTORY') {
      const corruptErr = new Error('Corrupted history.json');
      corruptErr.code = 'CORRUPT_HISTORY';
      throw corruptErr;
    }
    throw err;
  }
}

async function writeAllHistory(records) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(HISTORY_FILE, JSON.stringify(records, null, 2), 'utf8');
}

function appendHistory({ input, result }) {
  return enqueue(async () => {
    const current = await readAllHistory();
    const record = {
      id: crypto.randomUUID(),
      input,
      result,
      createdAt: new Date().toISOString(),
    };
    const updated = [...current, record];
    await writeAllHistory(updated);
    return record;
  });
}

function getHistory(limit = 20) {
  return enqueue(async () => {
    const current = await readAllHistory();
    const reversed = [...current].reverse();
    return reversed.slice(0, limit);
  });
}

function clearHistory() {
  return enqueue(async () => {
    await writeAllHistory([]);
  });
}

module.exports = {
  HISTORY_FILE,
  appendHistory,
  getHistory,
  clearHistory,
};
