const SmartScoreSnapShot = require("../../../models/store/creditScore/smartScoreSnapShot");
const moment = require("moment-timezone");

function parseDateOrNull(value) {
  if (!value) return null;
  const m = moment.tz(value, "Asia/Kolkata");
  return m.isValid() ? m.toDate() : null;
}

function getDefaultRange() {
  const endDate = moment().tz("Asia/Kolkata").endOf("day").toDate();
  const startDate = moment()
    .tz("Asia/Kolkata")
    .subtract(6, "months")
    .startOf("day")
    .toDate();
  return { startDate, endDate };
}

// GET /snapshot/:store_id/:storeProfile_id/:customer_id
// GET /snapshot/:store_id/:storeProfile_id/:customer_id/:startDate/:endDate
// Also supports query params: ?startDate=...&endDate=...
async function fetchSnapshot(req, res) {
  const { store_id, storeProfile_id, customer_id, startDate, endDate } =
    req.params || {};

  const queryStart =
    parseDateOrNull(req.query?.startDate) || parseDateOrNull(startDate);
  const queryEnd =
    parseDateOrNull(req.query?.endDate) || parseDateOrNull(endDate);

  const { startDate: defaultStart, endDate: defaultEnd } = getDefaultRange();
  const rangeStart = queryStart || defaultStart;
  const rangeEnd = queryEnd || defaultEnd;

  if (!customer_id || !store_id || !storeProfile_id) {
    return res.status(400).json({
      status: "error",
      message: "customer_id, store_id, storeProfile_id are required",
    });
  }

  if (!rangeStart || !rangeEnd) {
    return res.status(400).json({
      status: "error",
      message: "Invalid startDate or endDate",
    });
  }

 
  const snapshots = await SmartScoreSnapShot.find({
    customerId: customer_id,
    store_id,
    storeProfile_id,
    month: { $gte: rangeStart, $lte: rangeEnd },
  })
    .sort({ month: -1 })
    .lean();

  return res.status(200).json({
    status: "success",
    message: "Snapshot fetched successfully",
    startDate: rangeStart,
    endDate: rangeEnd,
    count: snapshots.length,
    data: snapshots,
  });
}

module.exports = {
  fetchSnapshot
};