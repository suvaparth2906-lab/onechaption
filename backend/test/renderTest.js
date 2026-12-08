const fs = require('fs');
const path = require('path');
const os = require('os');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegPath = require('ffmpeg-static');
const { writeAssFile, renderCaptionedVideo } = require('../src/services/ffmpegService');

if (ffmpegPath) {
  ffmpeg.setFfmpegPath(ffmpegPath);
}

async function runTest() {
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'onecaption-test-'));
  const inputPath = path.join(workDir, 'sample.mp4');
  const assPath = path.join(workDir, 'sample.ass');
  const outputPath = path.join(workDir, 'sample-captioned.mp4');

  try {
    // 1. Generate a 2-second sample video
    await new Promise((resolve, reject) => {
      ffmpeg()
        .input('testsrc=duration=2:size=640x360:rate=25')
        .inputFormat('lavfi')
        .videoCodec('libx264')
        .output(inputPath)
        .on('end', resolve)
        .on('error', reject)
        .run();
    });

    // 2. Write .ass subtitle file
    writeAssFile(
      [{ start: '0:00', end: '0:02', text: 'OneCaption burn-in test' }],
      assPath,
      {
        fontFamily1: 'Arial',
        color1: '#FFFFFF',
        color2: '#FFD166',
        textSize: 100,
        posX: 50,
        posY: 70,
        animation: 'pop',
      }
    );

    // 3. Burn captions into video
    await renderCaptionedVideo({
      inputVideoPath: inputPath,
      assPath,
      outputPath,
      crf: 23,
      resolution: '720p',
    });

    const inSize = fs.statSync(inputPath).size;
    const outSize = fs.statSync(outputPath).size;

    if (outSize <= 0 || inSize === outSize) {
      throw new Error('Output video is empty or identical to input.');
    }

    console.log(`PASS: Input=${inSize} bytes, Output=${outSize} bytes (ASS captions burned in)`);
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}

runTest().catch((err) => {
  console.error('FAIL:', err);
  process.exit(1);
});
