const path = require("path");
const Expense = require(path.join(__dirname,"../../../models/store/expense/expense")); // Adjust path as needed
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
      paymentMode,
      notesOrBill,
      store_id,
      storeProfile_id,
    } = req.body;

    // Uploaded image path
    const expenseImage = req.file ? req.file.filename : null;

    const newExpense = new Expense({
      date,
      expenseCategory,
      itemName,
      amount,
      vendorName,
      gstApplicable,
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
    res.status(500).json({ success: false, message: error.message });
  }
};
// Get all expenses for a store and profile with pagination
 
const getAllExpenses = async (req, res) => {
  try {
    const { store_id, storeProfile_id } = req.params;
    const { page = 1, limit = 10, startDate, endDate } = req.query;

    const pageInt = parseInt(page);
    const limitInt = parseInt(limit);
    const skip = (pageInt - 1) * limitInt;

    // Build filter
    const filter = { store_id, storeProfile_id };

    // Optional createdAt date range filter
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) {
        filter.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999); // include full day
        filter.createdAt.$lte = end;
      }
    }

    // Fetch expenses + total count in parallel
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
      total:totalCount,
      data:expenses,
    });
  } catch (error) {
    console.error("Error fetching expenses:", error);
    res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};



// Update an expense
const updateExpense = async (req, res) => {
  try {
    const { id } = req.params; // from route param

    const {
      date,
      expenseCategory,
      itemName,
      amount,
      vendorName,
      gstApplicable,
      paymentMode,
      notesOrBill,
      store_id,
      storeProfile_id,
    } = req.body;

    // If new file uploaded, update with new file, otherwise keep old
    const expenseImage = req.file ? req.file.filename : undefined;

    const updatedExpense = await Expense.findByIdAndUpdate(
      id,
      {
        date,
        expenseCategory,
        itemName,
        amount,
        vendorName,
        gstApplicable,
        paymentMode,
        notesOrBill,
        store_id,
        storeProfile_id,
        ...(expenseImage && { expenseImage }), // only update if file uploaded
        updatedAt: moment.tz("Asia/Kolkata").toDate(),
      },
      { new: true } // return updated doc
    );

    if (!updatedExpense) {
      return res.status(404).json({ success: false, message: "Expense not found" });
    }

    res.status(200).json({ success: true, data: updatedExpense });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// Delete an expense
const deleteExpense = async (req, res) => {
  const _id = req.params.id;

  const deleted = await Expense.findByIdAndDelete(_id);

  if (!deleted) {
    return res.status(404).json({ success: false, message: "Expense not found" });
  }

  res.status(200).json({ success: true, message: "Expense deleted successfully" });
};

// Find an expense by ID
const findExpenseById = async (req, res) => {
  const _id = req.params.id;

  const expense = await Expense.findById(_id);

  if (!expense) {
    return res.status(404).json({ success: false, message: "Expense not found" });
  }

  res.status(200).json({ success: true, data: expense });
};



const filterExpenses = async (req, res) => {
  try {
    const {
      startDate,
      endDate,
      expenseCategory,
      gstApplicable,
      paymentMode,
      store_id,
      storeProfile_id,
    } = req.body;

    const filter = {
      store_id,
      storeProfile_id,
    };

    // Date filter
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) {
        filter.date.$gte = moment.tz(startDate, "Asia/Kolkata").startOf("day").toDate();
      }
      if (endDate) {
        filter.date.$lte = moment.tz(endDate, "Asia/Kolkata").endOf("day").toDate();
      }
    }

    // Category filter
    if (expenseCategory) {
      filter.expenseCategory = expenseCategory;
    }

    // GST filter (must be "true" or "false" string in query)
    if (gstApplicable !== undefined) {
      filter.gstApplicable = gstApplicable === "true";
    }

    // Payment mode filter
    if (paymentMode) {
      filter.paymentMode = paymentMode;
    }

    const expenses = await Expense.find(filter).sort({ date: -1 });

    return res.status(200).json({
      success: true,
      total: expenses.length,
      expenses,
    });
  } catch (error) {
    console.error("Error filtering expenses:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong",
      error: error.message,
    });
  }
};


const exportExpenses = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    let query = {};

    if (startDate && endDate) {
      query.date = {
        $gte: moment(startDate).startOf("day").toDate(),
        $lte: moment(endDate).endOf("day").toDate(),
      };
    }

    const expenses = await Expense.find(query)
      .populate("store_id", "storeName")
      .populate("storeProfile_id", "profileName")
      .lean();

    if (!expenses.length) {
      return res.status(404).json({
        success: false,
        message: "No expenses found for the given criteria",
      });
    }

    const formattedData = expenses.map((exp) => ({
      Date: moment(exp.date).format("DD MMM YYYY"),
      Category: exp.expenseCategory,
      Item: exp.itemName,
      Amount: exp.amount,
      GST: exp.gstApplicable ? "18%" : "–",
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
    console.error("Export Controller Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to export expenses",
      error: error.message,
    });
  }
};

const exportExpensesPDF = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    let query = {};

    if (startDate && endDate) {
      query.date = {
        $gte: moment(startDate).startOf("day").toDate(),
        $lte: moment(endDate).endOf("day").toDate(),
      };
    }

    const expenses = await Expense.find(query)
      .populate("store_id", "storeName")
      .populate("storeProfile_id", "profileName")
      .lean();

    if (!expenses.length) {
      return res.status(404).json({
        success: false,
        message: "No expenses found for the given criteria",
      });
    }

    const formattedData = expenses.map((exp) => ({
      Date: moment(exp.date).format("DD MMM YYYY"),
      Category: exp.expenseCategory,
      Item: exp.itemName,
      Amount: exp.amount,
      GST: exp.gstApplicable ? "18%" : "–",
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
    console.error("Export Controller Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to export expenses",
      error: error.message,
    });
  }
};

const uploadExpenseExcelData = async (req, res) => {
  try {
    const inserted = req.excelData;

    if (inserted.length >= 100) {
      // for example limit, you can change
      return res
        .status(400)
        .json({ error: "Expense count should be less than 100" });
    }

    for (const row of inserted) {
      const expense = new Expense({
        ...row,
        // ensure boolean conversion for gstApplicable
        gstApplicable:
          row.gstApplicable?.toString().toLowerCase() === "true" ? true : false,
        date: new Date(row.date), // convert to Date
      });
      await expense.save();
    }

    res.status(200).json({
      message: "Expenses inserted successfully",
      count: inserted.length,
      data: req.excelData,
    });
  } catch (error) {
    console.error("Expense Insert Error:", error);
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
