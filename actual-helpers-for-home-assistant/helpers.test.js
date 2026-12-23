const test = require('node:test')
const assert = require('node:assert')
const { DateTime } = require('luxon')
const { monthlyDue } = require('./monthly')
const { calculate, notBookedYet, paymentDate } = require('./custom_scripts/annuity')

const day = (iso) => new Date(`${iso}T02:00:00`)
const pay = (iso, paymentDay) => paymentDate(DateTime.fromISO(`${iso}T02:00`), paymentDay).toISODate()
const loan = (date, init) => calculate(DateTime.fromISO(`${date}T05:00`), DateTime.fromISO('2024-05-01'), 75320, 3.73, 30, 'bank', init)

test('monthly scripts run on the sync day, or later when it was missed', () => {
    assert.equal(monthlyDue(day('2026-12-01'), 1, '2026-11').due, true)
    assert.equal(monthlyDue(day('2026-12-03'), 1, '2026-11').due, true)
    assert.equal(monthlyDue(day('2026-12-03'), 1, '2026-12').due, false)
    assert.equal(monthlyDue(day('2026-12-03'), 15, '2026-11').due, false)
    assert.equal(monthlyDue(day('2027-01-02'), 1, '2026-12').due, true)
    assert.equal(monthlyDue(day('2026-02-28'), 31, '2026-01').due, true)
})

test('without a known last run only the sync day counts, and a failure that day is retried', () => {
    const unknown = monthlyDue(day('2026-12-23'), 1, undefined)
    assert.deepEqual([unknown.due, unknown.lastRun], [false, '2026-12'])
    const failed = monthlyDue(day('2026-12-01'), 1, undefined)
    assert.deepEqual([failed.due, failed.lastRun], [true, '2026-11'])
    assert.equal(monthlyDue(day('2026-12-02'), 1, failed.lastRun).due, true)
    assert.equal(monthlyDue(day('2026-01-01'), 1, undefined).lastRun, '2025-12')
})

test('the payment date is the last payment day that has passed', () => {
    assert.equal(pay('2026-12-23', 23), '2026-12-23')
    assert.equal(pay('2026-12-23', 5), '2026-12-05')
    assert.equal(pay('2026-12-23', 25), '2026-11-25')
    assert.equal(pay('2026-03-01', 31), '2026-02-28')
    assert.equal(pay('2026-02-28', 31), '2026-02-28')
})

test('amounts are whole cents, equal to the amount in the note', () => {
    const all = loan('2054-04-02', true)
    assert.equal(all.length, 360)
    for (const { amount, notes } of all) {
        assert.equal((amount / 100).toFixed(2), notes.match(/and ([\d.]+) to lower/)[1])
    }
    assert.ok(Math.abs(all.reduce((sum, { amount }) => sum + amount, 0) - 7532000) < 360)
})

test('one booking per month, on the payment date', () => {
    const [booking, ...rest] = loan('2026-12-01', false)
    assert.equal(rest.length, 0)
    assert.equal(booking.date, '2026-12-01')
    assert.match(booking.notes, /^Interest for 32 months\./)
    assert.deepEqual(booking, loan('2026-12-01', true).at(-1))
})

test('nothing is booked before the start or after the end of the loan', () => {
    assert.deepEqual(loan('2024-03-01', false), [])
    assert.deepEqual(loan('2024-03-01', true), [])
    assert.deepEqual(loan('2054-06-01', false), [])
})

test('months that are already booked are skipped, also when the old amount was a cent off', () => {
    const all = loan('2026-12-01', true)
    const existing = all.slice(0, 3).map((t) => ({ ...t, amount: t.amount - 1 })).concat({ notes: null })
    assert.deepEqual(notBookedYet(all, existing), all.slice(3))
    assert.equal(notBookedYet(all, [{ notes: 'Interest for 1 months. x' }]).length, all.length - 1)
})
