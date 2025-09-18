var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
  getAllInvoices,
} = require("../../../controller/admin/store/invoice-listCTR"); // Make sure this path is correct


// Dashboard 
router.get("/admin/invoice-list", common.tokenmiddleware, asyncHandler(getAllInvoices));
router.get("/admin/invoice-list/:store_id/:storeProfile_id", common.tokenmiddleware, asyncHandler(getAllInvoices));

module.exports = router;