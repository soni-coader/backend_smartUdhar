/**
 * Destructive: keeps only data for the given store-owner mobile (and derived store / storeProfile ids).
 * All deletes run in a single MongoDB transaction (commit all or rollback all) when supported.
 *
 * Skips: admin, Notification, NotificationType, PaymentHistoryConsistency, Plan, Subscription,
 *        udharMonthlySchema, StorePlan (catalog — no store fields).
 *
 * Dry run (no deletes):
 *   cross-env NODE_ENV=production node scripts/keepOnlyStoreByMobile.js <mobile>
 *
 * Execute:
 *   cross-env NODE_ENV=production node scripts/keepOnlyStoreByMobile.js <mobile> --execute
 */

const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");

const envPathDefault = path.join(__dirname, "..", ".env");
if (fs.existsSync(envPathDefault)) {
  const envContent = fs.readFileSync(envPathDefault, "utf8");
  const match = envContent.match(/^\s*NODE_ENV\s*=\s*(.+)/m);
  if (match) {
    const val = match[1].trim().split(/#/)[0].trim().replace(/^["']|["']$/g, "");
    if (val) process.env.NODE_ENV = val;
  }
}
const nodeEnv = (process.env.NODE_ENV || "").trim().toLowerCase();
let envSegment = "local";
if (nodeEnv === "test") envSegment = "test";
else if (nodeEnv === "production") envSegment = "production";
else if (nodeEnv === "local") envSegment = "local";

const envPath = path.join(__dirname, "..", `.env.${envSegment}`);
const envExamplePath = path.join(__dirname, "..", `.env.${envSegment}.example`);
if (fs.existsSync(envPath)) {
  require("dotenv").config({ path: envPath });
} else if (fs.existsSync(envExamplePath)) {
  require("dotenv").config({ path: envExamplePath });
}

const MONGODB_URL = process.env.MONGODB_URL;
if (!MONGODB_URL || !String(MONGODB_URL).trim()) {
  console.error("MONGODB_URL is missing. Set it in .env.<env> for your NODE_ENV.");
  process.exit(1);
}

function normalizeMobile(raw) {
  return String(raw || "").trim();
}

async function runDeletesInTransaction(keepStoreIds, keepProfileIds) {
  const filterBoth = () => ({
    $nor: [
      { store_id: { $in: keepStoreIds } },
      { storeProfile_id: { $in: keepProfileIds } },
    ],
  });
  const filterProfileOnly = () => ({
    storeProfile_id: { $nin: keepProfileIds },
  });

  const counter = require("../models/store/customer/counter");
  const customer = require("../models/store/customer/customer");
  const DeletedInvoice = require("../models/store/invoice/deletedInvoice");
  const Expense = require("../models/store/expense/expense");
  const GeneralSettings = require("../models/store/settings/generalSettings");
  const InvoiceCounter = require("../models/store/invoice/invoicecnt");
  const InvoiceFrequency = require("../models/store/invoice/frequency");
  const Invoice = require("../models/store/invoice/invoice");
  const InvoiceTemplateSettings = require("../models/store/settings/invoiceCustomisation");
  const lowStockAlert = require("../models/store/product/lowStockAlert");
  const MilestoneBucketA = require("../models/store/invoice/milestoneA");
  const MilestoneBucketB = require("../models/store/invoice/milestoneB");
  const ProductHistory = require("../models/store/product/ProductHistory");
  const Product = require("../models/store/product/product");
  const QuotationCounter = require("../models/store/quotation/quotationcnt");
  const Quotation = require("../models/store/quotation/quotation");
  const ShopScoreSnapShot = require("../models/store/creditScore/shopScoreSnapShot");
  const SmartScoreSnapShot = require("../models/store/creditScore/smartScoreSnapShot");
  const StoreStaff = require("../models/store/staff/storeStaffModel");
  const PaymentSetup = require("../models/store/settings/settings");
  const StoreProfile = require("../models/store/profile/profile");
  const Store = require("../models/store/auth/store");

  const session = await mongoose.startSession();
  const results = [];

  try {
    await session.withTransaction(async () => {
      const s = { session };

      const steps = [
        ["counter (customer)", () => counter.deleteMany(filterProfileOnly(), s)],
        ["InvoiceCounter", () => InvoiceCounter.deleteMany(filterProfileOnly(), s)],
        ["QuotationCounter", () => QuotationCounter.deleteMany(filterProfileOnly(), s)],
        ["Invoice", () => Invoice.deleteMany(filterBoth(), s)],
        ["Quotation", () => Quotation.deleteMany(filterBoth(), s)],
        ["DeletedInvoice", () => DeletedInvoice.deleteMany(filterBoth(), s)],
        ["InvoiceFrequency", () => InvoiceFrequency.deleteMany(filterBoth(), s)],
        ["MilestoneBucketA", () => MilestoneBucketA.deleteMany(filterBoth(), s)],
        ["MilestoneBucketB", () => MilestoneBucketB.deleteMany(filterBoth(), s)],
        ["customer", () => customer.deleteMany(filterBoth(), s)],
        ["Expense", () => Expense.deleteMany(filterBoth(), s)],
        ["GeneralSettings", () => GeneralSettings.deleteMany(filterBoth(), s)],
        ["InvoiceTemplateSettings", () => InvoiceTemplateSettings.deleteMany(filterBoth(), s)],
        ["lowStockAlert", () => lowStockAlert.deleteMany(filterBoth(), s)],
        ["Product", () => Product.deleteMany(filterBoth(), s)],
        ["ProductHistory", () => ProductHistory.deleteMany(filterBoth(), s)],
        ["ShopScoreSnapShot", () => ShopScoreSnapShot.deleteMany(filterBoth(), s)],
        ["SmartScoreSnapShot", () => SmartScoreSnapShot.deleteMany(filterBoth(), s)],
        ["StoreStaff", () => StoreStaff.deleteMany(filterBoth(), s)],
        ["PaymentSetup", () => PaymentSetup.deleteMany(filterBoth(), s)],
        [
          "storeProfile (not kept)",
          () => StoreProfile.deleteMany({ _id: { $nin: keepProfileIds } }, s),
        ],
        ["store (not kept)", () => Store.deleteMany({ _id: { $nin: keepStoreIds } }, s)],
      ];

      for (const [label, run] of steps) {
        const res = await run();
        results.push([label, res.deletedCount]);
      }
    });
  } finally {
    await session.endSession();
  }

  return results;
}

async function main() {
  const mobileArg = process.argv[2];
  const doExecute = process.argv.includes("--execute");

  if (!mobileArg) {
    console.error(
      "Usage:\n" +
        "  Dry run:  node scripts/keepOnlyStoreByMobile.js <store_owner_mobile>\n" +
        "  Execute:  node scripts/keepOnlyStoreByMobile.js <store_owner_mobile> --execute"
    );
    process.exit(1);
  }

  const mobile = normalizeMobile(mobileArg);
  if (!mobile) {
    console.error("Mobile is empty.");
    process.exit(1);
  }

  await mongoose.connect(MONGODB_URL);

  const Store = require("../models/store/auth/store");
  const StoreProfile = require("../models/store/profile/profile");

  const stores = await Store.find({ mobile }).lean();
  if (!stores.length) {
    console.error(`No store found for mobile: ${mobile}`);
    await mongoose.disconnect();
    process.exit(1);
  }

  const keepStoreIds = stores.map((s) => s._id);
  const profileIdSet = new Set();

  for (const s of stores) {
    if (s.storeProfile_id) profileIdSet.add(String(s.storeProfile_id));
  }

  const profiles = await StoreProfile.find({
    store_id: { $in: keepStoreIds },
  })
    .select("_id")
    .lean();

  for (const p of profiles) profileIdSet.add(String(p._id));

  const keepProfileIds = [...profileIdSet].map((id) => new mongoose.Types.ObjectId(id));

  if (keepProfileIds.length === 0) {
    console.error(
      "No storeProfile_id found for this store. Aborting to avoid wiping profile-scoped data incorrectly."
    );
    await mongoose.disconnect();
    process.exit(1);
  }

  console.log("Keep store_id(s):", keepStoreIds.map(String).join(", "));
  console.log("Keep storeProfile_id(s):", keepProfileIds.map(String).join(", "));
  console.log("NODE_ENV segment:", envSegment);
  console.log("MongoDB:", MONGODB_URL.replace(/\/\/[^:]+:[^@]+@/, "//***:***@"));

  if (!doExecute) {
    console.log("\nDry run only. Re-run with --execute to run all deletes in one transaction.");
    await mongoose.disconnect();
    process.exit(0);
  }

  try {
    const results = await runDeletesInTransaction(keepStoreIds, keepProfileIds);
    for (const [label, count] of results) {
      console.log(`Deleted (${label}):`, count);
    }
  } catch (err) {
    console.error("Transaction failed — no changes committed:", err.message || err);
    throw err;
  }

  console.log("\nSkipped (unchanged): admin, Notification, NotificationType,");
  console.log("  PaymentHistoryConsistency, Plan, Subscription, udharMonthlySchema");
  console.log(
    "Skipped: StorePlan — catalog has no store_id/storeProfile_id (models/store/subscription/plan.js)"
  );

  await mongoose.disconnect();
  console.log("\nDone.");
}

main().catch((err) => {
  console.error(err);
  mongoose.disconnect().finally(() => process.exit(1));
});