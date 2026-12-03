import { supabase } from '../lib/supabaseClient';

function mapOrder(row) {
  if (!row) return null;
  return {
    id: row.id,
    orderId: row.id,
    productId: row.product_id,
    productName: row.product_name,
    productPrice: Number(row.product_price || 0),
    productImage: row.product_image || '',
    productCategory: row.product_category || '',
    sellerId: row.seller_id,
    sellerName: row.seller_name,
    sellerPhone: row.seller_phone || '',
    sellerEmail: row.seller_email || '',
    buyerId: row.buyer_id,
    buyerName: row.buyer_name,
    buyerEmail: row.buyer_email,
    buyerPhone: row.buyer_phone,
    pickupLocation: row.pickup_location,
    orderType: row.order_type || 'PURCHASE',
    barterOfferedItem: row.barter_offered_item || '',
    barterBalanceAmount: Number(row.barter_balance_amount || 0),
    orderStatus: row.order_status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function placeOrderTransaction({
  productId,
  buyerName,
  buyerPhone,
  pickupLocation,
  orderType = 'PURCHASE',
  barterOfferedItem = '',
}) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('place_order', {
    p_product_id: productId,
    p_buyer_name: buyerName,
    p_buyer_phone: buyerPhone,
    p_pickup_location: pickupLocation,
    p_order_type: orderType,
    p_barter_offered_item: orderType === 'BARTER' ? barterOfferedItem : null,
  });

  if (error) throw new Error(error.message);
  return data;
}

export async function getBuyerOrders(buyerId) {
  if (!supabase || !buyerId) return [];
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('buyer_id', buyerId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data || []).map(mapOrder);
}

export async function getSellerOrders(sellerId) {
  if (!supabase || !sellerId) return [];
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('seller_id', sellerId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data || []).map(mapOrder);
}

export async function acceptOrder(order) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.rpc('accept_order', {
    p_order_id: order.orderId,
  });
  if (error) throw new Error(error.message);
}

export async function completeOrder(order) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.rpc('complete_order', {
    p_order_id: order.orderId,
  });
  if (error) throw new Error(error.message);
}

export async function cancelOrderBySeller(order) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.rpc('cancel_order', {
    p_order_id: order.orderId,
  });
  if (error) throw new Error(error.message);
}

export async function cancelOrderByBuyer(order) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.rpc('cancel_order', {
    p_order_id: order.orderId,
  });
  if (error) throw new Error(error.message);
}
