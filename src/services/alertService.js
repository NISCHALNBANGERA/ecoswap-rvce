import { supabase } from '../lib/supabaseClient';

export async function getMyAlerts(userId) {
  if (!supabase || !userId) return [];
  const { data, error } = await supabase
    .from('listing_alerts')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return data || [];
}

export async function createAlert({ userId, keyword, category = 'All' }) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const cleanKeyword = (keyword || '').trim();
  if (cleanKeyword.length < 2) {
    throw new Error('Alert keyword must be at least 2 characters (e.g., Arduino, fx-991EX).');
  }
  if (cleanKeyword.length > 60) {
    throw new Error('Alert keyword must be 60 characters or less.');
  }

  const { data, error } = await supabase
    .from('listing_alerts')
    .insert({
      user_id: userId,
      keyword: cleanKeyword,
      category: category || 'All',
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error(`You already have an active alert for "${cleanKeyword}".`);
    }
    throw new Error(error.message);
  }
  return data;
}

export async function deleteAlert(alertId) {
  if (!supabase || !alertId) return;
  const { error } = await supabase
    .from('listing_alerts')
    .delete()
    .eq('id', alertId);
  if (error) throw new Error(error.message);
}
