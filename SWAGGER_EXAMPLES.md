# Swagger Documentation Examples - Quick Reference

This file contains ready-to-use Swagger annotation examples for your project.

---

## 1. Store Auth Routes Examples

### Store Registration
```javascript
/**
 * @swagger
 * /store-auth/register:
 *   post:
 *     summary: Register a new store
 *     tags: [Store Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - storeName
 *               - mobileNumber
 *             properties:
 *               storeName:
 *                 type: string
 *                 example: "My Store"
 *               mobileNumber:
 *                 type: string
 *                 example: "1234567890"
 *               email:
 *                 type: string
 *                 format: email
 *     responses:
 *       200:
 *         description: Store registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Store registered successfully"
 *       400:
 *         description: Bad request - Invalid input
 *       409:
 *         description: Store already exists
 */
router.post("/store-auth/register", asyncHandler(storeRegistration));
```

### OTP Verification
```javascript
/**
 * @swagger
 * /store-auth/verification:
 *   post:
 *     summary: Verify mobile OTP
 *     tags: [Store Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - mobileNumber
 *               - otp
 *             properties:
 *               mobileNumber:
 *                 type: string
 *                 example: "1234567890"
 *               otp:
 *                 type: string
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: OTP verified successfully
 *       400:
 *         description: Invalid OTP
 *       404:
 *         description: OTP not found or expired
 */
router.post("/store-auth/verification", asyncHandler(storeVerificationByMobileOTP));
```

### Login with OTP
```javascript
/**
 * @swagger
 * /store-auth/login-otp:
 *   post:
 *     summary: Request login OTP
 *     tags: [Store Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - mobileNumber
 *             properties:
 *               mobileNumber:
 *                 type: string
 *                 example: "1234567890"
 *     responses:
 *       200:
 *         description: OTP sent successfully
 *       404:
 *         description: Store not found
 */
router.post('/store-auth/login-otp', asyncHandler(storeLoginOTP))
```

### Login Verification
```javascript
/**
 * @swagger
 * /store-auth/login-verify:
 *   post:
 *     summary: Verify login OTP and get tokens
 *     tags: [Store Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - mobileNumber
 *               - otp
 *             properties:
 *               mobileNumber:
 *                 type: string
 *                 example: "1234567890"
 *               otp:
 *                 type: string
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 accessToken:
 *                   type: string
 *                 refreshToken:
 *                   type: string
 *       401:
 *         description: Invalid credentials
 */
router.post('/store-auth/login-verify', asyncHandler(storeLoginVerified))
```

### Get Store Profile (Protected)
```javascript
/**
 * @swagger
 * /store-auth/profile:
 *   get:
 *     summary: Get store profile
 *     description: Retrieve the authenticated store's profile information
 *     tags: [Store Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Store profile retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     _id:
 *                       type: string
 *                     storeName:
 *                       type: string
 *                     mobileNumber:
 *                       type: string
 *                     email:
 *                       type: string
 *       401:
 *         description: Unauthorized - Invalid or missing token
 */
router.get("/store-auth/profile", common.tokenmiddleware, asyncHandler(storeProfile));
```

### Update Store (Protected with Path Parameter)
```javascript
/**
 * @swagger
 * /store-auth/update-store/{id}:
 *   put:
 *     summary: Update store information
 *     tags: [Store Auth]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Store ID
 *         example: "507f1f77bcf86cd799439011"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               storeName:
 *                 type: string
 *                 example: "Updated Store Name"
 *               email:
 *                 type: string
 *                 format: email
 *               address:
 *                 type: string
 *     responses:
 *       200:
 *         description: Store updated successfully
 *       404:
 *         description: Store not found
 *       401:
 *         description: Unauthorized
 */
router.put("/store-auth/update-store/:id", common.tokenmiddleware, asyncHandler(updateStore));
```

