const mongoose = require("mongoose");

const SubscriptionSchema = new mongoose.Schema({

    store_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Store",
      required: true,
      index: true
    },
  
    plan_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StorePlan",
      required: true
    },  
  
    status: {
      type: String,
      enum: [
        "pending",
        "trial",
        "active",
        "past_due",
        "cancelled",
        "expired",
        "paused",
        "suspended"
      ],
      default: "pending",
      index: true
    },
  
    start_date: { type: Date, required: true },
  
    end_date: { type: Date, required: true },
  
    amount: { type: Number, required: true },
  
    currency: { type: String, default: "INR" },
  
    cancelled_at: { type: Date },
  
    cancelled_reason: { type: String },
  
    grace_period_days: { type: Number, default: 3 },
  
    failed_payment_attempts: { type: Number, default: 0 }
  
  }, { timestamps: true });
  
  SubscriptionSchema.index({ store_id: 1, status: 1 });

  module.exports = mongoose.model("Subscription", SubscriptionSchema);




//   Status	Kab set karna	Kaise update karna (concept)
// trial	Subscription create	Create pe default / body.
// active	Payment success / trial end	Payment webhook ya cron: status = 'active'.
// past_due	Payment fail	Payment failure webhook: status = 'past_due', failed_payment_attempts++.
// cancelled	User/Admin cancel	PUT update: status: 'cancelled', cancelled_at, cancelled_reason.
// expired	end_date over	Cron (daily): end_date < today → status = 'expired'.
// paused	Admin pause	PUT update ya admin API.
// suspended	Policy / abuse	Admin / automation: PUT update.