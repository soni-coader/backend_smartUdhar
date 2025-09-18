var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
  getAllExpenses,
} = require("../../../controller/admin/store/expnese-listCTR"); // Make sure this path is correct


// Dashboard 
router.get("/admin/expense-list/", common.tokenmiddleware, asyncHandler(getAllExpenses));
router.get("/admin/expense-list/:store_id/:storeProfile_id", common.tokenmiddleware, asyncHandler(getAllExpenses));

module.exports = router;