import { describe, it, expect, beforeEach } from 'vitest';
import { studentService } from './studentService';
import { sandboxService } from '../../sandbox/services/sandboxService';
import type { Student } from '../../../types/student';

describe('studentService - Xóa toàn bộ học sinh và nhập lại', () => {
  const testClassId = 'test-class-id-123';

  beforeEach(() => {
    localStorage.clear();
    sandboxService.resetSandbox();
  });

  it('xóa sạch toàn bộ học sinh trong sandbox và getStudents trả về mảng rỗng []', async () => {
    // Ban đầu có học sinh mock
    const initialStudents = await studentService.getStudents(testClassId);
    expect(initialStudents.length).toBeGreaterThan(0);

    // Thực hiện xóa sạch toàn bộ
    const deleteRes = await studentService.deleteAllStudents(testClassId);
    expect(deleteRes.count).toBe(initialStudents.length);

    // Kiểm tra cờ cleared đã được ghi
    expect(localStorage.getItem(`gvcn_class_cleared_${testClassId}`)).toBe('true');

    // Sau khi xóa, getStudents phải trả về [] chứ không được fallback về 47 học sinh mẫu
    const afterDelete = await studentService.getStudents(testClassId);
    expect(afterDelete).toEqual([]);
    expect(afterDelete.length).toBe(0);

    // Tự động làm mới và xóa sạch sơ đồ chỗ ngồi để không lưu vết học sinh cũ
    expect(localStorage.getItem(`seating_assignments_${testClassId}`)).toBeNull();
    const sandboxSeating = sandboxService.getSeating();
    expect(sandboxSeating.assignments).toEqual([]);
  });

  it('tự động gỡ cờ cleared khi thêm một học sinh mới thủ công', async () => {
    await studentService.deleteAllStudents(testClassId);
    expect(localStorage.getItem(`gvcn_class_cleared_${testClassId}`)).toBe('true');

    // Thêm 1 học sinh mới
    await studentService.createStudent(testClassId, {
      fullName: 'Nguyễn Văn Mới',
      gender: 'Nam',
    });

    // Cờ cleared phải bị xóa
    expect(localStorage.getItem(`gvcn_class_cleared_${testClassId}`)).toBeNull();

    // getStudents trả về học sinh mới
    const students = await studentService.getStudents(testClassId);
    expect(students.length).toBe(1);
    expect(students[0].fullName).toBe('Nguyễn Văn Mới');
  });

  it('hỗ trợ tùy chọn clearExistingBeforeImport trong batchImportStudents để xóa sạch danh sách cũ trước khi nạp', async () => {
    // Ban đầu có học sinh cũ
    const initial = await studentService.getStudents(testClassId);
    expect(initial.length).toBeGreaterThan(0);

    // Nạp tệp mới với tùy chọn clearExistingBeforeImport = true
    const newBatch = [
      { fullName: 'Trần Thị Học Sinh Mới 1', gender: 'Nữ' as const },
      { fullName: 'Lê Văn Học Sinh Mới 2', gender: 'Nam' as const },
    ];

    const importRes = await studentService.batchImportStudents(
      testClassId,
      newBatch,
      'skip',
      true // clearExistingBeforeImport
    );

    expect(importRes.inserted).toBe(2);

    const afterImport = await studentService.getStudents(testClassId);
    expect(afterImport.length).toBe(2);
    expect(afterImport.map((s) => s.fullName)).toContain('Trần Thị Học Sinh Mới 1');
    expect(afterImport.map((s) => s.fullName)).toContain('Lê Văn Học Sinh Mới 2');
  });

  describe('Phân quyền bảo mật RBAC cho deleteAllStudents', () => {
    it('cho phép GVCN và Admin gọi deleteAllStudents thành công', async () => {
      // GVCN
      const resGvcn = await studentService.deleteAllStudents(testClassId, 'gvcn');
      expect(resGvcn.count).toBeGreaterThanOrEqual(0);

      // Admin
      const resAdmin = await studentService.deleteAllStudents(testClassId, { role: 'admin' });
      expect(resAdmin.count).toBe(0);
    });

    it('TỪ CHỐI Giáo viên bộ môn (teacher) gọi deleteAllStudents', async () => {
      await expect(
        studentService.deleteAllStudents(testClassId, 'teacher')
      ).rejects.toThrow(/Từ chối quyền: Chỉ Giáo viên chủ nhiệm chính thức/i);

      await expect(
        studentService.deleteAllStudents(testClassId, { role: 'teacher', membershipRole: 'teacher' })
      ).rejects.toThrow(/Từ chối quyền: Chỉ Giáo viên chủ nhiệm chính thức/i);
    });

    it('TỪ CHỐI Ban cán sự lớp (bancansu) gọi deleteAllStudents', async () => {
      await expect(
        studentService.deleteAllStudents(testClassId, 'bancansu')
      ).rejects.toThrow(/Từ chối quyền: Chỉ Giáo viên chủ nhiệm chính thức/i);
    });

    it('TỪ CHỐI khi batchImportStudents cố tình bật clearExistingBeforeImport với role teacher', async () => {
      const newBatch = [{ fullName: 'Test Student', gender: 'Nam' as const }];
      await expect(
        studentService.batchImportStudents(
          testClassId,
          newBatch,
          'skip',
          true,
          'teacher'
        )
      ).rejects.toThrow(/Từ chối quyền: Chỉ Giáo viên chủ nhiệm chính thức/i);
    });
  });

  describe('batchUpdateBoardingType - Cập nhật lưu trú hàng loạt', () => {
    it('cập nhật hàng loạt hình thức lưu trú sang Bán trú cho danh sách học sinh được chọn', async () => {
      const students = await studentService.getStudents(testClassId);
      expect(students.length).toBeGreaterThan(2);

      const targetIds = [students[0].id, students[1].id];
      const count = await studentService.batchUpdateBoardingType(testClassId, targetIds, 'Bán trú');
      expect(count).toBe(2);

      const updatedStudents = await studentService.getStudents(testClassId);
      const s0 = updatedStudents.find((s) => s.id === targetIds[0]);
      const s1 = updatedStudents.find((s) => s.id === targetIds[1]);

      expect(s0?.boardingType).toBe('Bán trú');
      expect(s1?.boardingType).toBe('Bán trú');
    });

    it('cập nhật hàng loạt hình thức lưu trú sang Ngoại trú', async () => {
      const students = await studentService.getStudents(testClassId);
      const targetIds = [students[0].id];

      const count = await studentService.batchUpdateBoardingType(testClassId, targetIds, 'Ngoại trú');
      expect(count).toBe(1);

      const updatedStudents = await studentService.getStudents(testClassId);
      const s0 = updatedStudents.find((s) => s.id === targetIds[0]);
      expect(s0?.boardingType).toBe('Ngoại trú');
    });

    it('trả về 0 khi danh sách học sinh rỗng', async () => {
      const count = await studentService.batchUpdateBoardingType(testClassId, [], 'Bán trú');
      expect(count).toBe(0);
    });
  });

  describe('Đánh lại STT & Chuẩn hóa Mã Học Sinh', () => {
    it('previewReorderStudents sắp xếp theo chuẩn tiếng Việt và sinh mã học sinh liên tục', () => {
      const sampleStudents: Student[] = [
        {
          id: 's2',
          code: '6A699',
          fullName: 'Lê Ngọc Anh',
          gender: 'Nữ',
          groupName: 'Tổ 1',
          groupColorClass: 'text-red-500',
          classRole: 'Lớp trưởng',
          boardingType: 'Bán trú',
          points: 10,
          stars: 1,
          classId: 'class-6a6',
          createdAt: '2026-09-01T00:00:00Z',
        },
        {
          id: 's1',
          code: '6A601',
          fullName: 'Đỗ Bảo An',
          gender: 'Nam',
          groupName: 'Tổ 1',
          groupColorClass: 'text-red-500',
          classRole: 'Thành viên',
          boardingType: 'Bán trú',
          points: 10,
          stars: 1,
          classId: 'class-6a6',
          createdAt: '2026-09-01T00:00:00Z',
        },
      ];

      const preview = studentService.previewReorderStudents(sampleStudents, 'LỚP 6A6');

      expect(preview.length).toBe(2);
      expect(preview[0].fullName).toBe('Đỗ Bảo An');
      expect(preview[0].newIndex).toBe(1);
      expect(preview[0].newCode).toBe('6A601');

      expect(preview[1].fullName).toBe('Lê Ngọc Anh');
      expect(preview[1].newIndex).toBe(2);
      expect(preview[1].newCode).toBe('6A602');
      expect(preview[1].hasChanged).toBe(true); // 6A699 -> 6A602
    });

    it('applyReorderStudents cập nhật các học sinh có thay đổi', async () => {
      const preview = [
        {
          id: 's1',
          fullName: 'Đỗ Bảo An',
          oldCode: '6A601',
          newCode: '6A601',
          oldIndex: 1,
          newIndex: 1,
          hasChanged: false,
        },
        {
          id: 's2',
          fullName: 'Lê Ngọc Anh',
          oldCode: '6A699',
          newCode: '6A602',
          oldIndex: 2,
          newIndex: 2,
          hasChanged: true,
        },
      ];

      const res = await studentService.applyReorderStudents('class-6a6', preview);
      expect(res.count).toBe(1);
    });
  });
});
