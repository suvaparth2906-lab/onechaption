const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    '[Supabase] SUPABASE_URL or SUPABASE_ANON_KEY is missing. Set them in .env before handling requests.'
  );
}

const supabase = createClient(supabaseUrl || 'https://placeholder.supabase.co', supabaseAnonKey || 'placeholder');

const STORAGE_BUCKETS = {
  ORIGINALS: 'videos-original',
  AUDIO: 'videos-audio',
  RENDERED: 'videos-rendered',
};

module.exports = {
  supabase,
  STORAGE_BUCKETS,
};
