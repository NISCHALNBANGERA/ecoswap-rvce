import { supabase } from '../lib/supabaseClient';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB pre-compression limit
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);
const ALLOWED_EXT_REGEX = /\.(jpe?g|png|webp|gif)$/i;

export function validateImageFiles(files) {
  const list = Array.from(files || []);
  if (list.length === 0) {
    throw new Error('Please select at least one product image.');
  }
  if (list.length > 5) {
    throw new Error('You can upload up to 5 images per product.');
  }
  for (const file of list) {
    const typeOk =
      ALLOWED_MIME_TYPES.has(file.type) ||
      (!file.type && ALLOWED_EXT_REGEX.test(file.name));
    if (!typeOk) {
      throw new Error(`Unsupported file format "${file.name}". Use JPG, PNG, WebP, or GIF.`);
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new Error(`Image "${file.name}" exceeds the 10 MB size limit.`);
    }
  }
  return list;
}

async function compressImageForUpload(file) {
  if (file.type === 'image/gif' || file.size <= 350 * 1024) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1280;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (blob && blob.size < file.size) {
            const base = file.name.replace(/\.[^.]+$/, '');
            resolve(new File([blob], `${base}.jpg`, { type: 'image/jpeg' }));
          } else {
            resolve(file);
          }
        },
        'image/jpeg',
        0.82
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export async function uploadProductImages(files, sellerId, onProgress) {
  if (!supabase) {
    throw new Error('Supabase Storage is not configured.');
  }
  const validFiles = validateImageFiles(files);
  const total = validFiles.length;
  const uploadedUrls = [];

  for (let index = 0; index < total; index += 1) {
    const compressed = await compressImageForUpload(validFiles[index]);
    const safeName = compressed.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${sellerId}/${Date.now()}-${index}-${safeName}`;

    const { error } = await supabase.storage
      .from('product-images')
      .upload(storagePath, compressed, {
        cacheControl: '3600',
        contentType: compressed.type || 'image/jpeg',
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
