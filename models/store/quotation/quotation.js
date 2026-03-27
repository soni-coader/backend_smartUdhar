const mongoose = require("mongoose");
const moment = require("moment-timezone");
const QuotationCounter = require("./quotationcnt");

// 🧩 Product schema
const productSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  name: String,
  hsn_number: {
    type: String,
    trim: true,
    default: "",
  },
  qty: Number,
  unit: String,
  price: Number,
  tax: Number,
  total: Number,
});

// 🧩 Product schema
const partialAmount = new mongoose.Schema({
  amount: { type: Number, default: 0 },
  date: { type: Date, default: Date.now }
});

// ⛳ Milestone schema
const milestoneSchema = new mongoose.Schema({
  milestoneName: String,
  amount: Number,
  partialAmount: {
    type: [partialAmount],
    default: [] // ✅ empty by default
  },
  paymentMode: String,
  dueDate: {
    type: String,
    default: () => moment.tz("Asia/Kolkata").toISOString(),
  },
  status: String,
  counted: { type: Boolean, default: false },
  submittedDate: { type: Date, default: null },
});



// 🧾 Quotation schema
const quotationSchema = new mongoose.Schema(
  {
    quotationId: { type: String }, // unique per storeProfile
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "customer",
      required: true,
    },
    name: { type: String, required: true },
    phone: String,
    balance: { type: Number, default: 0 },
    creditScore: { type: Number, default: 0 },
    products: [productSchema],
    productType: String, // taxable / non-taxable
    paymentMode: {
      type: String,
      enum: ["cash", "debt"],
      required: true,
    },
    milestones: [milestoneSchema],
    paymentMethod: String,
    transactionId: String,
    deliveryFee: { type: Number, default: 0 },
    packingCharges: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    other: { type: Number, default: 0 },
    note: String,
    subtotal: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    totalReceived: { type: Number, default: 0 },
    dueBalance: { type: Number, default: 0 },
    paymentStatus: {
      type: String,
      enum: ["Paid", "Unpaid", "Partial"],
      default: "Unpaid",
    },
    total: { type: Number, default: 0 },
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
    quotationCreatedDate: {
      type: String,
      default: () => moment.tz("Asia/Kolkata").toISOString(),
    },
  },
  {
    timestamps: { currentTime: () => moment().tz("Asia/Kolkata").toDate() },
  }
);

// 🧠 Pre-save hook → generate unique quotationId per storeProfile
quotationSchema.pre("save", async function (next) {
  if (!this.isNew) return next();

  try {
    const counter = await QuotationCounter.findOneAndUpdate(
      { storeProfile_id: this.storeProfile_id },
      { $inc: { seq: 1 } },
      { new: true, upsert: true }
    );  

    const padded = String(counter.seq).padStart(8, "0");
    this.quotationId = `QUO-${padded}`;
    next();
  } catch (err) {
    next(err);
  }
});

// ⚙️ Indexes for performance & uniqueness
quotationSchema.index({ customerId: 1 });
quotationSchema.index({ store_id: 1 });
quotationSchema.index({ storeProfile_id: 1, quotationId: 1 }, { unique: true });

module.exports = mongoose.model("Quotation", quotationSchema);
