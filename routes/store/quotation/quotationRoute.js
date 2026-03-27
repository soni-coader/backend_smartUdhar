var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
  createQuotation,
  updateQuotation,
  deleteQuotation,
  findQuotationById,
  getAllQuotations,
  findQuotationSequenceValue,
} = require("../../../controller/store/quotation/storeQuotationCTR");

router.get("/", (req, res) => {
  res.send("Quotation routes working!");
});

router.post("/store-quotation/create", common.tokenmiddleware, asyncHandler(createQuotation));

router.get(
  "/store-quotation/find-all/:store_id/:storeProfile_id",
  common.tokenmiddleware,
  asyncHandler(getAllQuotations)
);

router.get(
  "/store-quotation/sequence-value/:storeProfile_id",
  common.tokenmiddleware,
  asyncHandler(findQuotationSequenceValue)
);

router.get(
  "/store-quotation/findBy-id/:id",
  common.tokenmiddleware,
  asyncHandler(findQuotationById)
);

router.put(
  "/store-quotation/update/:id",
  common.tokenmiddleware,
  asyncHandler(updateQuotation)
);

router.post(
  "/store-quotation/delete/:id",
  common.tokenmiddleware,
  asyncHandler(deleteQuotation)
);

module.exports = router;
