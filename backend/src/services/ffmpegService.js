const ffmpeg = require('fluent-ffmpeg');
const ffmpegPath = require('ffmpeg-static');
const fs = require('fs');
const path = require('path');

if (ffmpegPath) {
  ffmpeg.setFfmpegPath(ffmpegPath);
}

/**
 * Converts M:SS or H:MM:SS timestamp into SRT format HH:MM:SS,000.
 */
function toSrtTimestamp(ts) {
  const parts = String(ts).trim().split(':').map(Number);
  let hours = 0;
  let minutes = 0;
  let seconds = 0;

  if (parts.length === 2) {
    [minutes, seconds] = parts;
  } else if (parts.length === 3) {
    [hours, minutes, seconds] = parts;
  }

  const pad = (n) => String(Math.floor(n || 0)).padStart(2, '0');
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)},000`;
}

/**
 * Generates an .srt file from database caption rows.
 * For "engaging" style, emphasizes the last word on its own larger line.
 */
function writeSrtFile(captions, srtPath, template) {
  const isEngaging = template?.animation === 'engaging';
  const content = captions
    .map((cap, idx) => {
      const start = toSrtTimestamp(cap.start_time || cap.start);
      const end = toSrtTimestamp(cap.end_time || cap.end);
      let text = String(cap.text || '').trim();

      if (isEngaging) {
        const words = text.split(/\s+/);
        if (words.length > 1) {
          const lastWord = words.pop();
          text = `${words.join(' ')}\n{\\fs36\\b1\\c&HFFE8CF&}${lastWord}`;
        }
      }

      return `${idx + 1}\n${start} --> ${end}\n${text}\n`;
    })
    .join('\n');

  fs.writeFileSync(srtPath, content, 'utf8');
  return srtPath;
}

/**
 * Converts #RRGGBB hex color to ASS subtitle &H00BBGGRR& format.
 */
function hexToAssColor(hex) {
  const clean = String(hex || '#FFFFFF').replace('#', '');
  if (clean.length !== 6) return '&H00FFFFFF&';
  const r = clean.slice(0, 2);
  const g = clean.slice(2, 4);
  const b = clean.slice(4, 6);
  return `&H00${b}${g}${r}&`.toUpperCase();
}

/**
 * Maps template position to ASS Alignment (2 = bottom-center, 5 = middle-center, 8 = top-center).
 */
function getAlignment(position) {
  if (position === 'top') return 8;
  if (position === 'center') return 5;
  return 2;
}

/**
 * Renders styled captions onto the video using FFmpeg.
 */
function renderCaptionedVideo({ inputVideoPath, srtPath, template, outputPath, crf = 23, scale1080p = false }) {
  return new Promise((resolve, reject) => {
    const escapedSrt = srtPath.replace(/\\/g, '/').replace(/:/g, '\\:');
    const fontName = template.font || 'Impact';
    const fontSize = Math.max(16, Math.round((template.size || 48) / 2));
    const primaryColour = hexToAssColor(template.color);
    const alignment = getAlignment(template.position);

    const forceStyle = `FontName=${fontName},FontSize=${fontSize},PrimaryColour=${primaryColour},Alignment=${alignment},Outline=2,Shadow=1`;
    const filters = [];

    if (scale1080p) {
      filters.push('scale=-2:1080');
    }
    filters.push(`subtitles='${escapedSrt}':force_style='${forceStyle}'`);

    ffmpeg(inputVideoPath)
      .videoFilters(filters)
      .videoCodec('libx264')
      .audioCodec('aac')
      .outputOptions([`-crf ${crf}`, '-preset fast', '-movflags +faststart'])
      .output(outputPath)
      .on('end', () => resolve(outputPath))
      .on('error', (err) => {
        reject(new Error(`FFmpeg render failed: ${err.message}`));
      })
      .run();
  });
}

module.exports = {
  writeSrtFile,
  renderCaptionedVideo,
};
