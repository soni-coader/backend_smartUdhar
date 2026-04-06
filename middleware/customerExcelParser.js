const XLSX = require("xlsx");
const fs = require("fs/promises");
const path = require("path");
const mime = require("mime-types");
const models = require("../utils/schemaMap");
const { NodeClam } = require("clamscan");
const logger = require("../logger");
const mongoose = require("mongoose");

module.exports = async function customerExcelParser(req, res, next) {
  try {
    const schemaName = req.body.schema;
    const Model = models[schemaName];

    if (!Model) return res.status(400).json({ error: "Invalid schema name." });
    if (!req.file) return res.status(400).json({ error: "No file uploaded." });

    const filePath = req.file.path;
    const fileExt = path.extname(req.file.originalname).toLowerCase();
    const mimeType = mime.lookup(req.file.originalname) || req.file.mimetype;

    // ✅ Validate file extension
    const allowedExtensions = [".xlsx", ".csv"];
    if (!allowedExtensions.includes(fileExt)) {
      await fs.unlink(filePath);
      return res.status(400).json({ error: "Only .csv or .xlsx files allowed." });
    }

    // ✅ Validate MIME type
    const allowedMimeTypes = [
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "text/csv",
    ];
    if (!allowedMimeTypes.includes(mimeType)) {
      await fs.unlink(filePath);
      return res.status(400).json({ error: "Invalid file MIME type." });
    }

    // ✅ Optional Virus Scan (ClamAV)
    try {
      const clamscan = await new NodeClam().init({
        clamdscan: { socket: false, path: "clamscan" },
      });
      const { is_infected, viruses } = await clamscan.is_infected(filePath);

      if (is_infected) {
        await fs.unlink(filePath);
        return res.status(400).json({ error: "File contains a virus.", viruses });
      }
    } catch (scanErr) {
      logger.warn("⚠️ ClamAV scan skipped or not configured properly:", scanErr.message);
    }

    // ✅ Limit file size (max 5MB)
    if (req.file.size > 5 * 1024 * 1024) {
      await fs.unlink(filePath);
      return res.status(400).json({ error: "File too large. Max 5MB allowed." });
    }

    // ✅ Read workbook safely
    const workbook = XLSX.readFile(filePath, { raw: true });
    const sheetName = workbook.SheetNames[0];
    const rawJson = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: "" });

    await fs.unlink(filePath); // delete after reading

    if (!rawJson.length) return res.status(400).json({ error: "Excel/CSV file is empty." });

    // ✅ Header mapping (case-insensitive)
    const headerMap = {
      name: "name",
      mobile: "mobile",
      email: "email",
      address: "address",
      pin: "pin",
      city: "city",
      state: "state",
      "aadhar card number": "aadharCardNumber",
      "pan number": "panNumber",
      "company name": "companyName",
      "gst number": "gstNumber",
    };

    const normalizeHeader = (key) =>
      key?.trim().toLowerCase().replace(/\s+/g, " ");

    // ✅ Sanitize values (prevent scripts/formulas)
    const sanitizeValue = (val) => {
      if (typeof val === "string") {
        if (val.startsWith("=") || /<script.*?>/i.test(val)) return "";
        return val.replace(/<[^>]*>?/gm, "");
      }
      return val;
    };

    const normalizedData = rawJson.map((row) => {
      const newRow = {};
      for (const key in row) {
        const mappedKey = headerMap[normalizeHeader(key)] || key;
        newRow[mappedKey] = sanitizeValue(row[key]);
      }
      return newRow;
    });

    // ✅ Check required fields
    const requiredFields = ["name", "mobile"];
    const invalidRows = normalizedData.filter((r) =>
      requiredFields.some((f) => !r[f])
    );

    if (invalidRows.length)
      return res.status(400).json({
        error: "Some rows missing required fields (name or mobile).",
      });

    // ✅ Add store info
    const store_id = req.store_id;
    const storeProfile_id = req.storeProfile_id;
    if (!store_id || !mongoose.Types.ObjectId.isValid(store_id)) {
      return res.status(400).json({ success: false, message: "Invalid store_id" });
    }
    if (!storeProfile_id || !mongoose.Types.ObjectId.isValid(storeProfile_id)) {
      return res.status(400).json({ success: false, message: "Invalid storeProfile_id" });
    }
    const enrichedData = normalizedData.map((r) => ({
      ...r,
      store_id,
      storeProfile_id,
    }));

    // ✅ Split large data into chunks
    const chunkSize = 1000;
    const chunks = [];
    for (let i = 0; i < enrichedData.length; i += chunkSize)
      chunks.push(enrichedData.slice(i, i + chunkSize));

    req.Model = Model;
    req.excelData = chunks;

    next();
  } catch (error) {
    logger.error("Excel Parse Error:", error);
    res.status(500).json({ error: "Failed to parse Excel/CSV file." });
  }
};