### Refresh Token
```javascript
/**
 * @swagger
 * /store-auth/refresh-token/{refreshToken}:
 *   post:
 *     summary: Refresh access token
 *     tags: [Store Auth]
 *     parameters:
 *       - in: path
 *         name: refreshToken
 *         required: true
 *         schema:
 *           type: string
 *         description: Refresh token
 *     responses:
 *       200:
 *         description: New access token generated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 accessToken:
 *                   type: string
 *       401:
 *         description: Invalid or expired refresh token
 */
router.post('/store-auth/refresh-token/:refreshToken', asyncHandler(refreshAccessToken))
```

### Logout
```javascript
/**
 * @swagger
 * /store-auth/logout:
 *   post:
 *     summary: Logout store
 *     tags: [Store Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logged out successfully
 *       401:
 *         description: Unauthorized
 */
router.post("/store-auth/logout", common.tokenmiddleware, asyncHandler(storeLogout));
```

---

## 2. Admin Auth Routes Examples

### Admin Login OTP
```javascript
/**
 * @swagger
 * /admin-auth/login-otp:
 *   post:
 *     summary: Request admin login OTP
 *     tags: [Admin Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - mobileNumber
 *             properties:
 *               mobileNumber:
 *                 type: string
 *                 example: "1234567890"
 *     responses:
 *       200:
 *         description: OTP sent successfully
 *       404:
 *         description: Admin not found
 */
router.post("/admin-auth/login-otp", asyncHandler(adminLoginOTP));
```

### Admin Login Verification
```javascript
/**
 * @swagger
 * /admin-auth/login-verify:
 *   post:
 *     summary: Verify admin login OTP
 *     tags: [Admin Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - mobileNumber
 *               - otp
 *             properties:
 *               mobileNumber:
 *                 type: string
 *                 example: "1234567890"
 *               otp:
 *                 type: string
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: Login successful
 *       401:
 *         description: Invalid credentials
 */
router.post("/admin-auth/login-verify", asyncHandler(adminLoginVerified));
```

### Admin Profile with File Upload
```javascript
/**
 * @swagger
 * /admin-auth/update-profile:
 *   put:
 *     summary: Update admin profile with image
 *     tags: [Admin Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               img_url:
 *                 type: string
 *                 format: binary
 *                 description: Profile image file
 *               name:
 *                 type: string
 *                 example: "Admin Name"
 *               email:
 *                 type: string
 *                 format: email
 *     responses:
 *       200:
 *         description: Profile updated successfully
 *       401:
 *         description: Unauthorized
 *       400:
 *         description: Bad request
 */
router.put(
  "/admin-auth/update-profile",
  common.tokenmiddleware,
  uploadAdmin.single("img_url"),
  asyncHandler(adminUpdateProfile)
);
```

---

## 3. Customer Routes Examples

### Get All Customers
```javascript
/**
 * @swagger
 * /customers:
 *   get:
 *     summary: Get all customers
 *     tags: [Customers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of items per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term
 *     responses:
 *       200:
 *         description: List of customers
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                 pagination:
 *                   type: object
 */
```

### Create Customer
```javascript
/**
 * @swagger
 * /customers:
 *   post:
 *     summary: Create a new customer
 *     tags: [Customers]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - mobileNumber
 *             properties:
 *               name:
 *                 type: string
 *                 example: "John Doe"
 *               mobileNumber:
 *                 type: string
 *                 example: "1234567890"
 *               email:
 *                 type: string
 *                 format: email
 *               address:
 *                 type: string
 *     responses:
 *       201:
 *         description: Customer created successfully
 *       400:
 *         description: Bad request
 */
```

### Update Customer
```javascript
/**
 * @swagger
 * /customers/{id}:
 *   put:
 *     summary: Update customer information
 *     tags: [Customers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Customer ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               mobileNumber:
 *                 type: string
 *               email:
 *                 type: string
 *     responses:
 *       200:
 *         description: Customer updated successfully
 *       404:
 *         description: Customer not found
 */
```

### Delete Customer
```javascript
/**
 * @swagger
 * /customers/{id}:
 *   delete:
 *     summary: Delete a customer
 *     tags: [Customers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Customer ID
 *     responses:
 *       200:
 *         description: Customer deleted successfully
 *       404:
 *         description: Customer not found
 */
```

