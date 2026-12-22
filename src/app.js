const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");
let cookieParser = require("cookie-parser");
const errorMiddleware = require("./middlewares/error.middleware");

const app = express();
app.use(cookieParser());

app.use(cors({
    origin: [
      "http://localhost:5173",
      "http://localhost:5174"
    ],
    credentials: true
}));

app.use(express.json());

app.get("/", (req, res) => {
  res.send("backend running successfully");
});

app.use("/api/auth", authRoutes);
app.use(errorMiddleware);
// 404 handler - always keep after routes
app.use((req, res) => {
    return res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`
    });
});

module.exports = app;