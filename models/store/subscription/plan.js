const mongoose = require("mongoose");

const PlanSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },

  description: { type: String },

  price: { type: Number, required: true, min: 0 },

  currency: { type: String, default: "INR" },

  billing_cycle: {
    type: String,
    enum: ["monthly", "yearly"],
    required: true
  },

  trial_days: { type: Number, default: 0 }, 

  is_active: { type: Boolean, default: true }

}, { timestamps: true });

PlanSchema.index({ name: 1 });

module.exports = mongoose.model("StorePlan", PlanSchema);