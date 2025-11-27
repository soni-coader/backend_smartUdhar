const mongoose = require("mongoose");
const moment = require("moment-timezone");

const storeSchema = new mongoose.Schema({
  mobile: { type: String, required:true },
  mobile_otp: { type: String }, // get otp for mobile
  is_verified: { type: Boolean, default: false },// Since we verify using mobile number each time, is_verified indicates if the store is verified.  
  lastLogin: { type: Date, default: null },
  refreshToken: { type: String, default: "" },
  deviceFingerprint: { type: String, default: "" }, // to bind token to a device
  roles: { type: String, default: null },
  storeProfile_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "storeProfile",
    default:null,    
  },
  created_at: {
    type: Date,
    default: () => moment().tz("Asia/Kolkata").toDate(), // Set to Indian Standard Time
  },
  updated_at: {
    type: Date,
    default: () => moment().tz("Asia/Kolkata").toDate(),
  },
});


// Automatically update `updated_at` before saving
storeSchema.pre("save", function (next) {
  this.updated_at = moment().tz("Asia/Kolkata").toDate();
  next();
});

// Also update `updated_at` on findOneAndUpdate or updateOne
storeSchema.pre(["findOneAndUpdate", "updateOne"], function (next) {
  this.set({ updated_at: moment().tz("Asia/Kolkata").toDate() });
  next();
});



module.exports = mongoose.model("store", storeSchema);
