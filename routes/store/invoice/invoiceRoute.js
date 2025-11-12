var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
  createInvoice,
  updateInvoice,
  deleteInvoice,
  findInvoiceById,
  getAllInvoices,
  getAllInvoicesOfCustomer,
  paidMilestones,
  filterInvoices,
  findSequenceValue,
  exportInvoicesPDF,
  dashboardExport,
  updateLowStockAlert,
  paymentHistory,
  AllTransaction,
} = require("../../../controller/store/invoice/storeInvoiceCTR"); // Make sure this path is correct
 

// Base route
router.get("/", (req, res) => {
  res.send("Invoice routes working!");
});

// Protected Invoice Routes
router.post("/store-invoice/create", common.tokenmiddleware, asyncHandler(createInvoice));
router.get("/store-invoice/find-all/:store_id/:storeProfile_id", common.tokenmiddleware, asyncHandler(getAllInvoices));

router.post("/store-invoice/delete/:id", common.tokenmiddleware, asyncHandler(deleteInvoice));
router.put("/store-invoice/update/:id", common.tokenmiddleware, asyncHandler(updateInvoice));
router.get("/store-invoice/findBy-id/:id", common.tokenmiddleware, asyncHandler(findInvoiceById));


// Customer-specific routes
router.get("/store-customer-invoice/find-all/:customer_id/:store_id/:storeProfile_id", common.tokenmiddleware, asyncHandler(getAllInvoicesOfCustomer));
router.put("/store-customer-invoice/paid-milestone/:id", common.tokenmiddleware, asyncHandler(paidMilestones));
// get sequence value
router.get("/store-invoice/sequence-value/:storeProfile_id", common.tokenmiddleware, asyncHandler(findSequenceValue));

// Filter invoices based on due date and status  
router.get("/store-invoice/filter", common.tokenmiddleware, asyncHandler(filterInvoices));
router.get("/store-invoice/export-filter-data", common.tokenmiddleware, asyncHandler(exportInvoicesPDF));

//updateLowStockAlert
router.post("/store-invoice/update-low-stock-alert", common.tokenmiddleware, asyncHandler(updateLowStockAlert));

//payment History consistency
router.get("/store-invoice/payment-history/:id", common.tokenmiddleware, asyncHandler(paymentHistory));

// Dashboard 
router.get("/store-invoice/dashboard-export/:store_id/:storeProfile_id", common.tokenmiddleware, asyncHandler(dashboardExport));

// payment history : creditscore folder

router.get("/store-invoice/all-transaction/:store_id/:storeProfile_id", common.tokenmiddleware, asyncHandler(AllTransaction));

module.exports = router;