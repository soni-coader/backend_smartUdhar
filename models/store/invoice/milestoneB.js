const mongoose = require("mongoose");
const moment = require("moment-timezone");

const milestoneSchema = new mongoose.Schema(
  {
    invoiceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Invoice",
      required: true,
      index: true
    },

    milestoneId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true
    },

    amount: {
      type: Number,
      required: true
    },

    invoiceStatusType: {
      type: String,
      enum: ["cash", "debt"],
      default: "",
      index: true
    },

    dueDate: {
      type: String,
      required: true
    },

    submittedDate: {
      type: String,
      default: null
    },

    counted: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: { currentTime: () => moment().tz("Asia/Kolkata").toDate() }
  }
);

// ⚙️ Strong finance indexes
milestoneSchema.index({ invoiceId: 1, milestoneId: 1 }, { unique: true });
milestoneSchema.index({ invoiceStatusType: 1 });
milestoneSchema.index({ dueDate: 1 });

module.exports = mongoose.model("MilestoneBucketB", milestoneSchema);
