
const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

// Generate cricket commentary using Gemini AI
const generateCommentary = async (ball) => {
  try {
    const prompt = `
      You are a professional cricket commentator.

      Generate one short, exciting commentary sentence
      for this delivery.

      Batsman: ${ball.batsman}
      Bowler: ${ball.bowler}
      Runs: ${ball.runs}
      Extras: ${ball.extras}
      Wickets: ${ball.wickets}
      Over: ${ball.over}.${ball.ball}

      Keep it under 25 words.
      Do not invent match events.
      Describe only what happened in this delivery.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt
    });

    return response.text?.trim() || "A delivery in the ongoing match!";

  } catch (error) {
    console.error("Gemini commentary error:", error.message);
    return "A delivery in the ongoing match!";
  }
};

module.exports = { generateCommentary };
