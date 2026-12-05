const { GoogleGenerativeAI } = require('@google/generative-ai');

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  console.warn('[Gemini] GEMINI_API_KEY is missing. Set it in .env before transcribing audio.');
}

const genAI = new GoogleGenerativeAI(apiKey || 'placeholder');

// Use gemini-2.5-flash for fast, accurate audio-only speech-to-text
const getGeminiModel = () =>
  genAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: {
      responseMimeType: 'application/json',
    },
  });

module.exports = {
  genAI,
  getGeminiModel,
};
