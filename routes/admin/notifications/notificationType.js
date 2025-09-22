const express = require("express");
const router = express.Router();

const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");
const {
    addType,
    getTypes,
    deleteType,
    updateType
} = require("../../../controller/admin/notifications/notificationTypeController");

// Add a new type (with optional children)
router.post("/notification-type/add", common.tokenmiddleware, asyncHandler(addType));

// Get all types or by parent name (?name=System)
router.get("/notification-type/list", common.tokenmiddleware, asyncHandler(getTypes));

// Delete a type by ID
router.delete("/notification-type/delete/:id", common.tokenmiddleware, asyncHandler(deleteType));
router.put("/notification-type/update/:id", common.tokenmiddleware, asyncHandler(updateType));

module.exports = router;
