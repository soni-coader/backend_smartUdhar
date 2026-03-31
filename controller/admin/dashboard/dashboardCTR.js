const path = require("path");
const logger = require("../../../logger");

const Invoice = require(path.join(
  __dirname,
  "../../../models/store/invoice/invoice"
));

const Store = require(path.join(
  __dirname,
  "../../../models/store/auth/store"
));

const customer = require(path.join(
  __dirname,
  "../../../models/store/customer/customer"
));

const moment = require("moment-timezone");

/**
 * Aggregate paid/pending/total for a month from invoice docs (same rules as before).
 */
function computeMonthlySums(invoices) {
  let totalSum = 0;
  let paidSum = 0;
  let pendingSum = 0;

  for (const invoice of invoices) {
    totalSum += invoice.total || 0;
    const status = invoice.paymentMode;

    if (status && status.toLowerCase() === "cash") {
      paidSum += invoice.total || 0;
    } else if (status && status.toLowerCase() === "debt") {
      const milestones = invoice.milestones || [];
      for (const milestone of milestones) {
        if (milestone.status && milestone.status.toLowerCase() === "paid") {
          paidSum += milestone.amount || 0;
        }
        if (milestone.status && milestone.status.toLowerCase() !== "paid") {
          pendingSum += milestone.amount || 0;
        }
      }
    }
  }

  return { totalSum, paidSum, pendingSum };
}

/**
 * GET /admin/dashboard-export
 * Query:
 *   mode=counts  — only storecount & customerCount (no invoice scan)
 *   mode=metrics — monthly totalSum, paidSum, pendingSum (requires year & month); lean payload, no raw invoices
 */
const dashboardExport = async (req, res) => {
  try {
    const mode = String(req.query.mode || "metrics").toLowerCase();

    if (mode === "counts") {
      const storecount = await Store.countDocuments();
      const customerCount = await customer.countDocuments();
      return res.status(200).json({
        status: "success",
        message: "Counts fetched successfully",
        storecount,
        customerCount,
      });
    }

    const { year, month } = req.query;

    if (!year || !month) {
      return res.status(400).json({
        success: false,
        message:
          "Provide year and month (e.g. ?year=2026&month=1), or use mode=counts for totals only.",
      });
    }

    const yearNum = parseInt(year, 10);
    const monthNum = parseInt(month, 10);

    const startOfMonth = moment(`${yearNum}-${monthNum}`, "YYYY-M")
      .startOf("month")
      .toDate();
    const endOfMonth = moment(`${yearNum}-${monthNum}`, "YYYY-M")
      .endOf("month")
      .toDate();

    const matchCondition = {
      createdAt: { $gte: startOfMonth, $lte: endOfMonth },
    };

    const invoices = await Invoice.find(matchCondition)
      .select("total paymentMode milestones")
      .lean();

    const { totalSum, paidSum, pendingSum } = computeMonthlySums(invoices);

    return res.status(200).json({
      status: "success",
      message: "Dashboard metrics fetched successfully",
      totalInvoice: invoices.length,
      totalSum,
      paidSum,
      pendingSum,
    });
  } catch (error) {
    logger.error("Dashboard Export Error:", error);
    res.status(500).json({ status: "error", message: "Internal Server Error" });
  }
};

module.exports = {
  dashboardExport,
};
