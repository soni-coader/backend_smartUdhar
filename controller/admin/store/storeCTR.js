// Create Invoice
const mongoose = require("mongoose");
const path = require("path");
const logger = require("../../../logger");

 
const Store = require(path.join(__dirname, "../../../models/store/auth/store"));
 
// Dashboard Export with Pagination
const StoreList = async (req, res) => {
  try {
    // Default values if query params not provided
    const page = parseInt(req.query.page) || 1;       // current page (default 1)
    const limit = parseInt(req.query.limit) || 10;    // records per page (default 10)

    // Calculate skip
    const skip = (page - 1) * limit;

    // Fetch total count
    const total = await Store.countDocuments();

    // Fetch paginated data
    const storeList = await Store.find()
      .skip(skip)
      .limit(limit)
      .sort({ created_at: -1 }); // optional sorting (latest first)

    res.status(200).json({
      status: "success",
      message: "Dashboard data fetched successfully",
      count: storeList.length,
      total, // total records in DB
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      data: storeList,
    });
  } catch (error) {
    logger.error("Unable to fetch store list", error);
    res.status(500).json({ status: "error", message: "Internal Server Error" });
  }
};

module.exports = { 
  StoreList, 
};
