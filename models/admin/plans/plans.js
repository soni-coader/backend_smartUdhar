// models/Plan.js
const mongoose = require("mongoose");
const moment = require("moment-timezone");

const PlanSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    price: { type: Number, required: true },
    billingCycle: {
      type: String,
      enum: ["Monthly", "Yearly","Weekly"],
      default: "Monthly",
    },
    smsLimit: { type: Number, default: 0 },
    emailLimit: { type: Number, default: 0 },
    callLimit: { type: Number, default: 0 },
    productLimit: { type: Number, default: 0 },
    invoiceLimit: { type: Number, default: 0 },
    
    supportLevel: {
      type: String,
      enum: ["Email", "Chat", "Call"],
      default: "Email",
    }, 

    // Manually handle timestamps in IST
    createdAt: {
      type: Date,
      default: () => moment().tz("Asia/Kolkata").toDate(),
    },
    updatedAt: {
      type: Date,
      default: () => moment().tz("Asia/Kolkata").toDate(),
    },
  },
  { timestamps: false } // turn off mongoose auto timestamps
);

// Middleware to update `updatedAt` before save
PlanSchema.pre("save", function (next) {
  this.updatedAt = moment().tz("Asia/Kolkata").toDate();
  next();
});

module.exports = mongoose.model("Plan", PlanSchema);
