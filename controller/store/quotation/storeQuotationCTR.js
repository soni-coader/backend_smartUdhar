const path = require("path");
const common = require("../../../helper/common");
const logger = require("../../../logger");
const Quotation = require(path.join(
  __dirname,
  "../../../models/store/quotation/quotation"
));
const QuotationCounter = require(path.join(
  __dirname,
  "../../../models/store/quotation/quotationcnt"
));

const createQuotation = async (req, res) => {
  try {
    const { store_id, storeProfile_id } = req.body;
    if (!common.isValidObjectId(store_id)) {
      return res.status(400).json({ success: false, message: "Invalid store ID" });
    }
    if (!common.isValidObjectId(storeProfile_id)) {
      return res.status(400).json({ success: false, message: "Invalid store profile ID" });
    }
    const newQuotation = await Quotation.create({ store_id, storeProfile_id,...req.body });
    res.status(201).json({ success: true, data: newQuotation });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "service not available",
      error: error.message,
    });
  }
};

const getAllQuotations = async (req, res) => {
  try {
    const store_id = req.store_id;
    const storeProfile_id = req.storeProfile_id;
    if (!common.isValidObjectId(store_id) || !common.isValidObjectId(storeProfile_id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid store ID or store profile ID",
      });
    }
    const { page = 1, limit = 10, startDate, endDate, searchQuery } = req.query;
    const pageInt = parseInt(page, 10);
    const limitInt = parseInt(limit, 10);
    const skip = (pageInt - 1) * limitInt;

    const filter = { store_id, storeProfile_id };

    if (searchQuery) {
      const q = String(searchQuery).trim();
      if (q) {
        filter.$or = [
          { name: { $regex: q, $options: "i" } },
          { phone: { $regex: q, $options: "i" } },
          { quotationId: { $regex: q, $options: "i" } },
        ];
      }
    }

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const [quotations, totalCount] = await Promise.all([
      Quotation.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitInt),
      Quotation.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      currentPage: pageInt,
      totalPages: Math.ceil(totalCount / limitInt) || 1,
      total: totalCount,
      data: quotations,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

const findQuotationById = async (req, res) => {
  try {
    const { id } = req.params;
    const store_id = req.store_id;
    const storeProfile_id = req.storeProfile_id;
    if (!common.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid ID" });
    }
    const quotation = await Quotation.findOne({ _id: id, store_id, storeProfile_id });
    if (!quotation) {
      return res.status(404).json({ success: false, message: "Quotation not found" });
    }
    res.status(200).json({ success: true, data: quotation });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

const updateQuotation = async (req, res) => {
  try {
    const { id } = req.params;
    if (!common.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid ID" });
    }
    const store_id_req = req.store_id;
    const storeProfile_id_req = req.storeProfile_id;

    // Validate trusted IDs (not from body)
    if (
      !common.isValidObjectId(store_id_req) ||
      !common.isValidObjectId(storeProfile_id_req)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid store ID or store profile ID",
      });
    }

    // Remove restricted fields from body
    const { store_id, storeProfile_id, ...rest } = req.body;

    // Update safely
    const updated = await Quotation.findOneAndUpdate(
      {
        _id: id,
        store_id: store_id_req,
        storeProfile_id: storeProfile_id_req,
      },
      rest, // ✅ correct
      {
        new: true,
        runValidators: true,
      }
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: "Quotation not found" });
    }
    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "service not available",
      error: error.message,
    });
  }
};

const deleteQuotation = async (req, res) => {
  try {
    const { id } = req.params;
    if (!common.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid ID" });
    }
    const store_id_req = req.store_id;
    const storeProfile_id_req = req.storeProfile_id;
    if (!common.isValidObjectId(store_id_req) || !common.isValidObjectId(storeProfile_id_req)) {
      return res.status(400).json({
        success: false,
        message: "Invalid store ID or store profile ID",
      });
    }
    const deleted = await Quotation.findOneAndDelete({ _id: id, store_id:store_id_req,storeProfile_id:storeProfile_id_req });
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Quotation not found" });
    }
    res.status(200).json({ success: true, message: "Quotation deleted successfully" });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

const findQuotationSequenceValue = async (req, res) => {
  try {
    const storeProfile_id = req.storeProfile_id;
    if (!common.isValidObjectId(storeProfile_id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid storeProfile_id",
      });
    }

    const counterDoc = await QuotationCounter.findOne({ storeProfile_id });

    if (!counterDoc) {
      return res
        .status(404)
        .json({ status: "error", message: "storeProfile_id not found" });
    }

    const padded = String(counterDoc.seq).padStart(8, "0");
    const nextPadded = String(counterDoc.seq + 1).padStart(8, "0");

    return res.status(200).json({
      status: "success",
      lastQuotationId: `QUO-${padded}`,
      NextQuotationId: `QUO-${nextPadded}`,
    });
  } catch (error) {
    logger.error("Unable to find quotation sequence value", error);
    return res
      .status(500)
      .json({ status: "error", message: "Internal Server Error" });
  }
};

module.exports = {
  createQuotation,
  getAllQuotations,
  findQuotationById,
  updateQuotation,
  deleteQuotation,
  findQuotationSequenceValue,
};
