const RATES = {
  regular: 50,
  rare: 200,
};

const MAX_FEE = 5000;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function parseUtcDayMs(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

function calculateLateFee({ dueDate, returnDate, bookType }) {
  const ratePerDay = RATES[bookType];
  if (!ratePerDay) {
    throw new Error(`Unsupported book type: ${bookType}`);
  }

  const dueMs = parseUtcDayMs(dueDate);
  const returnMs = parseUtcDayMs(returnDate);
  const rawOverdueDays = Math.floor((returnMs - dueMs) / MS_PER_DAY);
  const overdueDays = Math.max(0, rawOverdueDays);

  let fee = 0;
  let status = 'on time';

  if (overdueDays > 0) {
    const rawFee = overdueDays * ratePerDay;
    if (rawFee >= MAX_FEE) {
      fee = MAX_FEE;
      status = 'capped';
    } else {
      fee = rawFee;
      status = 'late';
    }
  }

  return {
    overdueDays,
    ratePerDay,
    maxFee: MAX_FEE,
    fee,
    status,
  };
}

module.exports = {
  calculateLateFee,
};
