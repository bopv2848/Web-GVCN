import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AwardTargetSelector } from './AwardTargetSelector';
import type { Student, Group } from '../../../types/student';

describe('AwardTargetSelector Component', () => {
  const mockStudents: Student[] = [
    { id: 'hs-1', fullName: 'Nguyễn Văn An', groupId: 'to-1', groupName: 'Tổ 1', points: 10, stars: 2 } as Student,
    { id: 'hs-2', fullName: 'Trần Thị Bình', groupId: 'to-1', groupName: 'Tổ 1', points: 15, stars: 3 } as Student,
    { id: 'hs-3', fullName: 'Lê Văn Cường', groupId: 'to-2', groupName: 'Tổ 2', points: 8, stars: 1 } as Student,
    { id: 'hs-4', fullName: 'Phạm Thị Dung', groupId: 'to-3', groupName: 'Tổ 3', points: 20, stars: 4 } as Student,
  ];

  const mockGroups: Group[] = [
    { id: 'to-1', name: 'Tổ 1' } as Group,
    { id: 'to-2', name: 'Tổ 2' } as Group,
    { id: 'to-3', name: 'Tổ 3' } as Group,
    { id: 'to-4', name: 'Tổ 4' } as Group,
  ];

  it('hiển thị giao diện chọn học sinh linh hoạt, tìm kiếm và tabs các Tổ', () => {
    render(
      <AwardTargetSelector
        targetType="students"
        setTargetType={vi.fn()}
        selectedStudentId="hs-1"
        setSelectedStudentId={vi.fn()}
        selectedStudentIds={[]}
        handleToggleStudent={vi.fn()}
        handleSelectAllFiltered={vi.fn()}
        handleClearSelectedStudents={vi.fn()}
        selectedGroupId="to-1"
        setSelectedGroupId={vi.fn()}
        students={mockStudents}
        groups={mockGroups}
      />
    );

    expect(screen.getByText(/1. Chọn học sinh \/ Tổ \/ Cả Lớp cần chấm điểm:/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Tìm nhanh học sinh theo tên/i)).toBeInTheDocument();
    expect(screen.getByTestId('group-filter-all')).toHaveTextContent('Tất cả (4)');
    expect(screen.getByTestId('group-filter-to-1')).toHaveTextContent('Tổ 1 (2)');
    expect(screen.getByTestId('group-filter-to-2')).toHaveTextContent('Tổ 2 (1)');
  });

  it('hỗ trợ lọc học sinh theo từng Tổ và nút chọn cả Tổ', () => {
    const handleSelectAll = vi.fn();

    render(
      <AwardTargetSelector
        targetType="students"
        setTargetType={vi.fn()}
        selectedStudentId="hs-1"
        setSelectedStudentId={vi.fn()}
        selectedStudentIds={[]}
        handleToggleStudent={vi.fn()}
        handleSelectAllFiltered={handleSelectAll}
        handleClearSelectedStudents={vi.fn()}
        selectedGroupId="to-1"
        setSelectedGroupId={vi.fn()}
        students={mockStudents}
        groups={mockGroups}
      />
    );

    // Mặc định ở tab Tất cả -> nút là "✓ Chọn tất cả cả Lớp (4 em)"
    expect(screen.getByText(/Chọn tất cả cả Lớp \(4 em\)/i)).toBeInTheDocument();

    // Bấm chuyển sang tab Tổ 1
    const to1Tab = screen.getByTestId('group-filter-to-1');
    fireEvent.click(to1Tab);

    // Nút đổi thành "✓ Chọn tất cả Tổ 1 (2 em)"
    const selectGroupBtn = screen.getByText(/Chọn tất cả Tổ 1 \(2 em\)/i);
    expect(selectGroupBtn).toBeInTheDocument();

    // Bấm chọn cả Tổ 1
    fireEvent.click(selectGroupBtn);
    expect(handleSelectAll).toHaveBeenCalledWith(['hs-1', 'hs-2']);
  });

  it('hỗ trợ tìm kiếm học sinh theo tên và tích chọn 1 học sinh', () => {
    const handleToggleStudent = vi.fn();

    render(
      <AwardTargetSelector
        targetType="students"
        setTargetType={vi.fn()}
        selectedStudentId="hs-1"
        setSelectedStudentId={vi.fn()}
        selectedStudentIds={[]}
        handleToggleStudent={handleToggleStudent}
        handleSelectAllFiltered={vi.fn()}
        handleClearSelectedStudents={vi.fn()}
        selectedGroupId="to-1"
        setSelectedGroupId={vi.fn()}
        students={mockStudents}
        groups={mockGroups}
      />
    );

    const searchInput = screen.getByPlaceholderText(/Tìm nhanh học sinh theo tên/i);
    fireEvent.change(searchInput, { target: { value: 'Dung' } });

    expect(screen.getByText('Phạm Thị Dung')).toBeInTheDocument();
    expect(screen.queryByText('Nguyễn Văn An')).not.toBeInTheDocument();

    // Tick chọn checkbox của Phạm Thị Dung
    const checkbox = screen.getByRole('checkbox');
    fireEvent.click(checkbox);
    expect(handleToggleStudent).toHaveBeenCalledWith('hs-4');
  });

  it('hiển thị số lượng học sinh đã chọn và nút bỏ chọn tất cả', () => {
    const handleClear = vi.fn();

    render(
      <AwardTargetSelector
        targetType="students"
        setTargetType={vi.fn()}
        selectedStudentId="hs-1"
        setSelectedStudentId={vi.fn()}
        selectedStudentIds={['hs-1', 'hs-2']}
        handleToggleStudent={vi.fn()}
        handleSelectAllFiltered={vi.fn()}
        handleClearSelectedStudents={handleClear}
        selectedGroupId="to-1"
        setSelectedGroupId={vi.fn()}
        students={mockStudents}
        groups={mockGroups}
      />
    );

    expect(screen.getByTestId('selected-students-count')).toHaveTextContent('Đã chọn: 2 / 4 em');

    const clearBtn = screen.getByText(/Bỏ chọn tất cả/i);
    fireEvent.click(clearBtn);
    expect(handleClear).toHaveBeenCalledTimes(1);
  });

  it('hiển thị lưới danh sách học sinh tối đa 2 cột để thấy rõ đầy đủ họ và tên', () => {
    render(
      <AwardTargetSelector
        targetType="students"
        setTargetType={vi.fn()}
        selectedStudentId="hs-1"
        setSelectedStudentId={vi.fn()}
        selectedStudentIds={[]}
        handleToggleStudent={vi.fn()}
        handleSelectAllFiltered={vi.fn()}
        handleClearSelectedStudents={vi.fn()}
        selectedGroupId="to-1"
        setSelectedGroupId={vi.fn()}
        students={mockStudents}
        groups={mockGroups}
        isTwoColumnMode={true}
      />
    );

    const grid = screen.getByTestId('student-batch-grid');
    expect(grid.className).toContain('sm:grid-cols-2');
    expect(grid.className).not.toContain('lg:grid-cols-3');
    expect(screen.getByText('Nguyễn Văn An')).toHaveAttribute('title', 'Nguyễn Văn An');
    expect(screen.getByTestId('student-stt-hs-1')).toHaveTextContent('01');
    expect(screen.getByTestId('student-stt-hs-4')).toHaveTextContent('04');
  });

  it('giữ nguyên STT chính thức của cả lớp khi lọc theo Tổ hoặc tìm kiếm', () => {
    render(
      <AwardTargetSelector
        targetType="students"
        setTargetType={vi.fn()}
        selectedStudentId="hs-1"
        setSelectedStudentId={vi.fn()}
        selectedStudentIds={[]}
        handleToggleStudent={vi.fn()}
        handleSelectAllFiltered={vi.fn()}
        handleClearSelectedStudents={vi.fn()}
        selectedGroupId="to-1"
        setSelectedGroupId={vi.fn()}
        students={mockStudents}
        groups={mockGroups}
      />
    );

    fireEvent.click(screen.getByTestId('group-filter-to-3'));
    expect(screen.getByText('Phạm Thị Dung')).toBeInTheDocument();
    expect(screen.getByTestId('student-stt-hs-4')).toHaveTextContent('04');
  });
});
