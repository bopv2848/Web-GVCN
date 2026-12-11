import { describe, it, expect } from 'vitest';
import {
  CLASS_ROLES,
  normalizeRoleToOption,
  isUniqueOfficerRole,
  isSameOfficerRole,
  isRedFlagRole,
  isGeneralOfficerRole,
  isAnyOfficerRole,
  isClassLevelOfficerRole,
  isGroupLevelOfficerRole,
  getOfficerRoleQuota,
  getRoleConflictHolders,
} from './roleUtils';

describe('roleUtils Tests', () => {
  it('định nghĩa đầy đủ 8 chức vụ chuẩn', () => {
    expect(CLASS_ROLES).toHaveLength(8);
    expect(CLASS_ROLES).toContain('Lớp trưởng (LT)');
    expect(CLASS_ROLES).toContain('Lớp phó học tập (PHT)');
    expect(CLASS_ROLES).toContain('Lớp phó văn thể (PVT)');
    expect(CLASS_ROLES).toContain('Lớp phó lao động (PLĐ)');
    expect(CLASS_ROLES).toContain('Tổ trưởng (TT)');
    expect(CLASS_ROLES).toContain('Tổ phó (TP)');
    expect(CLASS_ROLES).toContain('Cờ đỏ (CĐ)');
    expect(CLASS_ROLES).toContain('Thành viên');
  });

  describe('normalizeRoleToOption', () => {
    it('chuẩn hóa chính xác các cách viết về chức vụ chuẩn có chữ viết tắt', () => {
      expect(normalizeRoleToOption('Lớp trưởng')).toBe('Lớp trưởng (LT)');
      expect(normalizeRoleToOption('LT')).toBe('Lớp trưởng (LT)');
      expect(normalizeRoleToOption('Lớp phó học tập')).toBe('Lớp phó học tập (PHT)');
      expect(normalizeRoleToOption('Phó học tập')).toBe('Lớp phó học tập (PHT)');
      expect(normalizeRoleToOption('pht')).toBe('Lớp phó học tập (PHT)');
      expect(normalizeRoleToOption('Lớp phó văn thể')).toBe('Lớp phó văn thể (PVT)');
      expect(normalizeRoleToOption('PVT')).toBe('Lớp phó văn thể (PVT)');
      expect(normalizeRoleToOption('Lớp phó lao động')).toBe('Lớp phó lao động (PLĐ)');
      expect(normalizeRoleToOption('PLĐ')).toBe('Lớp phó lao động (PLĐ)');
      expect(normalizeRoleToOption('Tổ trưởng')).toBe('Tổ trưởng (TT)');
      expect(normalizeRoleToOption('TT')).toBe('Tổ trưởng (TT)');
      expect(normalizeRoleToOption('Tổ phó')).toBe('Tổ phó (TP)');
      expect(normalizeRoleToOption('TP')).toBe('Tổ phó (TP)');
      expect(normalizeRoleToOption('Cờ đỏ')).toBe('Cờ đỏ (CĐ)');
      expect(normalizeRoleToOption('Sao đỏ')).toBe('Cờ đỏ (CĐ)');
      expect(normalizeRoleToOption('CĐ')).toBe('Cờ đỏ (CĐ)');
      expect(normalizeRoleToOption('Thành viên')).toBe('Thành viên');
      expect(normalizeRoleToOption('')).toBe('Thành viên');
    });
  });

  describe('getOfficerRoleQuota & isUniqueOfficerRole', () => {
    it('xác định đúng quota từng chức vụ: PHT cho phép tối đa 2 bạn', () => {
      expect(getOfficerRoleQuota('Lớp trưởng (LT)')).toBe(1);
      expect(getOfficerRoleQuota('Lớp phó học tập (PHT)')).toBe(2);
      expect(getOfficerRoleQuota('Lớp phó văn thể (PVT)')).toBe(1);
      expect(getOfficerRoleQuota('Lớp phó lao động (PLĐ)')).toBe(1);
      expect(getOfficerRoleQuota('Tổ trưởng (TT)')).toBe(Infinity);
      expect(getOfficerRoleQuota('Cờ đỏ (CĐ)')).toBe(Infinity);
      expect(getOfficerRoleQuota('Thành viên')).toBe(Infinity);
    });

    it('xác định đúng các vị trí độc nhất trong lớp (quota = 1), riêng PHT cho phép 2 nên không độc nhất', () => {
      expect(isUniqueOfficerRole('Lớp trưởng (LT)')).toBe(true);
      expect(isUniqueOfficerRole('Lớp trưởng')).toBe(true);
      expect(isUniqueOfficerRole('Lớp phó học tập (PHT)')).toBe(false);
      expect(isUniqueOfficerRole('Lớp phó văn thể (PVT)')).toBe(true);
      expect(isUniqueOfficerRole('Lớp phó lao động (PLĐ)')).toBe(true);
      expect(isUniqueOfficerRole('Tổ trưởng (TT)')).toBe(false);
      expect(isUniqueOfficerRole('Cờ đỏ (CĐ)')).toBe(false);
      expect(isUniqueOfficerRole('Thành viên')).toBe(false);
    });

    it('getRoleConflictHolders: không xung đột khi thêm PHT thứ 2, chỉ xung đột khi thêm bạn thứ 3', () => {
      const student1 = { id: 's1', fullName: 'Trương Khả Hân', classRole: 'Lớp phó học tập (PHT)' };
      const student2 = { id: 's2', fullName: 'Huỳnh Huyền Nhiên', classRole: 'Thành viên' };
      const student3 = { id: 's3', fullName: 'Nguyễn Văn C', classRole: 'Thành viên' };

      // Khi lớp mới có 1 PHT (s1), thêm s2 làm PHT -> Chưa vượt quota (2) nên không xung đột
      const conflictForS2 = getRoleConflictHolders('Lớp phó học tập (PHT)', [student1, student2], 's2');
      expect(conflictForS2).toHaveLength(0);

      // Khi lớp đã có 2 PHT (s1, s2), thêm s3 làm PHT -> Đã đạt quota (2) nên xung đột
      const student2AsPht = { ...student2, classRole: 'Lớp phó học tập (PHT)' };
      const conflictForS3 = getRoleConflictHolders(
        'Lớp phó học tập (PHT)',
        [student1, student2AsPht, student3],
        's3'
      );
      expect(conflictForS3).toHaveLength(2);
      expect(conflictForS3.map((s) => s.id)).toEqual(['s1', 's2']);
    });
  });

  describe('isSameOfficerRole', () => {
    it('so sánh tương đương giữa tên cũ và tên chuẩn hóa mới', () => {
      expect(isSameOfficerRole('Lớp trưởng', 'Lớp trưởng (LT)')).toBe(true);
      expect(isSameOfficerRole('LT', 'Lớp trưởng (LT)')).toBe(true);
      expect(isSameOfficerRole('Phó học tập', 'Lớp phó học tập (PHT)')).toBe(true);
      expect(isSameOfficerRole('Lớp trưởng', 'Lớp phó')).toBe(false);
    });
  });

  describe('isRedFlagRole & isGeneralOfficerRole', () => {
    it('nhận diện chính xác Đội Cờ Đỏ', () => {
      expect(isRedFlagRole('Cờ đỏ (CĐ)')).toBe(true);
      expect(isRedFlagRole('Sao đỏ')).toBe(true);
      expect(isRedFlagRole('CĐ')).toBe(true);
      expect(isRedFlagRole('Lớp trưởng (LT)')).toBe(false);
    });

    it('tách biệt Ban Cán Sự với Đội Cờ Đỏ', () => {
      expect(isGeneralOfficerRole('Lớp trưởng (LT)')).toBe(true);
      expect(isGeneralOfficerRole('Tổ trưởng (TT)')).toBe(true);
      expect(isGeneralOfficerRole('Cờ đỏ (CĐ)')).toBe(false);
      expect(isGeneralOfficerRole('Thành viên')).toBe(false);
    });

    it('xác định bất kỳ chức vụ nào khác Thành viên', () => {
      expect(isAnyOfficerRole('Lớp trưởng (LT)')).toBe(true);
      expect(isAnyOfficerRole('Cờ đỏ (CĐ)')).toBe(true);
      expect(isAnyOfficerRole('Thành viên')).toBe(false);
    });

    it('phân loại chuẩn xác Cán sự Cấp Lớp và Cán sự Cấp Tổ', () => {
      // Cấp Lớp
      expect(isClassLevelOfficerRole('Lớp trưởng (LT)')).toBe(true);
      expect(isClassLevelOfficerRole('Lớp phó học tập (PHT)')).toBe(true);
      expect(isClassLevelOfficerRole('Lớp phó lao động (PLĐ)')).toBe(true);
      expect(isClassLevelOfficerRole('Lớp phó văn thể (PVT)')).toBe(true);
      expect(isClassLevelOfficerRole('Thủ quỹ')).toBe(true);
      expect(isClassLevelOfficerRole('Cờ đỏ (CĐ)')).toBe(true);
      expect(isClassLevelOfficerRole('Tổ trưởng (TT)')).toBe(false);
      expect(isClassLevelOfficerRole('Tổ phó (TP)')).toBe(false);
      expect(isClassLevelOfficerRole('Thành viên')).toBe(false);

      // Cấp Tổ
      expect(isGroupLevelOfficerRole('Tổ trưởng (TT)')).toBe(true);
      expect(isGroupLevelOfficerRole('Tổ phó (TP)')).toBe(true);
      expect(isGroupLevelOfficerRole('Lớp trưởng (LT)')).toBe(false);
      expect(isGroupLevelOfficerRole('Lớp phó học tập (PHT)')).toBe(false);
      expect(isGroupLevelOfficerRole('Thành viên')).toBe(false);
    });
  });
});
