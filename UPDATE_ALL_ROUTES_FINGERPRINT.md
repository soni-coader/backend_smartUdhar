# Update All Routes with Device Fingerprint - Quick Reference

## ✅ Completed Updates

### Swagger Configuration
- ✅ `config/swagger.js` - Added fingerprint parameter definition and updated descriptions

### Routes Updated
- ✅ `routes/store/auth/authRoutes.js` - All protected routes (profile, profileBy-number, logout, update-store)
- ✅ `routes/store/profile/profileRoutes.js` - All protected routes
- ✅ `routes/store/customer/customerRoutes.js` - All 8 protected routes

## 📋 Remaining Routes to Update

### Store Routes
- ⏳ `routes/store/product/productRoutes.js` - 10 routes
- ⏳ `routes/store/invoice/invoiceRoute.js` - 13 routes
- ⏳ `routes/store/staff/staffRoutes.js` - 7 routes
- ⏳ `routes/store/expense/expenseRoutes.js` - 9 routes
- ⏳ `routes/store/settings/settingsRoutes.js` - 5 routes
- ⏳ `routes/store/settings/generalSettingRoutes.js` - 5 routes
- ⏳ `routes/store/settings/invoiceCustomisation.js` - 5 routes
- ⏳ `routes/store/creditScore/creditScore.js` - 7 routes
- ⏳ `routes/store/reports/reports.js` - 1 route

### Admin Routes
- ⏳ `routes/admin/auth/authRoutes.js` - 3 protected routes
- ⏳ `routes/admin/dashboard/dashboard.js` - 1 route
- ⏳ `routes/admin/strore/store.js` - 1 route
- ⏳ `routes/admin/strore/customerRoutes.js` - 2 routes
- ⏳ `routes/admin/strore/productRoutes.js` - 2 routes
- ⏳ `routes/admin/strore/staffRoutes.js` - 1 route
- ⏳ `routes/admin/strore/invoiceRoutes.js` - 2 routes
- ⏳ `routes/admin/strore/expenseRoutes.js` - 2 routes
- ⏳ `routes/admin/plans/planRoutes.js` - 5 routes
- ⏳ `routes/admin/notifications/notifications.js` - 3 routes
- ⏳ `routes/admin/notifications/notificationType.js` - 4 routes

## 🔧 Quick Update Pattern

### For Routes WITH Parameters:
```javascript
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
```

### For Routes WITHOUT Parameters:
```javascript
 *     security:
 *       - bearerAuth: []
 *     parameters:            // ← ADD THIS SECTION
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification (required for all protected routes)
 *     requestBody:           // or responses:
```

### Update 401 Response:
```javascript
       401:
         description: Unauthorized - Missing or invalid token/fingerprint
```

## 📝 Copy-Paste Block

Use this block for all protected routes:

```javascript
      - in: header
        name: x-device-fingerprint
        required: true
        schema:
          type: string
        description: Device fingerprint for security verification (required for all protected routes)
```

