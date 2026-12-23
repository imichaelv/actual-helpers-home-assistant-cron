const notePrefix = (month) => `Interest for ${month} months.`

/**
 * The most recent payment day, today included.
 *
 * @param {DateTime} now
 * @param {number} paymentDay capped to the length of the month
 * @returns {DateTime}
 */
function paymentDate(now, paymentDay) {
    const inMonth = (date) => date.set({ day: Math.min(paymentDay, date.daysInMonth), hour: 5, minute: 0, second: 0, millisecond: 0 })
    const thisMonth = inMonth(now)
    return thisMonth.startOf('day') <= now ? thisMonth : inMonth(now.startOf('month').minus({ months: 1 }))
}

/**
 * Leaves out the months that are already in the account, so running twice never books twice.
 */
const notBookedYet = (transactions, existing) => transactions.filter(({ notes }) => {
    const prefix = notes.slice(0, notes.indexOf('.') + 1)
    return !existing.some((transaction) => transaction.notes?.startsWith(prefix))
})

/**
 *
 * @param {DateTime} currentDate
 * @param {DateTime} startDate
 * @param amount
 * @param annuityRate
 * @param duration
 * @param payeeId
 * @param init
 * @returns {[{date, payee, amount: number, notes: string, cleared: boolean}]|*[]}
 */
function calculate(currentDate, startDate, amount, annuityRate, duration, payeeId, init) {

    const months = Math.floor((currentDate.diff(startDate, ["months"])).toObject().months)

    const schedule = calculateAnnuitySchedule(amount, annuityRate, duration * 12)
    const toTransaction = (payment, date) => ({
        date: date.toFormat("yyyy-MM-dd"),
        payee: payeeId,
        amount: Math.round(parseFloat(payment.principal) * 100),
        cleared: true,
        notes: `${notePrefix(payment.month)} You payed ${payment.payment}, with ${payment.interest} to interest and ${payment.principal} to lower the loan`
    })

    if (init) {
        return schedule
            .slice(0, Math.max(months + 1, 0))
            .map((payment, i) => toTransaction(payment, startDate.plus({ months: i })))
    }

    // Nothing to book before the loan starts or after it is paid off
    return schedule[months] ? [toTransaction(schedule[months], currentDate)] : []
}

/**
 *
 * @param {number} P Loan amount
 * @param {number} annualRate interest rate %
 * @param {number} n Duration in months
 * @returns {{month: number, payment: string, interest: string, principal: string, remainingBalance: string}[]}
 */
function calculateAnnuitySchedule(P, annualRate, n) {
    let r = annualRate / 12 / 100; // Monthly interest rate
    let A = (r === 0) ? P / n : P * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);

    let schedule = [];
    let remainingPrincipal = P;

    for (let month = 1; month <= n; month++) {
        let interestPayment = remainingPrincipal * r;
        let principalRepayment = A - interestPayment;
        remainingPrincipal -= principalRepayment;

        schedule.push({
            month,
            payment: A.toFixed(2),
            interest: interestPayment.toFixed(2),
            principal: principalRepayment.toFixed(2),
            remainingBalance: Math.max(remainingPrincipal, 0).toFixed(2)
        });

        if (remainingPrincipal <= 0) break; // Stop when the loan is fully repaid
    }

    return schedule;
}

module.exports = { calculate, notBookedYet, paymentDate }
