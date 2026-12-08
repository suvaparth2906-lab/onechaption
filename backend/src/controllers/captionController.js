const fs = require('fs');
const path = require('path');
const os = require('os');
const { supabase, STORAGE_BUCKETS } = require('../config/supabase');
const { writeAssFile } = require('../services/ffmpegService');
const { renderAndCompressUnder1GB } = require('../services/compressionService');

async function applyCaptionStyle(req, res) {
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'onechaption-render-'));

  try {
    const { video_id, template_id, custom_template, custom_style, edited_captions, resolution } = req.body || {};
    if (!video_id || (!template_id && !custom_template)) {
      return res.status(400).json({ error: 'video_id and template_id (or custom_template) are required.' });
    }

    // 1. Fetch video record
    const { data: video, error: videoErr } = await supabase
      .from('videos')
      .select('*')
      .eq('id', video_id)
      .single();

    if (videoErr || !video) {
      return res.status(404).json({ error: 'Video not found.' });
    }

    // 2. Fetch captions from database
    const { data: captions, error: capErr } = await supabase
      .from('captions')
      .select('*')
      .eq('video_id', video_id)
      .order('created_at', { ascending: true });

    if (capErr || !captions || captions.length === 0) {
      return res.status(404).json({ error: 'No captions found for this video.' });
    }

    // 3. Fetch selected template (or upsert custom image-extracted template)
    let template = custom_template || null;
    if (template) {
      await supabase.from('templates').upsert({
        id: String(template.id),
        name: template.name || 'Custom Image Style',
        font: template.font || 'Impact',
        color: template.color || '#FFFFFF',
        size: Number(template.size) || 48,
        position: template.position || 'bottom',
        animation: template.animation || 'pop',
        preview_image_url: template.preview_image || null,
      });
    } else {
      const { data: dbTemplate, error: tplErr } = await supabase
        .from('templates')
        .select('*')
        .eq('id', String(template_id))
        .single();

      if (tplErr || !dbTemplate) {
        return res.status(404).json({ error: 'Caption template not found.' });
      }
      template = dbTemplate;
    }

    // Apply user word edits if provided
    let finalCaptions = captions;
    if (Array.isArray(edited_captions) && edited_captions.length > 0) {
      const editMap = new Map(edited_captions.map((c) => [c.id, c.text]));
      finalCaptions = captions.map((c) => ({
        ...c,
        text: editMap.has(c.id) ? editMap.get(c.id) : c.text,
      }));
    }

    // 4. Download original video to temp workspace
    const response = await fetch(video.original_video_url);
    if (!response.ok) {
      throw new Error('Failed to download original video from storage.');
    }
    const inputVideoPath = path.join(workDir, `input-${video_id}.mp4`);
    const arrayBuffer = await response.arrayBuffer();
    fs.writeFileSync(inputVideoPath, Buffer.from(arrayBuffer));

    // 5. Generate ASS & render styled captions under 1GB
    console.log(`[Render] Building ASS subtitles for video ${video_id} (${resolution || '1080p'})`);
    const assPath = path.join(workDir, `captions-${video_id}.ass`);
    const mergedStyle = {
      ...template,
      ...(custom_style || {}),
    };
    writeAssFile(finalCaptions, assPath, mergedStyle);

    const { outputPath, fileSizeMb } = await renderAndCompressUnder1GB({
      inputVideoPath,
      assPath,
      outputDir: workDir,
      baseName: `rendered-${video_id}`,
      resolution: resolution === '720p' ? '720p' : '1080p',
    });

    // 6. Upload rendered video to Supabase Storage
    const storageRenderedPath = `${video.user_id}/${video_id}-${template.id}.mp4`;
    const renderedBuffer = fs.readFileSync(outputPath);

    const { error: uploadErr } = await supabase.storage
      .from(STORAGE_BUCKETS.RENDERED)
      .upload(storageRenderedPath, renderedBuffer, {
        contentType: 'video/mp4',
        upsert: true,
      });

    if (uploadErr) {
      throw new Error(`Failed to store rendered video: ${uploadErr.message}`);
    }

    const { data: renderedUrlData } = supabase.storage
      .from(STORAGE_BUCKETS.RENDERED)
      .getPublicUrl(storageRenderedPath);

    // 7. Save rendered_videos record
    const { data: renderedRecord, error: insertErr } = await supabase
      .from('rendered_videos')
      .insert({
        video_id,
        template_id: template.id,
        rendered_url: renderedUrlData.publicUrl,
        file_size_mb: fileSizeMb,
      })
      .select()
      .single();

    if (insertErr) {
      throw new Error(`Failed to save rendered video record: ${insertErr.message}`);
    }

    return res.status(200).json({
      message: 'Styled captions applied and video rendered successfully.',
      rendered_video: renderedRecord,
    });
  } catch (err) {
    console.error('[applyCaptionStyle]', err);
    return res.status(500).json({
      error: err.message || 'Failed to apply caption style and render video.',
    });
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}

module.exports = {
  applyCaptionStyle,
};
