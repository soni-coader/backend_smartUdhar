var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");
const {calculateRawSmartScore} = require("../../../controller/store/creditScore/smarScoreCTR");


router.get("/smart-score/:customer_id/:store_id/:storeProfile_id" ,asyncHandler(calculateRawSmartScore));

module.exports = router;