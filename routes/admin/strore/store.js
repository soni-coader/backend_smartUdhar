var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
  StoreList,
} = require("../../../controller/admin/store/storeCTR"); // Make sure this path is correct


// Dashboard 
router.get("/admin/store-list/", common.tokenmiddleware, asyncHandler(StoreList));

module.exports = router;