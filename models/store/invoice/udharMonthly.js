const mongoose = require("mongoose");
const moment = require("moment-timezone");

const udharMonthlySchema = new mongoose.Schema(
  { 
    monthlyUdhar: {
      type: Number, 
      min: 0,
      default: 0
    }, 
    monthlyPaid: {
      type: Number, 
      min: 0,
      default: 0
    },   
    totalUdhar: {
      type: Number, 
      min: 0,
      default: 0
    },
    totalPaid: {
      type: Number, 
      min: 0,
      default: 0
    },
    invoiceReturnAmount: {
      type: Number, 
      min: 0,
      default: 0
    },
    paymentReturnAmount: {
      type: Number, 
      min: 0,
      default: 0
    },
    customer_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "customer",
      required: true,
    },
    frameId: {
      type: String,  
      required: true,
      index: true
    },
    trxType: {
      type: String,  
      default:"debt"       
    },
    vendorScore:{
      type:String,
      default:-1,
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

module.exports = mongoose.model("udharMonthlySchema", udharMonthlySchema);
