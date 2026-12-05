const ffmpeg = require('fluent-ffmpeg');
const ffmpegPath = require('ffmpeg-static');
const fs = require('fs');
const path = require('path');

if (ffmpegPath) {
  ffmpeg.setFfmpegPath(ffmpegPath);
}

/**
 * Converts M:SS or H:MM:SS timestamp into total milliseconds.
 */
function toMs(ts) {
  const parts = String(ts).trim().split(':').map(Number);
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
 * Formats milliseconds into SRT timestamp HH:MM:SS,mmm.
 */
function msToSrtTimestamp(ms) {
  const total = Math.max(0, Math.round(ms));
  const hours = Math.floor(total / 3600000);
  const minutes = Math.floor((total % 3600000) / 60000);
  const seconds = Math.floor((total % 60000) / 1000);
  const millis = total % 1000;
  const pad = (n, len = 2) => String(n).padStart(len, '0');
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)},${pad(millis, 3)}`;
}

/**
 * Returns ASS animation override tags for the selected template.
 */
function getAnimationTag(animation) {
  switch (animation) {
    case 'pop':
      return '{\\fscx75\\fscy75\\t(0,90,\\fscx108\\fscy108)\\t(90,160,\\fscx100\\fscy100)}';
    case 'fade':
      return '{\\fad(120,80)}';
    case 'glow':
      return '{\\bord4\\blur3\\fscx90\\fscy90\\t(0,120,\\fscx100\\fscy100)}';
    case 'slide':
      return '{\\fad(80,60)\\fscx95\\fscy95\\t(0,100,\\fscx100\\fscy100)}';
    case 'engaging':
      return '{\\fscx82\\fscy82\\t(0,100,\\fscx104\\fscy104)\\t(100,170,\\fscx100\\fscy100)}';
    default:
      return '{\\fscx85\\fscy85\\t(0,100,\\fscx100\\fscy100)}';
  }
}

/**
 * Generates a word-by-word / short-chunk animated .srt file from database caption rows.
 * Supports custom X/Y position and Scale (Z).
 */
function writeSrtFile(captions, srtPath, template, customStyle = {}) {
  const anim = template?.animation || 'pop';
  const animTag = getAnimationTag(anim);
  const isEngaging = anim === 'engaging';
  const chunkSize = isEngaging ? 3 : 2;

  const hasPos = typeof customStyle.posX === 'number' && typeof customStyle.posY === 'number';
  // ASS subtitles default to PlayRes 384x288; map percentage (0-100) into 384x288
  const assX = hasPos ? Math.round((Math.min(95, Math.max(5, customStyle.posX)) / 100) * 384) : 192;
  const assY = hasPos ? Math.round((Math.min(95, Math.max(10, customStyle.posY)) / 100) * 288) : 250;
  const posTag = hasPos ? `{\\pos(${assX},${assY})}` : '';

  const entries = [];
  let index = 1;

  for (const cap of captions) {
    const startMs = toMs(cap.start_time || cap.start);
    const endMs = Math.max(startMs + 250, toMs(cap.end_time || cap.end));
    const words = String(cap.text || '').trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;

    const chunks = [];
    for (let i = 0; i < words.length; i += chunkSize) {
      chunks.push(words.slice(i, i + chunkSize));
    }

    const totalDuration = endMs - startMs;
    const stepMs = totalDuration / chunks.length;

    chunks.forEach((chunkWords, cIdx) => {
      const cStart = startMs + cIdx * stepMs;
      const cEnd = startMs + (cIdx + 1) * stepMs;

      let lineText = chunkWords.join(' ');
      if (isEngaging && chunkWords.length > 1) {
        const lastWord = chunkWords[chunkWords.length - 1];
        const lead = chunkWords.slice(0, -1).join(' ');
        lineText = `${lead}\n{\\fs32\\b1\\c&HFFE8CF&}${lastWord}`;
      }

      entries.push(
        `${index++}\n${msToSrtTimestamp(cStart)} --> ${msToSrtTimestamp(cEnd)}\n${posTag}${animTag}${lineText}\n`
      );
    });
  }

  fs.writeFileSync(srtPath, entries.join('\n'), 'utf8');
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
function renderCaptionedVideo({ inputVideoPath, srtPath, template, outputPath, crf = 23, scale1080p = false, customStyle = {} }) {
  return new Promise((resolve, reject) => {
    const escapedSrt = srtPath.replace(/\\/g, '/').replace(/:/g, '\\:');
    const fontName = template.font || 'Impact';
    const scaleFactor = typeof customStyle.scale === 'number' ? customStyle.scale : 1;
    const fontSize = Math.max(12, Math.round(((template.size || 48) / 2) * scaleFactor));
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
