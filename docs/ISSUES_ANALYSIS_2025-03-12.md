# Project issues analysis

**Date:** March 12, 2025

---

## 1. Security

| Issue | Short description |
|-------|-------------------|
| **Hardcoded Razorpay credentials** | `controller/razorpay/razorpay.js` uses fallback test key/secret if env is missing; secrets can end up in code/repos. |
| **CORS `origin: true`** | Any origin is reflected; allows any site to send credentialed requests. Prefer an allowlist in production. |
| **Sensitive endpoints public** | `/metrics` (Prometheus) and `/assets` are unauthenticated; metrics can leak internals, assets may expose uploads. |
| **500 responses leak `error.message`** | Several controllers (e.g. `storeAuthCTR`, `settingsCTR`, `plansCTR`) send `error.message` in JSON; can expose stack/internal details. |
| **Device fingerprint check disabled** | In `helper/common.js`, device fingerprint mismatch check is commented out; token binding to device is weakened. |
| **No security headers** | No `helmet` or similar; missing X-Frame-Options, CSP, etc. |
| **Hardcoded WhatsApp number** | `utils/sendWhatsappOTP.js` uses fixed `INTEGRATED_NUMBER`; should come from config/env. |

---

## 2. Bugs / Correctness

| Issue | Short description |
|------|-------------------|
| **Wrong `findById` usage in store auth** | `storeProfile`: `findById({ id: req.store_id })` — Mongoose `findById` expects a single id value, not an object; query is wrong and can return null. |
| **Wrong `findById` in refresh flow** | `refreshAccessToken`: `findById({ _id: decoded._id })` — same issue; should be `findById(decoded._id)`. |
| **Folder name typo** | Admin routes live under `routes/admin/strore/` (“strore” instead of “store”); confusing and error-prone. |

---

## 3. Code quality & consistency

| Issue | Short description |
|------|-------------------|
| **Heavy use of `console.log/error`** | Many files log with `console.*` instead of the project logger; inconsistent and harder to control in production. |
| **Inconsistent error responses** | Some handlers return `{ message }`, others `{ error: "service not available"}` or include `error`; no standard error shape. |
| **Unused dependency** | `index.js` requires `axios` but doesn’t use it. |
| **Duplicate root route** | Both `app.get("/")` and `app.get('/')` are defined; duplicate and can be confusing. |

---

## 4. Validation & input handling

| Issue | Short description |
|------|-------------------|
| **No central validation** | No Joi/express-validator (or similar); validation is ad hoc and easy to miss. |
| **Inconsistent ObjectId checks** | Customer and product controllers use `mongoose.Types.ObjectId.isValid()`; invoice, profile, settings often use `req.params.id` in DB calls without validation (risk of cast errors or bad queries). |
| **Weak auth input checks** | Auth only checks “required” presence (e.g. mobile/roles); no format/length or sanitization. |

---

## 5. Architecture & maintainability

| Issue | Short description |
|------|-------------------|
| **Admin routes disabled** | All admin route `app.use(...)` in `index.js` are commented out; admin features are effectively off. |
| **DB access before env check** | `config/db.js` runs `mongoose.connect(process.env.MONGODB_URL)` without checking if `MONGODB_URL` is set; can fail or connect to wrong DB. |
| **No global error handler** | Only a small JSON SyntaxError handler exists; unhandled rejections from `asyncHandler` are not converted to a standard JSON error response. |

---

## 6. Configuration & environment

| Issue | Short description |
|------|-------------------|
| **PORT not validated** | `app.listen(process.env.PORT)` with no check; if `PORT` is missing, listen may bind to undefined. |
| **Loki host hardcoded** | `logger.js` uses `host: "http://127.0.0.1:3100"`; should be configurable (e.g. env) for different environments. |
| **Test DB risk** | `test/setup.js` sets `NODE_ENV` and JWT secret but not `MONGODB_URL`; tests might run against default/real DB if not set elsewhere. |

---

## 7. Testing

| Issue | Short description |
|------|-------------------|
| **Sparse test coverage** | Only `test/createInvoice.test.js` (and possibly a few others); most routes/controllers untested. |
| **Test env not fully isolated** | No explicit test DB URL in setup; risk of touching shared/dev data. |

---

## 8. Performance & operations

| Issue | Short description |
|------|-------------------|
| **No explicit body size limit** | Relying on body-parser defaults; very large payloads could be accepted unless limited elsewhere. |
| **Cron in-process** | Crons run inside the app process; fine for single instance, but with multiple instances you’d get duplicate runs without a distributed lock. |