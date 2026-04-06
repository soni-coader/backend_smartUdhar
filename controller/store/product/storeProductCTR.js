const path = require("path");

const Invoice = require(
  path.join(__dirname, "../../../models/store/invoice/invoice"),
);

const Product = require(
  path.join(__dirname, "../../../models/store/product/product"),
); // Adjust path as needed
const ProductHistory = require(
  path.join(__dirname, "../../../models/store/product/ProductHistory"),
); // Adjust path as needed

const mongoose = require("mongoose");
const ExcelJS = require("exceljs"); // Ensure you have exceljs installed for exporting to Excel
const PDFDocument = require("pdfkit");
const moment = require("moment-timezone");
const logger = require("../../../logger");

// Create Product
const createProduct = async (req, res) => {
  try {
    const {
      name,
      quantity, // quantity and min_quantity are used for stock management like out of 50 products, how many are available
      min_quantity,
      unit,
      sales_price,
      purchase_price,
      category,
      hsn_number,
      price_type,
      product_type,
    } = req.body;

    const store_id = req.store_id;
    const storeProfile_id = req.storeProfile_id;

    // Basic validation
    if (
      !name ||
      !unit ||
      !category ||
      !quantity ||
      !min_quantity ||
      !hsn_number ||
      !sales_price ||
      !purchase_price ||
      !price_type ||
      !product_type ||
      !store_id ||
      !storeProfile_id
    ) {
      return res.status(400).json({
        success: false,
        message: "All required fields must be provided",
      });
    }

    // If file uploaded, set image name
    let product_image = "";
    if (req.file) {
      product_image = req.file.filename;
    }

    const newProduct = new Product({
      ...req.body,
      product_image,
    });

    const savedProduct = await newProduct.save();

    // Save history
    await ProductHistory.create({
      product_id: savedProduct._id,
      changes: {
        before: null,
        after: savedProduct.toObject(),
      },
      action: "create",
      store_id: req.body?.store_id,
      storeProfile_id: req.body?.storeProfile_id,
      billing_date: req.body?.billing_date,
      received_date: req.body?.received_date,
      vendor_name: req.body?.vendor_name,
    });
    res.status(201).json({
      success: true,
      message: "Product created",
      product: savedProduct,
    });
  } catch (error) {
    logger.error("Error creating product:", error);
    res
      .status(500)
      .json({ success: false, message: "Internal Server Error", error });
  }
};

const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const _id = id; // id is product ID

    if (!mongoose.Types.ObjectId.isValid(_id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid product ID" });
    }

    const existingProduct = await Product.findById(_id);

    if (!existingProduct) {
      return res
        .status(404)
        .json({ success: false, message: "Product not found" });
    }

    // store check
    if (
      existingProduct.store_id != req.store_id &&
      existingProduct.storeProfile_id != req.storeProfile_id
    ) {
      return res.status(404).json({
        status: "failed",
        message: "authorized user",
      });
    }

    // Save history
    await ProductHistory.create({
      product_id: _id,
      changes: {
        before: existingProduct.toObject(),
        after: req.body,
      },
      action: "update",
      store_id: req.body?.store_id,
      storeProfile_id: req.body?.storeProfile_id,
      billing_date: req.body?.billing_date,
      received_date: req.body?.received_date,
      vendor_name: req.body?.vendor_name,
    });

    const { store_id, storeProfile_id, ...rest } = req.body;
    // Now update the product
    const updated = await Product.findByIdAndUpdate(id, rest, {
      new: true,
    });

    res.status(200).json({
      success: true,
      message: "Product updated",
      product: updated,
    });
  } catch (error) {
    logger.error("Error updating product:", error);
    res
      .status(500)
      .json({ success: false, message: "Internal Server Error", error });
  }
};

const getProductHistory = async (req, res) => {
  try {
    const { id } = req.params;
    const productId = id; // id is product ID

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid product ID" });
    }

    const history = await ProductHistory.find({
      product_id: productId,
      store_id: req.store_id,
      storeProfile_id: req.storeProfile_id,
    }) // Optional: populate updater info
      .sort({ updated_at: -1 }); // Most recent first

    if (history.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: "No history found for this product" });
    }

    res.status(200).json({
      success: true,
      message: "Product update history fetched successfully",
      count: history.length,
      history,
    });
  } catch (error) {
    logger.error("Error fetching product history:", error);
    res
      .status(500)
      .json({ success: false, message: "Internal Server Error", error });
  }
};

