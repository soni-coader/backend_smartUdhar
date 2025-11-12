# Swagger/OpenAPI Documentation Setup Guide

This guide will help you set up Swagger documentation for your Express.js backend project.

## Prerequisites
- Node.js and npm installed
- Express.js project (already set up)

---

## Step 1: Install Required Dependencies

Install the necessary Swagger packages:

```bash
npm install swagger-jsdoc swagger-ui-express
```

**Package Explanations:**
- `swagger-jsdoc`: Reads JSDoc comments in your code and generates OpenAPI/Swagger specification
- `swagger-ui-express`: Serves interactive Swagger UI documentation

---

## Step 2: Create Swagger Configuration File

Create a new file: `config/swagger.js`

```javascript
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Udhar Backend API',
      version: '1.0.0',
      description: 'API documentation for Udhar Backend',
      contact: {
        name: 'API Support',
        email: 'support@example.com'
      }
    },
    servers: [
      {
        url: 'http://localhost:5000',
        description: 'Development server'
      },
      {
        url: 'https://your-production-url.com',
        description: 'Production server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter JWT token'
        }
      }
    },
    security: [
      {
        bearerAuth: []
      }
    ]
  },
  apis: [
    './routes/**/*.js',
    './controller/**/*.js',
    './index.js'
  ]
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = {
  swaggerUi,
  swaggerSpec
};
```

---

## Step 3: Initialize Swagger in Main App File

Update `index.js` to include Swagger:

```javascript
// Add after other require statements
const { swaggerUi, swaggerSpec } = require('./config/swagger');

// Add Swagger UI endpoint (add this before your routes)
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Optional: Serve swagger.json
app.get('/api-docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});
```

---

## Step 4: Document Your Routes

### Example 1: Document a POST Route (Store Registration)

Update `routes/store/auth/authRoutes.js`:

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
 *                 message:
 *                   type: string
 *       400:
 *         description: Bad request
 */
router.post("/store-auth/register", asyncHandler(storeRegistration));
```

### Example 2: Document a Protected GET Route

```javascript
/**
 * @swagger
 * /store-auth/profile:
 *   get:
 *     summary: Get store profile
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
 *       401:
 *         description: Unauthorized
 */
router.get("/store-auth/profile", common.tokenmiddleware, asyncHandler(storeProfile));
```

### Example 3: Document a Route with Path Parameters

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
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               storeName:
 *                 type: string
 *     responses:
 *       200:
 *         description: Store updated successfully
 *       404:
 *         description: Store not found
 */
router.put("/store-auth/update-store/:id", common.tokenmiddleware, asyncHandler(updateStore));
```

### Example 4: Document File Upload Route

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
 *               name:
 *                 type: string
 *     responses:
 *       200:
 *         description: Profile updated successfully
 */
router.put(
  "/admin-auth/update-profile",
  common.tokenmiddleware,
  uploadAdmin.single("img_url"),
  asyncHandler(adminUpdateProfile)
);
```

---

## Step 5: Create Reusable Schema Definitions (Optional but Recommended)

Create `config/swaggerSchemas.js`:

```javascript
/**
 * @swagger
 * components:
 *   schemas:
 *     Store:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *         storeName:
 *           type: string
 *         mobileNumber:
 *           type: string
 *         email:
 *           type: string
 *         createdAt:
 *           type: string
 *           format: date-time
 *     
 *     Customer:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *         name:
 *           type: string
 *         mobileNumber:
 *           type: string
 *         address:
 *           type: string
 *     
 *     Error:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: false
 *         message:
 *           type: string
 *         error:
 *           type: string
 */
```

Then reference schemas in your routes:

```javascript
/**
 * @swagger
 * /store-auth/profile:
 *   get:
 *     summary: Get store profile
 *     tags: [Store Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Store profile retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Store'
 */
```

---

## Step 6: Organize Routes with Tags

Use tags to group related endpoints:

```javascript
/**
 * @swagger
 * tags:
 *   - name: Store Auth
 *     description: Store authentication endpoints
 *   - name: Admin Auth
 *     description: Admin authentication endpoints
 *   - name: Customers
 *     description: Customer management endpoints
 *   - name: Products
 *     description: Product management endpoints
 *   - name: Invoices
 *     description: Invoice management endpoints
 */
```

---

## Step 7: Document Authentication

Update your Swagger config to include authentication:

```javascript
components: {
  securitySchemes: {
    bearerAuth: {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      description: 'Enter JWT token obtained from login endpoint'
    }
  }
}
```

For protected routes, add:

```javascript
/**
 * @swagger
 * /protected-route:
 *   get:
 *     security:
 *       - bearerAuth: []
 *     ...
 */
```

---

## Step 8: Access Swagger UI

1. Start your server: `npm start` or `npm run dev`
2. Open your browser and navigate to: `http://localhost:5000/api-docs`
3. You should see the Swagger UI interface

---

## Step 9: Test Your API from Swagger UI

1. Click on any endpoint in Swagger UI
2. Click "Try it out"
3. Fill in the required parameters
4. For protected routes, click the "Authorize" button at the top and enter your JWT token
5. Click "Execute" to test the endpoint

---

## Best Practices

1. **Document All Endpoints**: Add Swagger comments to all your routes
2. **Use Tags**: Group related endpoints using tags
3. **Define Schemas**: Create reusable schema definitions for common data structures
4. **Include Examples**: Add example values to help users understand the API
5. **Document Errors**: Document all possible error responses (400, 401, 404, 500, etc.)
6. **Keep It Updated**: Update documentation when you change your API

---

## Common Swagger Annotations

### Basic Route Documentation
```javascript
/**
 * @swagger
 * /endpoint:
 *   method:
 *     summary: Brief description
 *     description: Detailed description
 *     tags: [Tag Name]
 */
```

### Request Body
```javascript
/**
 * requestBody:
 *   required: true
 *   content:
 *     application/json:
 *       schema:
 *         type: object
 *         properties:
 *           fieldName:
 *             type: string
 */
```

### Query Parameters
```javascript
/**
 * parameters:
 *   - in: query
 *     name: page
 *     schema:
 *       type: integer
 *     description: Page number
 */
```

### Path Parameters
```javascript
/**
 * parameters:
 *   - in: path
 *     name: id
 *     required: true
 *     schema:
 *       type: string
 */
```

### Responses
```javascript
/**
 * responses:
 *   200:
 *     description: Success
 *     content:
 *       application/json:
 *         schema:
 *           type: object
 *   400:
 *     description: Bad request
 */
```

---

## Troubleshooting

1. **Swagger UI not loading**: Check that the `/api-docs` route is defined before your other routes
2. **Missing documentation**: Ensure your route files are included in the `apis` array in swagger config
3. **Authentication not working**: Verify that the security scheme is properly configured and routes have `security: [bearerAuth: []]`
4. **Schemas not appearing**: Make sure schema definitions are in files included in the `apis` array

---

## Additional Resources

- [Swagger JSDoc Documentation](https://github.com/Surnet/swagger-jsdoc)
- [Swagger UI Express Documentation](https://github.com/scottie1984/swagger-ui-express)
- [OpenAPI Specification](https://swagger.io/specification/)

---

## Next Steps

1. Install the dependencies (Step 1)
2. Create the Swagger config file (Step 2)
3. Update `index.js` (Step 3)
4. Start documenting your routes one by one (Step 4)
5. Test in Swagger UI (Step 8)

Good luck with your API documentation! 🚀

