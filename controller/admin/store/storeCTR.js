const path = require("path");
const logger = require("../../../logger");

 
const Store = require(path.join(__dirname, "../../../models/store/auth/store"));
 
// Dashboard Export with Pagination
const StoreList = async (req, res) => {
  try {
    // Default values if query params not provided
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const searchRaw = typeof req.query.search === "string" ? req.query.search.trim() : "";

    const skip = (page - 1) * limit;

    let filter = {};
    if (searchRaw) {
      const escaped = searchRaw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      filter = {
        $or: [{ mobile: { $regex: regex } }, { roles: { $regex: regex } }],
      };
    }

    const total = await Store.countDocuments(filter);

    const storeList = await Store.find(filter)
      .skip(skip)
      .limit(limit)
      .sort({ created_at: -1 });

    res.status(200).json({
      status: "success",
      message: "Dashboard data fetched successfully",
      count: storeList.length,
      total, // total records in DB
      currentPage: page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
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
