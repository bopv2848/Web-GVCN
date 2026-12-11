import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ParentGoalCard } from './ParentGoalCard';
import type { ParentStudentProfile } from '../types';

describe('ParentGoalCard Component Tests', () => {
  const baseStudent: ParentStudentProfile = {
    id: 's1',
    fullName: 'Đỗ Bảo An',
    code: '6A601',
    gender: 'Nam',
    className: 'LỚP 6A6',
    schoolName: 'THCS TÂN HẢI',
    groupName: 'Tổ 1',
    classRole: 'Thành viên',
    teacherName: 'Thầy Phan Văn Bộ',
    goals: 'Học sinh xuất sắc, rèn luyện chăm chỉ',
    talents: 'Bóng đá, Cầu lông',
  };

  it('hiển thị đầy đủ cả 3 huy hiệu danh dự cuối năm khi đạt đủ điều kiện rèn luyện', () => {
    render(
      <ParentGoalCard
        student={baseStudent}
        totalPoints={25}
        totalStars={12}
        attendanceRate={100}
      />
    );

    expect(screen.getByText('Hệ Sinh Thái Huy Hiệu Danh Dự Cuối Năm')).toBeDefined();
    expect(screen.getByText('Đã Hoàn Thành Mục Tiêu Năm Học')).toBeDefined();
    expect(screen.getByText('Dũng Sĩ Tiến Bộ Vượt Bậc')).toBeDefined();
    expect(screen.getByText('Chiến Binh Cống Hiến Phong Trào')).toBeDefined();
    expect(screen.getByText(/Đã đạt 3\/3 Huy hiệu/)).toBeDefined();
    expect(screen.getAllByText(/Bóng đá, Cầu lông/).length).toBeGreaterThan(0);
  });

  it('hiển thị thanh tiến độ đang phấn đấu cho các huy hiệu khi chưa đủ điều kiện', () => {
    render(
      <ParentGoalCard
        student={baseStudent}
        totalPoints={8}
        totalStars={3}
        attendanceRate={85}
      />
    );

    expect(screen.getByText('Hệ Sinh Thái Huy Hiệu Danh Dự Cuối Năm')).toBeDefined();
    expect(screen.getAllByText(/Đang phấn đấu/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Học sinh xuất sắc, rèn luyện chăm chỉ/)).toBeDefined();
  });
});
