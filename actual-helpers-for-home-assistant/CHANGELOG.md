# Changelog

## v1.2.34
- the app is now downloaded ready-made instead of built on your own system
- annuity: amounts are rounded to whole cents, annuityPaymentDay is used, and months that are already booked are skipped
- monthly scripts that were missed on the synchronization day run the next time the app starts
- a failing script no longer stops the other scripts and budgets, and the app ends with an error
- NODE_TLS_REJECT_UNAUTHORIZED never worked and is replaced by allow_self_signed_certificates. Turn it on if your Actual server has a self-signed certificate

## v1.2.29 - 2025-05-29
- changed the logging output live instead of after the script is done
- add changelog file

## v1.2.28 - 2025-05-29 
- fixed issue where payeeName was not set

## v1.2.27 - 2025-05-29
- Fixed docker image bugs due to sqlite3
