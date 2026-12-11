import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StudentCard } from './StudentCard';
import type { Student } from '../../../types/student';

describe('StudentCard Component Tests', () => {
  const mockStudent: Student = {
    id: 's-101',
    classId: 'c-1',
    fullName: 'Lê Ngọc Anh',
    code: '6A604',
    gender: 'Nữ',
    birthDate: '2015-08-03',
    classRole: 'Lớp trưởng',
    groupName: 'Tổ 1',
    groupColorClass: 'text-red-500',
    points: 25,
    stars: 12,
    boardingType: 'Ngoại trú',
    goals: 'Học sinh xuất sắc, Chi đội gương mẫu',
    talents: 'MC, Dẫn chương trình',
  };

  it('hiển thị đầy đủ cả 3 huy hiệu danh dự cuối năm khi học sinh hoàn thành rèn luyện và cống hiến phong trào', () => {
    render(
      <StudentCard
        student={mockStudent}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onShowInvite={vi.fn()}
      />
    );

    expect(screen.getByText('Đạt mục tiêu')).toBeDefined();
    expect(screen.getByText('Tiến bộ')).toBeDefined();
    expect(screen.getByText('Phong trào')).toBeDefined();
    expect(screen.getByText(/Học sinh xuất sắc, Chi đội gương mẫu/)).toBeDefined();
    expect(screen.getByText(/MC, Dẫn chương trình/)).toBeDefined();
    expect(screen.getByText('+25đ')).toBeDefined();
    expect(screen.getByText('⭐ 12')).toBeDefined();
  });

  it('không hiển thị huy hiệu Đạt mục tiêu, Tiến bộ khi chưa đủ điều kiện điểm/sao', () => {
    const studentInProgress: Student = {
      ...mockStudent,
      points: 10,
      stars: 4,
    };

    render(
      <StudentCard
        student={studentInProgress}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onShowInvite={vi.fn()}
      />
    );

    expect(screen.queryByText('Đạt mục tiêu')).toBeNull();
    expect(screen.queryByText('Tiến bộ')).toBeNull();
    expect(screen.queryByText('Phong trào')).toBeNull();
    expect(screen.getByText(/MC, Dẫn chương trình/)).toBeDefined();
  });
});
