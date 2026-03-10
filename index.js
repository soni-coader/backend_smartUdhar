const path = require('path');
const fs = require('fs');

// From .env read ONLY NODE_ENV (rest of .env is not loaded)
const envPathDefault = path.join(__dirname, '.env');
if (fs.existsSync(envPathDefault)) {
  const envContent = fs.readFileSync(envPathDefault, 'utf8');
  const match = envContent.match(/^\s*NODE_ENV\s*=\s*(.+)/m);
  if (match) {
    const val = match[1].trim().split(/#/)[0].trim().replace(/^["']|["']$/g, '');
    if (val) process.env.NODE_ENV = val;
  }
}

// Load only the segment file by NODE_ENV: test | local | production
const nodeEnv = (process.env.NODE_ENV || '').trim().toLowerCase();
let envSegment = 'local';
if (nodeEnv === 'test') envSegment = 'test';
else if (nodeEnv === 'production') envSegment = 'production';
else if (nodeEnv === 'local') envSegment = 'local';

const envPath = path.join(__dirname, `.env.${envSegment}`);
const envExamplePath = path.join(__dirname, `.env.${envSegment}.example`);
if (fs.existsSync(envPath)) {
  require('dotenv').config({ path: envPath });
} else if (fs.existsSync(envExamplePath)) {
  require('dotenv').config({ path: envExamplePath });
}
const express = require('express');
const cors = require('cors');

const bodyParser = require('body-parser');
var cookieParser = require('cookie-parser');
require('./config/db');
const axios = require("axios");

const common = require("./helper/common");

// Swagger documentation
const { swaggerUi, swaggerSpec } = require('./config/swagger');

//cron job
// index.js
require("./helper/cronejob.js");


// prom client
const client = require('prom-client');
const responseTime = require("response-time");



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
const smartScoreRoute = require('./routes/store/creditScore/smartScore.js')
const operationSmartScoreRoute = require('./routes/store/creditScore/operationSmartScore.js')
const storeReportRoutes = require('./routes/store/reports/reports');
const storeSubscriptionPlanRoutes = require('./routes/store/subscription/planRoutes');
const storeSubscriptionRoutes = require('./routes/store/subscription/subscriptionRoutes');
const razorpayRoutes = require('./routes/razorpay/razorpayRoutes');
// store routesend

// admin routes start
// const adminAuthRoutes = require('./routes/admin/auth/authRoutes');
// const adminDashboard = require('./routes/admin/dashboard/dashboard');
// const adminAllStore = require('./routes/admin/strore/store');
// const adminAllCustomer = require('./routes/admin/strore/customerRoutes');
// const adminAllProduct = require('./routes/admin/strore/productRoutes');
// const adminAllStaff = require('./routes/admin/strore/staffRoutes');
// const adminAllInvoice = require('./routes/admin/strore/invoiceRoutes');
// const adminAllExpense = require('./routes/admin/strore/expenseRoutes');

// const adminNotification = require('./routes/admin/notifications/notifications');
// const adminNotificationType = require('./routes/admin/notifications/notificationType');
// const adminPlanRoutes = require('./routes/admin/plans/planRoutes');
// admin routes end

// const userRoutes   = require('./routes/userRoutes');
// const storeRoutes   = require('./routes/storeRoutes');

// const moment = require('moment-timezone');

// logger setup
const logger = require("./logger");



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

 
// Default metrics (CPU, memory, event loop)
client.collectDefaultMetrics();

// Custom counter example
const requestCounter = new client.Counter({
  name: 'node_request_count_total',
  help: 'Total number of requests handled by the server'
});

// Histogram for request duration
const requestDuration = new client.Histogram({
  name: 'node_request_duration_seconds',
  help: 'HTTP request duration',
  buckets: [0.1, 0.3, 0.5, 1, 2]
});

app.get('/', (req, res) => {
  logger.info("Info level log - Root endpoint accessed");
  const endTimer = requestDuration.startTimer();
  requestCounter.inc();
  res.send('Hello from Node.js running on port 5000!');
  endTimer();
});


// Histogram
const reqResTime = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "Duration of HTTP requests in seconds",
  labelNames: ["method", "route", "status_code"],
  buckets: [0.1, 0.3, 0.5, 1, 2]
});

app.use(
  responseTime((req, res, time) => {
    reqResTime
      .labels({
        method: req.method,
        route: req.route?.path || req.url,
        status_code: res.statusCode,
      })
      .observe(time / 1000); // convert ms → seconds
  })
);

app.get('/metrics', async (req, res) => {
  logger.info("Info level log - /metrics endpoint accessed");
  res.set('Content-Type', client.register.contentType);
  res.end(await client.register.metrics());
});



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
app.use(storeReportRoutes)

//smart score
app.use(storeCreditScoreRoutes)
app.use(smartScoreRoute)
app.use(operationSmartScoreRoute)
app.use(storeSubscriptionPlanRoutes)
app.use(storeSubscriptionRoutes)
app.use("/razorpay", razorpayRoutes)
// Load admin Routes
// app.use(adminAuthRoutes)
// app.use(adminDashboard)
// app.use(adminAllStore)
// app.use(adminNotification)
// app.use(adminPlanRoutes)
// app.use(adminAllCustomer)
// app.use(adminAllProduct)
// app.use(adminAllStaff)
// app.use(adminAllInvoice)
// app.use(adminAllExpense)
// app.use(adminNotificationType)
// app.use(adminStoreRoutes)


const PORT = process.env.PORT;
if (require.main === module) {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}
module.exports = app;