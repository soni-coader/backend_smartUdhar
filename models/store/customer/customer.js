const mongoose = require("mongoose");
const Counter = require("./counter");
const moment = require("moment-timezone");

const customerSchema = new mongoose.Schema({
  customId: { type: String }, // CUST001, etc.
  name: { type: String, default: null },
  mobile: { type: String, default: null },
  email: { type: String, default: null },
  address: { type: String, default: null },
  minidetails: {type:String, default:null},
  tehsil:{type:String,default:null},
  pin: { type: String, default: null },
  city: { type: String, default: null },
  district:{type:String,default:null},
  state: { type: String, default: null },
  aadharCardNumber: { type: String, default: null },
  panNumber: { type: String, default: null },
  companyName: { type: String, default: null },
  gstNumber: { type: String, default: null },
  creditScore: { type: Number, default: -1 },
  image: { type: String, default: "" },
  prevUnpaid : { type: Number, default: 0 },// number unpaid invoices ex 2 inovoices are unpaid
  prevInvoiceDate: { type: Date, default: null },
  totalUdhar: { type: Number, default: 0 }, // overall udhar amount till last transaction for debt only
  totalPaid: { type: Number, default: 0 }, // overall paid amount till last transaction for debt only
  recentUpdatedTrxDate: { type: Date, default: null }, // used for relationship duration
 
  vendorScore: { type: Number, default: -1 },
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
  createdAt: {
    type: Date,
    default: () => moment().tz("Asia/Kolkata").toDate(), // Set to Indian Standard Time
  },
  updatedAt: {
    type: Date,
    default: () => moment().tz("Asia/Kolkata").toDate(),
  },
});

// Custom ID generation
customerSchema.pre("save", async function (next) {
  if (this.isNew) {
    try {
        const counter = await Counter.findOneAndUpdate(
        { storeProfile_id: this.storeProfile_id },
        { $inc: { seq: 1 } },
        { new: true, upsert: true }
      );

      const padded = String(counter.seq).padStart(4, "0");
      this.customId = `CUST-${padded}`;
    } catch (err) {
      return next(err);
    }
  }
  next();
});

customerSchema.pre("findOneAndUpdate", function (next) {
  this.set({ updatedAt: moment().tz("Asia/Kolkata").toDate() });
  next();
});

// ⚙️ Indexes for performance & uniqueness
customerSchema.index({ storeProfile_id: 1 });
customerSchema.index({ storeProfile_id: 1, customId: 1 }, { unique: true });

module.exports = mongoose.model("customer", customerSchema);
