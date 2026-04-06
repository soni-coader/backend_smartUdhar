const common = require("../../../helper/common");
const InvoiceTemplateSettings = require("../../../models/store/settings/invoiceCustomisation");

// ✅ Create
exports.createInvoiceTemplateSettings = async (req, res) => {
  try {
    if (req.file) {
      req.body.businessLogo =  req.file.filename;
    }
    const store_id_req = req.store_id;
    const storeProfile_id_req = req.storeProfile_id;
    if (!common.isValidObjectId(store_id_req) || !common.isValidObjectId(storeProfile_id_req)) {
      return res.status(400).json({ success: false, message: "Invalid store ID or store profile ID" });
    }
    const {store_id, storeProfile_id, ...rest} = req.body;
    const data = await InvoiceTemplateSettings.create({ store_id: store_id_req, storeProfile_id: storeProfile_id_req, ...rest });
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
    const store_id_req = req.store_id;
    const storeProfile_id_req = req.storeProfile_id;
    if (!common.isValidObjectId(store_id_req) || !common.isValidObjectId(storeProfile_id_req)) {
      return res.status(400).json({ success: false, message: "Invalid store ID or store profile ID" });
    }
    const {store_id, storeProfile_id, ...rest} = req.body;
    const data = await InvoiceTemplateSettings.findOneAndUpdate(
      { _id: id, store_id: store_id_req, storeProfile_id: storeProfile_id_req },
      rest,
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
    const store_id_req = req.store_id;
    const storeProfile_id_req = req.storeProfile_id;
    if (!common.isValidObjectId(store_id_req) || !common.isValidObjectId(storeProfile_id_req)) {
      return res.status(400).json({ success: false, message: "Invalid store ID or store profile ID" });
    }
    const data = await InvoiceTemplateSettings.findOne({ _id: id, store_id: store_id_req, storeProfile_id: storeProfile_id_req });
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
    const store_id_req = req.store_id;
    const storeProfile_id_req = req.storeProfile_id;
    if (!common.isValidObjectId(store_id_req) || !common.isValidObjectId(storeProfile_id_req)) {
      return res.status(400).json({ success: false, message: "Invalid store ID or store profile ID" });
    }
    const data = await InvoiceTemplateSettings.find({ store_id: store_id_req, storeProfile_id: storeProfile_id_req });
    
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
    const store_id_req = req.store_id;
    const storeProfile_id_req = req.storeProfile_id;
    if (!common.isValidObjectId(store_id_req) || !common.isValidObjectId(storeProfile_id_req)) {
      return res.status(400).json({ success: false, message: "Invalid store ID or store profile ID" });
    }
    const data = await InvoiceTemplateSettings.findOneAndDelete({ _id: id, store_id: store_id_req, storeProfile_id: storeProfile_id_req });
    if (!data) {
      return res.status(404).json({ success: false, message: "Not found" });
    }
    res.json({ success: true, message: "Deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: "service not available"});
  }
};
