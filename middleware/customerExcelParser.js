const XLSX = require("xlsx");
const fs = require("fs");
const models = require("../utils/schemaMap");

module.exports = async function customerExcelParser(req, res, next) {
  try {
    const schemaName = req.body.schema;
    const Model = models[schemaName];

    if (!Model) {
      return res.status(400).json({ error: "Invalid schema name" });
    }

    // ✅ Use multer's path directly (it's already absolute)
    const filePath = req.file.path;
    const fileExt = req.file.originalname.split(".").pop().toLowerCase();

    const allowedExtensions = ["xlsx", "csv"];
    if (!allowedExtensions.includes(fileExt)) {
      fs.unlinkSync(filePath);
      return res
        .status(400)
        .json({ error: "Only .csv and .xlsx files are allowed" });
    }

    const workbook = XLSX.readFile(filePath, { raw: true });
    const sheetName = workbook.SheetNames[0];
    const rawJson = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);

    fs.unlinkSync(filePath); // remove temp file

    if (rawJson.length === 0) {
      return res.status(400).json({ error: "Excel/CSV file is empty" });
    }

    // ✅ Header mapping
    const headerMap = {
      "Name": "name",
      "Mobile": "mobile",
      "Email": "email",
      "Address": "address",
      "PIN": "pin",
      "City": "city",
      "State": "state",
      "Aadhar Card Number": "aadharCardNumber",
      "PAN Number": "panNumber",
      "Company Name": "companyName",
      "GST Number": "gstNumber"
    };

    // ✅ Normalize header keys
    const normalizedData = rawJson.map(row => {
      const newRow = {};
      for (const key in row) {
        const mappedKey = headerMap[key] || key;
        newRow[mappedKey] = row[key];
      }
      return newRow;
    });

    // ✅ Append store identifiers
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
    console.error("Excel Parse Error:", error);
    return res.status(500).json({ error: "Failed to parse Excel/CSV file" });
  }
};
