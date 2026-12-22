
const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const protect = require("./middleware/authmiddleware");
const {
  initializeDemoMatch,
  startBallSimulator
} = require("./services/ballSimulator");
const matchRoutes = require("./routes/matchRoutes");
const ballRoutes = require("./routes/ballRoutes");
const { initializeWebSocket } = require("./websocket/matchSocket");

// Load environment variables
dotenv.config();

// Create Express application
const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/matches", ballRoutes);

// Health check API
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok"
  });
});
// Protected test API
app.get("/api/auth/profile", protect, (req, res) => {
  res.status(200).json({
    message: "Authentication successful!",
    user: req.user
  });
});

// Start server
const startServer = async () => {
  try {
    console.log("Starting server...");

    await connectDB();
    console.log("Database connection completed");

    await initializeDemoMatch();
    console.log("Demo match initialized");

    const PORT = process.env.PORT || 5000;

    const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);

  initializeWebSocket(server);

  startBallSimulator();
});

  } catch (error) {
    console.error("Startup Error:", error);
  }
};

startServer();
