const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const path = require("path");

const authRoutes = require("./routes/authRoutes");
const employeeRoutes = require("./routes/employee.routes");
const departmentRoutes = require("./routes/departments.routes");
const taskRoutes = require("./routes/tasks.routes");
const dashboardRoutes = require("./routes/dashboard.routes");
const chatRoutes = require("./routes/chat.routes");
const attendanceRoutes = require("./routes/attendance.routes");
const documentRoutes = require("./routes/document.routes");

const errorMiddleware = require("./middlewares/error.middleware");

const app = express();

app.use(cookieParser());
app.use(express.json());

app.use(cors({
  origin: [
    "http://localhost:5173",
    "https://team-sync.co.in",
  ],
  credentials: true
}));


app.get("/", (req, res) => {
  res.send("backend running successfully");
});

// API Routes
// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/employee", employeeRoutes);
app.use("/api/departments", departmentRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/chats", chatRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/documents", documentRoutes);

// API Reference
app.get("/api-reference", (req, res) => {
  res.sendFile(
    path.join(__dirname, "docs", "index.html")
  );
});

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