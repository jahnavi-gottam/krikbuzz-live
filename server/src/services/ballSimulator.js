
const Match = require("../models/Match");
const Ball = require("../models/ball");
const { broadcastBall } = require("../websocket/matchSocket");
const { scoreCompletedOver } = require("./predictionScoring");
const { generateCommentary } = require("./aiService");

// Prevent multiple simulator intervals
let simulatorInterval = null;
let isProcessingBall = false;

// AI commentary rate limit
let lastCommentaryAt = 0;
const COMMENTARY_INTERVAL = 30 * 1000;

// Create demo match if it does not exist
const initializeDemoMatch = async () => {
  let match = await Match.findOne({ matchId: "demo" });

  if (!match) {
    match = await Match.create({
      matchId: "demo",
      teamA: "India",
      teamB: "Australia",
      status: "live",
      innings: 1,
      runs: 0,
      wickets: 0,
      legalBalls: 0,
      runRate: 0
    });

    console.log("Demo match created!");
  } else if (match.status === "completed") {
    match.status = "live";
    match.innings = 1;
    match.runs = 0;
    match.wickets = 0;
    match.legalBalls = 0;
    match.runRate = 0;

    await match.save();

    console.log("Previous demo completed. Starting a new cycle!");
  }

  return match;
};

// Generate one random delivery
const generateDelivery = () => {
  const random = Math.random();

  if (random < 0.05) {
    return {
      runs: 0,
      extras: 1,
      wickets: 0,
      isLegal: false
    };
  }

  if (random < 0.08) {
    return {
      runs: 0,
      extras: 1,
      wickets: 0,
      isLegal: false
    };
  }

  if (random < 0.15) {
    return {
      runs: 0,
      extras: 0,
      wickets: 1,
      isLegal: true
    };
  }

  const possibleRuns = [0, 1, 2, 3, 4, 6];

  const runs =
    possibleRuns[Math.floor(Math.random() * possibleRuns.length)];

  return {
    runs,
    extras: 0,
    wickets: 0,
    isLegal: true
  };
};

// Start a fresh innings
const startNextInnings = async (match) => {
  if (match.innings === 1) {
    match.innings = 2;

    console.log("India innings completed!");
    console.log("Australia innings started!");
  } else {
    match.innings = 1;

    console.log("Australia innings completed!");
    console.log("Starting a new demo match cycle!");
  }

  match.runs = 0;
  match.wickets = 0;
  match.legalBalls = 0;
  match.runRate = 0;
  match.status = "live";

  await match.save();
};

// Start automatic ball simulation
const startBallSimulator = () => {
  if (simulatorInterval) {
    console.log("Ball simulator is already running.");
    return;
  }

  simulatorInterval = setInterval(async () => {
    if (isProcessingBall) return;

    isProcessingBall = true;

    try {
      const match = await Match.findOne({ matchId: "demo" });

      if (!match || match.status !== "live") {
        return;
      }

      if (match.wickets >= 10 || match.legalBalls >= 300) {
        await startNextInnings(match);
        return;
      }

      const lastBall = await Ball.findOne({ matchId: "demo" })
        .sort({ seq: -1 });

      const delivery = generateDelivery();

      const seq = lastBall ? lastBall.seq + 1 : 1;

      const over = Math.floor(match.legalBalls / 6);
      const ballNumber = (match.legalBalls % 6) + 1;

      // Save delivery in MongoDB
      const savedBall = await Ball.create({
        matchId: "demo",
        innings: match.innings,
        seq,
        over,
        ball: ballNumber,
        batsman: "Rohit Sharma",
        bowler: "Pat Cummins",
        ...delivery
      });

      // Update scoreboard
      match.runs += delivery.runs + delivery.extras;
      match.wickets += delivery.wickets;

      if (delivery.isLegal) {
        match.legalBalls += 1;
      }

      // Calculate run rate
      match.runRate =
        match.legalBalls > 0
          ? Number(
              (match.runs / (match.legalBalls / 6)).toFixed(2)
            )
          : 0;

      await match.save();

      // Broadcast ball immediately
      broadcastBall(savedBall);

      // Generate AI commentary only once every 30 seconds
      const now = Date.now();

      if (now - lastCommentaryAt >= COMMENTARY_INTERVAL) {
        lastCommentaryAt = now;

        generateCommentary(savedBall)
          .then(async (commentary) => {
            await Ball.findByIdAndUpdate(savedBall._id, {
              commentary
            });

            console.log("AI Commentary:", commentary);
          })
          .catch((error) => {
            console.error("AI Commentary Error:", error.message);
          });
      }

      // Score predictions after six legal deliveries
      if (delivery.isLegal && match.legalBalls % 6 === 0) {
        scoreCompletedOver("demo", match.innings, over);
      }

      console.log(
        `Innings ${match.innings} | Ball ${seq} | ` +
        `${delivery.runs + delivery.extras} runs | ` +
        `Score: ${match.runs}/${match.wickets}`
      );

    } catch (error) {
      console.error("Simulator Error:", error.message);

    } finally {
      isProcessingBall = false;
    }

  }, 3000);

  console.log("Continuous ball simulator started!");
};

module.exports = {
  initializeDemoMatch,
  generateDelivery,
  startBallSimulator
};
