var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const { fetchSnapshot, fetchShopSnapshot } = require("../../../controller/store/creditScore/OperationSmartScore");

// Customer smart score: optional ?date= or /:date — us date ko include karke last 6 months
router.get("/customer-score/snapshot/:store_id/:storeProfile_id/:customer_id",common.tokenmiddleware, asyncHandler(fetchSnapshot));
router.get("/customer-score/snapshot/:store_id/:storeProfile_id/:customer_id/:date",common.tokenmiddleware, asyncHandler(fetchSnapshot));

// Shop score: optional ?date= or /:date — us date ko include karke last 6 months
router.get("/shop-score/snapshot/:store_id/:storeProfile_id",common.tokenmiddleware, asyncHandler(fetchShopSnapshot));
router.get("/shop-score/snapshot/:store_id/:storeProfile_id/:date",common.tokenmiddleware, asyncHandler(fetchShopSnapshot));

module.exports = router;