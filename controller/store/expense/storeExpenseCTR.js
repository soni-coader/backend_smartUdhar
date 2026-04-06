const path = require("path");
const common = require("../../../helper/common");
const Expense = require(path.join(__dirname,"../../../models/store/expense/expense"));
const moment = require("moment-timezone");
const mongoose = require("mongoose"); 

// Create a new expense
const createExpense = async (req, res) => {
  try {
    const {
      date,
      expenseCategory,
      itemName,
      amount,
      vendorName,
      gstApplicable,
      gstPercentage,        // NEW
      paymentMode,
      notesOrBill,
      
    } = req.body;
    const store_id = req.store_id;
    const storeProfile_id = req.storeProfile_id;
    const expenseImage = req.file ? req.file.filename : null;

    const newExpense = new Expense({
      date,
      expenseCategory,
      itemName,
      amount,
      vendorName,
      gstApplicable,
      gstPercentage,        // NEW
      paymentMode,
      notesOrBill,
      expenseImage,
      store_id,
      storeProfile_id,
      createdAt: moment.tz("Asia/Kolkata").toDate(),
      updatedAt: moment.tz("Asia/Kolkata").toDate(),
    });

    await newExpense.save();

    res.status(201).json({ success: true, data: newExpense });
  } catch (error) {
    res.status(500).json({ success: false, message: "service not available"});
  }
};

// ============================
// Get all expenses (pagination)
// ============================

