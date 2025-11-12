// models/store/invoice/paymentHistoryConsistency.js
const mongoose = require("mongoose");
const moment = require("moment-timezone");

const paymentHistoryConsistencySchema = new mongoose.Schema({
  invoice_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Invoice",
    required: true,
  },
  customer_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "customer",
    required: true,
  },
  amount: { type: Number, default: 0 },
  note: { type: String, default: "" },
  // Status: 1 = on-time/≤15 days late, 0 = late (>15 days)
  status: {
    type: Number,
    enum: [0, 1],
    required: true,
  },
  currentPayment: { type: Number, default: 0 },
  PurchasHistory: { type: Number, default: 0 },
  PaymentReminder: { type: Number, default: 0 },
  VendorAdjustment: { type: Number, default: 0 },
  totalCreditScore: { type: Number, default: 0 },
  store_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "store",
    required: true,
  },
  storeProfile_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "storeProfile",
    required: true,
  },
  dueDate: {
    type: Date,
    required: true,
    get: (val) => moment(val).tz("Asia/Kolkata").toDate(),
  },
  submittedDate: {
    type: Date,
    required: true,
    get: (val) => moment(val).tz("Asia/Kolkata").toDate(),
  },
  created_at: {
    type: Date,
    default: () => moment().tz("Asia/Kolkata").toDate(),
    get: (val) => moment(val).tz("Asia/Kolkata").toDate(),
  },
}, { timestamps: true, toJSON: { getters: true }, toObject: { getters: true } });

module.exports = mongoose.model(
  "PaymentHistoryConsistency",
  paymentHistoryConsistencySchema
);
