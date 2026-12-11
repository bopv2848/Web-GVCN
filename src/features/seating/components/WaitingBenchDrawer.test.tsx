import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { WaitingBenchDrawer } from './WaitingBenchDrawer';
import type { Student } from '../../../types/student';

describe('WaitingBenchDrawer Component', () => {
  const mockStudents: Student[] = [
    {
      id: 'student-1',
      classId: 'class-6a6',
      fullName: 'Đỗ Bảo An',
      gender: 'Nam',
      classRole: 'Thành viên',
      points: 10,
      stars: 1,
      groupName: 'Tổ 1',
      groupColorClass: 'text-blue-500',
    },
    {
      id: 'student-2',
      classId: 'class-6a6',
      fullName: 'Lê Ngọc Anh',
      gender: 'Nữ',
      classRole: 'Lớp trưởng',
      points: 20,
      stars: 2,
      groupName: 'Tổ 1',
      groupColorClass: 'text-emerald-500',
    },
    {
      id: 'student-3',
      classId: 'class-6a6',
      fullName: 'Trương Khả Hân',
      gender: 'Nữ',
      classRole: 'Tổ trưởng tổ 4',
      points: 15,
      stars: 1,
      groupName: 'Tổ 4',
      groupColorClass: 'text-rose-500',
    },
  ];

  it('hiển thị ở chế độ Cột Bên Phải (position = right) với tiêu đề và danh sách học sinh', () => {
    render(
      <WaitingBenchDrawer
        unassignedStudents={mockStudents}
        selectedBenchStudent={null}
        onSelectBenchStudent={vi.fn()}
        onDragStartBenchStudent={vi.fn()}
        onAutoSeatRemaining={vi.fn()}
        emptySeatCount={5}
        position="right"
      />
    );

    expect(screen.getByText('Hàng Ghế Chờ')).toBeInTheDocument();
    expect(screen.getByText('3 em')).toBeInTheDocument();
    expect(screen.getByText('Đỗ Bảo An')).toBeInTheDocument();
    expect(screen.getByText('Lê Ngọc Anh')).toBeInTheDocument();
    expect(screen.getByText('Trương Khả Hân')).toBeInTheDocument();
    expect(screen.getByText(/Điền nhanh/i)).toBeInTheDocument();
  });

  it('hiển thị ở chế độ Hàng Ngang Dưới Chân (position = bottom)', () => {
    render(
      <WaitingBenchDrawer
        unassignedStudents={mockStudents}
        selectedBenchStudent={null}
        onSelectBenchStudent={vi.fn()}
        onDragStartBenchStudent={vi.fn()}
        emptySeatCount={5}
        position="bottom"
      />
    );

    expect(screen.getByText('Hàng Ghế Chờ Xếp Chỗ')).toBeInTheDocument();
    expect(screen.getByText('3 em chưa có bàn')).toBeInTheDocument();
    expect(screen.getByText('Đỗ Bảo An')).toBeInTheDocument();
  });

  it('cho phép bấm nút đổi vị trí (onTogglePosition) giữa Cột Phải và Dưới Chân', () => {
    const onToggle = vi.fn();
    const { rerender } = render(
      <WaitingBenchDrawer
        unassignedStudents={mockStudents}
        selectedBenchStudent={null}
        onSelectBenchStudent={vi.fn()}
        onDragStartBenchStudent={vi.fn()}
        emptySeatCount={5}
        position="right"
        onTogglePosition={onToggle}
      />
    );

    // Khi ở bên phải, nút bấm chuyển xuống dưới
    const toggleBtnRight = screen.getByRole('button', { name: /Dưới/i });
    expect(toggleBtnRight).toBeInTheDocument();
    fireEvent.click(toggleBtnRight);
    expect(onToggle).toHaveBeenCalledTimes(1);

    // Khi chuyển sang bottom, nút bấm chuyển sang cột phải
    rerender(
      <WaitingBenchDrawer
        unassignedStudents={mockStudents}
        selectedBenchStudent={null}
        onSelectBenchStudent={vi.fn()}
        onDragStartBenchStudent={vi.fn()}
        emptySeatCount={5}
        position="bottom"
        onTogglePosition={onToggle}
      />
    );

    const toggleBtnBottom = screen.getAllByRole('button', { name: /Cột phải/i })[0];
    expect(toggleBtnBottom).toBeInTheDocument();
    fireEvent.click(toggleBtnBottom);
    expect(onToggle).toHaveBeenCalledTimes(2);
  });

  it('lọc học sinh theo ô tìm kiếm', () => {
    render(
      <WaitingBenchDrawer
        unassignedStudents={mockStudents}
        selectedBenchStudent={null}
        onSelectBenchStudent={vi.fn()}
        onDragStartBenchStudent={vi.fn()}
        emptySeatCount={5}
        position="right"
      />
    );

    const searchInput = screen.getByPlaceholderText(/Tìm tên học sinh/i);
    fireEvent.change(searchInput, { target: { value: 'Khả Hân' } });

    expect(screen.getByText('Trương Khả Hân')).toBeInTheDocument();
    expect(screen.queryByText('Đỗ Bảo An')).not.toBeInTheDocument();
    expect(screen.queryByText('Lê Ngọc Anh')).not.toBeInTheDocument();
  });

  it('lọc học sinh theo Tổ', () => {
    render(
      <WaitingBenchDrawer
        unassignedStudents={mockStudents}
        selectedBenchStudent={null}
        onSelectBenchStudent={vi.fn()}
        onDragStartBenchStudent={vi.fn()}
        emptySeatCount={5}
        position="right"
      />
    );

    // Bấm chọn Tổ 4 (nhãn T4 trong sidebar)
    const t4Btn = screen.getByRole('button', { name: 'T4' });
    fireEvent.click(t4Btn);

    expect(screen.getByText('Trương Khả Hân')).toBeInTheDocument();
    expect(screen.queryByText('Đỗ Bảo An')).not.toBeInTheDocument();
    expect(screen.queryByText('Lê Ngọc Anh')).not.toBeInTheDocument();
  });

  it('kích hoạt onAutoSeatRemaining khi bấm nút Điền nhanh', () => {
    const onAutoSeat = vi.fn();
    render(
      <WaitingBenchDrawer
        unassignedStudents={mockStudents}
        selectedBenchStudent={null}
        onSelectBenchStudent={vi.fn()}
        onDragStartBenchStudent={vi.fn()}
        onAutoSeatRemaining={onAutoSeat}
        emptySeatCount={2}
        position="right"
      />
    );

    const autoBtn = screen.getByRole('button', { name: /Điền nhanh/i });
    fireEvent.click(autoBtn);
    expect(onAutoSeat).toHaveBeenCalledTimes(1);
  });

  it('chọn học sinh để xếp chỗ khi click vào thẻ', () => {
    const onSelect = vi.fn();
    render(
      <WaitingBenchDrawer
        unassignedStudents={mockStudents}
        selectedBenchStudent={null}
        onSelectBenchStudent={onSelect}
        onDragStartBenchStudent={vi.fn()}
        emptySeatCount={5}
        position="right"
      />
    );

    const studentCard = screen.getByText('Đỗ Bảo An');
    fireEvent.click(studentCard);
    expect(onSelect).toHaveBeenCalledWith(mockStudents[0]);
  });

  it('bắt đầu kéo học sinh khi onDragStart', () => {
    const onDragStart = vi.fn();
    render(
      <WaitingBenchDrawer
        unassignedStudents={mockStudents}
        selectedBenchStudent={null}
        onSelectBenchStudent={vi.fn()}
        onDragStartBenchStudent={onDragStart}
        emptySeatCount={5}
        position="right"
      />
    );

    const card = screen.getByTitle(/Đỗ Bảo An/i);
    fireEvent.dragStart(card);
    expect(onDragStart).toHaveBeenCalledTimes(1);
  });

  it('kích hoạt onDropOnBench khi thả học sinh vào hàng ghế chờ', () => {
    const onDrop = vi.fn();
    render(
      <WaitingBenchDrawer
        unassignedStudents={mockStudents}
        selectedBenchStudent={null}
        onSelectBenchStudent={vi.fn()}
        onDragStartBenchStudent={vi.fn()}
        onDropOnBench={onDrop}
        emptySeatCount={5}
        position="right"
      />
    );

    const aside = screen.getByRole('complementary');
    fireEvent.dragOver(aside);
    fireEvent.drop(aside);
    expect(onDrop).toHaveBeenCalledTimes(1);
  });

  it('hiển thị thông báo hoàn thành khi không còn học sinh chưa có bàn', () => {
    render(
      <WaitingBenchDrawer
        unassignedStudents={[]}
        selectedBenchStudent={null}
        onSelectBenchStudent={vi.fn()}
        onDragStartBenchStudent={vi.fn()}
        emptySeatCount={5}
        position="right"
      />
    );

    expect(screen.getByText('✓ Đã đủ')).toBeInTheDocument();
    expect(screen.getByText(/Đã xếp đủ chỗ ngồi/i)).toBeInTheDocument();
  });
});
