const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { calculateLateFee } = require('../lib/calculator');

describe('calculateLateFee (Variant 1)', () => {
  it('returns 0 and on time when returned on or before dueDate', () => {
    const onTime = calculateLateFee({
      dueDate: '2026-10-10',
      returnDate: '2026-10-10',
      bookType: 'regular',
    });
    assert.deepEqual(onTime, {
      overdueDays: 0,
      ratePerDay: 50,
      maxFee: 5000,
      fee: 0,
      status: 'on time',
    });

    const early = calculateLateFee({
      dueDate: '2026-10-10',
      returnDate: '2026-10-05',
      bookType: 'rare',
    });
    assert.equal(early.overdueDays, 0);
    assert.equal(early.fee, 0);
    assert.equal(early.status, 'on time');
  });

  it('calculates late fee for regular and rare books below cap', () => {
    const regularLate = calculateLateFee({
      dueDate: '2026-10-01',
      returnDate: '2026-10-05',
      bookType: 'regular',
    });
    assert.deepEqual(regularLate, {
      overdueDays: 4,
      ratePerDay: 50,
      maxFee: 5000,
      fee: 200,
      status: 'late',
    });

    const rareLate = calculateLateFee({
      dueDate: '2026-10-01',
      returnDate: '2026-10-04',
      bookType: 'rare',
    });
    assert.deepEqual(rareLate, {
      overdueDays: 3,
      ratePerDay: 200,
      maxFee: 5000,
      fee: 600,
      status: 'late',
    });
  });

  it('caps fee at 5000 KZT at exact boundary and beyond', () => {
    const rareExactCap = calculateLateFee({
      dueDate: '2026-09-01',
      returnDate: '2026-09-26',
      bookType: 'rare',
    });
    assert.equal(rareExactCap.overdueDays, 25);
    assert.equal(rareExactCap.fee, 5000);
    assert.equal(rareExactCap.status, 'capped');

    const regularExactCap = calculateLateFee({
      dueDate: '2026-01-01',
      returnDate: '2026-04-11',
      bookType: 'regular',
    });
    assert.equal(regularExactCap.overdueDays, 100);
    assert.equal(regularExactCap.fee, 5000);
    assert.equal(regularExactCap.status, 'capped');

    const overCap = calculateLateFee({
      dueDate: '2026-09-01',
      returnDate: '2026-10-01',
      bookType: 'rare',
    });
    assert.equal(overCap.overdueDays, 30);
    assert.equal(overCap.fee, 5000);
    assert.equal(overCap.status, 'capped');
  });
});
