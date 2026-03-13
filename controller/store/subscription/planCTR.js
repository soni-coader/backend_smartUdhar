const common = require("../../../helper/common");
const Plan = require("../../../models/store/subscription/plan");
const moment = require("moment-timezone");

/**
 * Create a new plan (store subscription)
 * POST /subscription/plan/create
 */
const createPlan = async (req, res) => {
  try {
    const { name, price, billing_cycle } = req.body;

    if (!name || price == null || !billing_cycle) {
      return res.status(400).json({
        success: false,
        error: "name, price and billing_cycle are required",
      });
    }

    if (!["monthly", "yearly"].includes(billing_cycle)) {
      return res.status(400).json({
        success: false,
        error: "billing_cycle must be monthly or yearly",
      });
    }

    const existing = await Plan.findOne({ name: String(name).trim() });
    if (existing) {
      return res.status(400).json({
        success: false,
        error: "Plan with this name already exists",
      });
    }

    const plan = new Plan(req.body);
    await plan.save();

    res.status(201).json({
      success: true,
      message: "Plan created successfully",
      data: plan,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * Get all plans (with optional pagination and active filter)
 * GET /subscription/plan/list?page=1&limit=10&active=true
 */
const getPlans = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 10, 100);
    const activeOnly = req.query.active === "true" || req.query.active === true;

    const skip = (page - 1) * limit;
    const filter = activeOnly ? { is_active: true } : {};

    const [plans, total] = await Promise.all([
      Plan.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Plan.countDocuments(filter),
    ]);

    res.json({
      success: true,
      count: plans.length,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      totalRecords: total,
      data: plans,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * Get single plan by ID
 * GET /subscription/plan/:id
 */
const getSinglePlan = async (req, res) => {
  try {
    const id = req.params.id;
    if (!common.isValidObjectId(id)) {
      return res.status(400).json({ success: false, error: "Invalid ID" });
    }
    const plan = await Plan.findById(id).lean();
    if (!plan) {
      return res.status(404).json({ success: false, error: "Plan not found" });
    }
    res.json({ success: true, data: plan });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * Update plan
 * PUT /subscription/plan/update/:id
 */
const updatePlan = async (req, res) => {
  try {
    const id = req.params.id;
    if (!common.isValidObjectId(id)) {
      return res.status(400).json({ success: false, error: "Invalid ID" });
    }
    let plan = await Plan.findById(id);
    if (!plan) {
      return res.status(404).json({ success: false, error: "Plan not found" });
    }

    if (req.body.name && req.body.name !== plan.name) {
      const duplicate = await Plan.findOne({
        name: String(req.body.name).trim(),
        _id: { $ne: plan._id },
      });
      if (duplicate) {
        return res.status(400).json({
          success: false,
          error: "Another plan with this name already exists",
        });
      }
    }

    if (req.body.billing_cycle && !["monthly", "yearly"].includes(req.body.billing_cycle)) {
      return res.status(400).json({
        success: false,
        error: "billing_cycle must be monthly or yearly",
      });
    }

    Object.assign(plan, req.body);
    plan.updatedAt = moment().tz("Asia/Kolkata").toDate();
    await plan.save();

    res.json({
      success: true,
      message: "Plan updated successfully",
      data: plan,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * Delete plan
 * DELETE /subscription/plan/delete/:id
 */
const deletePlan = async (req, res) => {
  try {
    const id = req.params.id;
    if (!common.isValidObjectId(id)) {
      return res.status(400).json({ success: false, error: "Invalid ID" });
    }
    const plan = await Plan.findById(id);
    if (!plan) {
      return res.status(404).json({ success: false, error: "Plan not found" });
    }
    await plan.deleteOne();
    res.json({ success: true, message: "Plan deleted successfully" });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

module.exports = {
  createPlan,
  getPlans,
  getSinglePlan,
  updatePlan,
  deletePlan,
};
