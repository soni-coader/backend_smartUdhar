// controllers/productController.js
const logger = require("../../../logger");
const Product = require("../../../models/store/product/product");

const getAllProducts = async (req, res) => {
  try {
    // Default to page 1 and limit 10 if not provided
    const { store_id, storeProfile_id } = req.params;


    // Default to page 1 and limit 10 if not provided
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // ✅ Build filter dynamically
    const filter = {};
    if (store_id) filter.store_id = store_id;
    if (storeProfile_id) filter.storeProfile_id = storeProfile_id;

    // Query with pagination
    const total = await Product.countDocuments(filter);
    const products = await Product.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("store_id", "mobile")            // fetch mobile from Store
      .populate("storeProfile_id", "businessName"); // fetch businessName from StoreProfile


    // Format response like customerController
    const formatted = products.map((prod) => ({
      _id: prod._id,
      name: prod.name,
      product_image: prod.product_image,
      quantity: prod.quantity,
      min_quantity: prod.min_quantity,
      sold_quantity: prod.sold_quantity,
      unit: prod.unit,
      sales_price: prod.sales_price,
      purchase_price: prod.purchase_price,
      category: prod.category,
      hsn_number: prod.hsn_number,
      tax: prod.tax,
      price_type: prod.price_type,
      product_type: prod.product_type,
      createdAt: prod.created_at,
      updatedAt: prod.updated_at,

      // Joined data
      storeMobile: prod.store_id?.mobile || null,
      businessName: prod.storeProfile_id?.businessName || null,
    }));

    return res.status(200).json({
      success: true,
      total,
      products: formatted,
    });
  } catch (error) {
    logger.error("Unable to fetch products list", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching products",
      error: error.message,
    });
  }
};

module.exports = { getAllProducts };
