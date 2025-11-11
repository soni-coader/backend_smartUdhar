const cron = require("node-cron");
const { resetTodayCollection } = require("../controller/store/profile/storeProfileCTR");
 
// Runs every day at 12:00 AM
cron.schedule("0 0 * * *", async () => {
//   console.log("🌙 Running midnight collection reset:", new Date().toLocaleString());
  try {
    const res = await resetTodayCollection();
    // console.log("✅ All profiles reset successfully.");
  } catch (err) {
    console.error("❌ Error resetting today_collection:", err);
  }
});
