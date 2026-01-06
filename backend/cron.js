const cron = require("node-cron");
const db = require("./db");

// Run daily at 00:05 to check and create monthly payment slots
cron.schedule("5 0 * * *", async () => {
  console.log("Running daily cron job to create monthly payment slots...");

  try {
    const now = new Date();
    const currentMonth = now.getMonth() + 1; // 1-12
    const currentYear = now.getFullYear();

    // Get all rooms
    const roomsResult = await db.query(
      "SELECT id, apartment_id, monthly_rent FROM rooms"
    );
    const rooms = roomsResult.rows;

    for (const room of rooms) {
      // Check if payment already exists for current month/year
      const existingPayment = await db.query(
        "SELECT id FROM payments WHERE room_id = $1 AND month = $2 AND year = $3",
        [room.id, currentMonth, currentYear]
      );

      if (existingPayment.rows.length > 0) {
        console.log(
          `Payment already exists for room ${room.id}, month ${currentMonth}, year ${currentYear}`
        );
        continue;
      }

      // Find latest payment to get previous balance
      const latestPayment = await db.query(
        "SELECT balance, paid_status FROM payments WHERE room_id = $1 ORDER BY year DESC, month DESC LIMIT 1",
        [room.id]
      );

      let previousBalance = 0;
      let previousPaidStatus = false;
      if (latestPayment.rows.length > 0) {
        previousBalance = parseFloat(latestPayment.rows[0].balance) || 0;
        previousPaidStatus = latestPayment.rows[0].paid_status || false;
      }

      // Monthly reset logic:
      // - If previous month was unpaid, carry forward the balance
      // - If previous month was paid, balance becomes 0
      // - Always reset status to Unpaid for new month
      let newBalance = parseFloat(room.monthly_rent);
      let newPreviousDue = 0;

      if (!previousPaidStatus && previousBalance > 0) {
        // Previous month was unpaid - carry forward
        newBalance = previousBalance + parseFloat(room.monthly_rent);
        newPreviousDue = previousBalance;
      } else {
        // Previous month was paid - start fresh
        newBalance = parseFloat(room.monthly_rent);
        newPreviousDue = 0;
      }

      // Create new payment row for current month (always starts as Unpaid)
      await db.query(
        `INSERT INTO payments (room_id, month, year, paid_status, amount_paid, balance, previous_month_due)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          room.id,
          currentMonth,
          currentYear,
          false, // Always starts as Unpaid
          0,
          newBalance,
          newPreviousDue,
        ]
      );

      console.log(
        `Created payment slot for room ${room.id}, month ${currentMonth}, year ${currentYear}`
      );
    }

    console.log("Cron job completed successfully");
  } catch (error) {
    console.error("Error in cron job:", error);
  }
});

console.log("Cron job scheduled to run daily at 00:05");
