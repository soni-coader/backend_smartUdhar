/**
 * Admin-only helpers: lookup vendor stores / business profiles without using store routes.
 */
const path = require("path");
const common = require(path.join(__dirname, "../../../helper/common"));
const Store = require(path.join(__dirname, "../../../models/store/auth/store"));
const Profile = require(path.join(__dirname, "../../../models/store/profile/profile"));

const lookupStoresByMobile = async (req, res) => {
  try {
    const { mobile } = req.body;
    if (mobile == null || String(mobile).trim() === "") {
      return res.status(400).json({
        status: "failed",
        message: "mobile is required",
      });
    }
    const store = await Store.find({ mobile: String(mobile).trim() });
    return res.status(200).json({
      status: "success",
      message: "Data fetch successful",
      store,
    });
  } catch (error) {
    return res.status(500).json({
      status: "failed",
      message: "Unable to fetch stores",
    });
  }
};

const listBusinessProfilesForStore = async (req, res) => {
  try {
    const { store_id } = req.params;
    if (!common.isValidObjectId(store_id)) {
      return res.status(400).json({ status: "failed", message: "Invalid store ID" });
    }

    const { page = 1, limit = 10, startDate, endDate } = req.query;
    const pageInt = parseInt(page, 10);
    const limitInt = parseInt(limit, 10);
    const skip = (pageInt - 1) * limitInt;

    const filter = { store_id };

    if (startDate || endDate) {
      filter.created_at = {};
      if (startDate) filter.created_at.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.created_at.$lte = end;
      }
    }

    const [profiles, totalCount] = await Promise.all([
      Profile.find(filter)
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(limitInt),
      Profile.countDocuments(filter),
    ]);

    return res.status(200).json({
      status: "success",
      message: "All profiles retrieved successfully",
      total: totalCount,
      page: pageInt,
      totalPages: Math.ceil(totalCount / limitInt) || 1,
      data: profiles,
    });
  } catch (error) {
    return res.status(500).json({
      status: "error",
      message: "Internal server error",
      error: error.message,
    });
  }
};

module.exports = {
  lookupStoresByMobile,
  listBusinessProfilesForStore,
};
