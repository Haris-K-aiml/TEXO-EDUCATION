# TEXO email OTP setup (Render)

The Community signup flow now verifies email only. Phone is optional profile/contact information and is not sent an SMS code.

## Required Resend setup

1. Create a Resend account at https://resend.com/.
2. Add a domain you control in Resend and complete its DNS verification steps.
3. Create a Resend API key.
4. Choose a sender address on the verified domain, for example `TEXO Learning <verify@yourdomain.com>`.

Resend's test sender is restricted to test delivery; verify a domain before sending signup codes to your students.

## Render environment variables

In Render → TEXO web service → Environment, add:

| Key | Value |
|---|---|
| `RESEND_API_KEY` | Your private Resend API key |
| `RESEND_FROM` | Sender name/address on your verified domain, e.g. `TEXO Learning <verify@yourdomain.com>` |
| `TEXO_BEHIND_PROXY` | `1` |
| `TEXO_SIGNUPS_PER_HOUR` | Optional; defaults to `20` per visitor IP |

Keep `RESEND_API_KEY` private. Do not put it in GitHub source code, frontend JavaScript, or a message.

Keep the existing Render `HOST=0.0.0.0`, `TEXO_HOSTNAMES=texo-education.onrender.com`, and start command `python server.py`. Render supplies `PORT`; do not hard-code it.

`TEXO_BEHIND_PROXY=1` enables use of the first address in Render's `X-Forwarded-For` header for Community signup/login and managed-AI visitor rate limits. Render documents this header as carrying the original client IP first.

## OTP protections

- Email OTP expires after 10 minutes.
- Five incorrect codes are allowed per current code; ten total wrong attempts end the pending signup.
- Resend cooldown: 60 seconds.
- Per-pending-signup resend cap: 5 per hour and 10 per day.
- Per-IP limits are independent: signup start (20/hour by default), verify (20/10 minutes), resend (3/15 minutes).
- OTP values are salted and hashed in pending account data. They are not returned to browsers or logged in production.
- `TEXO_OTP_DEV` must remain unset in production.

## Deploy and test

1. Merge the pull request containing these changes.
2. Add the Render environment variables above and save.
3. Wait for Render to deploy the updated `main` branch.
4. Use a new email address to create a test account.
5. Confirm the email arrives, enter the six-digit code, and verify that the account is created and signed in.
6. Wait at least 60 seconds and test Resend. Check the Resend email logs if delivery fails.

Existing sign-in, posts, groups, chat, classes, and account data structures are retained. Existing accounts are not required to re-register.
