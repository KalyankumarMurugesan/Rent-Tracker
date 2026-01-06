const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const db = require("../db");
const { authenticateToken } = require("../middleware/auth");

const router = express.Router();

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({ storage });

// Get all apartments for logged-in user
router.get("/", authenticateToken, async (req, res) => {
  try {
    const result = await db.query(
      "SELECT * FROM apartments WHERE user_id = $1 ORDER BY created_at DESC",
      [req.user.userId]
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Get apartments error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Create apartment
router.post(
  "/",
  authenticateToken,
  upload.single("image"),
  async (req, res) => {
    try {
      const { name, address } = req.body;

      if (!name || !address) {
        return res.status(400).json({ error: "Name and address are required" });
      }

      let imageUrl = null;
      if (req.file) {
        imageUrl = `/uploads/${req.file.filename}`;
      }

      const result = await db.query(
        "INSERT INTO apartments (name, address, image_url, user_id) VALUES ($1, $2, $3, $4) RETURNING *",
        [name, address, imageUrl, req.user.userId]
      );

      res.status(201).json(result.rows[0]);
    } catch (error) {
      console.error("Create apartment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

module.exports = router;
