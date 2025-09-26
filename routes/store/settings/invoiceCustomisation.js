var express = require("express");
var router = express.Router();
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");

const {
  createInvoiceTemplateSettings,
  updateInvoiceTemplateSettings,
  findInvoiceTemplateSettingsById, 
  deleteInvoiceTemplateSettingsById,
  findInvoiceTemplateSettingsByAll
} = require("../../../controller/store/settings/invoiceCustomisation");
const uploadInvoice = require("../../../middleware/setting/uploadInvoice");
const updateBusinessLogo = require("../../../middleware/setting/updateInvoice");

/* Base test route */
router.get("/", function (req, res) {
  res.send("Invoice Template Settings API is working 🚀");
});

// ✅ Create
router.post(
  "/invoice-template-settings/create",
  common.tokenmiddleware,
  uploadInvoice.single("businessLogo"),
  asyncHandler(createInvoiceTemplateSettings)
);

// ✅ Get by ID
router.get(
  "/invoice-template-settings/findBy-id/:id",
  common.tokenmiddleware,
  asyncHandler(findInvoiceTemplateSettingsById)
);

// ✅ Get by All
router.get(
  "/invoice-template-settings/find-all/:store_id/:storeProfile_id",
  common.tokenmiddleware,
  asyncHandler(findInvoiceTemplateSettingsByAll)
);

 
// ✅ Update
router.put(
  "/invoice-template-settings/update/:id",
  common.tokenmiddleware,
  updateBusinessLogo,
  asyncHandler(updateInvoiceTemplateSettings)
);

// ✅ Delete
router.delete(
  "/invoice-template-settings/delete/:id",
  common.tokenmiddleware,
  asyncHandler(deleteInvoiceTemplateSettingsById)
);

module.exports = router;
