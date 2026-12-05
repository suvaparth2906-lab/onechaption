const { supabase } = require('../config/supabase');

async function downloadVideo(req, res) {
  try {
    const { video_id } = req.params;
    if (!video_id) {
      return res.status(400).json({ error: 'video_id parameter is required.' });
    }

    const { data: rendered, error } = await supabase
      .from('rendered_videos')
      .select('*')
      .eq('video_id', video_id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error || !rendered) {
      return res.status(404).json({ error: 'Rendered video not found for this video_id.' });
    }

    const fileResponse = await fetch(rendered.rendered_url);
    if (!fileResponse.ok || !fileResponse.body) {
      throw new Error('Failed to fetch rendered video from storage.');
    }

    const filename = `onechaption-${video_id}.mp4`;
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    const contentLength = fileResponse.headers.get('content-length');
    if (contentLength) {
      res.setHeader('Content-Length', contentLength);
    }

    const reader = fileResponse.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(Buffer.from(value));
    }
    res.end();
  } catch (err) {
    console.error('[downloadVideo]', err);
    if (!res.headersSent) {
      return res.status(500).json({
        error: err.message || 'Failed to download rendered video.',
      });
    }
    res.end();
  }
}

module.exports = {
  downloadVideo,
};
