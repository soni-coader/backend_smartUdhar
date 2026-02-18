var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const { fetchSnapshot } = require("../../../controller/store/creditScore/OperationSmartScore");

router.get("/snapshot/:store_id/:storeProfile_id/:customer_id", asyncHandler(fetchSnapshot));
router.get("/snapshot/:store_id/:storeProfile_id/:customer_id/:startDate/:endDate", asyncHandler(fetchSnapshot));

module.exports = router;