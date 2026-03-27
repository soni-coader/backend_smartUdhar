const mongoose = require("mongoose");
const moment = require("moment-timezone");

const counterSchema = new mongoose.Schema({
  storeProfile_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "storeProfile",
    required: true,
  },
  seq: { type: Number, default: 0 },
  createdAt: {
    type: Date,
    default: () => moment().tz("Asia/Kolkata").toDate(),
  },
});

// Unique counter per storeProfile
counterSchema.index({ storeProfile_id: 1 }, { unique: true });

module.exports = mongoose.model("QuotationCounter", counterSchema);
