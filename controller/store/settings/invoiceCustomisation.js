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
    const data = await InvoiceTemplateSettings.findByIdAndUpdate(
      req.params.id,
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
    const data = await InvoiceTemplateSettings.findById(req.params.id);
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
    const data = await InvoiceTemplateSettings.findByIdAndDelete(req.params.id);
    if (!data) {
      return res.status(404).json({ success: false, message: "Not found" });
    }
    res.json({ success: true, message: "Deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: "service not available"});
  }
};
