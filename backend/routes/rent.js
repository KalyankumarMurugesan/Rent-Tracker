const express = require("express");
const db = require("../db");
const { authenticateToken } = require("../middleware/auth");

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// Create room and create current month payment row
router.post("/apartments/:apartmentId/rooms", async (req, res) => {
  try {
    const { apartmentId } = req.params;
    const { room_no, occupant_name, monthly_rent } = req.body;

    if (!room_no || !monthly_rent) {
      return res
        .status(400)
        .json({ error: "Room number and monthly rent are required" });
    }

    // Verify apartment belongs to user
    const apartmentCheck = await db.query(
      "SELECT id FROM apartments WHERE id = $1 AND user_id = $2",
      [apartmentId, req.user.userId]
    );

    if (apartmentCheck.rows.length === 0) {
      return res.status(404).json({ error: "Apartment not found" });
    }

    // Create room
    const roomResult = await db.query(
      "INSERT INTO rooms (apartment_id, room_no, occupant_name, monthly_rent) VALUES ($1, $2, $3, $4) RETURNING *",
      [apartmentId, room_no, occupant_name || null, monthly_rent]
    );

    const room = roomResult.rows[0];

    // Create current month payment row
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    // Check if payment already exists
    const existingPayment = await db.query(
      "SELECT id FROM payments WHERE room_id = $1 AND month = $2 AND year = $3",
      [room.id, currentMonth, currentYear]
    );

    let payment;
    if (existingPayment.rows.length === 0) {
      // Create new payment row
      const paymentResult = await db.query(
        `INSERT INTO payments (room_id, month, year, paid_status, amount_paid, balance, previous_month_due)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [room.id, currentMonth, currentYear, false, 0, monthly_rent, 0]
      );
      payment = paymentResult.rows[0];
    } else {
      // Fetch existing payment
      const paymentResult = await db.query(
        "SELECT * FROM payments WHERE id = $1",
        [existingPayment.rows[0].id]
      );
      payment = paymentResult.rows[0];
    }

    res.status(201).json({ room, payment });
  } catch (error) {
    console.error("Create room error:", error);
    if (error.code === "23505") {
      return res
        .status(400)
        .json({ error: "Room number already exists in this apartment" });
    }
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get rooms for apartment with current month payment
router.get("/apartments/:apartmentId/rooms", async (req, res) => {
  try {
    const { apartmentId } = req.params;

    // Verify apartment belongs to user
    const apartmentCheck = await db.query(
      "SELECT id FROM apartments WHERE id = $1 AND user_id = $2",
      [apartmentId, req.user.userId]
    );

    if (apartmentCheck.rows.length === 0) {
      return res.status(404).json({ error: "Apartment not found" });
    }

    // Get current month/year
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    // Get rooms with current month payment
    const result = await db.query(
      `SELECT 
        r.id, r.room_no, r.occupant_name, r.monthly_rent,
        p.id as payment_id, p.paid_status, p.amount_paid, p.payment_method, 
        p.paid_to, p.paid_date, p.balance, p.previous_month_due
      FROM rooms r
      LEFT JOIN payments p ON r.id = p.room_id AND p.month = $1 AND p.year = $2
      WHERE r.apartment_id = $3
      ORDER BY r.room_no`,
      [currentMonth, currentYear, apartmentId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Get rooms error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Update room (edit room details)
router.put("/rooms/:roomId", async (req, res) => {
  try {
    const { roomId } = req.params;
    const { room_no, occupant_name, monthly_rent } = req.body;

    // Verify room belongs to user's apartment and get old monthly_rent
    const roomCheck = await db.query(
      `SELECT r.id, r.monthly_rent FROM rooms r
       JOIN apartments a ON r.apartment_id = a.id
       WHERE r.id = $1 AND a.user_id = $2`,
      [roomId, req.user.userId]
    );

    if (roomCheck.rows.length === 0) {
      return res.status(404).json({ error: "Room not found" });
    }

    const oldMonthlyRent = parseFloat(roomCheck.rows[0].monthly_rent);
    const newMonthlyRent = parseFloat(monthly_rent);

    // Update room
    const result = await db.query(
      "UPDATE rooms SET room_no = $1, occupant_name = $2, monthly_rent = $3 WHERE id = $4 RETURNING *",
      [room_no, occupant_name || null, monthly_rent, roomId]
    );

    // If monthly_rent changed, update current month's payment balance
    if (oldMonthlyRent !== newMonthlyRent) {
      const now = new Date();
      const currentMonth = now.getMonth() + 1;
      const currentYear = now.getFullYear();

      // Get current month's payment record
      const paymentResult = await db.query(
        "SELECT id, previous_month_due, amount_paid, balance FROM payments WHERE room_id = $1 AND month = $2 AND year = $3",
        [roomId, currentMonth, currentYear]
      );

      if (paymentResult.rows.length > 0) {
        const payment = paymentResult.rows[0];
        const previousMonthDue = parseFloat(payment.previous_month_due) || 0;
        const amountPaid = parseFloat(payment.amount_paid) || 0;

        // Recalculate balance with new monthly_rent
        // balance = (previous_month_due + monthly_rent) - amount_paid
        const newBalance = previousMonthDue + newMonthlyRent - amountPaid;
        const oldBalance = parseFloat(payment.balance) || 0;

        // Update payment with new balance and paid_status
        await db.query(
          `UPDATE payments 
           SET balance = $1, paid_status = $2, updated_at = CURRENT_TIMESTAMP
           WHERE id = $3`,
          [newBalance, newBalance <= 0, payment.id]
        );

        // Create audit log entry
        await db.query(
          `INSERT INTO audit_log 
           (user_id, entity_type, entity_id, action, field_name, old_value, new_value, description, month, year)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
          [
            req.user.userId,
            "room",
            roomId,
            "edit_monthly_rent",
            "monthly_rent",
            oldMonthlyRent.toString(),
            newMonthlyRent.toString(),
            `Monthly rent changed from ₹${oldMonthlyRent.toFixed(
              2
            )} to ₹${newMonthlyRent.toFixed(
              2
            )}. Balance updated from ₹${oldBalance.toFixed(
              2
            )} to ₹${newBalance.toFixed(2)}`,
            currentMonth,
            currentYear,
          ]
        );
      }
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Update room error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get monthly data for all apartments (for Monthly Data page)
router.get("/monthly-data", async (req, res) => {
  try {
    const month = parseInt(req.query.month) || new Date().getMonth() + 1;
    const year = parseInt(req.query.year) || new Date().getFullYear();

    // Validate month (1-12) and year
    if (month < 1 || month > 12) {
      return res
        .status(400)
        .json({ error: "Invalid month. Must be between 1 and 12" });
    }
    if (year < 2000 || year > 2100) {
      return res.status(400).json({ error: "Invalid year" });
    }

    // Get all rooms from all user's apartments with payment data for specified month/year
    const result = await db.query(
      `SELECT 
        r.id, r.room_no, r.occupant_name, r.monthly_rent,
        a.id as apartment_id, a.name as apartment_name,
        p.id as payment_id, p.paid_status, p.amount_paid, p.payment_method, 
        p.paid_to, p.paid_date, p.balance, p.previous_month_due
      FROM rooms r
      JOIN apartments a ON r.apartment_id = a.id
      LEFT JOIN payments p ON r.id = p.room_id AND p.month = $1 AND p.year = $2
      WHERE a.user_id = $3
      ORDER BY a.name, r.room_no`,
      [month, year, req.user.userId]
    );

    res.json({
      month: month,
      year: year,
      data: result.rows,
    });
  } catch (error) {
    console.error("Get monthly data error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get transaction history and audit logs for monthly data
router.get("/monthly-data/history", async (req, res) => {
  try {
    const month = parseInt(req.query.month) || new Date().getMonth() + 1;
    const year = parseInt(req.query.year) || new Date().getFullYear();

    // Validate month (1-12) and year
    if (month < 1 || month > 12) {
      return res
        .status(400)
        .json({ error: "Invalid month. Must be between 1 and 12" });
    }
    if (year < 2000 || year > 2100) {
      return res.status(400).json({ error: "Invalid year" });
    }

    // Get payment transactions for the specified month/year
    const transactionsResult = await db.query(
      `SELECT 
        pt.*, r.room_no, r.occupant_name, a.name as apartment_name, p.month, p.year
      FROM payment_transactions pt
      JOIN payments p ON pt.payment_id = p.id
      JOIN rooms r ON pt.room_id = r.id
      JOIN apartments a ON r.apartment_id = a.id
      WHERE a.user_id = $1 AND p.month = $2 AND p.year = $3
      ORDER BY pt.created_at DESC`,
      [req.user.userId, month, year]
    );

    // Get audit logs for the specified month/year
    const auditLogsResult = await db.query(
      `SELECT 
        al.*, 
        CASE 
          WHEN al.entity_type = 'payment' THEN (SELECT r.room_no || ' - ' || a.name FROM payments p JOIN rooms r ON p.room_id = r.id JOIN apartments a ON r.apartment_id = a.id WHERE p.id = al.entity_id)
          WHEN al.entity_type = 'room' THEN (SELECT r.room_no || ' - ' || a.name FROM rooms r JOIN apartments a ON r.apartment_id = a.id WHERE r.id = al.entity_id)
          WHEN al.entity_type = 'previous_due' THEN (SELECT r.room_no || ' - ' || a.name FROM payments p JOIN rooms r ON p.room_id = r.id JOIN apartments a ON r.apartment_id = a.id WHERE p.id = al.entity_id)
          ELSE 'Unknown'
        END as entity_name
      FROM audit_log al
      WHERE al.user_id = $1 AND al.month = $2 AND al.year = $3
      ORDER BY al.created_at DESC`,
      [req.user.userId, month, year]
    );

    res.json({
      month: month,
      year: year,
      transactions: transactionsResult.rows,
      audit_logs: auditLogsResult.rows,
    });
  } catch (error) {
    console.error("Get monthly data history error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Update payment's previous_month_due
router.put("/payments/:paymentId/previous-due", async (req, res) => {
  try {
    const { paymentId } = req.params;
    const { previous_month_due } = req.body;

    if (
      previous_month_due === undefined ||
      previous_month_due === null ||
      isNaN(parseFloat(previous_month_due)) ||
      parseFloat(previous_month_due) < 0
    ) {
      return res.status(400).json({
        error:
          "Valid previous month due amount is required (must be 0 or greater)",
      });
    }

    // Get payment and verify it belongs to user's room
    const paymentResult = await db.query(
      `SELECT p.*, r.monthly_rent FROM payments p
       JOIN rooms r ON p.room_id = r.id
       JOIN apartments a ON r.apartment_id = a.id
       WHERE p.id = $1 AND a.user_id = $2`,
      [paymentId, req.user.userId]
    );

    if (paymentResult.rows.length === 0) {
      return res.status(404).json({ error: "Payment not found" });
    }

    const payment = paymentResult.rows[0];
    const oldPreviousDue = parseFloat(payment.previous_month_due) || 0;
    const newPreviousDue = parseFloat(previous_month_due);
    const monthlyRent = parseFloat(payment.monthly_rent);
    const amountPaid = parseFloat(payment.amount_paid) || 0;
    const oldBalance = parseFloat(payment.balance) || 0;

    // Recalculate balance with new previous_month_due
    // balance = (previous_month_due + monthly_rent) - amount_paid
    const newBalance = newPreviousDue + monthlyRent - amountPaid;

    // Update payment
    const updateResult = await db.query(
      `UPDATE payments 
       SET previous_month_due = $1, balance = $2, paid_status = $3, updated_at = CURRENT_TIMESTAMP
       WHERE id = $4
       RETURNING *`,
      [newPreviousDue, newBalance, newBalance <= 0, paymentId]
    );

    // Create audit log entry
    await db.query(
      `INSERT INTO audit_log 
       (user_id, entity_type, entity_id, action, field_name, old_value, new_value, description, month, year)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        req.user.userId,
        "previous_due",
        paymentId,
        "edit_previous_due",
        "previous_month_due",
        oldPreviousDue.toString(),
        newPreviousDue.toString(),
        `Previous month due changed from ₹${oldPreviousDue.toFixed(
          2
        )} to ₹${newPreviousDue.toFixed(
          2
        )}. Balance updated from ₹${oldBalance.toFixed(
          2
        )} to ₹${newBalance.toFixed(2)}`,
        payment.month,
        payment.year,
      ]
    );

    res.json(updateResult.rows[0]);
  } catch (error) {
    console.error("Update previous month due error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Delete room
router.delete("/rooms/:roomId", async (req, res) => {
  try {
    const { roomId } = req.params;

    // Verify room belongs to user's apartment
    const roomCheck = await db.query(
      `SELECT r.id FROM rooms r
       JOIN apartments a ON r.apartment_id = a.id
       WHERE r.id = $1 AND a.user_id = $2`,
      [roomId, req.user.userId]
    );

    if (roomCheck.rows.length === 0) {
      return res.status(404).json({ error: "Room not found" });
    }

    // Delete room (cascade will delete associated payments)
    await db.query("DELETE FROM rooms WHERE id = $1", [roomId]);

    res.json({ message: "Room deleted successfully" });
  } catch (error) {
    console.error("Delete room error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get payment history for a room
router.get("/rooms/:roomId/payments", async (req, res) => {
  try {
    const { roomId } = req.params;

    // Verify room belongs to user's apartment
    const roomCheck = await db.query(
      `SELECT r.id FROM rooms r
       JOIN apartments a ON r.apartment_id = a.id
       WHERE r.id = $1 AND a.user_id = $2`,
      [roomId, req.user.userId]
    );

    if (roomCheck.rows.length === 0) {
      return res.status(404).json({ error: "Room not found" });
    }

    const result = await db.query(
      "SELECT * FROM payments WHERE room_id = $1 ORDER BY year DESC, month DESC",
      [roomId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Get payment history error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Record payment
router.post("/payments/:paymentId/pay", async (req, res) => {
  try {
    const { paymentId } = req.params;
    const { amount_paid, payment_method, paid_to, paid_date } = req.body;

    if (!amount_paid || !payment_method || !paid_to || !paid_date) {
      return res.status(400).json({
        error: "Amount, payment method, paid_to, and paid_date are required",
      });
    }

    // Get payment and verify it belongs to user's room
    const paymentResult = await db.query(
      `SELECT p.*, r.monthly_rent FROM payments p
       JOIN rooms r ON p.room_id = r.id
       JOIN apartments a ON r.apartment_id = a.id
       WHERE p.id = $1 AND a.user_id = $2`,
      [paymentId, req.user.userId]
    );

    if (paymentResult.rows.length === 0) {
      return res.status(404).json({ error: "Payment not found" });
    }

    const payment = paymentResult.rows[0];
    const paymentAmount = parseFloat(amount_paid);
    const currentAmountPaid = parseFloat(payment.amount_paid) || 0;
    const newAmountPaid = currentAmountPaid + paymentAmount;
    const balanceBefore = parseFloat(payment.balance) || 0;

    // Calculate new balance
    const previousMonthDue = parseFloat(payment.previous_month_due) || 0;
    const monthlyRent = parseFloat(payment.monthly_rent);
    const newBalance = previousMonthDue + monthlyRent - newAmountPaid;

    // Update payment
    const updateResult = await db.query(
      `UPDATE payments 
       SET amount_paid = $1, balance = $2, paid_status = $3, 
           payment_method = $4, paid_to = $5, paid_date = $6, updated_at = CURRENT_TIMESTAMP
       WHERE id = $7
       RETURNING *`,
      [
        newAmountPaid,
        newBalance,
        newBalance <= 0,
        payment_method,
        paid_to,
        paid_date,
        paymentId,
      ]
    );

    // Create payment transaction record
    await db.query(
      `INSERT INTO payment_transactions 
       (payment_id, room_id, amount_paid, payment_method, paid_to, paid_date, balance_before, balance_after)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        paymentId,
        payment.room_id,
        paymentAmount,
        payment_method,
        paid_to,
        paid_date,
        balanceBefore,
        newBalance,
      ]
    );

    // Create audit log entry
    await db.query(
      `INSERT INTO audit_log 
       (user_id, entity_type, entity_id, action, field_name, old_value, new_value, description, month, year)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        req.user.userId,
        "payment",
        paymentId,
        "payment",
        "amount_paid",
        currentAmountPaid.toString(),
        newAmountPaid.toString(),
        `Payment of ₹${paymentAmount.toFixed(
          2
        )} recorded via ${payment_method}`,
        payment.month,
        payment.year,
      ]
    );

    res.json(updateResult.rows[0]);
  } catch (error) {
    console.error("Record payment error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get daily revenue
router.get("/revenue/daily", async (req, res) => {
  try {
    const today = new Date().toISOString().split("T")[0];

    // Check for manual override first
    const overrideResult = await db.query(
      `SELECT revenue_amount FROM revenue_overrides 
       WHERE user_id = $1 AND override_type = 'daily' AND override_date = $2`,
      [req.user.userId, today]
    );

    if (overrideResult.rows.length > 0) {
      return res.json({
        daily_revenue: parseFloat(overrideResult.rows[0].revenue_amount) || 0,
        is_override: true,
      });
    }

    // Get sum of amount_paid for payments with paid_date = today
    const result = await db.query(
      `SELECT COALESCE(SUM(amount_paid), 0) as daily_revenue
       FROM payments p
       JOIN rooms r ON p.room_id = r.id
       JOIN apartments a ON r.apartment_id = a.id
       WHERE a.user_id = $1 
       AND p.paid_date = CURRENT_DATE
       AND p.amount_paid > 0`,
      [req.user.userId]
    );

    res.json({
      daily_revenue: parseFloat(result.rows[0].daily_revenue) || 0,
      is_override: false,
    });
  } catch (error) {
    console.error("Get daily revenue error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get monthly revenue
router.get("/revenue/monthly", async (req, res) => {
  try {
    // Get month and year from query params, default to current month/year
    const month = parseInt(req.query.month) || new Date().getMonth() + 1;
    const year = parseInt(req.query.year) || new Date().getFullYear();

    // Validate month (1-12) and year
    if (month < 1 || month > 12) {
      return res
        .status(400)
        .json({ error: "Invalid month. Must be between 1 and 12" });
    }
    if (year < 2000 || year > 2100) {
      return res.status(400).json({ error: "Invalid year" });
    }

    // Check for manual override first
    const overrideResult = await db.query(
      `SELECT revenue_amount FROM revenue_overrides 
       WHERE user_id = $1 AND override_type = 'monthly' AND month = $2 AND year = $3`,
      [req.user.userId, month, year]
    );

    if (overrideResult.rows.length > 0) {
      return res.json({
        monthly_revenue: parseFloat(overrideResult.rows[0].revenue_amount) || 0,
        month: month,
        year: year,
        is_override: true,
      });
    }

    const result = await db.query(
      `SELECT COALESCE(SUM(amount_paid), 0) as monthly_revenue
       FROM payments p
       JOIN rooms r ON p.room_id = r.id
       JOIN apartments a ON r.apartment_id = a.id
       WHERE a.user_id = $1 
       AND p.month = $2 
       AND p.year = $3
       AND p.amount_paid > 0`,
      [req.user.userId, month, year]
    );

    res.json({
      monthly_revenue: parseFloat(result.rows[0].monthly_revenue) || 0,
      month: month,
      year: year,
      is_override: false,
    });
  } catch (error) {
    console.error("Get monthly revenue error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Update daily revenue (manual override)
router.put("/revenue/daily", async (req, res) => {
  try {
    const { revenue_amount } = req.body;

    if (
      revenue_amount === undefined ||
      revenue_amount === null ||
      isNaN(parseFloat(revenue_amount)) ||
      parseFloat(revenue_amount) < 0
    ) {
      return res.status(400).json({
        error: "Valid revenue amount is required (must be 0 or greater)",
      });
    }

    const today = new Date().toISOString().split("T")[0];

    // Check if override exists
    const existing = await db.query(
      `SELECT id FROM revenue_overrides 
       WHERE user_id = $1 AND override_type = 'daily' AND override_date = $2`,
      [req.user.userId, today]
    );

    let result;
    if (existing.rows.length > 0) {
      // Update existing
      result = await db.query(
        `UPDATE revenue_overrides 
         SET revenue_amount = $1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $2
         RETURNING *`,
        [parseFloat(revenue_amount), existing.rows[0].id]
      );
    } else {
      // Insert new
      result = await db.query(
        `INSERT INTO revenue_overrides (user_id, override_type, override_date, revenue_amount)
         VALUES ($1, 'daily', $2, $3)
         RETURNING *`,
        [req.user.userId, today, parseFloat(revenue_amount)]
      );
    }

    res.json({
      daily_revenue: parseFloat(result.rows[0].revenue_amount),
      is_override: true,
    });
  } catch (error) {
    console.error("Update daily revenue error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Update monthly revenue (manual override)
router.put("/revenue/monthly", async (req, res) => {
  try {
    const { revenue_amount, month, year } = req.body;

    if (
      revenue_amount === undefined ||
      revenue_amount === null ||
      isNaN(parseFloat(revenue_amount)) ||
      parseFloat(revenue_amount) < 0
    ) {
      return res.status(400).json({
        error: "Valid revenue amount is required (must be 0 or greater)",
      });
    }

    const revenueMonth = parseInt(month) || new Date().getMonth() + 1;
    const revenueYear = parseInt(year) || new Date().getFullYear();

    // Validate month and year
    if (revenueMonth < 1 || revenueMonth > 12) {
      return res.status(400).json({ error: "Invalid month" });
    }
    if (revenueYear < 2000 || revenueYear > 2100) {
      return res.status(400).json({ error: "Invalid year" });
    }

    // Check if override exists
    const existing = await db.query(
      `SELECT id FROM revenue_overrides 
       WHERE user_id = $1 AND override_type = 'monthly' AND month = $2 AND year = $3`,
      [req.user.userId, revenueMonth, revenueYear]
    );

    let result;
    if (existing.rows.length > 0) {
      // Update existing
      result = await db.query(
        `UPDATE revenue_overrides 
         SET revenue_amount = $1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $2
         RETURNING *`,
        [parseFloat(revenue_amount), existing.rows[0].id]
      );
    } else {
      // Insert new
      result = await db.query(
        `INSERT INTO revenue_overrides (user_id, override_type, month, year, revenue_amount)
         VALUES ($1, 'monthly', $2, $3, $4)
         RETURNING *`,
        [req.user.userId, revenueMonth, revenueYear, parseFloat(revenue_amount)]
      );
    }

    res.json({
      monthly_revenue: parseFloat(result.rows[0].revenue_amount),
      month: revenueMonth,
      year: revenueYear,
      is_override: true,
    });
  } catch (error) {
    console.error("Update monthly revenue error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
