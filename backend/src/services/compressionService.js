const fs = require('fs');
const path = require('path');
const { MAX_OUTPUT_SIZE_BYTES } = require('../utils/fileValidator');
const { renderCaptionedVideo } = require('./ffmpegService');

/**
 * Renders and compresses the captioned video, guaranteeing output is under 1GB.
 */
async function renderAndCompressUnder1GB({ inputVideoPath, assPath, outputDir, baseName, resolution = '1080p' }) {
  const attempts = [
    { crf: 23, resolution, suffix: `${resolution}-crf23` },
    { crf: 26, resolution: '720p', suffix: '720p-crf26' },
    { crf: 28, resolution: '720p', suffix: '720p-crf28' },
  ];

  let lastError = null;

  for (const attempt of attempts) {
    const outputPath = path.join(outputDir, `${baseName}-${attempt.suffix}.mp4`);
    try {
      await renderCaptionedVideo({
        inputVideoPath,
        assPath,
        outputPath,
        crf: attempt.crf,
        resolution: attempt.resolution,
      });

      const stats = fs.statSync(outputPath);
      if (stats.size <= MAX_OUTPUT_SIZE_BYTES) {
        return {
          outputPath,
          fileSizeBytes: stats.size,
          fileSizeMb: Number((stats.size / (1024 * 1024)).toFixed(2)),
        };
      }

      fs.unlinkSync(outputPath);
    } catch (err) {
      lastError = err;
      console.warn(`[Compression] Tier ${attempt.suffix} failed: ${err.message}`);
    }
  }

  throw new Error(
    lastError
      ? `Compression failed: ${lastError.message}`
      : 'Unable to compress rendered video under 1GB.'
  );
}

module.exports = {
  renderAndCompressUnder1GB,
};
