const ALLOWED_BOOK_TYPES = ['regular', 'rare'];
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDate(dateStr) {
  if (typeof dateStr !== 'string' || !ISO_DATE_RE.test(dateStr)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function validateLoanInput(raw = {}) {
  const errors = {};

  const dueDate = typeof raw.dueDate === 'string' ? raw.dueDate.trim() : '';
  const returnDate = typeof raw.returnDate === 'string' ? raw.returnDate.trim() : '';
  const bookType = typeof raw.bookType === 'string' ? raw.bookType.trim() : '';

  if (dueDate === '') {
    errors.dueDate = 'Due date is required';
  } else if (!isValidCalendarDate(dueDate)) {
    errors.dueDate = 'Due date must be a valid date (YYYY-MM-DD, year 1900-2100)';
  }

  if (returnDate === '') {
    errors.returnDate = 'Return date is required';
  } else if (!isValidCalendarDate(returnDate)) {
    errors.returnDate = 'Return date must be a valid date (YYYY-MM-DD, year 1900-2100)';
  }

  if (bookType === '') {
    errors.bookType = 'Book type is required';
  } else if (!ALLOWED_BOOK_TYPES.includes(bookType)) {
    errors.bookType = 'Book type must be either "regular" or "rare"';
  }

  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      values: { dueDate, returnDate, bookType },
      errors,
    };
  }

  return {
    ok: true,
    values: { dueDate, returnDate, bookType },
    errors: {},
  };
}

module.exports = {
  validateLoanInput,
  ALLOWED_BOOK_TYPES,
};
