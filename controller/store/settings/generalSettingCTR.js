const common = require("../../../helper/common");
const GeneralSettings = require("../../../models/store/settings/generalSettings");

// ✅ Create
exports.createGeneralSettings = async (req, res) => {
  try {
    const data = await GeneralSettings.create(req.body);
    res.status(201).json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: "service not available"});
  }
};

// ✅ Update
exports.updateGeneralSettings = async (req, res) => {
  try {
    const id = req.params.id;
    if (!common.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid ID" });
    }
    const data = await GeneralSettings.findByIdAndUpdate(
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
exports.findGeneralSettingsById = async (req, res) => {
  try {
    const id = req.params.id;
    if (!common.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid ID" });
    }
    const data = await GeneralSettings.findById(id);
    if (!data) {
      return res.status(404).json({ success: false, message: "Not found" });
    }
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: "service not available"});
  }
};

exports.findGeneralAllSettings = async (req, res) => {
  try {
    const { store_id, storeProfile_id } = req.params;
    if (!common.isValidObjectId(store_id) || !common.isValidObjectId(storeProfile_id)) {
      return res.status(400).json({ success: false, message: "Invalid store ID or store profile ID" });
    }
    const data = await GeneralSettings.find({ store_id, storeProfile_id });
    if (!data) {
      return res.status(404).json({ success: false, message: "Not found" });
    }

    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: "service not available"});
  }
};

 

// ✅ Delete
exports.deleteGeneralSettingsById = async (req, res) => {
  try {
    const id = req.params.id;
    if (!common.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid ID" });
    }
    const data = await GeneralSettings.findByIdAndDelete(id);
    if (!data) {
      return res.status(404).json({ success: false, message: "Not found" });
    }
    res.json({ success: true, message: "Deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: "service not available"});
  }
};
