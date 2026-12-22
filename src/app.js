const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const authRoutes = require("./routes/authRoutes");
const employeeRoutes = require("./routes/employee.routes");

const errorMiddleware = require("./middlewares/error.middleware");

const app = express();

app.use(cors({
  origin: [
    "http://localhost:5173",
    "http://localhost:5174"
  ],
  credentials: true
}));

app.use(cookieParser());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("backend running successfully");
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/employee", employeeRoutes);

// 404 handler
app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
});

// Error middleware
app.use(errorMiddleware);

module.exports = app;