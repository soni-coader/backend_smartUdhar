const logger = require("../../../logger");
const Notification = require("../../../models/admin/notifications/notifications"); // adjust path if needed
const moment = require("moment-timezone");

// Send a notification
exports.sendNotification = async (req, res) => {
  try {
    const { title, message, type } = req.body; // 👈 added type
    const admin_id = req.store_id;

    if (admin_id == "jwt expired") {
      return res.status(401).json({ success: false, message: "unauthorized" });
    }

    if (!admin_id || !title || !message) {
      return res
        .status(400)
        .json({ success: false, message: "Admin ID, title, and message are required" });
    }

    const notification = new Notification({
      admin_id,
      title,
      message,
      type: type || "System", // 👈 default fallback if frontend doesn’t send
      created_at: moment().tz("Asia/Kolkata").toDate(), // ensure IST
    });

    await notification.save();
    res
      .status(201)
      .json({ success: true, message: "Notification sent successfully", data: notification });
  } catch (error) {
    logger.error("Unable to send notification", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// Get list of notifications
exports.getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find().sort({ created_at: -1 });

    // Format created_at in IST for frontend
    const formatted = notifications.map((n) => ({
      ...n._doc,
      created_at: moment(n.created_at).tz("Asia/Kolkata").format("YYYY-MM-DD HH:mm:ss"),
      type: n.type || "System", // 👈 ensure type always returned
    }));

    res.status(200).json({ success: true, count: formatted.length, data: formatted });
  } catch (error) {
    logger.error("Unable to get notifications", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// Delete a notification by ID
exports.deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const notification = await Notification.findByIdAndDelete(id);

    if (!notification) {
      return res.status(404).json({ success: false, message: "Notification not found" });
    }

    res.status(200).json({ success: true, message: "Notification deleted successfully" });
  } catch (error) {
    logger.error("Unable to delete notification", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};
