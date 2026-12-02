import { supabase } from '../lib/supabaseClient';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export function validateImageFiles(files) {
  const list = Array.from(files || []);
  if (list.length === 0) {
    throw new Error('Please select at least one product image.');
  }
  if (list.length > 5) {
    throw new Error('You can upload up to 5 images per product.');
  }
  for (const file of list) {
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      throw new Error(`Unsupported file format "${file.name}". Use JPG, PNG, WebP, or GIF.`);
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new Error(`Image "${file.name}" exceeds the 5 MB size limit.`);
    }
  }
  return list;
}

export async function uploadProductImages(files, sellerId, onProgress) {
  if (!supabase) {
    throw new Error('Supabase Storage is not configured.');
  }
  const validFiles = validateImageFiles(files);
  const total = validFiles.length;
  const uploadedUrls = [];

  for (let index = 0; index < total; index += 1) {
    const file = validFiles[index];
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${sellerId}/${Date.now()}-${index}-${safeName}`;

    const { error } = await supabase.storage
      .from('product-images')
      .upload(storagePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (error) {
      throw new Error(error.message || 'Image upload failed.');
    }

    const { data: urlData } = supabase.storage
      .from('product-images')
      .getPublicUrl(storagePath);

    uploadedUrls.push(urlData.publicUrl);

    if (onProgress) {
      onProgress(Math.round(((index + 1) / total) * 100));
    }
  }

  return uploadedUrls;
}
