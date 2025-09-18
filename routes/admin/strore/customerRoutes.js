var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
  getAllCustomers,
} = require("../../../controller/admin/store/customer-listCTR"); // Make sure this path is correct


// Dashboard 
router.get("/admin/customer-list", common.tokenmiddleware, asyncHandler(getAllCustomers));
router.get("/admin/customer-list/:store_id/:storeProfile_id", common.tokenmiddleware, asyncHandler(getAllCustomers));

module.exports = router;