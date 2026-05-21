// src/lib/cloudinaryClient.js
export const CLOUDINARY_CLOUD_NAME = 'dl42esuob';
export const CLOUDINARY_UPLOAD_PRESET = 'ouahati';
export const CLOUDINARY_API_KEY = 'YOUR_CLOUDINARY_API_KEY'; 

export const uploadImage = async (file) => {
  if (!file) {
    throw new Error('لم يتم اختيار أي ملف');
  }

  if (file.size > 10 * 1024 * 1024) {
    throw new Error('حجم الصورة يجب أن يكون أقل من 10 ميجا');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  formData.append('api_key', CLOUDINARY_API_KEY);   // ← هذا السطر المهم

  try {
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
      {
        method: 'POST',
        body: formData,
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error?.message || `خطأ ${response.status}`);
    }

    const data = await response.json();
    console.log('✅ تم رفع الصورة:', data.secure_url);
    return data.secure_url;
  } catch (error) {
    console.error('❌ Cloudinary upload error:', error);
    throw error;
  }
};