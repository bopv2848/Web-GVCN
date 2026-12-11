import type { Student } from '../../../types/student';
import type { CropBoundingBox, FaceDetectionResult } from '../../../utils/faceDetectionCrop';

/**
 * Hàm chuẩn hóa chuỗi tiếng Việt để so sánh tên không phân biệt dấu và chữ hoa/thường
 */
export function normalizeVietnamese(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export type AvatarMatchType = 'stt' | 'code' | 'name' | 'manual' | 'none';

export interface MatchedAvatarItem {
  id: string;
  file: File;
  fileName: string;
  previewUrl: string;
  matchedStudent: Student | null;
  matchType: AvatarMatchType;
  matchReason: string;
  status: 'pending' | 'uploading' | 'success' | 'error';
  errorMessage?: string;
  uploadedUrl?: string;
  customCropBox?: CropBoundingBox;
  faceDetectionResult?: FaceDetectionResult;
  cropPreviewUrl?: string;
}

/**
 * Tự động khớp file ảnh với học sinh trong danh sách:
 * 1. Ưu tiên 1: STT ở đầu tên file (ví dụ: "01.jpg", "1.png", "01_LeNgocAnh.jpg", "2 - Tran Bao Chau.jpeg")
 * 2. Ưu tiên 2: Khớp mã học sinh (ví dụ: "HS01.jpg", "TEST02.png")
 * 3. Ưu tiên 3: Khớp tên học sinh (không phân biệt dấu tiếng Việt)
 */
export function matchFileToStudent(
  file: File,
  students: Student[]
): { student: Student | null; matchType: AvatarMatchType; reason: string } {
  const baseName = file.name.replace(/\.[^/.]+$/, '').trim();

  // 1. Kiểm tra STT đầu tên file
  // Bắt các mẫu: "01", "1", "01_abc", "1-abc", "1.abc", "STT 01"
  const sttRegex = /^(?:stt[\s_\-.]*)?0*([1-9][0-9]?)(?:[\s_\-.]|$)/i;
  const sttMatch = baseName.match(sttRegex);

  if (sttMatch && sttMatch[1]) {
    const stt = parseInt(sttMatch[1], 10);
    if (stt >= 1 && stt <= students.length) {
      const student = students[stt - 1];
      return {
        student,
        matchType: 'stt',
        reason: `Khớp theo STT ${stt} (${student.fullName})`,
      };
    }
  }

  // 2. Kiểm tra mã học sinh (Code)
  const normBaseName = normalizeVietnamese(baseName);
  for (let i = 0; i < students.length; i++) {
    const student = students[i];
    if (student.code) {
      const normCode = normalizeVietnamese(student.code);
      if (normCode && normBaseName.includes(normCode)) {
        return {
          student,
          matchType: 'code',
          reason: `Khớp theo Mã học sinh "${student.code}"`,
        };
      }
    }
  }

  // 3. Kiểm tra họ và tên học sinh
  for (let i = 0; i < students.length; i++) {
    const student = students[i];
    const normFullName = normalizeVietnamese(student.fullName);

    // Khớp toàn bộ họ tên hoặc tên riêng
    if (normBaseName.includes(normFullName)) {
      return {
        student,
        matchType: 'name',
        reason: `Khớp theo Họ tên học sinh "${student.fullName}"`,
      };
    }

    // Tách tên cuối (tên gọi)
    const nameParts = normFullName.split(' ');
    if (nameParts.length >= 2) {
      const firstName = nameParts[nameParts.length - 1];
      const lastName = nameParts[0];
      if (normBaseName.includes(lastName) && normBaseName.includes(firstName)) {
        return {
          student,
          matchType: 'name',
          reason: `Khớp theo Tên "${student.fullName}"`,
        };
      }
    }
  }

  return {
    student: null,
    matchType: 'none',
    reason: 'Chưa tự động nhận diện được học sinh',
  };
}
