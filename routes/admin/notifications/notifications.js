var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
  sendNotification,
  getNotifications,
  deleteNotification,
} = require("../../../controller/admin/notifications/notificationsCTR");

/* GET notifications API info */
router.get("/", function (req, res, next) {
  res.json({ message: "Admin Notification API" });
});

// Public Routes (if any, e.g., for testing)
router.post("/notification/send", common.tokenmiddleware, asyncHandler(sendNotification));

// Protected Routes
router.get(
  "/notification/list",
  common.tokenmiddleware,
  asyncHandler(getNotifications)
);

router.delete(
  "/notification/delete/:id",
  common.tokenmiddleware,
  asyncHandler(deleteNotification)
);

module.exports = router;
