const cron = require("node-cron");
const { resetTodayCollection } = require("../controller/store/profile/storeProfileCTR");
const { calculateAllCustomersSmartScore } = require("../controller/store/creditScore/smarScoreCTR");

// Skip cron jobs in test environment
if (process.env.NODE_ENV !== 'test') {
  // Runs every day at 12:00 AM - Reset today collection
  cron.schedule("0 0 * * *", async () => {
    //   console.log("🌙 Running midnight collection reset:", new Date().toLocaleString());
    try {
      const res = await resetTodayCollection();
      // console.log("✅ All profiles reset successfully.");
    } catch (err) {
      console.error("❌ Error resetting today_collection:", err);
    }
  });

  // Runs on 28th of every month at 12:00 AM - Calculate Smart Score for all customers
  cron.schedule("0 0 28 * *", async () => {
    console.log("📊 Running monthly Smart Score calculation:", new Date().toLocaleString());
    try {
      const result = await calculateAllCustomersSmartScore();
      console.log("✅ Smart Score cron completed:", result);
    } catch (err) {
      console.error("❌ Error calculating Smart Scores:", err);
    }
  });
}
