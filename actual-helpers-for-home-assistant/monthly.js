const monthKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`

/**
 * Should a monthly script run now? Yes on the sync day itself, and also later in the month when it was missed.
 * Without a known last run we cannot tell if it was missed, so then only the sync day counts.
 *
 * @param {Date} now
 * @param {number} syncDay capped to the length of the month
 * @param {string|undefined} lastRun month of the last successful run (yyyy-MM)
 * @returns {{due: boolean, month: string, lastRun: string}} lastRun is what to remember when the script does not succeed
 */
function monthlyDue(now, syncDay, lastRun) {
    const month = monthKey(now)
    const day = Math.min(syncDay, new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate())
    lastRun ??= now.getDate() > day ? month : monthKey(new Date(now.getFullYear(), now.getMonth() - 1, 1))
    return { due: now.getDate() === day || (now.getDate() > day && lastRun < month), month, lastRun }
}

module.exports = { monthlyDue }
