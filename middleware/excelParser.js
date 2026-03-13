const XLSX = require("xlsx");
const path = require("path");
const fs = require("fs/promises");
const models = require("../utils/schemaMap");
const { NodeClam } = require("clamscan");
const logger = require("../logger");

module.exports = async function excelParser(req, res, next) {
  try {
    const schemaName = req.body.schema;
    const Model = models[schemaName];

    if (!Model) {
      return res.status(400).json({ error: "Invalid schema name" });
    }

    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const filePath = path.join(__dirname, "..", req.file.path);
    const fileExt = path.extname(req.file.originalname).toLowerCase();
    const mimeType = req.file.mimetype;

    // ✅ 1. Validate extension
    const allowedExtensions = [".xlsx", ".csv"];
    if (!allowedExtensions.includes(fileExt)) {
      await fs.unlink(filePath);
      return res.status(400).json({ error: "Only .csv and .xlsx files are allowed" });
    }

    // ✅ 2. Validate MIME type
    const allowedMimeTypes = [
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "text/csv"
    ];
    if (!allowedMimeTypes.includes(mimeType)) {
      await fs.unlink(filePath);
      return res.status(400).json({ error: "Invalid file type" });
    }

    // ✅ 3. Optional virus scan
    try {
      const clamscan = await new NodeClam().init({
        remove_infected: true, // automatically delete infected file
        scan_recursively: false,
        clamdscan: { socket: false, path: "clamscan" }
      });

      const { is_infected, viruses } = await clamscan.is_infected(filePath);
      if (is_infected) {
        await fs.unlink(filePath);
        return res.status(400).json({ error: "Infected file detected", viruses });
      }
    } catch (scanErr) {
      logger.warn("⚠️ Virus scan skipped:", scanErr.message);
    }

    // ✅ 4. Read the Excel/CSV safely
    const workbook = XLSX.readFile(filePath, { raw: true });
    const sheetName = workbook.SheetNames[0];
    const rawJson = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
    await fs.unlink(filePath); // delete temp file after reading

    if (rawJson.length === 0) {
      return res.status(400).json({ error: "Excel/CSV file is empty" });
    }

    // ✅ 5. Row limit check
    if (rawJson.length > 50) {
      return res.status(400).json({
        error: `You can upload a maximum of 50 rows at once. You tried to upload ${rawJson.length}.`
      });
    }

    // ✅ 6. Sanitize cell contents (remove formulas/scripts)
    const sanitizeValue = (val) => {
      if (typeof val === "string" && /^[=+\-@]/.test(val.trim())) {
        return val.replace(/^[=+\-@]/, ""); // remove risky formula prefix
      }
      return val;
    };

    // ✅ 7. Header mapping
    const headerMap = {
      "Name": "name",
      "Quantity": "quantity",
      "Min Quantity": "min_quantity",
      "Unit": "unit",
      "Sales Price": "sales_price",
      "Purchase Price": "purchase_price",
      "Category": "category",
      "HSN Number": "hsn_number",
      "Tax": "tax",
      "Price Type": "price_type",
      "Product Type": "product_type"
    };

    const normalizedData = rawJson.map(row => {
      const newRow = {};
      for (const key in row) {
        const mappedKey = headerMap[key.trim()] || key;
        newRow[mappedKey] = sanitizeValue(row[key]);
      }
      return newRow;
    });

    // ✅ 8. Attach store IDs
    const store_id = req.body.store_id;
    const storeProfile_id = req.body.storeProfile_id;

    const enrichedData = normalizedData.map(row => ({
      ...row,
      store_id,
      storeProfile_id,
    }));

    req.Model = Model;
    req.excelData = enrichedData;
    next();

  } catch (error) {
    logger.error("Excel Parse Error:", error);
    return res.status(500).json({ error: "Failed to parse Excel/CSV file" });
  }
};
