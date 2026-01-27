const mongoose = require("mongoose");
const moment = require("moment-timezone");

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

// 🧩 Partial amount schema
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
    default: []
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

// 🗑️ Deleted Invoice schema
const deletedInvoiceSchema = new mongoose.Schema(
  {
    originalInvoiceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    invoiceId: { type: String },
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
    productType: String,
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
    InvoiceCreatedDate: {
      type: String,
      default: () => moment.tz("Asia/Kolkata").toISOString(),
    },
    deletedAt: {
      type: Date,
      default: () => moment().tz("Asia/Kolkata").toDate(),
    },
    originalCreatedAt: Date,
    originalUpdatedAt: Date,
  },
  {
    timestamps: { currentTime: () => moment().tz("Asia/Kolkata").toDate() },
  }
);

// ⚙️ Indexes for performance
deletedInvoiceSchema.index({ customerId: 1 });
deletedInvoiceSchema.index({ store_id: 1 });
deletedInvoiceSchema.index({ storeProfile_id: 1 });
deletedInvoiceSchema.index({ deletedAt: -1 });

module.exports = mongoose.model("DeletedInvoice", deletedInvoiceSchema);
