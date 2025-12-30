const mongoose = require("mongoose");
const moment = require("moment-timezone");

const frequencySchema = new mongoose.Schema(
  {
    invoice_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Invoice",
      required: true,
      unique: true,
      index: true
    },

    prevUnpaidInvoiceCNT: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },

    gapBetweenInvoice: {
      type: Number,
      required: true,
      min: 0
      // gap in days
    }
  },
  {
    timestamps: { currentTime: () => moment().tz("Asia/Kolkata").toDate() }
  }
);

module.exports = mongoose.model("InvoiceFrequency", frequencySchema);
