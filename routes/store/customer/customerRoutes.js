var express = require("express");
var router = express.Router();
const path = require("path");
const multer = require("multer");

const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

// middleware
const customerExcelParser = require("../../../middleware/customerExcelParser");
const uploadCustomerImage = require("../../../middleware/customer/uploadImage");
const uploadAndReplaceImage = require("../../../middleware/customer/uploadAndReplaceImage");

const {
  createCustomer,
  updateCustomer,
  deleteCustomer,
  findCustomerById,
  getAllCustomers,
  uploadExcelData,
  exportCustomersToExcel,
  searchCustomer
} = require("../../../controller/store/customer/storeCustomerCTR");

/* GET users listing. */
router.get("/", function (req, res, next) { });

// // Protected Routes
router.post("/store-customer/create", common.tokenmiddleware, uploadCustomerImage.single("image"), asyncHandler(createCustomer));

router.get("/store-customer/find-all/:store_id/:storeProfile_id", common.tokenmiddleware, asyncHandler(getAllCustomers));

router.post("/store-customer/delete/:id", common.tokenmiddleware, asyncHandler(deleteCustomer));

router.put("/store-customer/update", common.tokenmiddleware, uploadAndReplaceImage, asyncHandler(updateCustomer));

router.get("/store-customer/findBy-id/:id", common.tokenmiddleware, asyncHandler(findCustomerById));

router.get("/store-customer/search/:store_id/:storeProfile_id", common.tokenmiddleware, asyncHandler(searchCustomer));

// Excel upload route
const upload = multer({
  dest: path.join(__dirname, "../../../assets/uploadCustomerExcel")
});

router.post("/store-customer/upload-excel", common.tokenmiddleware, upload.single("excelFile"), customerExcelParser, uploadExcelData);

router.get("/store-customer/export-excel/:store_id/:storeProfile_id", common.tokenmiddleware, asyncHandler(exportCustomersToExcel));



module.exports = router;
