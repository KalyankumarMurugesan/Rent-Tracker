const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();
require("./cron"); // Initialize cron job for monthly payments

const authRoutes = require("./routes/auth");
const apartmentRoutes = require("./routes/apartments");
const rentRoutes = require("./routes/rent");

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/apartments", apartmentRoutes);
app.use("/api", rentRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
