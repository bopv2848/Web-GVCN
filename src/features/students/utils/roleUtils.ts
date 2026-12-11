/**
 * Danh sách chuẩn hóa các chức vụ học sinh trong lớp học GVCN
 */
export const CLASS_ROLES = [
  'Thành viên',
  'Lớp trưởng (LT)',
  'Lớp phó học tập (PHT)',
  'Lớp phó văn thể (PVT)',
  'Lớp phó lao động (PLĐ)',
  'Tổ trưởng (TT)',
  'Tổ phó (TP)',
  'Cờ đỏ (CĐ)',
] as const;

export type ClassRole = (typeof CLASS_ROLES)[number];

/**
 * Chuẩn hóa chức vụ từ chuỗi bất kỳ về định dạng chuẩn có chữ viết tắt
 */
export function normalizeRoleToOption(role?: string): string {
  if (!role) return 'Thành viên';
  const trimmed = role.trim();
  const lower = trimmed.toLowerCase();

  if (lower === 'thành viên' || lower === 'học sinh' || !lower) {
    return 'Thành viên';
  }
  if (lower.includes('lớp trưởng') || lower === 'lt') {
    return 'Lớp trưởng (LT)';
  }
  if (lower.includes('học tập') || lower === 'pht') {
    return 'Lớp phó học tập (PHT)';
  }
  if (lower.includes('văn thể') || lower.includes('văn nghệ') || lower === 'pvt' || lower === 'pvtm') {
    return 'Lớp phó văn thể (PVT)';
  }
  if (lower.includes('lao động') || lower === 'plđ') {
    return 'Lớp phó lao động (PLĐ)';
  }
  if (lower.includes('cờ đỏ') || lower.includes('sao đỏ') || lower === 'cđ') {
    return 'Cờ đỏ (CĐ)';
  }
  if (lower.includes('tổ trưởng') || lower === 'tt') {
    return 'Tổ trưởng (TT)';
  }
  if (lower.includes('tổ phó') || lower === 'tp') {
    return 'Tổ phó (TP)';
  }

  // Giữ nguyên chức vụ tùy biến nếu có (ví dụ: Thủ quỹ, Bí thư...)
  return trimmed;
}

/**
 * Số lượng tối đa cho phép của mỗi chức danh cán sự trong 1 lớp học
 * - Lớp trưởng (LT): tối đa 1
 * - Lớp phó học tập (PHT): tối đa 2 (hỗ trợ phân công 2 phó học tập)
 * - Lớp phó văn thể (PVT): tối đa 1
 * - Lớp phó lao động (PLĐ): tối đa 1
 * - Các vai trò khác (Tổ trưởng, Tổ phó theo tổ; Cờ đỏ, Thành viên): không giới hạn ở cấp toàn lớp
 */
export function getOfficerRoleQuota(role?: string): number {
  if (!role) return Infinity;
  const normalized = normalizeRoleToOption(role);
  if (normalized === 'Lớp trưởng (LT)') return 1;
  if (normalized === 'Lớp phó học tập (PHT)') return 2;
  if (normalized === 'Lớp phó văn thể (PVT)') return 1;
  if (normalized === 'Lớp phó lao động (PLĐ)') return 1;
  return Infinity;
}

/**
 * Kiểm tra xem chức vụ có phải là vị trí đơn vị độc nhất trong lớp hay không (chỉ duy nhất 1 học sinh đảm nhiệm)
 * Bao gồm: Lớp trưởng (LT), Lớp phó văn thể (PVT), Lớp phó lao động (PLĐ).
 * Riêng Lớp phó học tập (PHT) cho phép tối đa 2 học sinh.
 */
export function isUniqueOfficerRole(role?: string): boolean {
  return getOfficerRoleQuota(role) === 1;
}

/**
 * Kiểm tra xem hai chức vụ có tương đương nhau hay không
 */
export function isSameOfficerRole(roleA?: string, roleB?: string): boolean {
  if (!roleA || !roleB) return false;
  return normalizeRoleToOption(roleA).toLowerCase() === normalizeRoleToOption(roleB).toLowerCase();
}

/**
 * Danh sách học sinh khác đang nắm giữ chức vụ này gây xung đột quota (vượt quá số lượng cho phép)
 */
export function getRoleConflictHolders<T extends { id: string; fullName: string; classRole?: string }>(
  role: string | undefined,
  allStudents: T[] | undefined,
  currentStudentId?: string
): T[] {
  if (!role || !allStudents || allStudents.length === 0) return [];
  const quota = getOfficerRoleQuota(role);
  if (quota === Infinity) return [];

  const existingHolders = allStudents.filter(
    (s) => (!currentStudentId || s.id !== currentStudentId) && isSameOfficerRole(s.classRole, role)
  );

  if (existingHolders.length >= quota) {
    return existingHolders;
  }
  return [];
}

/**
 * Kiểm tra xem học sinh có phải thuộc Đội Cờ Đỏ hay không
 */
export function isRedFlagRole(role?: string): boolean {
  if (!role) return false;
  const lower = role.trim().toLowerCase();
  return lower.includes('cờ đỏ') || lower.includes('sao đỏ') || lower === 'cđ';
}

/**
 * Kiểm tra xem học sinh có phải thuộc Ban Cán Sự (Lớp trưởng, Lớp phó, Tổ trưởng, Tổ phó) hay không
 * (Tách riêng với Đội Cờ Đỏ để phục vụ lọc chuyên biệt)
 */
export function isGeneralOfficerRole(role?: string): boolean {
  if (!role) return false;
  const lower = role.trim().toLowerCase();
  if (lower === 'thành viên' || lower === 'học sinh' || !lower) return false;
  if (isRedFlagRole(role)) return false;
  return true;
}

/**
 * Kiểm tra xem chức vụ có thuộc Ban Cán Sự Cấp Lớp (Lớp trưởng, Lớp phó, Thủ quỹ, Sao đỏ, nhiệm vụ chuyên trách) hay không
 * Không bao gồm cấp Tổ (Tổ trưởng, Tổ phó).
 */
export function isClassLevelOfficerRole(role?: string): boolean {
  if (!role) return false;
  const lower = role.trim().toLowerCase();
  if (lower === 'thành viên' || lower === 'học sinh' || !lower) return false;
  const isGroupRole =
    lower.includes('tổ trưởng') ||
    lower.includes('tổ phó') ||
    lower.startsWith('tt') ||
    lower.startsWith('tp');
  return !isGroupRole;
}

/**
 * Kiểm tra xem chức vụ có thuộc Ban Tự Quản 4 Tổ (Tổ trưởng, Tổ phó) hay không
 */
export function isGroupLevelOfficerRole(role?: string): boolean {
  if (!role) return false;
  const lower = role.trim().toLowerCase();
  return (
    lower.includes('tổ trưởng') ||
    lower.includes('tổ phó') ||
    lower.startsWith('tt') ||
    lower.startsWith('tp')
  );
}

/**
 * Kiểm tra xem học sinh có giữ bất kỳ chức vụ cán sự / cờ đỏ nào hay không
 */
export function isAnyOfficerRole(role?: string): boolean {
  if (!role) return false;
  const lower = role.trim().toLowerCase();
  return lower !== 'thành viên' && lower !== 'học sinh' && lower.length > 0;
}

