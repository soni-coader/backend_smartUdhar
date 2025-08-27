var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
  dashboardExport,
} = require("../../../controller/admin/dashboard/dashboardCTR"); // Make sure this path is correct


// Dashboard 
router.get("/admin/dashboard-export/", common.tokenmiddleware, asyncHandler(dashboardExport));

module.exports = router;