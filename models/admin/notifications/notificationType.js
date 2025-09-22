const mongoose = require("mongoose");

const notificationTypeSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },  // e.g., "Offer", "Reminder"
  children: [{ type: String }], // dynamic children for form fields
  created_at: { type: Date, default: Date.now }
});

module.exports = mongoose.model("NotificationType", notificationTypeSchema);