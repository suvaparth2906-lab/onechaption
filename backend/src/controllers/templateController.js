const fs = require('fs');
const { supabase } = require('../config/supabase');
const { extractTemplateFromImage } = require('../services/geminiService');

async function getTemplates(req, res) {
  try {
    const { data, error } = await supabase
      .from('templates')
      .select('id, name, font, color, size, position, animation, preview_image_url')
      .order('id', { ascending: true });

    if (error) {
      throw new Error(error.message);
    }

    const templates = (data || []).map((t) => ({
      id: t.id,
      name: t.name,
      font: t.font,
      color: t.color,
      size: t.size,
      position: t.position,
      animation: t.animation,
      preview_image: t.preview_image_url,
    }));

    return res.status(200).json({ templates });
  } catch (err) {
    console.error('[getTemplates]', err);
    return res.status(500).json({
      error: err.message || 'Failed to fetch caption templates.',
    });
  }
}

async function createTemplateFromImage(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload a caption reference image.' });
    }

    const template = await extractTemplateFromImage(req.file.path, req.file.mimetype || 'image/png');
    return res.status(200).json({ template });
  } catch (err) {
    console.error('[createTemplateFromImage]', err);
    return res.status(500).json({
      error: err.message || 'Failed to extract caption style from image.',
    });
  } finally {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
  }
}

module.exports = {
  getTemplates,
  createTemplateFromImage,
};
