
const express = require("express");
const dotenv = require("dotenv");

// Load environment variables FIRST
dotenv.config();

console.log(
  "Gemini API key loaded:",
  Boolean(process.env.GEMINI_API_KEY)
);

const cors = require("cors");

const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const matchRoutes = require("./routes/matchRoutes");
const ballRoutes = require("./routes/ballRoutes");
const predictionRoutes = require("./routes/predictionRoutes");
const chatRoutes = require("./routes/chatRoutes");

const protect = require("./middleware/authmiddleware");

const {
  initializeDemoMatch,
  startBallSimulator
} = require("./services/ballSimulator");

const {
  initializeWebSocket
} = require("./websocket/matchSocket");

// Create Express application
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/matches", ballRoutes);
app.use("/api/matches", predictionRoutes);
app.use("/api/matches", chatRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok"
  });
});

// Protected profile API
app.get("/api/auth/profile", protect, (req, res) => {
  res.status(200).json({
    message: "Authentication successful!",
    user: req.user
  });
});

// Start backend server
const startServer = async () => {
  try {
    console.log("Starting Krikbuzz server...");

    // Connect MongoDB
    await connectDB();
    console.log("Database connected successfully");

    // Initialize demo match
    await initializeDemoMatch();
    console.log("Demo match initialized");

    const PORT = process.env.PORT || 5000;

    // Create HTTP server
    const server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });

    // Initialize WebSocket
    initializeWebSocket(server);

    // Start cricket simulator
    startBallSimulator();

  } catch (error) {
    console.error("Startup Error:", error.message);
    process.exit(1);
  }
};

startServer();
