import { supabase } from '../lib/supabaseClient';

export async function createReport({
  reporterId,
  reporterEmail,
  productId,
  productName,
  reason,
}) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('reports')
    .insert({
      reporter_id: reporterId,
      reporter_email: reporterEmail.trim().toLowerCase(),
      product_id: productId,
      product_name: productName,
      reason: reason.trim(),
      status: 'Pending',
    })
    .select('id')
    .single();

  if (error) throw new Error(error.message);
  return data.id;
}
