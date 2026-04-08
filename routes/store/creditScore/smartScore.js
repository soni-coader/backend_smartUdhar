var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");
const {
  calculateRawSmartScore,
  calculateAllCustomersSmartScore
} = require("../../../controller/store/creditScore/smarScoreCTR");

// Single customer smart score
router.get("/smart-score/:store_id/:storeProfile_id/:customer_id", common.tokenmiddleware, asyncHandler(calculateRawSmartScore));
           
// Calculate smart score for ALL customers (manual trigger for testing)
router.post("/smart-score/calculate-all", common.tokenmiddleware,asyncHandler(async (req, res) => {
  const result = await calculateAllCustomersSmartScore();
  return res.status(200).json({
    message: "Smart Score calculation completed",
    ...result
  });
}));

module.exports = router;