
const logger = require("../../../logger");
const NotificationType = require("../../../models/admin/notifications/notificationType");

// Add type
exports.addType = async (req, res) => {
  try {
    const { name, children } = req.body;
    if (!name) return res.status(400).json({ success: false, message: "Type name required" });

    const type = new NotificationType({ name, children }); // 👈 children saved too
    await type.save();
    res.status(201).json({ success: true, message: "Type created", data: type });
  } catch (err) {
    logger.error("Unable to add type", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};


// Get types by parent name
exports.getTypes = async (req, res) => {
  try {
    const { name } = req.query;  
    let query = {};
    if (name) {
      query = {name};  // only fetch by parent name
    }

    const types = await NotificationType.find(query).sort({ created_at: -1 });

    res.status(200).json({ success: true, data: types });
  } catch (err) {
    logger.error("Unable to get types", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};


// Delete type
exports.deleteType = async (req, res) => {
  try {
    const { id } = req.params;
    await NotificationType.findByIdAndDelete(id);
    res.status(200).json({ success: true, message: "Type deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ✅ Update type
exports.updateType = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, children } = req.body;

    const updatedType = await NotificationType.findByIdAndUpdate(
      id,
      {
        ...(name && { name }),
        ...(children && { children }),
      },
      { new: true, runValidators: true }
    );

    if (!updatedType) {
      return res.status(404).json({ success: false, message: "Type not found" });
    }

    res.status(200).json({
      success: true,
      message: "Type updated successfully",
      data: updatedType,
    });
  } catch (err) {
    logger.error("Unable to update type", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};