---

## 4. Product Routes Examples

### Get All Products
```javascript
/**
 * @swagger
 * /products:
 *   get:
 *     summary: Get all products
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of products
 */
```

### Create Product
```javascript
/**
 * @swagger
 * /products:
 *   post:
 *     summary: Create a new product
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - price
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Product Name"
 *               price:
 *                 type: number
 *                 format: float
 *                 example: 99.99
 *               description:
 *                 type: string
 *               stock:
 *                 type: integer
 *                 example: 100
 *     responses:
 *       201:
 *         description: Product created successfully
 */
```

---

## 5. Invoice Routes Examples

### Create Invoice
```javascript
/**
 * @swagger
 * /invoices:
 *   post:
 *     summary: Create a new invoice
 *     tags: [Invoices]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - customerId
 *               - items
 *             properties:
 *               customerId:
 *                 type: string
 *                 example: "507f1f77bcf86cd799439011"
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     productId:
 *                       type: string
 *                     quantity:
 *                       type: integer
 *                     price:
 *                       type: number
 *     responses:
 *       201:
 *         description: Invoice created successfully
 */
```

---

## 6. Common Response Schemas

### Success Response
```javascript
/**
 * responses:
 *   200:
 *     description: Success
 *     content:
 *       application/json:
 *         schema:
 *           type: object
 *           properties:
 *             success:
 *               type: boolean
 *               example: true
 *             message:
 *               type: string
 *             data:
 *               type: object
 */
```

### Error Response
```javascript
/**
 * responses:
 *   400:
 *     description: Bad request
 *     content:
 *       application/json:
 *         schema:
 *           type: object
 *           properties:
 *             success:
 *               type: boolean
 *               example: false
 *             message:
 *               type: string
 *             error:
 *               type: string
 */
```

### Unauthorized Response
```javascript
/**
 * responses:
 *   401:
 *     description: Unauthorized
 *     content:
 *       application/json:
 *         schema:
 *           type: object
 *           properties:
 *             success:
 *               type: boolean
 *               example: false
 *             message:
 *               type: string
 *               example: "Unauthorized access"
 */
```

### Not Found Response
```javascript
/**
 * responses:
 *   404:
 *     description: Not found
 *     content:
 *       application/json:
 *         schema:
 *           type: object
 *           properties:
 *             success:
 *               type: boolean
 *               example: false
 *             message:
 *               type: string
 *               example: "Resource not found"
 */
```

---

## 7. File Upload Example

```javascript
/**
 * @swagger
 * /upload:
 *   post:
 *     summary: Upload a file
 *     tags: [Upload]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *               description:
 *                 type: string
 *     responses:
 *       200:
 *         description: File uploaded successfully
 */
```

---

## 8. Query Parameters Example

```javascript
/**
 * @swagger
 * /search:
 *   get:
 *     summary: Search with filters
 *     tags: [Search]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: q
 *         schema:
 *           type: string
 *         description: Search query
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Items per page
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [name, date, price]
 *         description: Sort by field
 *       - in: query
 *         name: order
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: asc
 *         description: Sort order
 *     responses:
 *       200:
 *         description: Search results
 */
```

---

## Tips for Using These Examples

1. **Copy and Customize**: Copy the example that matches your route and customize it
2. **Update Tags**: Make sure tags match your route grouping
3. **Add Security**: Add `security: [bearerAuth: []]` for protected routes
4. **Document All Responses**: Include all possible response codes (200, 400, 401, 404, 500)
5. **Use Examples**: Add example values to help users understand the API
6. **Keep It Updated**: Update documentation when you change your API

---

## Quick Checklist

- [ ] Install swagger-jsdoc and swagger-ui-express
- [ ] Create config/swagger.js
- [ ] Update index.js with Swagger routes
- [ ] Document all routes with Swagger annotations
- [ ] Test Swagger UI at /api-docs
- [ ] Verify authentication works in Swagger UI
- [ ] Test all endpoints from Swagger UI

---

Happy documenting! 🚀

