import { supabase } from '../lib/supabaseClient';

export async function getAdminDashboardData() {
  if (!supabase) {
    return { users: [], products: [], orders: [], reports: [] };
  }

  const [usersRes, productsRes, ordersRes, reportsRes] = await Promise.all([
    supabase.from('users').select('*').order('created_at', { ascending: false }),
    supabase.from('products').select('*').order('created_at', { ascending: false }),
    supabase.from('orders').select('*').order('created_at', { ascending: false }),
    supabase.from('reports').select('*').order('created_at', { ascending: false }),
  ]);

  return {
    users: (usersRes.data || []).map((u) => ({
      id: u.uid,
      uid: u.uid,
      name: u.name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      createdAt: u.created_at,
    })),
    products: (productsRes.data || []).map((p) => ({
      id: p.id,
      productId: p.id,
      sellerId: p.seller_id,
      sellerName: p.seller_name,
      name: p.name,
      category: p.category,
      price: Number(p.price),
      status: p.status,
      createdAt: p.created_at,
    })),
    orders: (ordersRes.data || []).map((o) => ({
      id: o.id,
      orderId: o.id,
      productName: o.product_name,
      productPrice: Number(o.product_price || 0),
      buyerName: o.buyer_name,
      sellerName: o.seller_name,
      pickupLocation: o.pickup_location,
      orderStatus: o.order_status,
      createdAt: o.created_at,
    })),
    reports: (reportsRes.data || []).map((r) => ({
      id: r.id,
      reportId: r.id,
      reporterEmail: r.reporter_email,
      productId: r.product_id,
      productName: r.product_name,
      reason: r.reason,
      status: r.status,
      createdAt: r.created_at,
    })),
  };
}

export async function adminRemoveProduct({ productId, reason }) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.rpc('admin_remove_product', {
    p_product_id: productId,
    p_reason: reason || 'Policy violation',
  });
  if (error) throw new Error(error.message);
}

export async function adminUpdateReportStatus(reportId, status) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase
    .from('reports')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', reportId);
  if (error) throw new Error(error.message);
}
