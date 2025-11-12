# Swagger Device Fingerprint Status

## ✅ What's Been Done

### 1. Swagger Configuration Updated (`config/swagger.js`)
- ✅ Added device fingerprint parameter definition in `components.parameters`
- ✅ Updated `bearerAuth` description to mention fingerprint requirement
- ✅ Added authentication requirements in API description
- ✅ Production server URL updated

### 2. Key Routes Updated
- ✅ `routes/store/auth/authRoutes.js` - Protected routes updated (profile, profileBy-number, logout, update-store)
- ✅ `routes/store/profile/profileRoutes.js` - All protected routes updated (example)

### 3. Documentation Created
- ✅ `SWAGGER_PROTECTED_ROUTE_TEMPLATE.md` - Template for protected routes
- ✅ `SWAGGER_FINGERPRINT_UPDATE_GUIDE.md` - Comprehensive update guide
- ✅ `scripts/update-all-routes-with-fingerprint.js` - Helper script (may need manual verification)

## ⏳ What Needs to Be Done

### Remaining Routes That Need Fingerprint Parameter

All protected routes (routes with `security: [ - bearerAuth: [] ]`) need the device fingerprint parameter added.

#### Store Routes
- ⏳ `routes/store/customer/customerRoutes.js` - All 8 routes need update
- ⏳ `routes/store/product/productRoutes.js` - All 10 routes need update
- ⏳ `routes/store/invoice/invoiceRoute.js` - All 13 routes need update
- ⏳ `routes/store/staff/staffRoutes.js` - All 7 routes need update
- ⏳ `routes/store/expense/expenseRoutes.js` - All 9 routes need update
- ⏳ `routes/store/settings/settingsRoutes.js` - All 5 routes need update
- ⏳ `routes/store/settings/generalSettingRoutes.js` - All 5 routes need update
- ⏳ `routes/store/settings/invoiceCustomisation.js` - All 5 routes need update
- ⏳ `routes/store/creditScore/creditScore.js` - All 7 routes need update
- ⏳ `routes/store/reports/reports.js` - 1 route needs update

#### Admin Routes
- ⏳ `routes/admin/auth/authRoutes.js` - All protected routes need update
- ⏳ `routes/admin/dashboard/dashboard.js` - 1 route needs update
- ⏳ `routes/admin/strore/store.js` - 1 route needs update
- ⏳ `routes/admin/strore/customerRoutes.js` - 2 routes need update
- ⏳ `routes/admin/strore/productRoutes.js` - 2 routes need update
- ⏳ `routes/admin/strore/staffRoutes.js` - 1 route needs update
- ⏳ `routes/admin/strore/invoiceRoutes.js` - 2 routes need update
- ⏳ `routes/admin/strore/expenseRoutes.js` - 2 routes need update
- ⏳ `routes/admin/plans/planRoutes.js` - All 5 routes need update
- ⏳ `routes/admin/notifications/notifications.js` - All 3 routes need update
- ⏳ `routes/admin/notifications/notificationType.js` - All 4 routes need update

## 📋 How to Add Fingerprint Parameter

### Pattern 1: Routes WITH existing parameters

Add fingerprint parameter AFTER existing parameters:

```javascript
/**
 * @swagger
 * /route/{id}:
 *   get:
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         ...
 *       - in: header          // ← ADD THIS
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 */
```

### Pattern 2: Routes WITHOUT parameters

Add parameters section with fingerprint:

```javascript
/**
 * @swagger
 * /route:
 *   get:
 *     security:
 *       - bearerAuth: []
 *     parameters:            // ← ADD THIS SECTION
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 *     responses:
 *       ...
 */
```

### Also Update 401 Responses

Update 401 response description:

```javascript
       401:
         description: Unauthorized - Missing or invalid token/fingerprint
```

## 🔧 Quick Update Method

### Option 1: Manual Update (Recommended)
1. Open each route file
2. Find routes with `security: [ - bearerAuth: [] ]`
3. Add fingerprint parameter using the patterns above
4. Update 401 response descriptions
5. Test in Swagger UI

### Option 2: Use Script (Requires Verification)
Run the helper script:
```bash
node scripts/update-all-routes-with-fingerprint.js
```

**Note:** The script may need manual verification and adjustment due to different formatting patterns in route files.

## 📝 Fingerprint Parameter Block

Copy this block to add to routes:

```javascript
      - in: header
        name: x-device-fingerprint
        required: true
        schema:
          type: string
        description: Device fingerprint for security verification (required for all protected routes)
```

## ✅ Testing

After updating routes:
1. Start server: `npm start`
2. Open Swagger UI: `http://localhost:5000/api-docs`
3. Click "Authorize" and add JWT token
4. Click "Try it out" on a protected route
5. Add `x-device-fingerprint` header in the request
6. Verify request works with both token and fingerprint

## 🎯 Priority

High priority routes to update first:
1. Customer routes (most used)
2. Product routes (most used)
3. Invoice routes (most used)
4. Admin routes (admin functionality)

## 📊 Progress

- ✅ Swagger Config: 100% Complete
- ✅ Key Routes: ~10% Complete (example routes)
- ⏳ All Routes: ~10% Complete
- 🎯 Target: 100% Complete

## 📚 References

- See `SWAGGER_FINGERPRINT_UPDATE_GUIDE.md` for detailed instructions
- See `SWAGGER_PROTECTED_ROUTE_TEMPLATE.md` for template examples
- See `helper/common.js` for tokenmiddleware implementation

