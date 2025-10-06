var express = require("express");
var router = express.Router();
const multer = require("multer");
const path = require("path");
const asyncHandler = require("../../../middleware/async");
const common = require("../../../helper/common");
const exportToExcel = require("../../../middleware/expense/exportExcel");
const exportToPDF = require("../../../middleware/expense/exportPDF");
const uploadExcel = require("../../../middleware/expense/uploadExcelImage");

const {
  createExpense,
  updateExpense,
  deleteExpense,
  findExpenseById,
  getAllExpenses,
  filterExpenses,
  exportExpenses,
  exportExpensesPDF,
  uploadExpenseExcelData
} = require("../../../controller/store/expense/storeExpenseCTR");
const expenseExcelParser = require("../../../middleware/expense/expenseExcelParser");

// Protected Routes
router.post(
  "/store-expense/create",
  common.tokenmiddleware,
  uploadExcel.single("expenseImage"),
  asyncHandler(createExpense)
);
router.get(
  "/store-expense/find-all/:store_id/:storeProfile_id",
  common.tokenmiddleware,
  asyncHandler(getAllExpenses)
);
router.put(
  "/store-expense/update/:id",
  common.tokenmiddleware,
  uploadExcel.single("expenseImage"),
  asyncHandler(updateExpense)
);
router.delete(
  "/store-expense/delete/:id",
  common.tokenmiddleware,
  asyncHandler(deleteExpense)
);
router.get(
  "/store-expense/findBy-id/:id",
  common.tokenmiddleware,
  asyncHandler(findExpenseById)
);
router.post(
  "/store-expense/filter",
  common.tokenmiddleware,
  asyncHandler(filterExpenses)
);

// export excel
router.get(
  "/store-expense/export-excel",
  common.tokenmiddleware,
  asyncHandler(exportExpenses),
  exportToExcel
);

router.get(
  "/store-expense/export-pdf",
  common.tokenmiddleware,
  asyncHandler(exportExpensesPDF),
  exportToPDF
);
 
// Excel upload route
const upload = multer({
  dest: path.join(__dirname, "../../../assets/uploadExpenseImage")
});
router.post(
  "/store-expense/upload-excel",
  common.tokenmiddleware, 
  upload.single("excelFile"), 
  expenseExcelParser,
  uploadExpenseExcelData
);

module.exports = router;
