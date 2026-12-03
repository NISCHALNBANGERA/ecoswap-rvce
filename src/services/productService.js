import { supabase } from '../lib/supabaseClient';
import { PRODUCT_STATUS } from '../utils/constants';

function mapProduct(row) {
  if (!row) return null;
  const contact = Array.isArray(row.product_contacts)
    ? row.product_contacts[0]
    : row.product_contacts;

  return {
    id: row.id,
    productId: row.id,
    sellerId: row.seller_id,
    sellerName: row.seller_name,
    sellerPhone: contact?.seller_phone || '',
    sellerEmail: contact?.seller_email || '',
    name: row.name,
    description: row.description,
    category: row.category,
    price: Number(row.price),
    condition: row.condition,
    imageUrls: row.image_urls || [],
    status: row.status,
    isFeatured: Boolean(row.is_featured),
    allowBarter: Boolean(row.allow_barter),
    swapWantedItem: row.swap_wanted_item || '',
    swapBalanceAmount: Number(row.swap_balance_amount || 0),
    reservedBy: row.reserved_by || null,
    activeOrderId: row.active_order_id || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function createProduct({
  sellerId,
  sellerName,
  sellerEmail,
  sellerPhone,
  name,
  description,
  category,
  price,
  condition,
  imageUrls,
  isFeatured = false,
  allowBarter = false,
  swapWantedItem = '',
  swapBalanceAmount = 0,
}) {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data: product, error } = await supabase
    .from('products')
    .insert({
      seller_id: sellerId,
      seller_name: sellerName.trim(),
      name: name.trim(),
      description: description.trim(),
      category,
      price: Number(price),
      condition,
      image_urls: imageUrls,
      status: PRODUCT_STATUS.AVAILABLE,
      is_featured: Boolean(isFeatured),
      allow_barter: Boolean(allowBarter),
      swap_wanted_item: allowBarter ? swapWantedItem.trim() : null,
      swap_balance_amount: allowBarter ? Number(swapBalanceAmount || 0) : 0,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  const { error: contactError } = await supabase
    .from('product_contacts')
    .upsert({
      product_id: product.id,
      seller_id: sellerId,
      seller_phone: sellerPhone.trim(),
      seller_email: sellerEmail.trim().toLowerCase(),
      updated_at: new Date().toISOString(),
    });

  if (contactError) throw new Error(contactError.message);

  return product.id;
}

export async function getAvailableProducts() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('status', PRODUCT_STATUS.AVAILABLE)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data || []).map(mapProduct);
}

export async function getProductById(productId) {
  if (!supabase || !productId) return null;
  const { data, error } = await supabase
    .from('products')
    .select('*, product_contacts(seller_phone, seller_email)')
    .eq('id', productId)
    .maybeSingle();

  if (error || !data) return null;
  return mapProduct(data);
}

export async function getSellerProducts(sellerId) {
  if (!supabase || !sellerId) return [];
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('seller_id', sellerId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data || []).map(mapProduct);
}

export async function updateProduct(productId, sellerId, updates) {
  if (!supabase) throw new Error('Supabase is not configured.');

  const allowBarter = Boolean(updates.allowBarter);
  const { error } = await supabase
    .from('products')
    .update({
      name: updates.name.trim(),
      description: updates.description.trim(),
      category: updates.category,
      price: Number(updates.price),
      condition: updates.condition,
      image_urls: updates.imageUrls,
      is_featured: Boolean(updates.isFeatured),
      allow_barter: allowBarter,
      swap_wanted_item: allowBarter ? (updates.swapWantedItem || '').trim() : null,
      swap_balance_amount: allowBarter ? Number(updates.swapBalanceAmount || 0) : 0,
      seller_name: updates.sellerName?.trim() || undefined,
      updated_at: new Date().toISOString(),
    })
    .eq('id', productId)
    .eq('seller_id', sellerId);

  if (error) throw new Error(error.message);

  if (updates.sellerPhone) {
    const { error: contactErr } = await supabase
      .from('product_contacts')
      .upsert({
        product_id: productId,
        seller_id: sellerId,
        seller_phone: updates.sellerPhone.trim(),
        seller_email: updates.sellerEmail?.trim().toLowerCase() || '',
        updated_at: new Date().toISOString(),
      });
    if (contactErr) throw new Error(contactErr.message);
  }
}

export async function deleteProduct(productId) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('products').delete().eq('id', productId);
  if (error) throw new Error(error.message);
}

export async function relistProduct(productId) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase
    .from('products')
    .update({
      status: PRODUCT_STATUS.AVAILABLE,
      reserved_by: null,
      active_order_id: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', productId);

  if (error) throw new Error(error.message);
}

export async function getPlatformStats() {
  if (!supabase) {
    return { totalListings: 0, totalSold: 0, totalReusedValue: 0 };
  }
  try {
    const { data, error } = await supabase.rpc('get_platform_stats');
    if (error || !data) {
      return { totalListings: 0, totalSold: 0, totalReusedValue: 0 };
    }
    return {
      totalListings: Number(data.totalListings || 0),
      totalSold: Number(data.totalSold || 0),
      totalReusedValue: Number(data.totalReusedValue || 0),
    };
  } catch {
    return { totalListings: 0, totalSold: 0, totalReusedValue: 0 };
  }
}
