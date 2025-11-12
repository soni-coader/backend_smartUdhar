# Swagger Device Fingerprint Update Guide

## Overview

All protected routes (routes using `common.tokenmiddleware`) require **TWO authentication headers**:
1. **Authorization**: `Bearer <JWT_TOKEN>`
2. **x-device-fingerprint**: `<DEVICE_FINGERPRINT>`

## Current Status

✅ **Swagger Config Updated**: 
- Added device fingerprint parameter definition in `config/swagger.js`
- Updated bearerAuth description to mention fingerprint requirement
- Added authentication requirements in API description

✅ **Key Routes Updated**:
- Store Profile routes (example)
- A few example routes

⏳ **Remaining Routes**: Need to add fingerprint parameter to all protected routes

## How to Add Fingerprint Parameter

### Pattern 1: Routes WITH existing parameters

If a route already has parameters (path, query, etc.), add the fingerprint parameter AFTER the existing parameters:

```javascript
/**
 * @swagger
 * /your-route/{id}:
 *   get:
 *     summary: Your route
 *     tags: [Your Tag]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 *     responses:
 *       200:
 *         description: Success
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 */
```

### Pattern 2: Routes WITHOUT parameters

If a route has no parameters, add a parameters section with just the fingerprint:

```javascript
/**
 * @swagger
 * /your-route:
 *   get:
 *     summary: Your route
 *     tags: [Your Tag]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 *     responses:
 *       200:
 *         description: Success
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 */
```

## Fingerprint Parameter Code Block

Copy and paste this parameter block to add to your routes:

```javascript
      - in: header
        name: x-device-fingerprint
        required: true
        schema:
          type: string
        description: Device fingerprint for security verification (required for all protected routes)
```

## Updated 401 Response Description

Also update the 401 response description to mention both token and fingerprint:

```javascript
       401:
         description: Unauthorized - Missing or invalid token/fingerprint
```

## Files That Need Updates

### Store Routes (Protected)
- ✅ `routes/store/profile/profileRoutes.js` - Partially updated
- ⏳ `routes/store/auth/authRoutes.js` - Protected routes need update
- ⏳ `routes/store/customer/customerRoutes.js` - All routes need update
- ⏳ `routes/store/product/productRoutes.js` - All routes need update
- ⏳ `routes/store/invoice/invoiceRoute.js` - All routes need update
- ⏳ `routes/store/staff/staffRoutes.js` - All routes need update
- ⏳ `routes/store/expense/expenseRoutes.js` - All routes need update
- ⏳ `routes/store/settings/settingsRoutes.js` - All routes need update
- ⏳ `routes/store/settings/generalSettingRoutes.js` - All routes need update
- ⏳ `routes/store/settings/invoiceCustomisation.js` - All routes need update
- ⏳ `routes/store/creditScore/creditScore.js` - All routes need update
- ⏳ `routes/store/reports/reports.js` - All routes need update

### Admin Routes (Protected)
- ⏳ `routes/admin/auth/authRoutes.js` - Protected routes need update
- ⏳ `routes/admin/dashboard/dashboard.js` - All routes need update
- ⏳ `routes/admin/strore/store.js` - All routes need update
- ⏳ `routes/admin/strore/customerRoutes.js` - All routes need update
- ⏳ `routes/admin/strore/productRoutes.js` - All routes need update
- ⏳ `routes/admin/strore/staffRoutes.js` - All routes need update
- ⏳ `routes/admin/strore/invoiceRoutes.js` - All routes need update
- ⏳ `routes/admin/strore/expenseRoutes.js` - All routes need update
- ⏳ `routes/admin/plans/planRoutes.js` - All routes need update
- ⏳ `routes/admin/notifications/notifications.js` - All routes need update
- ⏳ `routes/admin/notifications/notificationType.js` - All routes need update

## Quick Find: Routes Needing Updates

To find all routes that need updates, search for:
- `security: [ - bearerAuth: [] ]` in route files
- Routes that DON'T have `x-device-fingerprint` in their parameters
- Routes that have `common.tokenmiddleware` in the route handler

## Automated Script

A helper script is available at `scripts/add-fingerprint-to-swagger.js` but may need manual verification.

## Testing

After updating routes:
1. Start your server: `npm start`
2. Open Swagger UI: `http://localhost:5000/api-docs`
3. Click "Authorize" and add your JWT token
4. Click "Try it out" on any protected route
5. Add `x-device-fingerprint` header manually in the request
6. Verify the request works with both token and fingerprint

## Notes

- The device fingerprint is verified in `helper/common.js` in the `tokenmiddleware` function
- Missing fingerprint will result in 401 Unauthorized
- Fingerprint mismatch will also result in 401 Unauthorized
- The fingerprint should be sent by the frontend and stored in the database

