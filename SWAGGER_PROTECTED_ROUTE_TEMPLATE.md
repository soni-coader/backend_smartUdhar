# Swagger Protected Route Template

## Required Headers for Protected Routes

All protected routes (routes that use `common.tokenmiddleware`) require **TWO headers**:

1. **Authorization**: `Bearer <JWT_TOKEN>`
2. **x-device-fingerprint**: `<DEVICE_FINGERPRINT>`

## Template for Protected Routes

Use this template when documenting protected routes in Swagger:

```javascript
/**
 * @swagger
 * /your-protected-route:
 *   post:
 *     summary: Your route description
 *     tags: [Your Tag]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/DeviceFingerprint'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Success
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 */
router.post("/your-protected-route", common.tokenmiddleware, asyncHandler(yourHandler));
```

## Alternative: Inline Parameter Definition

If you prefer inline definition instead of reference:

```javascript
/**
 * @swagger
 * /your-protected-route:
 *   post:
 *     summary: Your route description
 *     tags: [Your Tag]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: x-device-fingerprint
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint for security verification
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Success
 *       401:
 *         description: Unauthorized - Missing or invalid token/fingerprint
 */
router.post("/your-protected-route", common.tokenmiddleware, asyncHandler(yourHandler));
```

## Notes

- The `security: [bearerAuth: []]` enables the JWT token input in Swagger UI
- The `x-device-fingerprint` header must be added as a parameter
- Both are mandatory - missing either will result in 401 Unauthorized
- The device fingerprint is verified against the stored fingerprint in the database

## Quick Update Script

To add the device fingerprint parameter to all protected routes, you can use this pattern:

1. Find all routes with `common.tokenmiddleware`
2. Add the parameter definition to their Swagger documentation
3. Use the template above

