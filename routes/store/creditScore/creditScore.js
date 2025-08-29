var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
  createCreditScore,
  updateCreditScore,
  deleteCreditScore,
  findCreditScoreById,
  getAllCreditScores,
  findCreditScoreByName,
  findCreditScoreDetails
} = require("../../../controller/store/creditScore/creditScoreCTR"); // Make sure this path is correct

/* GET Credit Score route test */
router.get("/credit-score", function (req, res, next) {
  res.send("Credit Score route working");
});

// Protected Routes
router.post(
  "/credit-score/create",
  common.tokenmiddleware,
  asyncHandler(createCreditScore)
);

router.get(
  "/credit-score/find-all/:store_id/:storeProfile_id",
  common.tokenmiddleware,
  asyncHandler(getAllCreditScores)
);

router.post(
  "/credit-score/delete/:id",
  common.tokenmiddleware,
  asyncHandler(deleteCreditScore)
);

router.put(
  "/credit-score/update/:id",
  common.tokenmiddleware,
  asyncHandler(updateCreditScore)
);

router.get(
  "/credit-score/findBy-id/:id",
  common.tokenmiddleware,
  asyncHandler(findCreditScoreById)
);

router.get(
  "/credit-score/findBy-name/:store_id/:storeProfile_id",
  common.tokenmiddleware,
  asyncHandler(findCreditScoreByName)
);

router.get(
  "/credit-score/find-details/:store_id/:storeProfile_id",
  common.tokenmiddleware,
  asyncHandler(findCreditScoreDetails)
);

module.exports = router;
