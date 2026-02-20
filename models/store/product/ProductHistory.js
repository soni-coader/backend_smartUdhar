const mongoose = require("mongoose");
const moment = require("moment-timezone");

const productHistorySchema = new mongoose.Schema({
  product_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  store_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Store",
    required: true,
  },
  storeProfile_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "StoreProfile",
    required: true,
  },
  changes: {
    type: Object, // Stores before and after states
    required: true,
  },
  action: {
    type: String,
    default: "update", // e.g., 'invoice_create', 'invoice_update', etc.
  },
  returned_quantity: {
    type: Number,
    default: 0,
  },
  // billing date , received date , vendor name
  billing_date: {
    type: Date,
    default: () => moment().tz("Asia/Kolkata").toDate(),
  },
  received_date: {
    type: Date,
    default: () => moment().tz("Asia/Kolkata").toDate(),
  },
  vendor_name: {
    type: String,
    trim: true,
    default: "",
  },  
  created_at: {
    type: Date,
    default: () => moment().tz("Asia/Kolkata").toDate(),
  },
  updated_at: {
    type: Date,
    default: () => moment().tz("Asia/Kolkata").toDate(),
  },
});

// 🕓 Auto-update `updated_at` before save
productHistorySchema.pre("save", function (next) {
  this.updated_at = moment().tz("Asia/Kolkata").toDate();
  next();
});

module.exports = mongoose.model("ProductHistory", productHistorySchema);