// 🗑️ Delete Product (with invoice check)
const deleteProduct = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { id } = req.params;
    const _id = id;

    if (!mongoose.Types.ObjectId.isValid(_id)) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    // 🔍 Check if product exists
    const product = await Product.findById(_id).session(session);
    if (!product) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    // 🔍 Check if any invoice contains this product
    const invoiceWithProduct = await Invoice.findOne({
      "products.productId": _id,
    }).session(session);

    if (invoiceWithProduct) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({
        success: false,
        message: `Cannot delete this product. It is linked to Invoice ID: ${invoiceWithProduct.invoiceId}.`,
        invoiceId: invoiceWithProduct.invoiceId,
      });
    }

    // 🗑 Delete Product History
    await ProductHistory.deleteMany({
      product_id: _id,
      store_id: req.store_id,
      storeProfile_id: req.storeProfile_id,
    }).session(session);

    // 🚮 Delete Product with store and storeProfile check
    await Product.findOneAndDelete({
      _id: _id,
      store_id: req.store_id,
      storeProfile_id: req.storeProfile_id,
    }).session(session);

    // ✅ Commit transaction
    await session.commitTransaction();
    session.endSession();

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();

    logger.error("Transaction Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

// Find Product by ID
const findProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const _id = id;

    if (!mongoose.Types.ObjectId.isValid(_id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid product ID" });
    }

    const product = await Product.findById(_id);

    // store check
    if (product.store_id != req.store_id && product.storeProfile_id != req.storeProfile_id) {
      return res.status(404).json({
        status: "failed",
        message: "authorized user",
      });
    }

    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: "Product not found" });
    }

    res.status(200).json({ success: true, product });
  } catch (error) {
    logger.error("Error finding product:", error);
    res
      .status(500)
      .json({ success: false, message: "Internal Server Error", error });
  }
};

// Get All Products
const getAllProducts = async (req, res) => {
  try {
    const store_id = req.store_id;
    const storeProfile_id = req.storeProfile_id;

    // Support both query string and body, fallback to defaults
    const page = parseInt(req.query?.page) || 1;
    const limit = parseInt(req.query?.limit) || 10;
    const skip = (page - 1) * limit;
    const product_type = req.query?.product_type || "";

    // Build filter
    const filter = { store_id, storeProfile_id };
    if (product_type) {
      filter.product_type = product_type;
    }

    // Optional date range filter
    if (req.query.startDate || req.query.endDate) {
      filter.created_at = {};
      if (req.query.startDate) {
        filter.created_at.$gte = new Date(req.query.startDate);
      }
      if (req.query.endDate) {
        // To include full end date day, set time to 23:59:59
        const end = new Date(req.query.endDate);
        end.setHours(23, 59, 59, 999);
        filter.created_at.$lte = end;
      }
    }

    const [products, total] = await Promise.all([
      Product.find(filter)
        .sort({ created_at: -1 }) // latest first
        .skip(skip)
        .limit(limit),
      Product.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      total,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      products,
    });
  } catch (error) {
    logger.error("Error fetching products:", error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error,
    });
  }
};

const searchProducts = async (req, res) => {
  try {
    const store_id = req.store_id;
    const storeProfile_id = req.storeProfile_id;
    const name = req.query?.name || "";
    const category = req.query?.category || "";

    const query = {
      store_id,
      storeProfile_id,
    };

    if (name) {
      query.$or = [
        { name: { $regex: name, $options: "iu" } },
        { category: { $regex: category, $options: "iu" } },
      ];
    }

    const products = await Product.find(query).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      total: products.length,
      products,
    });
  } catch (error) {
    logger.error("Error searching products:", error);
    res
      .status(500)
      .json({ success: false, message: "Internal Server Error", error });
  }
};

const uploadExcelData = async (req, res) => {
  try {
    const inserted = await req.Model.insertMany(req.excelData);
    res.status(200).json({
      message: "Data inserted successfully",
      count: inserted.length,
      data: req.excelData,
    });
  } catch (error) {
    logger.error("Insert Error:", error);
    res.status(500).json({ error: "Failed to insert data" });
  }
};

const exportProductsToExcel = async (req, res) => {
  try {
    const store_id = req.store_id;
    const storeProfile_id = req.storeProfile_id;
    const { month, year } = req.query; // pass month & year as query params

    let filter = { store_id, storeProfile_id };

    if (month && year) {
      // Calculate start and end date of that month in IST
      const startDate = moment
        .tz({ year, month: month - 1 }, "Asia/Kolkata")
        .startOf("month")
        .toDate();
      const endDate = moment
        .tz({ year, month: month - 1 }, "Asia/Kolkata")
        .endOf("month")
        .toDate();

      filter.created_at = { $gte: startDate, $lte: endDate };
    } else if (year && !month) {
      // Filter by whole year
      const startDate = moment
        .tz({ year }, "Asia/Kolkata")
        .startOf("year")
        .toDate();
      const endDate = moment
        .tz({ year }, "Asia/Kolkata")
        .endOf("year")
        .toDate();

      filter.created_at = { $gte: startDate, $lte: endDate };
    }

    const products = await Product.find(filter).lean();

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Products");

    worksheet.columns = [
      { header: "Name", key: "name", width: 20 },
      { header: "Quantity", key: "quantity", width: 10 },
      { header: "Min Quantity", key: "min_quantity", width: 15 },
      { header: "Unit", key: "unit", width: 10 },
      { header: "Sales Price", key: "sales_price", width: 15 },
      { header: "Purchase Price", key: "purchase_price", width: 15 },
      { header: "Category", key: "category", width: 20 },
      { header: "HSN Number", key: "hsn_number", width: 15 },
      { header: "Tax", key: "tax", width: 10 },
      { header: "Price Type", key: "price_type", width: 15 },
      { header: "Product Type", key: "product_type", width: 15 },
      { header: "Created At", key: "created_at", width: 20 },
    ];

    // Format created_at before adding rows
    const formattedProducts = products.map((p) => ({
      ...p,
      created_at: moment(p.created_at)
        .tz("Asia/Kolkata")
        .format("DD-MM-YYYY HH:mm"),
    }));

    worksheet.addRows(formattedProducts);

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", "attachment; filename=products.xlsx");

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    logger.error("Export failed:", error);
    res.status(500).json({ message: "Failed to export products", error });
  }
};

