import { describe, it, expect } from 'vitest';
import { matchFileToStudent, normalizeVietnamese } from './batchAvatarMatching';
import type { Student } from '../../../types/student';

const mockStudents: Student[] = [
  {
    id: 's-01',
    classId: 'c-6a6',
    fullName: 'Lê Ngọc Anh',
    gender: 'Nữ',
    classRole: 'Lớp trưởng',
    points: 10,
    stars: 2,
    groupName: 'Tổ 1',
    groupColorClass: 'text-red-500',
    code: 'HS01',
  },
  {
    id: 's-02',
    classId: 'c-6a6',
    fullName: 'Trần Bảo Châu',
    gender: 'Nữ',
    classRole: 'Tổ trưởng',
    points: 5,
    stars: 1,
    groupName: 'Tổ 1',
    groupColorClass: 'text-red-500',
    code: 'HS02',
  },
  {
    id: 's-03',
    classId: 'c-6a6',
    fullName: 'Nguyễn Văn Đạt',
    gender: 'Nam',
    classRole: 'Thành viên',
    points: 0,
    stars: 0,
    groupName: 'Tổ 2',
    groupColorClass: 'text-green-500',
    code: 'TEST03',
  },
];

describe('batchAvatarMatching', () => {
  it('chuẩn hóa chuỗi tiếng Việt bỏ dấu và chuyển chữ thường chính xác', () => {
    expect(normalizeVietnamese('Trần Bảo Châu')).toBe('tran bao chau');
    expect(normalizeVietnamese('Nguyễn Văn Đạt')).toBe('nguyen van dat');
  });

  it('khớp chính xác theo số thứ tự STT ở đầu tên file', () => {
    const file1 = new File([''], '01.jpg', { type: 'image/jpeg' });
    const match1 = matchFileToStudent(file1, mockStudents);
    expect(match1.matchType).toBe('stt');
    expect(match1.student?.fullName).toBe('Lê Ngọc Anh');

    const file2 = new File([''], '2.png', { type: 'image/png' });
    const match2 = matchFileToStudent(file2, mockStudents);
    expect(match2.matchType).toBe('stt');
    expect(match2.student?.fullName).toBe('Trần Bảo Châu');

    const file3 = new File([''], '03_NguyenVanDat.jpeg', { type: 'image/jpeg' });
    const match3 = matchFileToStudent(file3, mockStudents);
    expect(match3.matchType).toBe('stt');
    expect(match3.student?.fullName).toBe('Nguyễn Văn Đạt');
  });

  it('khớp theo mã học sinh khi tên file chứa mã', () => {
    const file = new File([''], 'photo_TEST03_avatar.webp', { type: 'image/webp' });
    const match = matchFileToStudent(file, mockStudents);
    expect(match.matchType).toBe('code');
    expect(match.student?.fullName).toBe('Nguyễn Văn Đạt');
  });

  it('khớp theo họ tên học sinh không dấu', () => {
    const file = new File([''], 'tran-bao-chau.jpg', { type: 'image/jpeg' });
    const match = matchFileToStudent(file, mockStudents);
    expect(match.matchType).toBe('name');
    expect(match.student?.fullName).toBe('Trần Bảo Châu');
  });

  it('trả về none nếu tên file không trùng khớp với ai', () => {
    const file = new File([''], 'random_photo_999.jpg', { type: 'image/jpeg' });
    const match = matchFileToStudent(file, mockStudents);
    expect(match.matchType).toBe('none');
    expect(match.student).toBeNull();
  });
});
