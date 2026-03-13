const XLSX = require("xlsx");
const fs = require("fs/promises");
const path = require("path");
const models = require("../../utils/schemaMap");
const { NodeClam } = require("clamscan");
const logger = require("../../logger");

module.exports = async function expenseExcelParser(req, res, next) {
  try {
    const schemaName = req.body.schema;
    const Model = models[schemaName];

    if (!Model) {
      return res.status(400).json({ error: "Invalid schema name" });
    }

    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const filePath = req.file.path;
    const fileExt = path.extname(req.file.originalname).toLowerCase();
    const mimeType = req.file.mimetype;

    // ✅ 1. Validate extension
    const allowedExtensions = [".xlsx", ".csv"];
    if (!allowedExtensions.includes(fileExt)) {
      await fs.unlink(filePath);
      return res.status(400).json({ error: "Only .csv or .xlsx files allowed" });
    }

    // ✅ 2. Validate MIME type
    const allowedMimeTypes = [
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "text/csv",
    ];
    if (!allowedMimeTypes.includes(mimeType)) {
      await fs.unlink(filePath);
      return res.status(400).json({ error: "Invalid file type" });
    }

    // ✅ 3. Optional virus scan
    try {
      const clamscan = await new NodeClam().init({
        remove_infected: true,
        scan_recursively: false,
        clamdscan: { socket: false, path: "clamscan" },
      });

      const { is_infected, viruses } = await clamscan.is_infected(filePath);
      if (is_infected) {
        await fs.unlink(filePath);
        return res.status(400).json({ error: "Infected file detected", viruses });
      }
    } catch (scanErr) {
      logger.warn("⚠️ Virus scan skipped:", scanErr.message);
    }

    // ✅ 4. Read Excel safely
    const workbook = XLSX.readFile(filePath, { raw: true });
    const sheetName = workbook.SheetNames[0];
    const rawJson = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);

    await fs.unlink(filePath); // delete temp file

    if (rawJson.length === 0) {
      return res.status(400).json({ error: "Excel/CSV file is empty" });
    }

    // ✅ 5. Row limit
    if (rawJson.length > 50) {
      return res.status(400).json({
        error: `You can upload a maximum of 50 rows at once. You tried to upload ${rawJson.length}.`,
      });
    }

    // ✅ 6. Sanitize formula/script-like content
    const sanitizeValue = (val) => {
      if (typeof val === "string" && /^[=+\-@]/.test(val.trim())) {
        return val.replace(/^[=+\-@]/, "");
      }
      return val;
    };

    // ✅ 7. Header mapping for Expenses
    const headerMap = {
      "Date": "date",
      "Expense Category": "expenseCategory",
      "Item Name": "itemName",
      "Amount": "amount",
      "Vendor Name": "vendorName",
      "GST Applicable": "gstApplicable",
      "Payment Mode": "paymentMode",
      "Notes Or Bill": "notesOrBill",
      "Expense Image": "expenseImage",
    };

    const normalizedData = rawJson.map((row) => {
      const newRow = {};
      for (const key in row) {
        const mappedKey = headerMap[key.trim()] || key;
        newRow[mappedKey] = sanitizeValue(row[key]);
      }
      return newRow;
    });

    // ✅ 8. Attach store info
    const store_id = req.body.store_id;
    const storeProfile_id = req.body.storeProfile_id;

    const enrichedData = normalizedData.map((row) => ({
      ...row,
      store_id,
      storeProfile_id,
    }));

    req.Model = Model;
    req.excelData = enrichedData;
    next();

  } catch (error) {
    logger.error("Expense Excel Parse Error:", error);
    return res.status(500).json({ error: "Failed to parse Excel/CSV file" });
  }
};
