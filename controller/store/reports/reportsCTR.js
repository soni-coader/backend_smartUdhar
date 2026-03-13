const mongoose = require("mongoose");
const path = require("path");
const moment = require("moment-timezone");
const logger = require("../../../logger");
const common = require("../../../helper/common");
const Invoice = require(path.join(
    __dirname,
    "../../../models/store/invoice/invoice"
));


// Dashboard Export
const fetchReports = async (req, res) => {
    try {
        const store_id = req.params.store_id;
        const storeProfile_id = req.params.storeProfile_id;
        if (!common.isValidObjectId(store_id) || !common.isValidObjectId(storeProfile_id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid store ID or store profile ID",
            });
        }
        // Define the match condition based on filterType
        let matchCondition = {};

        // Get year & month from query params (or body/params depending on your design)
        const { year, month } = req.query; // e.g. ?year=2025&month=2

        if (!year || !month) {
            return res.status(400).json({
                success: false,
                message: "Please provide both year and month in query parameters",
            });
        }

        // Ensure numeric values
        const yearNum = parseInt(year);
        const monthNum = parseInt(month);

        // Get start and end of that month
        const startOfMonth = moment(`${yearNum}-${monthNum}`, "YYYY-M")
            .startOf("month")
            .toDate();

        const endOfMonth = moment(`${yearNum}-${monthNum}`, "YYYY-M")
            .endOf("month")
            .toDate();

        matchCondition = {
            createdAt: { $gte: startOfMonth, $lte: endOfMonth },
            store_id,
            storeProfile_id,
        };

        const invoices = await Invoice.find(matchCondition).lean();
        let paidInvoice = [];
        let debtInvoice = [];
        
        invoices.forEach((inv) => {
            const status = inv.paymentMode;
            if (status && status.toLowerCase() === "cash") {
                paidInvoice.push(inv);
            }
            if(status && status.toLowerCase() === "debt") {
                debtInvoice.push(inv);
            }
        });

        
        res.status(200).json({
            status: "success",
            message: "Dashboard data fetched successfully",
            paidInvoice: paidInvoice,
            debtInvoice: debtInvoice,
            
        });
    } catch (error) {
        logger.error("Unable to fetch reports", error);
        res.status(500).json({ status: "error", message: "Internal Server Error" });
    }
};

module.exports = {
    fetchReports,
};