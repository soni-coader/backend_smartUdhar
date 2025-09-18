var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
 getAllProducts,
} = require("../../../controller/admin/store/Product-listCTR"); // Make sure this path is correct


// Dashboard 
router.get("/admin/product-list", common.tokenmiddleware, asyncHandler(getAllProducts));
router.get("/admin/product-list/:store_id/:storeProfile_id", common.tokenmiddleware, asyncHandler(getAllProducts));

module.exports = router;