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
      enum: ["paid", "unpaid"],
      default: "",
      index: true
    },

    dueDate: {
      type: Date,
      required: true
    },

    submittedDate: {
      type: String,
      default: null
    },

    counted: {
      type: Boolean,
      default: false
    },
    customer_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "customer",
      required: true,
    },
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
  },
  {
    timestamps: { currentTime: () => moment().tz("Asia/Kolkata").toDate() }
  }
);

// ⚙️ Strong finance indexes
milestoneSchema.index({ invoiceId: 1, milestoneId: 1 }, { unique: true });
milestoneSchema.index({ invoiceStatusType: 1 });
milestoneSchema.index({ dueDate: 1 });
// Used by smart score queries (customer/store/profile + dueDate range)
milestoneSchema.index({ customer_id: 1, store_id: 1, storeProfile_id: 1, dueDate: 1 });

module.exports = mongoose.model("MilestoneBucketB", milestoneSchema);
