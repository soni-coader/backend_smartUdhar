const mongoose = require("mongoose");
const moment = require("moment-timezone");

const NotificationSchema = new mongoose.Schema({
    admin_id: { type: mongoose.Schema.Types.ObjectId, ref: "admin", required: true },  
    title: { type: String, required: true },
    message: { type: String, required: true },
    created_at: { 
        type: Date, 
        default: () => moment().tz("Asia/Kolkata").toDate() // sets default to IST
    }
});

module.exports = mongoose.model("Notification", NotificationSchema);
