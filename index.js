require('dotenv').config();
const express = require('express');
const cors = require('cors');

const bodyParser = require('body-parser');
var cookieParser = require('cookie-parser');
require('./config/db');
const axios = require("axios");
const path = require("path");
const common = require("./helper/common");

// Swagger documentation
const { swaggerUi, swaggerSpec } = require('./config/swagger');

//cron job
// index.js
require("./helper/cronejob.js");


// store routes
const storeRoutes = require('./routes/store/auth/authRoutes');
const storeProfileRoutes = require('./routes/store/profile/profileRoutes');// business routes
const storeCustomerRoutes = require('./routes/store/customer/customerRoutes');
const storeProductRoutes = require('./routes/store/product/productRoutes');
const storeInvoiceRoutes = require('./routes/store/invoice/invoiceRoute');                         
const storeStaffRoutes = require('./routes/store/staff/staffRoutes');
const storeExpenseRoutes = require('./routes/store/expense/expenseRoutes');
const storeSettingsRoutes = require('./routes/store/settings/settingsRoutes');
const storegeneralSettingsRoutes = require('./routes/store/settings/generalSettingRoutes');
const storeInvoiceTemplateSettingsRoutes = require('./routes/store/settings/invoiceCustomisation');
const storeCreditScoreRoutes = require('./routes/store/creditScore/creditScore');
const storeReportRoutes = require('./routes/store/reports/reports');
// store routesend

// admin routes start
const adminAuthRoutes = require('./routes/admin/auth/authRoutes');
const adminDashboard = require('./routes/admin/dashboard/dashboard');
const adminAllStore = require('./routes/admin/strore/store');
const adminAllCustomer = require('./routes/admin/strore/customerRoutes');
const adminAllProduct = require('./routes/admin/strore/productRoutes');
const adminAllStaff = require('./routes/admin/strore/staffRoutes');
const adminAllInvoice = require('./routes/admin/strore/invoiceRoutes');
const adminAllExpense = require('./routes/admin/strore/expenseRoutes');

const adminNotification = require('./routes/admin/notifications/notifications');
const adminNotificationType = require('./routes/admin/notifications/notificationType');
const adminPlanRoutes = require('./routes/admin/plans/planRoutes');
// admin routes end

// const userRoutes   = require('./routes/userRoutes');
// const storeRoutes   = require('./routes/storeRoutes');

// const moment = require('moment-timezone');

const app = express();
app.use(cors({
  origin: true, // reflect request origin automatically
  credentials: true
}));

app.use(cookieParser());
app.use(bodyParser.json());
app.use(express.json());

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    console.error(err);
    return res.status(400).send({ message: "Malformed JSON in request body" });
  }
  next();
});

// expose assets folder to be accessible from browser
app.use(
  "/assets",
  // common.tokenmiddleware, // Require valid JWT
  express.static(path.join(__dirname, "assets"))
);

app.get("/", (req, res) => res.send("Express on Vercel"));

// Swagger API Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: "Udhar Backend API Documentation",
  customCssUrl: false,
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: true,
    filter: true,
    tryItOutEnabled: true
  }
}));

// Serve swagger.json
app.get('/api-docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// Load store Routes
app.use(storeRoutes)
app.use(storeProfileRoutes)
app.use(storeCustomerRoutes)
app.use(storeProductRoutes)
app.use(storeInvoiceRoutes)
app.use(storeStaffRoutes)
app.use(storeExpenseRoutes)
app.use(storeSettingsRoutes)
app.use(storegeneralSettingsRoutes)
app.use(storeInvoiceTemplateSettingsRoutes)
app.use(storeCreditScoreRoutes)
app.use(storeReportRoutes)

// Load admin Routes
app.use(adminAuthRoutes)
app.use(adminDashboard)
app.use(adminAllStore)
app.use(adminNotification)
app.use(adminPlanRoutes)
app.use(adminAllCustomer)
app.use(adminAllProduct)
app.use(adminAllStaff)
app.use(adminAllInvoice)
app.use(adminAllExpense)
app.use(adminNotificationType)
// app.use(adminStoreRoutes)


const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));