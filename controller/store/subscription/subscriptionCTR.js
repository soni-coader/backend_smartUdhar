const common = require("../../../helper/common");
const Subscription = require("../../../models/store/subscription/subscription");
const moment = require("moment-timezone");

const STATUSES = ["pending", "trial", "active", "past_due", "cancelled", "expired", "paused", "suspended"];

/**
 * Create a new subscription
 * POST /subscription/create
 */
const createSubscription = async (req, res) => {
  try {
    const { store_id, plan_id, start_date, end_date, amount } = req.body;

    if (!store_id || !plan_id || !start_date || !end_date || amount == null) {
      return res.status(400).json({
        success: false,
        error: "store_id, plan_id, start_date, end_date and amount are required",
      });
    }

    const existingActive = await Subscription.findOne({
      store_id,
      status: { $in: ["pending", "active", "trial"] },
    });
    if (existingActive) {
      return res.status(400).json({
        success: false,
        error: "Already have an active or pending plan",
      });
    }

    const subscription = new Subscription({
      store_id,
      plan_id,
      start_date,
      end_date,
      amount,
      currency: req.body.currency || "INR",
      status: req.body.status || "pending",
      grace_period_days: req.body.grace_period_days ?? 3,
    });
    await subscription.save();

    res.status(201).json({
      success: true,
      message: "Subscription created successfully",
      data: subscription,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * Get subscriptions (by store_id, optional status filter, pagination)
 * GET /subscription/list?store_id=xxx&status=active&page=1&limit=10
 */
const getSubscriptions = async (req, res) => {
  try {
    const { store_id, status } = req.query;
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 10, 100);

    if (!store_id) {
      return res.status(400).json({
        success: false,
        error: "store_id is required in query",
      });
    }

    const filter = { store_id };
    if (status && STATUSES.includes(status)) filter.status = status;

    const skip = (page - 1) * limit;
    const [subscriptions, total] = await Promise.all([
      Subscription.find(filter)
        .populate("plan_id", "name price billing_cycle")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Subscription.countDocuments(filter),
    ]);

    res.json({
      success: true,
      count: subscriptions.length,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      totalRecords: total,
      data: subscriptions,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * Get single subscription by ID
 * GET /subscription/:id
 */
const getSingleSubscription = async (req, res) => {
  try {
    const id = req.params.id;
    if (!common.isValidObjectId(id)) {
      return res.status(400).json({ success: false, error: "Invalid ID" });
    }
    const subscription = await Subscription.findById(id)
      .populate("plan_id", "name price billing_cycle currency")
      .populate("store_id", "name")
      .lean();
    if (!subscription) {
      return res.status(404).json({ success: false, error: "Subscription not found" });
    }
    res.json({ success: true, data: subscription });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * Update subscription (status, cancelled_at, cancelled_reason, etc.)
 * PUT /subscription/update/:id
 */
const updateSubscription = async (req, res) => {
  try {
    const id = req.params.id;
    if (!common.isValidObjectId(id)) {
      return res.status(400).json({ success: false, error: "Invalid ID" });
    }
    const subscription = await Subscription.findById(id);
    if (!subscription) {
      return res.status(404).json({ success: false, error: "Subscription not found" });
    }

    const allowed = [
      "status", "start_date", "end_date", "amount", "currency",
      "cancelled_at", "cancelled_reason", "grace_period_days", "failed_payment_attempts",
    ];
    for (const key of allowed) {
      if (req.body[key] !== undefined) subscription[key] = req.body[key];
    }

    if (req.body.status && !STATUSES.includes(req.body.status)) {
      return res.status(400).json({
        success: false,
        error: `status must be one of: ${STATUSES.join(", ")}`,
      });
    }

    subscription.updatedAt = moment().tz("Asia/Kolkata").toDate();
    await subscription.save();

    res.json({
      success: true,
      message: "Subscription updated successfully",
      data: subscription,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * Delete subscription
 * DELETE /subscription/delete/:id
 */
const deleteSubscription = async (req, res) => {
  try {
    const id = req.params.id;
    if (!common.isValidObjectId(id)) {
      return res.status(400).json({ success: false, error: "Invalid ID" });
    }
    const subscription = await Subscription.findById(id);
    if (!subscription) {
      return res.status(404).json({ success: false, error: "Subscription not found" });
    }
    await subscription.deleteOne();
    res.json({ success: true, message: "Subscription deleted successfully" });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * Cron: Mark subscriptions as expired when end_date < today (IST).
 * Called daily from cronejob.js.
 */
async function expireDueSubscriptions() {
  const startOfToday = moment().tz("Asia/Kolkata").startOf("day").toDate();
  const result = await Subscription.updateMany(
    {
      status: { $in: ["trial", "active", "past_due"] },
      end_date: { $lt: startOfToday },
    },
    { $set: { status: "expired", updatedAt: moment().tz("Asia/Kolkata").toDate() } }
  );
  return { expiredCount: result.modifiedCount };
}

/**
 * Returns the active subscription for a store (status === "active").
 * Used for customer limit: if null, store is on free/pending phase (max 100 customers).
 */
async function getActiveSubscription(store_id) {
  return Subscription.findOne({ store_id, status: "active" }).lean();
}

module.exports = {
  createSubscription,
  getSubscriptions,
  getSingleSubscription,
  updateSubscription,
  deleteSubscription,
  expireDueSubscriptions,
  getActiveSubscription,
};
