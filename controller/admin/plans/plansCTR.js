const common = require("../../../helper/common");
const Plan = require("../../../models/admin/plans/plans");
const moment = require("moment-timezone");

/**
 * @desc    Create a new subscription plan
 * @route   POST /api/admin/plans/plan/create
 * @access  Private (Admin)
 */
const createPlan = async (req, res) => {
    try {
        const { name, price } = req.body;

        // Check required fields
        if (!name || !price) {
            return res.status(400).json({ success: false, error: "Name and Price are required" });
        }

        // Check if plan already exists (by name)
        const existing = await Plan.findOne({ name: name.trim() });
        if (existing) {
            return res.status(400).json({ success: false, error: "Plan with this name already exists" });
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
 * @desc    Get all subscription plans
 * @route   GET /api/admin/plans/plan/list
 * @access  Private (Admin/User)
 */
const getPlans = async (req, res) => {
    try {
        // Extract page & limit from query params (default page=1, limit=10)
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;

        // Calculate skip
        const skip = (page - 1) * limit;

        // Fetch plans with pagination
        const plans = await Plan.find()
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        // Count total documents
        const total = await Plan.countDocuments();

        if (!plans || plans.length === 0) {
            return res
                .status(404)
                .json({ success: false, error: "No plans found" });
        }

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
 * @desc    Get single subscription plan by ID
 * @route   GET /api/admin/plans/plan/:id
 * @access  Private (Admin/User)
 */
const getSinglePlan = async (req, res) => {
    try {
        const id = req.params.id;
        if (!common.isValidObjectId(id)) {
            return res.status(400).json({ success: false, error: "Invalid ID" });
        }
        const plan = await Plan.findById(id);
        if (!plan) {
            return res.status(404).json({ success: false, error: "Plan not found" });
        }
        res.json({ success: true, data: plan });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

/**
 * @desc    Update subscription plan
 * @route   PUT /api/admin/plans/plan/update/:id
 * @access  Private (Admin)
 */
const updatePlan = async (req, res) => {
    try {
        const id = req.params.id;
        if (!common.isValidObjectId(id)) {
            return res.status(400).json({ success: false, error: "Invalid ID" });
        }
        // Ensure plan exists
        let plan = await Plan.findById(id);
        if (!plan) {
            return res.status(404).json({ success: false, error: "Plan not found" });
        }

        // Prevent duplicate name when updating
        if (req.body.name && req.body.name !== plan.name) {
            const duplicate = await Plan.findOne({
                name: req.body.name,
                _id: { $ne: plan._id }  // exclude current plan
            });

            if (duplicate) {
                return res.status(400).json({ success: false, error: "Another plan with this name already exists",duplicate:duplicate });
            }
        }


        req.body.updatedAt = moment().tz("Asia/Kolkata").toDate(); // update timestamp

        plan = await Plan.findByIdAndUpdate(id, req.body, {
            new: true,
            runValidators: true,
        });

        res.json({ success: true, message: "Plan updated successfully", data: plan });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

/**
 * @desc    Delete subscription plan
 * @route   DELETE /api/admin/plans/plan/delete/:id
 * @access  Private (Admin)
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