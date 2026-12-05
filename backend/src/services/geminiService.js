const fs = require('fs');
const { getGeminiModel } = require('../config/gemini');

const MAX_RETRIES = 3;

const TRANSCRIPTION_PROMPT = `You are a precision speech-to-text transcription engine.
Listen ONLY to the provided audio and return highly accurate, tightly-synced timestamped captions as JSON.
Return strictly this JSON schema:
{
  "captions": [
    { "start": "0:00.250", "end": "0:01.400", "text": "Hello everyone" }
  ]
}
Rules:
- Use exact M:SS.mmm (millisecond) timestamps matching when each phrase is actually spoken.
- Keep each segment short (2 to 4 words max) so timing is crisp and word-accurate.`;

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

/**
 * Analyzes an uploaded caption reference image and extracts its visual template style.
 */
async function extractTemplateFromImage(imagePath, mimeType = 'image/png') {
  const imageBuffer = fs.readFileSync(imagePath);
  const imageBase64 = imageBuffer.toString('base64');
  const model = getGeminiModel();

  const prompt = `Analyze the caption/subtitle text style in this image and return strictly this JSON:
{
  "name": "Custom Image Style",
  "font": "Impact",
  "color": "#FFFFFF",
  "size": 48,
  "position": "bottom",
  "animation": "pop"
}
Rules:
- "font": closest standard font (Impact, Arial Black, Arial, Verdana, Trebuchet MS)
- "color": hex color of the main text (e.g. #FF0000, #FFFFFF, #CFE8FF)
- "size": integer between 28 and 72
- "position": "top", "center", or "bottom"
- "animation": "pop", "fade", "glow", "slide", or "engaging" (use "engaging" if there is a two-tier/highlighted keyword look).`;

  const result = await model.generateContent([
    {
      inlineData: {
        mimeType,
        data: imageBase64,
      },
    },
    { text: prompt },
  ]);

  const parsed = JSON.parse(result.response.text());
  return {
    id: `custom-${Date.now()}`,
    name: String(parsed.name || 'Custom Image Style'),
    font: String(parsed.font || 'Impact'),
    color: String(parsed.color || '#FFFFFF'),
    size: Number(parsed.size) || 48,
    position: ['top', 'center', 'bottom'].includes(parsed.position) ? parsed.position : 'bottom',
    animation: ['pop', 'fade', 'glow', 'slide', 'engaging'].includes(parsed.animation)
      ? parsed.animation
      : 'pop',
  };
}

module.exports = {
  generateCaptionsFromAudio,
  extractTemplateFromImage,
};
