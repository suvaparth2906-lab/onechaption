const fs = require('fs');
const path = require('path');
const os = require('os');
const { v4: uuidv4 } = require('uuid');
const { supabase, STORAGE_BUCKETS } = require('../config/supabase');
const { validateVideoFile } = require('../utils/fileValidator');
const { extractAudio } = require('../utils/audioExtractor');
const { generateCaptionsFromAudio } = require('../services/geminiService');

async function uploadVideo(req, res) {
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'onechaption-upload-'));
  let videoId = null;

  try {
    const validation = validateVideoFile(req.file);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const userId = req.body?.user_id || 'anonymous';
    videoId = uuidv4();
    const ext = path.extname(req.file.originalname).toLowerCase();
    const storageVideoPath = `${userId}/${videoId}${ext}`;

    // 1. Upload original video to Supabase Storage
    const videoBuffer = fs.readFileSync(req.file.path);
    const { error: videoUploadErr } = await supabase.storage
      .from(STORAGE_BUCKETS.ORIGINALS)
      .upload(storageVideoPath, videoBuffer, {
        contentType: req.file.mimetype,
        upsert: true,
      });

    if (videoUploadErr) {
      throw new Error(`Failed to store video: ${videoUploadErr.message}`);
    }

    const { data: videoUrlData } = supabase.storage
      .from(STORAGE_BUCKETS.ORIGINALS)
      .getPublicUrl(storageVideoPath);

    // 2. Create video record in Supabase DB
    const { error: insertVideoErr } = await supabase.from('videos').insert({
      id: videoId,
      user_id: userId,
      original_video_url: videoUrlData.publicUrl,
      status: 'processing',
    });

    if (insertVideoErr) {
      throw new Error(`Failed to create video record: ${insertVideoErr.message}`);
    }

    // 3. Extract ONLY audio using FFmpeg
    const audioPath = await extractAudio(req.file.path, workDir);
    const storageAudioPath = `${userId}/${videoId}.mp3`;
    const audioBuffer = fs.readFileSync(audioPath);

    const { error: audioUploadErr } = await supabase.storage
      .from(STORAGE_BUCKETS.AUDIO)
      .upload(storageAudioPath, audioBuffer, {
        contentType: 'audio/mpeg',
        upsert: true,
      });

    if (audioUploadErr) {
      throw new Error(`Failed to store extracted audio: ${audioUploadErr.message}`);
    }

    const { data: audioUrlData } = supabase.storage
      .from(STORAGE_BUCKETS.AUDIO)
      .getPublicUrl(storageAudioPath);

    // 4. Send ONLY audio to Gemini for speech-to-text
    const captions = await generateCaptionsFromAudio(audioPath);

    // 5. Save captions to Supabase captions table
    if (captions.length > 0) {
      const captionRows = captions.map((c) => ({
        video_id: videoId,
        start_time: c.start,
        end_time: c.end,
        text: c.text,
      }));

      const { error: captionsErr } = await supabase.from('captions').insert(captionRows);
      if (captionsErr) {
        throw new Error(`Failed to save captions: ${captionsErr.message}`);
      }
    }

    // 6. Update video status to done
    await supabase
      .from('videos')
      .update({ audio_url: audioUrlData.publicUrl, status: 'done' })
      .eq('id', videoId);

    return res.status(201).json({
      video_id: videoId,
      captions,
    });
  } catch (err) {
    console.error('[uploadVideo]', err);
    if (videoId) {
      await supabase.from('videos').update({ status: 'failed' }).eq('id', videoId);
    }
    return res.status(500).json({
      error: err.message || 'Video upload and transcription failed.',
    });
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
  }
}

module.exports = {
  uploadVideo,
};
