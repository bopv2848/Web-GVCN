import { describe, it, expect } from 'vitest';
import { studentSchema } from './studentSchema';

describe('Student Schema Zod Validation', () => {
  it('validates a correct student record', () => {
    const validData = {
      fullName: 'Nguyễn Văn An',
      gender: 'Nam',
      birthDate: '2008-03-15',
      classRole: 'Thành viên',
      boardingType: 'Bán trú',
      goals: 'Đỗ Bách Khoa',
      talents: 'Bóng đá',
    };

    const result = studentSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it('fails when full name is missing or too short', () => {
    const invalidData = {
      fullName: 'A',
      gender: 'Nam',
    };

    const result = studentSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('Họ và tên học sinh phải có ít nhất 2 ký tự');
    }
  });

  it('fails when gender is invalid', () => {
    const invalidData = {
      fullName: 'Trần Thị Bình',
      gender: 'Khác',
    };

    const result = studentSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe('Vui lòng chọn giới tính Nam hoặc Nữ');
    }
  });

  it('chấp nhận cả UUID chuẩn RFC 4122 lẫn GUID mẫu ở chế độ Demo cho groupId và từ chối chuỗi sai định dạng', () => {
    const demoGroupResult = studentSchema.safeParse({
      fullName: 'Nguyễn Văn An',
      gender: 'Nam',
      groupId: '6a600000-0000-0000-0002-000000000001',
    });
    expect(demoGroupResult.success).toBe(true);

    const invalidGroupResult = studentSchema.safeParse({
      fullName: 'Nguyễn Văn An',
      gender: 'Nam',
      groupId: 'not-a-uuid',
    });
    expect(invalidGroupResult.success).toBe(false);
    if (!invalidGroupResult.success) {
      expect(invalidGroupResult.error.issues[0]?.message).toBe('Tổ thi đua không hợp lệ');
    }
  });

  it('mặc định hình thức lưu trú là Ngoại trú khi không truyền giá trị boardingType', () => {
    const dataWithoutBoarding = {
      fullName: 'Trần Thị Bình',
      gender: 'Nữ',
    };

    const result = studentSchema.safeParse(dataWithoutBoarding);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.boardingType).toBe('Ngoại trú');
    }
  });

  it('cho phép lưu Bán trú hoặc Nội trú khi người dùng chỉ định rõ', () => {
    const dataBanTru = studentSchema.parse({
      fullName: 'Lê Văn Cường',
      gender: 'Nam',
      boardingType: 'Bán trú',
    });
    expect(dataBanTru.boardingType).toBe('Bán trú');

    const dataNoiTru = studentSchema.parse({
      fullName: 'Phạm Thị Duyên',
      gender: 'Nữ',
      boardingType: 'Nội trú',
    });
    expect(dataNoiTru.boardingType).toBe('Nội trú');
  });
});
