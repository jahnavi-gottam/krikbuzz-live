
const express = require("express");
const dotenv = require("dotenv");
const dns = require("dns");
const cors = require("cors");

dotenv.config();
dns.setServers(["8.8.8.8", "8.8.4.4"]);

console.log(
  "Gemini API key loaded:",
  Boolean(process.env.GEMINI_API_KEY)
);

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

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/matches", ballRoutes);
app.use("/api/matches", predictionRoutes);
app.use("/api/matches", chatRoutes);

app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

app.get("/api/auth/profile", protect, (req, res) => {
  res.status(200).json({
    message: "Authentication successful!",
    user: req.user
  });
});

let server;
let isStarting = false;

const startServer = async () => {
  if (isStarting || server) {
    console.log("Server startup already initiated.");
    return;
  }

  isStarting = true;

  try {
    console.log("Starting Krikbuzz server...");

    await connectDB();
    console.log("Database connected successfully");

    await initializeDemoMatch();
    console.log("Demo match initialized");

    const PORT = process.env.PORT || 5000;

    server = app.listen(PORT);

    server.on("error", (error) => {
      console.error("HTTP server error:", error.message);
      process.exit(1);
    });

    server.on("listening", () => {
      console.log(`Server running on port ${PORT}`);

      try {
        initializeWebSocket(server);
        console.log("WebSocket initialized");

        startBallSimulator();
        console.log("Cricket simulator started");
      } catch (error) {
        console.error("WebSocket/simulator startup error:", error);
        server.close(() => process.exit(1));
      }
    });

  } catch (error) {
    console.error("Startup Error:", error.message);

    if (server) {
      server.close(() => process.exit(1));
    } else {
      process.exit(1);
    }
  }
};

startServer();
