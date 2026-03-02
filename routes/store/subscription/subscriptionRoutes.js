var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
  createSubscription,
  getSubscriptions,
  getSingleSubscription,
  updateSubscription,
  deleteSubscription,
} = require("../../../controller/store/subscription/subscriptionCTR");

router.get("/", function (req, res) {
  res.json({ message: "Store Subscription API" });
});

router.post(
  "/subscription/create",
  common.tokenmiddleware,
  asyncHandler(createSubscription)
);

router.get(
  "/subscription/list",
  common.tokenmiddleware,
  asyncHandler(getSubscriptions)
);

router.get(
  "/subscription/:id",
  common.tokenmiddleware,
  asyncHandler(getSingleSubscription)
);

router.put(
  "/subscription/update/:id",
  common.tokenmiddleware,
  asyncHandler(updateSubscription)
);

router.delete(
  "/subscription/delete/:id",
  common.tokenmiddleware,
  asyncHandler(deleteSubscription)
);

module.exports = router;
