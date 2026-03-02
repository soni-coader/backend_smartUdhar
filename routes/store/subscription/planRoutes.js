var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
  createPlan,
  getPlans,
  getSinglePlan,
  updatePlan,
  deletePlan,
} = require("../../../controller/store/subscription/planCTR");

router.get("/", function (req, res) {
  res.json({ message: "Store Subscription Plan API" });
});

router.post(
  "/subscription/plan/create",
  // common.tokenmiddleware,
  asyncHandler(createPlan)
);

router.get(
  "/subscription/plan/list",
  //common.tokenmiddleware,
  asyncHandler(getPlans)
);

router.get(
  "/subscription/plan/:id",
  //common.tokenmiddleware,
  asyncHandler(getSinglePlan)
);

router.put(
  "/subscription/plan/update/:id",
  //common.tokenmiddleware,
  asyncHandler(updatePlan)
);

router.delete(
  "/subscription/plan/delete/:id",
  //common.tokenmiddleware,
  asyncHandler(deletePlan)
);

module.exports = router;
