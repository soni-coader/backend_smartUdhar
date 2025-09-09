var express  = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
  fetchReports,
} = require("../../../controller/store/reports/reportsCTR");


router.get("/store-reports/:store_id/:storeProfile_id",common.tokenmiddleware,asyncHandler(fetchReports));


module.exports = router;