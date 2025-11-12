const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Udhar Backend API',
      version: '1.0.0',
      description: `API documentation for Udhar Backend - Store and Admin Management System

**🔐 Authentication Requirements:**
- All protected routes require:
  1. **JWT Token**: Add to Authorization header as \`Bearer <token>\`
  2. **Device Fingerprint**: Add to \`x-device-fingerprint\` header
- Both are mandatory for authentication. Missing either will result in 401 Unauthorized.`,
      contact: {
        name: 'API Support',
        email: 'support@example.com'
      }
    },
    servers: [
        {
          url: 'https://smartudharapi.furfoori.com',
          description: 'Production server'
        },
      {
        url: `http://localhost:${process.env.PORT || 5000}`,
        description: 'Development server'
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter JWT token obtained from login endpoint. **IMPORTANT:** All protected routes also require the `x-device-fingerprint` header.'
        }
      },
      parameters: {
        DeviceFingerprint: {
          in: 'header',
          name: 'x-device-fingerprint',
          required: true,
          schema: {
            type: 'string'
          },
          description: 'Device fingerprint for security verification. Required for all protected routes.'
        }
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: false
            },
            message: {
              type: 'string'
            },
            error: {
              type: 'string'
            }
          }
        },
        Success: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            message: {
              type: 'string'
            },
            data: {
              type: 'object'
            }
          }
        }
      }
    },
    security: [
      {
        bearerAuth: []
      }
    ],
    tags: [
      {
        name: 'Store Auth',
        description: 'Store authentication endpoints'
      },
      // {
      //   name: 'Admin Auth',
      //   description: 'Admin authentication endpoints'
      // },
      {
        name: 'Store Profile',
        description: 'Store profile management endpoints'
      },
      {
        name: 'Customers',
        description: 'Customer management endpoints'
      },
      {
        name: 'Products',
        description: 'Product management endpoints'
      },
      {
        name: 'Invoices',
        description: 'Invoice management endpoints'
      },
      {
        name: 'Staff',
        description: 'Staff management endpoints'
      },
      {
        name: 'Expenses',
        description: 'Expense management endpoints'
      },
      {
        name: 'Settings',
        description: 'Settings management endpoints'
      },
      {
        name: 'Reports',
        description: 'Reports endpoints'
      },
      {
        name: 'Credit Score',
        description: 'Credit score endpoints'
      },
      // {
      //   name: 'Admin Dashboard',
      //   description: 'Admin dashboard endpoints'
      // },
      // {
      //   name: 'Admin Store',
      //   description: 'Admin store management endpoints'
      // },
      // {
      //   name: 'Admin Plans',
      //   description: 'Admin plans management endpoints'
      // },
      // {
      //   name: 'Admin Notifications',
      //   description: 'Admin notifications endpoints'
      // }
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

