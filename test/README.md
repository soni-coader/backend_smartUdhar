# Invoice Create API Tests

Jest + Supertest tests for `POST /store-invoice/create`, Uses **local MongoDB** (from `.env` `MONGODB_URL`). Test data is cleaned up automatically after tests.

## Setup

From `udhar-backend`:

```bash
npm install
```

## Run tests

```bash
npm test
```

Or run only the createInvoice suite:

```bash
npx jest test/createInvoice.test.js --runInBand --forceExit
```

## What’s tested

- **Success:** Cash invoice (201), Debt invoice with milestones (201).
- **Validation (400):** Invalid `customerId`, invalid `productId`, insufficient stock, cash + milestones, debt without milestones.

Auth is mocked so no real JWT or device headers are needed.