const exportProductsToPDF = async (req, res) => {
  try {
    const store_id = req.store_id;
    const storeProfile_id = req.storeProfile_id;
    const { month, year } = req.query; // pass month & year as query params

    let filter = { store_id, storeProfile_id };

    if (month && year) {
      // Calculate start and end date of that month in IST
      const startDate = moment
        .tz({ year, month: month - 1 }, "Asia/Kolkata")
        .startOf("month")
        .toDate();
      const endDate = moment
        .tz({ year, month: month - 1 }, "Asia/Kolkata")
        .endOf("month")
        .toDate();

      filter.created_at = { $gte: startDate, $lte: endDate };
    } else if (year && !month) {
      // Filter by whole year
      const startDate = moment
        .tz({ year }, "Asia/Kolkata")
        .startOf("year")
        .toDate();
      const endDate = moment
        .tz({ year }, "Asia/Kolkata")
        .endOf("year")
        .toDate();

      filter.created_at = { $gte: startDate, $lte: endDate };
    }

    const products = await Product.find(filter).lean();

    const doc = new PDFDocument({
      margin: 30,
      size: "A4",
      layout: "landscape",
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", "attachment; filename=products.pdf");

    doc.pipe(res);

    // Title
    doc.fontSize(16).text("Product List", { align: "center" });
    doc.moveDown();

    // Column headers and widths
    const columns = [
      { key: "name", label: "Name", width: 100 },

      { key: "quantity", label: "Qty", width: 40 },
      { key: "min_quantity", label: "Min Qty", width: 80 },
      { key: "unit", label: "Unit", width: 40 },
      { key: "sales_price", label: "Sales Price", width: 100 },
      { key: "purchase_price", label: "Purchase Price", width: 100 },
      { key: "category", label: "Category", width: 80 },
      { key: "hsn_number", label: "HSN", width: 80 },
      { key: "tax", label: "Tax", width: 40 },
      { key: "price_type", label: "Price Type", width: 60 },
      { key: "product_type", label: "Type", width: 60 },
    ];

    const tableTop = doc.y;
    const rowHeight = 25;
    let x = doc.page.margins.left;
    let y = tableTop;

    // Draw table header
    doc.font("Helvetica-Bold").fontSize(10);
    columns.forEach((col) => {
      doc.rect(x, y, col.width, rowHeight).stroke();
      doc.text(col.label, x + 5, y + 8, {
        width: col.width - 10,
        align: "left",
      });
      x += col.width;
    });

    y += rowHeight;

    // Draw table rows
    doc.font("Helvetica").fontSize(9);
    products.forEach((product) => {
      x = doc.page.margins.left;

      // Check if next row exceeds page height
      if (y + rowHeight > doc.page.height - doc.page.margins.bottom) {
        doc.addPage();
        y = doc.page.margins.top;

        // Redraw headers
        doc.font("Helvetica-Bold").fontSize(10);
        columns.forEach((col) => {
          doc.rect(x, y, col.width, rowHeight).stroke();
          doc.text(col.label, x + 5, y + 8, { width: col.width - 10 });
          x += col.width;
        });
        y += rowHeight;
        doc.font("Helvetica").fontSize(9);
      }

      x = doc.page.margins.left;
      columns.forEach((col) => {
        let text =
          product[col.key] !== undefined ? String(product[col.key]) : "";
        doc.rect(x, y, col.width, rowHeight).stroke();
        doc.text(text, x + 5, y + 8, {
          width: col.width - 10,
          height: rowHeight,
          ellipsis: true,
        });
        x += col.width;
      });

      y += rowHeight;
    });

    doc.end();
  } catch (error) {
    logger.error("PDF export failed:", error);
    res
      .status(500)
      .json({ message: "Failed to export products to PDF", error });
  }
};

module.exports = {
  createProduct,
  updateProduct,
  getProductHistory,
  deleteProduct,
  findProductById,
  getAllProducts,
  uploadExcelData,
  exportProductsToExcel,
  searchProducts,
  exportProductsToPDF,
};
