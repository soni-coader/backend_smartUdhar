const SmartScoreSnapShot = require("../../../models/store/creditScore/smartScoreSnapShot");
const ShopScoreSnapShot = require("../../../models/store/creditScore/shopScoreSnapShot");
const {
  getAnchoredFrame,
} = require("../../../controller/store/creditScore/smarScoreCTR");
const moment = require("moment-timezone");

const DEFAULT_LAST_MONTHS = 6;

function parseDateOrNull(value) {
  if (!value) return null;
  const m = moment.tz(value, "Asia/Kolkata");
  return m.isValid() ? m.toDate() : null;
}

/** Us date ko include karke last N frame start dates. Date nahi diya to aaj se last N. */
function getLastNFrameStartDatesFromDate(n, fromDate) {
  const base = fromDate ? moment(fromDate).tz("Asia/Kolkata") : moment().tz("Asia/Kolkata");
  const seen = new Set();
  const startDates = [];
  for (let i = 0; i < n; i++) {
    const d = base.clone().subtract(i, "month");
    const frame = getAnchoredFrame(d);
    const key = frame.frameId || frame.startDate.getTime();
    if (seen.has(key)) continue;
    seen.add(key);
    startDates.push(frame.startDate);
  }
  return startDates;
}

// GET /snapshot/:store_id/:storeProfile_id/:customer_id
// Optional: ?date=... (YYYY-MM-DD) — is date ko include karke last 6 months. Na diya to aaj se last 6.
async function fetchSnapshot(req, res) {
  const { customer_id, date } = req.params || {};
  const store_id = req.store_id;
  const storeProfile_id = req.storeProfile_id;
  const queryDate = parseDateOrNull(req.query?.date) || parseDateOrNull(date);

  if (!customer_id || !store_id || !storeProfile_id) {
    return res.status(400).json({
      status: "error",
      message: "customer_id, store_id, storeProfile_id are required",
    });
  }

  const fromDate = queryDate || undefined;
  const frameStartDates = getLastNFrameStartDatesFromDate(DEFAULT_LAST_MONTHS, fromDate);
  const monthMatch = { $in: frameStartDates };

  const snapshots = await SmartScoreSnapShot.find({
    customerId: customer_id,
    store_id,
    storeProfile_id,
    month: monthMatch,
  })
    .sort({ month: -1 })
    .lean();

  return res.status(200).json({
    status: "success",
    message: "Snapshot fetched successfully",
    date: fromDate || moment().tz("Asia/Kolkata").toDate(),
    lastMonths: DEFAULT_LAST_MONTHS,
    count: snapshots.length,
    data: snapshots,
  });
}

// GET shop-score/snapshot/:store_id/:storeProfile_id — us date ko include karke last 6 months
async function fetchShopSnapshot(req, res) {
  const {   date } = req.params || {};
  const store_id = req.store_id;
  const storeProfile_id = req.storeProfile_id;
  const queryDate = parseDateOrNull(req.query?.date) || parseDateOrNull(date);

  if (!store_id || !storeProfile_id) {
    return res.status(400).json({
      status: "error",
      message: "store_id, storeProfile_id are required",
    });
  }

  const fromDate = queryDate || undefined;
  const frameStartDates = getLastNFrameStartDatesFromDate(DEFAULT_LAST_MONTHS, fromDate);
  const monthMatch = { $in: frameStartDates };

  const snapshots = await ShopScoreSnapShot.find({
    store_id,
    storeProfile_id,
    month: monthMatch,
  })
    .sort({ month: -1 })
    .lean();

  return res.status(200).json({
    status: "success",
    message: "Shop score snapshot fetched successfully",
    date: fromDate || moment().tz("Asia/Kolkata").toDate(),
    lastMonths: DEFAULT_LAST_MONTHS,
    count: snapshots.length,
    data: snapshots,
  });
}

module.exports = {
  fetchSnapshot,
  fetchShopSnapshot,
};
