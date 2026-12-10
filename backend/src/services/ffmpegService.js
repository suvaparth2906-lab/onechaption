const ffmpeg = require('fluent-ffmpeg');
const ffmpegPath = require('ffmpeg-static');
const fs = require('fs');

if (ffmpegPath) {
  ffmpeg.setFfmpegPath(ffmpegPath);
}

/**
 * Converts M:SS(.mmm) or H:MM:SS(.mmm) timestamp into total milliseconds.
 */
function toMs(ts) {
  const parts = String(ts || '0:00').trim().split(':').map(Number);
  let hours = 0;
  let minutes = 0;
  let seconds = 0;

  if (parts.length === 2) {
    [minutes, seconds] = parts;
  } else if (parts.length === 3) {
    [hours, minutes, seconds] = parts;
  }

  return Math.max(0, Math.round(((hours || 0) * 3600 + (minutes || 0) * 60 + (seconds || 0)) * 1000));
}

/**
 * Formats milliseconds into ASS timestamp H:MM:SS.cc (centiseconds).
 */
function msToAssTimestamp(ms) {
  const totalCs = Math.max(0, Math.round(ms / 10));
  const hours = Math.floor(totalCs / 360000);
  const minutes = Math.floor((totalCs % 360000) / 6000);
  const seconds = Math.floor((totalCs % 6000) / 100);
  const cs = totalCs % 100;
  const pad = (n) => String(n).padStart(2, '0');
  return `${hours}:${pad(minutes)}:${pad(seconds)}.${pad(cs)}`;
}

/**
 * Converts #RRGGBB hex color to ASS &H00BBGGRR& format.
 */
function hexToAssColor(hex, alphaHex = '00') {
  const clean = String(hex || '#FFFFFF').replace('#', '');
  if (clean.length !== 6) return `&H${alphaHex}FFFFFF&`;
  const r = clean.slice(0, 2);
  const g = clean.slice(2, 4);
  const b = clean.slice(4, 6);
  return `&H${alphaHex}${b}${g}${r}&`.toUpperCase();
}

/**
 * Maps horizontal + vertical alignment to ASS Alignment (1-9 numpad layout).
 */
function getAssAlignment(hAlign = 'center', vAlign = 'bottom') {
  const col = hAlign === 'left' ? 1 : hAlign === 'right' ? 3 : 2;
  if (vAlign === 'top') return col + 6;
  if (vAlign === 'middle') return col + 3;
  return col;
}

/**
 * Generates a full .ass subtitle file with PlayRes 1080x1920, custom styles,
 * and per-word karaoke/highlight timing.
 */
function writeAssFile(captions, assPath, styleConfig = {}) {
  const font1 = styleConfig.fontFamily1 || styleConfig.font || 'Arial';
  const color1 = hexToAssColor(styleConfig.color1 || styleConfig.color || '#FFFFFF');
  const color2 = hexToAssColor(styleConfig.color2 || '#FFD166');
  const strokeWidth = typeof styleConfig.strokeWidth === 'number' ? styleConfig.strokeWidth : 4;
  const shadowDepth = typeof styleConfig.shadowDepth === 'number' ? styleConfig.shadowDepth : 2;
  const textSizePct = typeof styleConfig.textSize === 'number' ? styleConfig.textSize : 100;
  const fontSize = Math.max(28, Math.round(68 * (textSizePct / 100)));
  const uppercase = Boolean(styleConfig.uppercase);
  const maxWordsPerLine = Math.max(1, Math.min(8, Number(styleConfig.maxWordsPerLine) || 3));
  const alignment = getAssAlignment(styleConfig.hAlign, styleConfig.vAlign);
  const borderStyle = styleConfig.backgroundBox ? 3 : 1;
  const backColor = styleConfig.backgroundBox ? '&H80000000&' : '&H64000000&';

  const posX = typeof styleConfig.posX === 'number' ? Math.round((styleConfig.posX / 100) * 1080) : 540;
  const posY = typeof styleConfig.posY === 'number' ? Math.round((styleConfig.posY / 100) * 1920) : 1344;
  const posTag = `{\\pos(${posX},${posY})}`;

  const header = `[Script Info]
Title: OneCaption Burned Subtitles
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,${font1},${fontSize},${color1},${color2},&H00000000&,${backColor},-1,0,0,0,100,100,0,0,${borderStyle},${strokeWidth},${shadowDepth},${alignment},60,60,80,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

  const events = [];

  for (const cap of captions) {
    const startMs = toMs(cap.start_time || cap.start);
    const endMs = Math.max(startMs + 300, toMs(cap.end_time || cap.end));
    let rawText = String(cap.text || '').trim();
    if (!rawText) continue;
    if (uppercase) rawText = rawText.toUpperCase();

    const words = rawText.split(/\s+/).filter(Boolean);
    const chunks = [];
    for (let i = 0; i < words.length; i += maxWordsPerLine) {
      chunks.push(words.slice(i, i + maxWordsPerLine));
    }

    const totalMs = endMs - startMs;
    const chunkMs = totalMs / chunks.length;

    chunks.forEach((chunkWords, cIdx) => {
      const cStart = startMs + cIdx * chunkMs;
      const cEnd = startMs + (cIdx + 1) * chunkMs;
      const wordCs = Math.max(5, Math.round((cEnd - cStart) / 10 / chunkWords.length));

      // Per-word karaoke / active-word highlight
      const karaokeText = chunkWords.map((w) => `{\\kf${wordCs}}${w}`).join(' ');
      const animTag =
        styleConfig.animation === 'pop'
          ? '{\\fscx85\\fscy85\\t(0,90,\\fscx106\\fscy106)\\t(90,160,\\fscx100\\fscy100)}'
          : styleConfig.animation === 'fade'
          ? '{\\fad(100,60)}'
          : '';

      events.push(
        `Dialogue: 0,${msToAssTimestamp(cStart)},${msToAssTimestamp(cEnd)},Default,,0,0,0,,${posTag}${animTag}${karaokeText}`
      );
    });
  }

  fs.writeFileSync(assPath, header + events.join('\n') + '\n', 'utf8');
  return assPath;
}

/**
 * Burns the .ass subtitle file permanently into the video using FFmpeg.
 */
function renderCaptionedVideo({ inputVideoPath, assPath, outputPath, crf = 20, resolution = '1080p' }) {
  return new Promise((resolve, reject) => {
    const escapedAss = assPath.replace(/\\/g, '/').replace(/:/g, '\\:');
    const targetHeight = resolution === '720p' ? 720 : 1080;
    const filters = [`scale=-2:${targetHeight}`, `ass='${escapedAss}'`];

    console.log(`[FFmpeg] Rendering ${resolution} (CRF ${crf}) with ASS filter: ${assPath}`);

    ffmpeg(inputVideoPath)
      .videoFilters(filters)
      .videoCodec('libx264')
      .audioCodec('aac')
      .outputOptions([`-crf ${crf}`, '-preset fast', '-movflags +faststart'])
      .output(outputPath)
      .on('end', () => {
        console.log(`[FFmpeg] Render complete: ${outputPath}`);
        resolve(outputPath);
      })
      .on('error', (err) => {
        console.error(`[FFmpeg] Error: ${err.message}`);
        reject(new Error(`FFmpeg render failed: ${err.message}`));
      })
      .run();
  });
}

module.exports = {
  writeAssFile,
  renderCaptionedVideo,
};
