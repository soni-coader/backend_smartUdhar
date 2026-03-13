const common = require("../../../helper/common");
const InvoiceTemplateSettings = require("../../../models/store/settings/invoiceCustomisation");

// ✅ Create
exports.createInvoiceTemplateSettings = async (req, res) => {
  try {
    if (req.file) {
      req.body.businessLogo =  req.file.filename;
    }

    const data = await InvoiceTemplateSettings.create(req.body);
    res.status(201).json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: "service not available"});
  }
};

// ✅ Update
exports.updateInvoiceTemplateSettings = async (req, res) => {
  try {
    const id = req.params.id;
    if (!common.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid ID" });
    }
    const data = await InvoiceTemplateSettings.findByIdAndUpdate(
      id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!data) {
      return res.status(404).json({ success: false, message: "Not found" });
    }
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: "service not available"});
  }
};

// ✅ Find by ID
exports.findInvoiceTemplateSettingsById = async (req, res) => {
  try {
    const id = req.params.id;
    if (!common.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid ID" });
    }
    const data = await InvoiceTemplateSettings.findById(id);
    if (!data) {
      return res.status(404).json({ success: false, message: "Not found" });
    }
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: "service not available"});
  }
};

exports.findInvoiceTemplateSettingsByAll = async (req, res) => {
  try {
    const { store_id, storeProfile_id } = req.params;
    if (!common.isValidObjectId(store_id) || !common.isValidObjectId(storeProfile_id)) {
      return res.status(400).json({ success: false, message: "Invalid store ID or store profile ID" });
    }
    const data = await InvoiceTemplateSettings.find({ store_id, storeProfile_id });
    
    if (!data) {
      return res.status(404).json({ success: false, message: "Not found" });
    }
    res.json({ success: true, data });
  }
  catch (error) {
    res.status(500).json({ success: false, message: "service not available"});
  }
};


// ✅ Delete
exports.deleteInvoiceTemplateSettingsById = async (req, res) => {
  try {
    const id = req.params.id;
    if (!common.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid ID" });
    }
    const data = await InvoiceTemplateSettings.findByIdAndDelete(id);
    if (!data) {
      return res.status(404).json({ success: false, message: "Not found" });
    }
    res.json({ success: true, message: "Deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: "service not available"});
  }
};
