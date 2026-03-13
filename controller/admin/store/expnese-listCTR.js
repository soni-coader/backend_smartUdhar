// controllers/ExpenseController.js
const logger = require("../../../logger");
const Expense = require("../../../models/store/expense/expense");

const getAllExpenses = async (req, res) => {
  try {
    // Default to page 1 and limit 10 if not provided
    const { store_id, storeProfile_id } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // ✅ Build filter dynamically
    const filter = {};
    if (store_id) filter.store_id = store_id;
    if (storeProfile_id) filter.storeProfile_id = storeProfile_id;

    // Count total documents for pagination
    const totalRecords = await Expense.countDocuments(filter);


    // Fetch paginated expenses
    const expenses = await Expense.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("store_id", "mobile") // fetch store mobile
      .populate("storeProfile_id", "businessName"); // fetch businessName

    const formatted = expenses.map((exp) => ({
      _id: exp._id,
      date: exp.date,
      expenseCategory: exp.expenseCategory,
      itemName: exp.itemName,
      amount: exp.amount,
      vendorName: exp.vendorName,
      gstApplicable: exp.gstApplicable,
      paymentMode: exp.paymentMode,
      notesOrBill: exp.notesOrBill,
      expenseImage: exp.expenseImage,
      createdAt: exp.createdAt,
      updatedAt: exp.updatedAt,

      // joined data
      storeMobile: exp.store_id?.mobile || null,
      businessName: exp.storeProfile_id?.businessName || null,
    }));

    return res.status(200).json({
      success: true,     
      total: totalRecords,
      expenses: formatted,
    });
  } catch (error) {
    logger.error("Error fetching expenses:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching expenses",
      error: error.message,
    });
  }
};

module.exports = { getAllExpenses };
