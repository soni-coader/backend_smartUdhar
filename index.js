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
const storeQuotationRoutes = require('./routes/store/quotation/quotationRoute');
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
const adminAuthRoutes = require('./routes/admin/auth/authRoutes');
const adminDashboard = require('./routes/admin/dashboard/dashboard');
const adminAllStore = require('./routes/admin/store/store');
const adminAllCustomer = require('./routes/admin/store/customerRoutes');
const adminAllProduct = require('./routes/admin/store/productRoutes');
const adminAllStaff = require('./routes/admin/store/staffRoutes');
const adminAllInvoice = require('./routes/admin/store/invoiceRoutes');
const adminAllExpense = require('./routes/admin/store/expenseRoutes');

const adminNotification = require('./routes/admin/notifications/notifications');
const adminNotificationType = require('./routes/admin/notifications/notificationType');
const adminPlanRoutes = require('./routes/admin/plans/planRoutes');
// admin routes end

// const userRoutes   = require('./routes/userRoutes');
// const storeRoutes   = require('./routes/storeRoutes');

// const moment = require('moment-timezone');

// logger setup
const logger = require("./logger");



const app = express();
// Needed for correct client IP when behind proxy/load balancer
app.set("trust proxy", 1);
app.use(cors({
  origin: true, // reflect request origin automatically
  credentials: true
}));

app.use(cookieParser());
app.use(bodyParser.json({ limit: '2mb' }));
app.use(express.json({ limit: '2mb' }));

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    logger.error("Malformed JSON in request body", err);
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

// Load store Routes
app.use(storeRoutes)
app.use(storeProfileRoutes)
app.use(storeCustomerRoutes)
app.use(storeProductRoutes)
app.use(storeInvoiceRoutes)
app.use(storeQuotationRoutes)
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


const rawPort = process.env.PORT;
const PORT = (rawPort != null && rawPort !== "") ? parseInt(rawPort, 10) : NaN;
const validPort = Number.isFinite(PORT) && PORT > 0 && PORT <= 65535 ? PORT : 5000;
if (!Number.isFinite(PORT) || PORT < 1 || PORT > 65535) {
  if (rawPort != null && rawPort !== "") {
    console.error(`Invalid PORT "${rawPort}". Using default 5000.`);
    logger.warn(`Invalid PORT "${rawPort}". Using default 5000.`);
  }
}
if (require.main === module) {
  app.listen(validPort, () => console.log(`Server running on port ${validPort}`));
}
module.exports = app;