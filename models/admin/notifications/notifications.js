const mongoose = require("mongoose");
const moment = require("moment-timezone");

const NotificationSchema = new mongoose.Schema({
    admin_id: { type: mongoose.Schema.Types.ObjectId, ref: "admin", required: true },  
    title: { type: String, required: true },
    message: { type: String, required: true },

    // 👇 Type field without restrictions
    type: { 
        type: String, 
        default: "System" 
    },

    created_at: { 
        type: Date, 
        default: () => moment().tz("Asia/Kolkata").toDate() // sets default to IST
    }
});

module.exports = mongoose.model("Notification", NotificationSchema);
