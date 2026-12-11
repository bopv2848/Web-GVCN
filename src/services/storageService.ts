import { supabase } from './supabaseClient';
import { compressAvatarToWebP } from '../utils/imageCompression';
import type { CropBoundingBox } from '../utils/faceDetectionCrop';

const MAX_AVATAR_SIZE = 10 * 1024 * 1024; // 10MB (hỗ trợ ảnh gốc chụp điện thoại sắc nét, tự nén WebP)
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const storageService = {
  /**
   * Tự động nhận diện khuôn mặt, cắt vuông căn giữa và nén WebP 128x128px trước khi tải lên Supabase Storage
   */
  async uploadStudentAvatar(
    file: File,
    classId: string,
    studentId: string,
    cropBox?: CropBoundingBox
  ): Promise<string> {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      throw new Error('Định dạng ảnh không được hỗ trợ. Vui lòng chọn ảnh JPG, PNG hoặc WebP.');
    }

    if (file.size > MAX_AVATAR_SIZE) {
      throw new Error('Dung lượng ảnh vượt quá giới hạn 10MB.');
    }

    // Tự động nhận diện khuôn mặt và nén chuẩn WebP 128x128px trực tiếp tại trình duyệt
    let fileToUpload: File = file;
    let isWebp = file.type === 'image/webp';
    try {
      const compressed = await compressAvatarToWebP(file, {
        maxWidth: 128,
        maxHeight: 128,
        quality: 0.85,
        squareCrop: true,
        faceDetection: true,
        customCropBox: cropBox,
      });
      fileToUpload = compressed.file;
      isWebp = true;
    } catch (compressErr) {
      console.warn('[Storage] Không thể nén ảnh tự động, sử dụng ảnh gốc:', compressErr);
    }

    const fileExt = isWebp ? 'webp' : file.name.split('.').pop() || 'jpg';
    const filePath = `classes/${classId}/avatars/${studentId}-${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('class-media')
      .upload(filePath, fileToUpload, {
        cacheControl: '31536000',
        contentType: isWebp ? 'image/webp' : file.type,
        upsert: true,
      });

    if (uploadError) {
      console.error('Lỗi upload avatar:', uploadError);
      throw new Error(`Không thể tải ảnh đại diện lên: ${uploadError.message}`);
    }

    // Lấy Public URL hoặc Signed URL
    const { data: publicData } = supabase.storage.from('class-media').getPublicUrl(filePath);
    return publicData.publicUrl;
  },

  /**
   * Tải ảnh Banner lớp học lên Supabase Storage
   */
  async uploadClassBanner(file: File, classId: string): Promise<string> {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      throw new Error('Định dạng ảnh không được hỗ trợ. Vui lòng chọn ảnh JPG, PNG hoặc WebP.');
    }

    if (file.size > MAX_AVATAR_SIZE) {
      throw new Error('Dung lượng ảnh banner vượt quá giới hạn 5MB.');
    }

    const fileExt = file.name.split('.').pop() || 'jpg';
    const filePath = `classes/${classId}/banners/banner-${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('class-media')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: true,
      });

    if (uploadError) {
      console.error('Lỗi upload banner:', uploadError);
      throw new Error(`Không thể tải ảnh banner lên: ${uploadError.message}`);
    }

    const { data: publicData } = supabase.storage.from('class-media').getPublicUrl(filePath);
    return publicData.publicUrl;
  },

  /**
   * Tải ảnh Logo Trường học lên Supabase Storage
   */
  async uploadSchoolLogo(file: File, schoolOrClassId: string): Promise<string> {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      throw new Error('Định dạng ảnh không được hỗ trợ. Vui lòng chọn ảnh JPG, PNG hoặc WebP.');
    }

    if (file.size > MAX_AVATAR_SIZE) {
      throw new Error('Dung lượng ảnh logo vượt quá giới hạn 5MB.');
    }

    const fileExt = file.name.split('.').pop() || 'jpg';
    const filePath = `schools/${schoolOrClassId}/logo-${Date.now()}.${fileExt}`;

    try {
      const { error: uploadError } = await supabase.storage
        .from('class-media')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true,
        });

      if (!uploadError) {
        const { data: publicData } = supabase.storage.from('class-media').getPublicUrl(filePath);
        if (publicData?.publicUrl) return publicData.publicUrl;
      }
    } catch (err) {
      console.warn('Không thể upload lên Supabase Storage, chuyển sang base64 data:', err);
    }

    // Fallback: Chuyển sang Data URL để lưu trữ và hiển thị trực tiếp
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },
};
