const api = require('@actual-app/api');
const { DateTime } = require('luxon')
const {
    closeBudget,
    ensurePayee,
    getAccountNote,
    getLastTransactionDate,
    getTransactions,
    openBudget,
} = require('./utils');
const { calculate, notBookedYet, paymentDate } = require('./annuity');
require("dotenv").config();

(async () => {
    await openBudget()


    const accounts = await api.getAccounts()
    for (const account of accounts) {
        if (account.closed) {
            continue
        }
        const note = await getAccountNote(account)

        if (note) {
            if (
                note.indexOf('annuityRate:') > -1 &&
                note.indexOf('annuityPaymentDay:') > -1 &&
                note.indexOf('annuityLoanAmount:') > -1 &&
                note.indexOf('annuityStartDate:') > -1 &&
                note.indexOf('annuityLoanDuration:') > -1

            ) {
                let annuityRate = parseFloat(note.split('annuityRate:')[1].split('\n')[0])
                const paymentDay = parseFloat(note.split('annuityPaymentDay:')[1].split('\n')[0])
                const duration = parseInt(note.split('annuityLoanDuration:')[1].split('\n')[0])
                const amount = parseFloat(note.split('annuityLoanAmount:')[1].split('\n')[0])
                const startDate = DateTime.fromISO(note.split('annuityStartDate:')[1].split('\n')[0])
                const payeeName = (note?.includes('payeeName:')) ?
                    note.split('payeeName:')[1].split('\n')[0].trim() :
                    undefined
                const payeeId = await ensurePayee(payeeName || process.env.INTEREST_PAYEE_NAME || 'Loan Interest')
                console.log('startDate', startDate)
                let init = (note.indexOf('init:') > -1)

                const currentDate = paymentDate(DateTime.now(), paymentDay)

                const lastDate = await getLastTransactionDate(account, DateTime.now().toFormat("yyyy-MM-dd"), true)
                if (!lastDate) {
                    console.log('no lastdate')
                    continue
                }

                const transactions = notBookedYet(
                    calculate(currentDate, startDate, amount, annuityRate, duration, payeeId, init),
                    await getTransactions(account)
                )
                console.log(transactions)
                if (transactions.length) {
                    console.log(`== ${account.name} ==`)
                    console.log(` -> Booking ${transactions.length} month(s)`)
                    console.log(`    as of date ${currentDate.toISODate()}`)

                    await api.importTransactions(account.id, transactions)
                }
            }
        }
    }
    await closeBudget()
})()
