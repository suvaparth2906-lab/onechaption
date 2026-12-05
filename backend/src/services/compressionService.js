const fs = require('fs');
const path = require('path');
const { MAX_OUTPUT_SIZE_BYTES } = require('../utils/fileValidator');
const { renderCaptionedVideo } = require('./ffmpegService');

/**
 * Renders and compresses the captioned video, guaranteeing output is under 1GB.
 * Step 1: CRF 23 (good quality, small size).
 * Step 2: If > 1GB, reduce resolution to 1080p with CRF 25.
 * Step 3: If still > 1GB, try CRF 28 at 1080p.
 */
async function renderAndCompressUnder1GB({ inputVideoPath, srtPath, template, outputDir, baseName, customStyle = {} }) {
  const attempts = [
    { crf: 23, scale1080p: false, suffix: 'crf23' },
    { crf: 25, scale1080p: true, suffix: '1080p-crf25' },
    { crf: 28, scale1080p: true, suffix: '1080p-crf28' },
  ];

  let lastError = null;

  for (const attempt of attempts) {
    const outputPath = path.join(outputDir, `${baseName}-${attempt.suffix}.mp4`);
    try {
      await renderCaptionedVideo({
        inputVideoPath,
        srtPath,
        template,
        outputPath,
        crf: attempt.crf,
        scale1080p: attempt.scale1080p,
        customStyle,
      });

      const stats = fs.statSync(outputPath);
      if (stats.size <= MAX_OUTPUT_SIZE_BYTES) {
        return {
          outputPath,
          fileSizeBytes: stats.size,
          fileSizeMb: Number((stats.size / (1024 * 1024)).toFixed(2)),
        };
      }

      // Over 1GB: remove oversized file and try next compression tier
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
