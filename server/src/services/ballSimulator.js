
const Match = require("../models/Match");
const Ball = require("../models/ball");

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
  }

  return match;
};

// Generate one random delivery
const generateDelivery = () => {
  const random = Math.random();

  if (random < 0.05) {
    return { runs: 0, extras: 1, wickets: 0, isLegal: false };
  }

  if (random < 0.08) {
    return { runs: 0, extras: 1, wickets: 0, isLegal: false };
  }

  if (random < 0.15) {
    return { runs: 0, extras: 0, wickets: 1, isLegal: true };
  }

  const possibleRuns = [0, 1, 2, 3, 4, 6];
  const runs = possibleRuns[
    Math.floor(Math.random() * possibleRuns.length)
  ];

  return {
    runs,
    extras: 0,
    wickets: 0,
    isLegal: true
  };
};

// Start automatic ball simulation
const startBallSimulator = () => {
  setInterval(async () => {
    try {
      const match = await Match.findOne({ matchId: "demo" });

      if (!match || match.status !== "live") return;

      const lastBall = await Ball.findOne({ matchId: "demo" })
        .sort({ seq: -1 });

      const delivery = generateDelivery();

      const seq = lastBall ? lastBall.seq + 1 : 1;

      const over = Math.floor(match.legalBalls / 6);
      const ballNumber = (match.legalBalls % 6) + 1;

      await Ball.create({
        matchId: "demo",
        innings: match.innings,
        seq,
        over,
        ball: ballNumber,
        batsman: "Rohit Sharma",
        bowler: "Pat Cummins",
        ...delivery
      });

      match.runs += delivery.runs + delivery.extras;
      match.wickets += delivery.wickets;

      if (delivery.isLegal) {
        match.legalBalls += 1;
      }

      match.runRate =
        match.legalBalls > 0
          ? Number((match.runs / (match.legalBalls / 6)).toFixed(2))
          : 0;

      await match.save();

      console.log(
        `Ball ${seq}: ${delivery.runs + delivery.extras} runs | Score: ${match.runs}/${match.wickets}`
      );

    } catch (error) {
      console.error("Simulator Error:", error.message);
    }
  }, 3000);
};

module.exports = {
  initializeDemoMatch,
  generateDelivery,
  startBallSimulator
};
