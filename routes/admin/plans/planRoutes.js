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
} = require("../../../controller/admin/plans/plansCTR");

/* GET plans API info */
router.get("/", function (req, res, next) {
  res.json({ message: "Admin Plans API" });
});

// Create Plan (Admin Only)
router.post(
  "/plan/create",
  common.tokenmiddleware,
  asyncHandler(createPlan)
);

// Get All Plans (Public / Admin)
router.get(
  "/plan/list",
  common.tokenmiddleware,
  asyncHandler(getPlans)
);

// Get Single Plan
router.get(
  "/plan/:id",
  common.tokenmiddleware,
  asyncHandler(getSinglePlan)
);

// Update Plan
router.put(
  "/plan/update/:id",
  common.tokenmiddleware,
  asyncHandler(updatePlan)
);

// Delete Plan
router.delete(
  "/plan/delete/:id",
  common.tokenmiddleware,
  asyncHandler(deletePlan)
);

module.exports = router;
