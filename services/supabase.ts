import { createClient } from '@supabase/supabase-js';

// Vite environment variables (must be prefixed with VITE_)
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseKey!)
  : null;

export const getFileUrl = (path: string) => {
  if (!supabase) return '';
  const { data } = supabase.storage.from('designs').getPublicUrl(path);
  return data.publicUrl;
};
