const fs = require('fs');
const { getGeminiModel } = require('../config/gemini');

const MAX_RETRIES = 3;

const TRANSCRIPTION_PROMPT = `You are a speech-to-text transcription engine.
Listen ONLY to the provided audio and return accurate timestamped captions as JSON.
Return strictly this JSON schema:
{
  "captions": [
    { "start": "0:00", "end": "0:03", "text": "Hello everyone" }
  ]
}
Keep each caption segment concise (1-2 lines, ~3-5 seconds). Use M:SS or H:MM:SS timestamps.`;

/**
 * Sends ONLY the extracted audio file to Gemini for speech-to-text.
 * Retries up to 3 times on transient failures.
 */
async function generateCaptionsFromAudio(audioPath) {
  const audioBuffer = fs.readFileSync(audioPath);
  const audioBase64 = audioBuffer.toString('base64');
  const model = getGeminiModel();

  let lastError = null;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const result = await model.generateContent([
        {
          inlineData: {
            mimeType: 'audio/mp3',
            data: audioBase64,
          },
        },
        { text: TRANSCRIPTION_PROMPT },
      ]);

      const rawText = result.response.text();
      const parsed = JSON.parse(rawText);

      if (!parsed || !Array.isArray(parsed.captions)) {
        throw new Error('Gemini returned invalid captions JSON structure.');
      }

      return parsed.captions.map((c) => ({
        start: String(c.start || '0:00'),
        end: String(c.end || '0:03'),
        text: String(c.text || '').trim(),
      }));
    } catch (err) {
      lastError = err;
      console.warn(`[Gemini] Attempt ${attempt}/${MAX_RETRIES} failed: ${err.message}`);
      if (attempt < MAX_RETRIES) {
        await new Promise((r) => setTimeout(r, 1000 * attempt));
      }
    }
  }

  throw new Error(`Gemini speech-to-text failed after ${MAX_RETRIES} attempts: ${lastError?.message}`);
}

module.exports = {
  generateCaptionsFromAudio,
};