const getAllExpenses = async (req, res) => {
  try {
    const store_id = req.store_id;
    const storeProfile_id = req.storeProfile_id;
    if (!common.isValidObjectId(store_id) || !common.isValidObjectId(storeProfile_id)) {
      return res.status(400).json({ success: false, message: "Invalid store ID or store profile ID" });
    }
    const { page = 1, limit = 10, startDate, endDate } = req.query;

    const pageInt = parseInt(page);
    const limitInt = parseInt(limit);
    const skip = (pageInt - 1) * limitInt;

    const filter = { store_id, storeProfile_id };

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const [expenses, totalCount] = await Promise.all([
      Expense.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitInt),
      Expense.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      currentPage: pageInt,
      totalPages: Math.ceil(totalCount / limitInt),
      total: totalCount,
      data: expenses,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

// ======================
// Update an expense
// ======================

const updateExpense = async (req, res) => {
  try {
    const { id } = req.params;
    if (!common.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid ID" });
    }
    const {
      date,
      expenseCategory,
      itemName,
      amount,
      vendorName,
      gstApplicable,
      gstPercentage,      // NEW
      paymentMode,
      notesOrBill, 
    } = req.body;

    const expenseImage = req.file ? req.file.filename : undefined;

    const store_id_req = req.store_id;
    const storeProfile_id_req = req.storeProfile_id;

    const updatedExpense = await Expense.findOneAndUpdate(
      { _id: id, store_id: store_id_req, storeProfile_id: storeProfile_id_req },
      {
        date,
        expenseCategory,
        itemName,
        amount,
        vendorName,
        gstApplicable,
        gstPercentage,     // NEW
        paymentMode,
        notesOrBill,
        ...(expenseImage && { expenseImage }),
        updatedAt: moment.tz("Asia/Kolkata").toDate(),
      },
      { new: true }
    );

    if (!updatedExpense) {
      return res.status(404).json({ success: false, message: "Expense not found" });
    }

    res.status(200).json({ success: true, data: updatedExpense });
  } catch (error) {
    res.status(500).json({ success: false, message: "service not available"});
  }
};

// ======================
// Delete
// ======================

const deleteExpense = async (req, res) => {
  const _id = req.params.id;
  if (!common.isValidObjectId(_id)) {
    return res.status(400).json({ success: false, message: "Invalid ID" });
  }
  const store_id_req = req.store_id;
  const storeProfile_id_req = req.storeProfile_id;
  const deleted = await Expense.findOneAndDelete({ _id: _id, store_id: store_id_req, storeProfile_id: storeProfile_id_req });

  if (!deleted) {
    return res.status(404).json({ success: false, message: "Expense not found" });
  }

  res.status(200).json({ success: true, message: "Expense deleted successfully" });
};

// ======================
// Find by ID
// ======================

const findExpenseById = async (req, res) => {
  const _id = req.params.id;
  if (!common.isValidObjectId(_id)) {
    return res.status(400).json({ success: false, message: "Invalid ID" });
  }
  const store_id_req = req.store_id;
  const storeProfile_id_req = req.storeProfile_id;
  const expense = await Expense.findOne({ _id: _id, store_id: store_id_req, storeProfile_id: storeProfile_id_req });

  if (!expense) {
    return res.status(404).json({ success: false, message: "Expense not found" });
  }

  res.status(200).json({ success: true, data: expense });
};

// ============================
// Filter Expenses
// ============================

const filterExpenses = async (req, res) => {
  try {
    const {
      startDate,
      endDate,
      expenseCategory,
      gstApplicable,
      gstPercentage,      // NEW
      paymentMode, 
    } = req.body;

    const store_id_req = req.store_id;
    const storeProfile_id_req = req.storeProfile_id;
    const filter = {
      store_id: store_id_req,
      storeProfile_id: storeProfile_id_req,
    };

    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = moment(startDate).startOf("day").toDate();
      if (endDate) filter.date.$lte = moment(endDate).endOf("day").toDate();
    }

    if (expenseCategory) filter.expenseCategory = expenseCategory;
    if (gstApplicable !== undefined) filter.gstApplicable = gstApplicable === "true";
    if (gstPercentage) filter.gstPercentage = Number(gstPercentage);   // NEW
    if (paymentMode) filter.paymentMode = paymentMode;

    const expenses = await Expense.find(filter).sort({ date: -1 });

    res.status(200).json({
      success: true,
      total: expenses.length,
      expenses,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Something went wrong",
      error: error.message,
    });
  }
};

// ============================
// Export (Excel + PDF)
// ============================

const exportExpenses = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const store_id_req = req.store_id;
    const storeProfile_id_req = req.storeProfile_id;
    if (!common.isValidObjectId(store_id_req) || !common.isValidObjectId(storeProfile_id_req)) {
      return res.status(400).json({ success: false, message: "Invalid store ID or store profile ID" });
    }
    let query = {};

    if (startDate && endDate) {
      query.date = {
        $gte: moment(startDate).startOf("day").toDate(),
        $lte: moment(endDate).endOf("day").toDate(),
      };
    }

    const expenses = await Expense.find({ ...query, store_id: store_id_req, storeProfile_id: storeProfile_id_req })
      .populate("store_id", "storeName")
      .populate("storeProfile_id", "profileName")
      .lean();

    if (!expenses.length) {
      return res.status(404).json({ success: false, message: "No expenses found" });
    }

    const formattedData = expenses.map(exp => ({
      Date: moment(exp.date).format("DD MMM YYYY"),
      Category: exp.expenseCategory,
      Item: exp.itemName,
      Amount: exp.amount,
      GST: exp.gstApplicable ? `${exp.gstPercentage || 0}%` : "–",   // UPDATED
      PaymentMode: exp.paymentMode,
      Vendor: exp.vendorName || "N/A",
      Store: exp.store_id?.storeName || "N/A",
      StoreProfile: exp.storeProfile_id?.profileName || "N/A",
      NotesOrBill: exp.notesOrBill || "N/A",
    }));

    res.locals.exportData = {
      data: formattedData,
      fileName: "Expenses",
      sheetName: "Expense List",
    };

    next();
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to export expenses",
      error: error.message,
    });
  }
};

// PDF version same hai so skipping repeat
const exportExpensesPDF = exportExpenses;

// ============================
// Upload Excel Expenses
// ============================

const uploadExpenseExcelData = async (req, res) => {
  try {
    const inserted = req.excelData;

    if (inserted.length >= 100) {
      return res.status(400).json({ error: "Expense count should be less than 100" });
    }
    const store_id_req = req.store_id;
    const storeProfile_id_req = req.storeProfile_id;
    for (const row of inserted) {
      const expense = new Expense({
        ...row,
        gstApplicable:
          row.gstApplicable?.toString().toLowerCase() === "true",
        gstPercentage: row.gstPercentage ? Number(row.gstPercentage) : 0,   // NEW
        date: new Date(row.date),
        store_id: store_id_req,
        storeProfile_id: storeProfile_id_req,
      });

      await expense.save();
    }

    res.status(200).json({
      message: "Expenses inserted successfully",
      count: inserted.length,
      data: req.excelData,
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to insert expenses" });
  }
};

module.exports = {
  createExpense,
  updateExpense,
  deleteExpense,
  findExpenseById,
  getAllExpenses,
  filterExpenses,
  exportExpenses,
  exportExpensesPDF,
  uploadExpenseExcelData,
};
