
const Prediction = require("../models/Prediction");
const Ball = require("../models/ball");

const getBucket = (runs) => {
  if (runs <= 5) return "0-5";
  if (runs <= 10) return "6-10";
  return "11+";
};

const scoreCompletedOver = async (matchId, innings, over) => {
  try {
    const balls = await Ball.find({
      matchId,
      innings,
      over
    }).sort({ seq: 1 });

    // Find the legal deliveries in sequence.
    const legalIndices = [];

    balls.forEach((ball, index) => {
      if (ball.isLegal) {
        legalIndices.push(index);
      }
    });

    // We need the latest six legal deliveries.
    if (legalIndices.length < 6) return;

    const startIndex = legalIndices[legalIndices.length - 6];
    const endIndex = legalIndices[legalIndices.length - 1];

    // Include extras between those six legal deliveries.
    const completedOverBalls = balls.slice(
      startIndex,
      endIndex + 1
    );

    const actualRuns = completedOverBalls.reduce(
      (total, ball) => total + ball.runs + ball.extras,
      0
    );

    const actualBucket = getBucket(actualRuns);

    const predictions = await Prediction.find({
      matchId,
      innings,
      over
    });

    const buckets = ["0-5", "6-10", "11+"];

    for (const prediction of predictions) {
      const predictedIndex = buckets.indexOf(prediction.bucket);
      const actualIndex = buckets.indexOf(actualBucket);

      let points = 0;

      if (predictedIndex === actualIndex) {
        points = 10;
      } else if (
        Math.abs(predictedIndex - actualIndex) === 1
      ) {
        points = 3;
      }

      prediction.points = points;
      await prediction.save();
    }

    console.log(
      `Innings ${innings}, Over ${over + 1}: ${actualRuns} runs, bucket ${actualBucket}`
    );

  } catch (error) {
    console.error("Prediction scoring error:", error.message);
  }
};

module.exports = { scoreCompletedOver };
