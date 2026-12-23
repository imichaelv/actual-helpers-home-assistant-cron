const { spawn } = require('child_process')
const fs = require('fs')
const { monthlyDue } = require('./monthly')

const MONTHLY_FILE = '/data/monthly.json'

const MONTHLY_SCRIPTS = {
    apply_interest: 'apply-interest.js',
    track_home_price: 'zestimate.js',
    track_car_prices: 'kbb.js',
    track_investment_account: 'track-investments.js',
    track_annuity_intrest: 'apply-annuity.js',
}

async function runActualHelpersForHomeAssistant() {
    try {
        console.log("Starting Actual-Helpers for Home Assistant")
        const options = JSON.parse(fs.readFileSync('/data/options.json').toString('utf-8'))

        process.env.ACTUAL_SERVER_URL = options.ACTUAL_SERVER_URL
        process.env.ACTUAL_SERVER_PASSWORD = options.ACTUAL_SERVER_PASSWORD


        if (options.allow_self_signed_certificates) {
            process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
        }
        if (options.ACTUAL_FILE_PASSWORD) {
            process.env.ACTUAL_FILE_PASSWORD = options.ACTUAL_FILE_PASSWORD
        }
        if (options.ACTUAL_CACHE_DIR) {
            process.env.ACTUAL_CACHE_DIR = options.ACTUAL_CACHE_DIR
        }

        if (options.INTEREST_PAYEE_NAME) {
            process.env.INTEREST_PAYEE_NAME = options.INTEREST_PAYEE_NAME
        }

        if (options.INVESTMENT_PAYEE_NAME) {
            process.env.INVESTMENT_PAYEE_NAME = options.INVESTMENT_PAYEE_NAME
        }
        if (options.INVESTMENT_CATEGORY_GROUP_NAME) {
            process.env.INVESTMENT_CATEGORY_GROUP_NAME = options.INVESTMENT_CATEGORY_GROUP_NAME
        }
        if (options.INVESTMENT_CATEGORY_NAME) {
            process.env.INVESTMENT_CATEGORY_NAME = options.INVESTMENT_CATEGORY_NAME
        }

        if (options.SIMPLEFIN_CREDENTIALS) {
            process.env.SIMPLEFIN_CREDENTIALS = options.SIMPLEFIN_CREDENTIALS
        }

        if (options.BITCOIN_PRICE_URL) {
            process.env.BITCOIN_PRICE_URL = options.BITCOIN_PRICE_URL
        }
        if (options.BITCOIN_PRICE_JSON_PATH) {
            process.env.BITCOIN_PRICE_JSON_PATH = options.BITCOIN_PRICE_JSON_PATH
        }
        if (options.BITCOIN_PAYEE_NAME) {
            process.env.BITCOIN_PAYEE_NAME = options.BITCOIN_PAYEE_NAME
        }

        const monthly = fs.existsSync(MONTHLY_FILE) ? JSON.parse(fs.readFileSync(MONTHLY_FILE, 'utf-8')) : {}

        for (const ID of options.ACTUAL_SYNC_ID) {
            process.env.ACTUAL_SYNC_ID = ID

            if (options.sync_bank) {
                await execute_script('sync-banks.js')
            }
            if (options.track_bitcoin_price) {
                await execute_script('sync-bitcoin.js')
            }

            for (const [option, script] of Object.entries(MONTHLY_SCRIPTS)) {
                if (!options[option]) {
                    continue
                }
                const key = `${ID}/${script}`
                const { due, month, lastRun } = monthlyDue(new Date(), options.month_sync_day, monthly[key])
                monthly[key] = due && await execute_script(script) ? month : lastRun
                fs.writeFileSync(MONTHLY_FILE, JSON.stringify(monthly))
            }
        }
    } catch (e) {
        console.error(e);
        process.exitCode = 1
    }
}


// Resolves to false when the script fails, so the other scripts and budgets still run
const execute_script = (scriptName) => {
    console.log(`Starting to execute script: ${scriptName}`)
    return new Promise((resolve) => {
        const finish = (error) => {
            if (error) {
                console.error(`Script ${scriptName} failed: ${error}`)
                process.exitCode = 1
            }
            resolve(!error)
        }
        const child = spawn('node', [scriptName], {
            stdio: 'inherit'
        })
        child.on('close', (code) => finish(code === 0 ? undefined : `exited with code ${code}`))
        child.on('error', (err) => finish(err.message))
    })
}

runActualHelpersForHomeAssistant().then(() => console.log(process.exitCode ? "Done, with errors (see above)" : "Done..."))
