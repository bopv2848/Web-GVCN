import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SeatingPrintLayout } from './SeatingPrintLayout';
import type { SeatAssignmentWithStudent } from '../../../types/seating';

describe('SeatingPrintLayout Component', () => {
  const mockAisles = [
    { name: '4', pairIndex: 3, cols: [6, 7], subTitle: 'Cửa sổ' },
    { name: '3', pairIndex: 2, cols: [4, 5], subTitle: 'Giữa trái' },
    { name: '2', pairIndex: 1, cols: [2, 3], subTitle: 'Giữa phải' },
    { name: '1', pairIndex: 0, cols: [0, 1], subTitle: 'Hành lang' },
  ];

  const mockAssignmentGrid = new Map<string, SeatAssignmentWithStudent>();
  mockAssignmentGrid.set('0_6', {
    id: 'seat-1',
    layoutId: 'layout-1',
    studentId: 'student-1',
    rowIndex: 0,
    colIndex: 6,
    isHidden: false,
    student: {
      id: 'student-1',
      classId: 'class-6a6',
      fullName: 'Phan Minh Khang',
      gender: 'Nam',
      classRole: 'Lớp trưởng',
      points: 100,
      stars: 5,
      groupName: 'Tổ 4',
      groupColorClass: 'text-amber-500',
    },
  });

  it('hiển thị đầy đủ thông tin tiêu đề trường, lớp và bản in', () => {
    render(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="LỚP 6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={mockAisles}
        assignmentGrid={mockAssignmentGrid}
      />
    );

    expect(screen.getByText('TRƯỜNG THCS TÂN HẢI')).toBeInTheDocument();
    expect(screen.getByText('LỚP 6A6')).toBeInTheDocument();
    expect(screen.getByText('SƠ ĐỒ CHỖ NGỒI HỌC SINH')).toBeInTheDocument();
    expect(screen.getByText(/GVCN: Thầy Phan Văn Bộ/i)).toBeInTheDocument();
    expect(screen.getByText('🗺️ PHÒNG HỌC LỚP 6A6')).toBeInTheDocument();
  });

  it('hiển thị đầy đủ cả 4 dãy bàn học và tất cả 6 hàng bàn học', () => {
    render(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={mockAisles}
        assignmentGrid={mockAssignmentGrid}
      />
    );

    // Kiểm tra 4 dãy (mặc định định dạng day_to hiển thị DÃY TỔ)
    expect(screen.getByText('DÃY TỔ 4')).toBeInTheDocument();
    expect(screen.getByText('DÃY TỔ 3')).toBeInTheDocument();
    expect(screen.getByText('DÃY TỔ 2')).toBeInTheDocument();
    expect(screen.getByText('DÃY TỔ 1')).toBeInTheDocument();

    // Đảm bảo không còn hiển thị nhãn vị trí phụ (Cửa sổ, Giữa trái, Giữa phải, Hành lang) trên tiêu đề Dãy
    expect(screen.queryByText(/Cửa sổ/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Giữa trái/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Giữa phải/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Hành lang/i)).not.toBeInTheDocument();

    // Kiểm tra học sinh được xếp chỗ (2 dòng: họ Phan và tên Minh Khang)
    expect(screen.getByText('Phan')).toBeInTheDocument();
    expect(screen.getByText('Minh Khang')).toBeInTheDocument();
    expect(screen.getByText('LT')).toBeInTheDocument();

    // Kiểm tra Bàn Giáo Viên & Bảng Lớp Học
    expect(screen.getByText('Bàn Giáo Viên')).toBeInTheDocument();
    expect(screen.getByText(/BẢNG LỚP HỌC/i)).toBeInTheDocument();
  });

  it('áp dụng chính xác tiêu đề hành chính tùy biến khi truyền customHeader', () => {
    render(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={mockAisles}
        assignmentGrid={mockAssignmentGrid}
        customHeader={{
          schoolName: 'TRƯỜNG THCS TÂN HẢI - NĂM HỌC 2025-2026',
          className: 'LỚP 6A6 CHỌN',
          title: 'SƠ ĐỒ BÀN HỌC CHÍNH THỨC',
          teacherName: 'Cô Nguyễn Thị Mai',
          phoneNumber: '0901234567',
          academicYear: '2025 - 2026',
          appliedDate: '15/09/2025',
        }}
      />
    );

    expect(screen.getByText('TRƯỜNG THCS TÂN HẢI - NĂM HỌC 2025-2026')).toBeInTheDocument();
    expect(screen.getByText('LỚP 6A6 CHỌN')).toBeInTheDocument();
    expect(screen.getByText('SƠ ĐỒ BÀN HỌC CHÍNH THỨC')).toBeInTheDocument();
    expect(screen.getByText(/Cô Nguyễn Thị Mai/i)).toBeInTheDocument();
    expect(screen.getByText(/0901\.234\.567/i)).toBeInTheDocument();
    expect(screen.getByText(/2025 - 2026/i)).toBeInTheDocument();
    expect(screen.getByText(/Ngày lập: 15\/09\/2025/i)).toBeInTheDocument();
  });

  it('hiển thị định dạng đen trắng siêu tương phản khi colorMode là monochrome', () => {
    render(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={mockAisles}
        assignmentGrid={mockAssignmentGrid}
        customHeader={{
          colorMode: 'monochrome',
        }}
      />
    );

    // Học sinh và huy hiệu vẫn hiển thị đầy đủ (2 dòng: Phan và Minh Khang)
    expect(screen.getByText('Phan')).toBeInTheDocument();
    expect(screen.getByText('Minh Khang')).toBeInTheDocument();
    const badge = screen.getByText('LT');
    expect(badge).toBeInTheDocument();
    // Huy hiệu lớp trưởng ở chế độ monochrome có nền sáng tương phản cao và viền sắc nét
    expect(badge.parentElement).toHaveClass('bg-slate-100');
    expect(badge.parentElement).toHaveClass('text-slate-950');
  });

  it('áp dụng phông chữ Times New Roman, cỡ chữ 14 và cho phép xuống dòng họ tên học sinh', () => {
    render(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={mockAisles}
        assignmentGrid={mockAssignmentGrid}
      />
    );

    const firstNameEl = screen.getByText('Phan');
    const lastNameEl = screen.getByText('Minh Khang');
    expect(firstNameEl).toBeInTheDocument();
    expect(lastNameEl).toBeInTheDocument();
    // Phông chữ Times New Roman và cỡ chữ 14 trên container
    const containerEl = lastNameEl.parentElement;
    expect(containerEl?.style.fontFamily).toContain('Times New Roman');
    expect(containerEl?.style.fontSize).toBe('14px');

    // Layout tổng thể cũng sử dụng phông Times New Roman
    const rootLayout = document.getElementById('seating-print-layout');
    expect(rootLayout?.style.fontFamily).toContain('Times New Roman');
  });

  it('hỗ trợ tùy chọn cỡ chữ 12pt và viết hoa toàn bộ họ tên học sinh', () => {
    render(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={mockAisles}
        assignmentGrid={mockAssignmentGrid}
        customHeader={{
          fontSize: 12,
          nameCase: 'uppercase',
        }}
      />
    );

    // Tên được chuyển thành VIẾT HOA và chia 2 dòng
    const firstNameEl = screen.getByText('PHAN');
    const lastNameEl = screen.getByText('MINH KHANG');
    expect(firstNameEl).toBeInTheDocument();
    expect(lastNameEl).toBeInTheDocument();
    // Cỡ chữ 12px
    expect(lastNameEl.parentElement?.style.fontSize).toBe('12px');
  });

  it('tự động co nhỏ 1 cỡ chữ cho học sinh có tên dài quá 4 từ khi bật autoFitLongNames', () => {
    const longNameGrid = new Map(mockAssignmentGrid);
    longNameGrid.set('0_6', {
      id: 'seat-1',
      layoutId: 'layout-1',
      studentId: 'student-1',
      rowIndex: 0,
      colIndex: 6,
      isHidden: false,
      student: {
        id: 'student-1',
        classId: 'class-6a6',
        fullName: 'Nguyễn Thị Ngọc Ánh Tuyết', // 5 từ (> 4 từ)
        gender: 'Nữ',
        classRole: 'Học sinh',
        points: 100,
        stars: 5,
        groupName: 'Tổ 4',
        groupColorClass: 'text-amber-500',
      },
    });

    render(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={mockAisles}
        assignmentGrid={longNameGrid}
        customHeader={{
          fontSize: 14,
          autoFitLongNames: true,
        }}
      />
    );

    const firstNameEl = screen.getByText('Nguyễn Thị Ngọc');
    const lastNameEl = screen.getByText('Ánh Tuyết');
    expect(firstNameEl).toBeInTheDocument();
    expect(lastNameEl).toBeInTheDocument();
    // Tự động co từ 14px xuống 13px trên container
    expect(lastNameEl.parentElement?.style.fontSize).toBe('13px');
  });

  it('hiển thị Sĩ số tự động tính toán hoặc theo props truyền vào', () => {
    render(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={mockAisles}
        assignmentGrid={mockAssignmentGrid}
        totalStudentsCount={42}
        femaleStudentsCount={22}
      />
    );

    expect(screen.getByText('(Sĩ số: 42/Nữ: 22)')).toBeInTheDocument();
  });

  it('cho phép ẩn Sĩ số hoặc hiển thị nội dung tùy chỉnh', () => {
    const { rerender } = render(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={mockAisles}
        assignmentGrid={mockAssignmentGrid}
        customHeader={{
          showClassSize: false,
        }}
      />
    );

    expect(screen.queryByText(/Sĩ số:/i)).not.toBeInTheDocument();

    // Rerender với nội dung tùy chỉnh
    rerender(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={mockAisles}
        assignmentGrid={mockAssignmentGrid}
        customHeader={{
          showClassSize: true,
          classSizeText: '(Sĩ số: 42/nữ)',
        }}
      />
    );

    expect(screen.getByText('(Sĩ số: 42/nữ)')).toBeInTheDocument();
  });

  it('hiển thị Mũi tên Cửa Ra Vào khi showDoorArrow là true và ẩn khi là false', () => {
    const { rerender } = render(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={mockAisles}
        assignmentGrid={mockAssignmentGrid}
        elementsConfig={{
          doorPosition: 'right',
          doorAngle: 180,
          teacherDeskPosition: 'right',
        }}
        customHeader={{
          showDoorArrow: true,
        }}
      />
    );

    expect(screen.getByText('Cửa ra vào')).toBeInTheDocument();

    // Khi tắt showDoorArrow: false
    rerender(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={mockAisles}
        assignmentGrid={mockAssignmentGrid}
        elementsConfig={{
          doorPosition: 'right',
          doorAngle: 180,
          teacherDeskPosition: 'right',
        }}
        customHeader={{
          showDoorArrow: false,
        }}
      />
    );

    expect(screen.queryByText('Cửa ra vào')).not.toBeInTheDocument();
  });

  it('canh vị trí Bàn Giáo Viên: Trái, Giữa, Phải chính xác dựa theo customHeader.teacherDeskPosition', () => {
    const { rerender } = render(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={mockAisles}
        assignmentGrid={mockAssignmentGrid}
        customHeader={{
          teacherDeskPosition: 'left',
        }}
      />
    );

    const deskText = screen.getByText('Bàn Giáo Viên');
    // Khi chọn Trái -> container có justify-start
    expect(deskText.closest('.w-full')).toHaveClass('justify-start');

    // Khi chọn Giữa -> container có justify-center
    rerender(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={mockAisles}
        assignmentGrid={mockAssignmentGrid}
        customHeader={{
          teacherDeskPosition: 'center',
        }}
      />
    );
    expect(deskText.closest('.w-full')).toHaveClass('justify-center');

    // Khi chọn Phải -> container có justify-end
    rerender(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={mockAisles}
        assignmentGrid={mockAssignmentGrid}
        customHeader={{
          teacherDeskPosition: 'right',
        }}
      />
    );
    expect(deskText.closest('.w-full')).toHaveClass('justify-end');
  });

  it('hỗ trợ tùy chọn bật/tắt in huy hiệu chức vụ ban cán sự học sinh (showRoleBadges)', () => {
    // Mặc định: showRoleBadges !== false -> Có huy hiệu chức vụ LT (👑)
    const { rerender } = render(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={mockAisles}
        assignmentGrid={mockAssignmentGrid}
        customHeader={{
          showRoleBadges: true,
        }}
      />
    );

    expect(screen.getByText('LT')).toBeInTheDocument();

    // Khi tắt showRoleBadges: false -> Không còn huy hiệu LT trên bản in
    rerender(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={mockAisles}
        assignmentGrid={mockAssignmentGrid}
        customHeader={{
          showRoleBadges: false,
        }}
      />
    );

    expect(screen.queryByText('LT')).not.toBeInTheDocument();
  });

  it('hỗ trợ tùy chọn vị trí huy hiệu chức vụ: dưới tên học sinh (chính giữa) hoặc góc trên bên phải', () => {
    // 1. Mặc định hoặc roleBadgePosition = 'below_name': Huy hiệu nằm dưới tên học sinh, không dùng absolute góc trên
    const { rerender } = render(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={mockAisles}
        assignmentGrid={mockAssignmentGrid}
        customHeader={{
          showRoleBadges: true,
          roleBadgePosition: 'below_name',
        }}
      />
    );

    const ltBadge = screen.getByText('LT');
    expect(ltBadge).toBeInTheDocument();
    const badgeWrapper = ltBadge.closest('[data-role-badge="true"]');
    expect(badgeWrapper).toBeInTheDocument();
    expect(badgeWrapper).not.toHaveClass('absolute');
    expect(badgeWrapper).toHaveClass('justify-center');

    // 2. Khi chọn roleBadgePosition = 'top_right': Huy hiệu nằm ở góc trên bên phải (absolute)
    rerender(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={mockAisles}
        assignmentGrid={mockAssignmentGrid}
        customHeader={{
          showRoleBadges: true,
          roleBadgePosition: 'top_right',
        }}
      />
    );

    const trBadgeWrapper = screen.getByText('LT').closest('[data-role-badge="true"]');
    expect(trBadgeWrapper).toHaveClass('absolute');
    expect(trBadgeWrapper).toHaveClass('top-0.5');
    expect(trBadgeWrapper).toHaveClass('right-0.5');
  });

  it('hỗ trợ đánh số bàn ngược lại từ Bảng lớp học (reverseDeskNumbering)', () => {
    // Mặc định (reverseDeskNumbering !== false): Bàn gần Bảng nhất (hàng cuối rIdx = 5) được đánh số BÀN 1 và H1
    const { rerender } = render(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={mockAisles}
        assignmentGrid={mockAssignmentGrid}
        customHeader={{
          reverseDeskNumbering: true,
        }}
      />
    );

    const ban1Elements = screen.getAllByText('BÀN 1');
    expect(ban1Elements.length).toBe(mockAisles.length);
    const h1Elements = screen.getAllByText('H1');
    expect(h1Elements.length).toBe(mockAisles.length);

    // Khi tắt reverseDeskNumbering: false -> Đánh số xuôi từ trên xuống
    rerender(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={mockAisles}
        assignmentGrid={mockAssignmentGrid}
        customHeader={{
          reverseDeskNumbering: false,
        }}
      />
    );

    expect(screen.getAllByText('BÀN 1').length).toBe(mockAisles.length);
    expect(screen.getAllByText('BÀN 6').length).toBe(mockAisles.length);
  });

  it('hỗ trợ tùy chọn định dạng tiêu đề Dãy / Tổ linh hoạt: DÃY TỔ, CHỈ DÃY và CHỈ TỔ', () => {
    const realAisles = [
      { name: 'TỔ 4', pairIndex: 0, cols: [0, 1], subTitle: '(Cửa sổ)' },
      { name: 'TỔ 3', pairIndex: 1, cols: [2, 3], subTitle: '(Giữa trái)' },
      { name: 'TỔ 2', pairIndex: 2, cols: [4, 5], subTitle: '(Giữa phải)' },
      { name: 'TỔ 1', pairIndex: 3, cols: [6, 7], subTitle: '(Hành lang)' },
    ];

    // 1. Chế độ day_only (Ẩn chữ "TỔ", chỉ giữ chữ "DÃY")
    const { rerender } = render(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={realAisles}
        assignmentGrid={mockAssignmentGrid}
        customHeader={{
          aisleHeaderFormat: 'day_only',
        }}
      />
    );

    expect(screen.getByText('DÃY 4')).toBeInTheDocument();
    expect(screen.getByText('DÃY 3')).toBeInTheDocument();
    expect(screen.getByText('DÃY 2')).toBeInTheDocument();
    expect(screen.getByText('DÃY 1')).toBeInTheDocument();
    expect(screen.queryByText('DÃY TỔ 1')).not.toBeInTheDocument();

    // 2. Chế độ day_to (Kết hợp Dãy & Tổ)
    rerender(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={realAisles}
        assignmentGrid={mockAssignmentGrid}
        customHeader={{
          aisleHeaderFormat: 'day_to',
        }}
      />
    );

    expect(screen.getByText('DÃY TỔ 4')).toBeInTheDocument();
    expect(screen.getByText('DÃY TỔ 3')).toBeInTheDocument();
    expect(screen.getByText('DÃY TỔ 2')).toBeInTheDocument();
    expect(screen.getByText('DÃY TỔ 1')).toBeInTheDocument();

    // 3. Chế độ to_only (Ẩn chữ "DÃY", chỉ giữ chữ "TỔ")
    rerender(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={realAisles}
        assignmentGrid={mockAssignmentGrid}
        customHeader={{
          aisleHeaderFormat: 'to_only',
        }}
      />
    );

    expect(screen.getByText('TỔ 4')).toBeInTheDocument();
    expect(screen.getByText('TỔ 3')).toBeInTheDocument();
    expect(screen.getByText('TỔ 2')).toBeInTheDocument();
    expect(screen.getByText('TỔ 1')).toBeInTheDocument();
  });

  it('hỗ trợ các chế độ thứ tự Dãy: theo cửa (trái/phải), trái->phải, phải->trái và tùy chọn thủ công', () => {
    const realAisles = [
      { name: 'TỔ 1', pairIndex: 0, cols: [0, 1], subTitle: '' },
      { name: 'TỔ 2', pairIndex: 1, cols: [2, 3], subTitle: '' },
      { name: 'TỔ 3', pairIndex: 2, cols: [4, 5], subTitle: '' },
      { name: 'TỔ 4', pairIndex: 3, cols: [6, 7], subTitle: '' },
    ];

    // 1. Chế độ theo cửa bên phải: Dãy 1 ở bên phải (cột cuối cùng) -> Cột 0 là Dãy 4, Cột 3 là Dãy 1
    const { rerender } = render(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={realAisles}
        assignmentGrid={mockAssignmentGrid}
        customHeader={{
          aisleNumberingMode: 'auto_door',
          doorPosition: 'right',
          aisleHeaderFormat: 'day_only',
        }}
      />
    );

    // Cột 0 (trái nhất) -> DÃY 4, Cột 3 (phải nhất gần cửa) -> DÃY 1
    const dayElements = screen.getAllByText(/^DÃY [1-4]$/);
    expect(dayElements).toHaveLength(4);
    expect(dayElements.map((el) => el.textContent)).toEqual(['DÃY 4', 'DÃY 3', 'DÃY 2', 'DÃY 1']);

    // 2. Chế độ theo cửa bên trái: Dãy 1 ở bên trái (cột đầu tiên gần cửa) -> Cột 0 là Dãy 1, Cột 3 là Dãy 4
    rerender(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={realAisles}
        assignmentGrid={mockAssignmentGrid}
        customHeader={{
          aisleNumberingMode: 'auto_door',
          doorPosition: 'left',
          aisleHeaderFormat: 'day_only',
        }}
      />
    );

    const leftDoorElements = screen.getAllByText(/^DÃY [1-4]$/);
    expect(leftDoorElements.map((el) => el.textContent)).toEqual(['DÃY 1', 'DÃY 2', 'DÃY 3', 'DÃY 4']);

    // 3. Chế độ Cố định Trái sang Phải (1 -> 4) bất kể cửa ở đâu
    rerender(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={realAisles}
        assignmentGrid={mockAssignmentGrid}
        customHeader={{
          aisleNumberingMode: 'left_to_right',
          doorPosition: 'right',
          aisleHeaderFormat: 'day_only',
        }}
      />
    );

    const l2rElements = screen.getAllByText(/^DÃY [1-4]$/);
    expect(l2rElements.map((el) => el.textContent)).toEqual(['DÃY 1', 'DÃY 2', 'DÃY 3', 'DÃY 4']);

    // 4. Chế độ Tùy chọn số cho từng cột
    rerender(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={realAisles}
        assignmentGrid={mockAssignmentGrid}
        customHeader={{
          aisleNumberingMode: 'custom',
          customAisleNumbers: { 0: 2, 1: 4, 2: 1, 3: 3 },
          aisleHeaderFormat: 'day_only',
        }}
      />
    );

    const customElements = screen.getAllByText(/^DÃY [1-4]$/);
    expect(customElements.map((el) => el.textContent)).toEqual(['DÃY 2', 'DÃY 4', 'DÃY 1', 'DÃY 3']);
  });

  it('hiển thị trang trọng cả 2 Phó học tập (PHT) trực tiếp trên thẻ bàn học và loại bỏ hoàn toàn dải Ban Cán Sự chiếm diện tích', () => {
    const gridWith2PHT = new Map<string, SeatAssignmentWithStudent>();
    // Lớp trưởng
    gridWith2PHT.set('0_6', {
      id: 'seat-lt',
      layoutId: 'layout-1',
      studentId: 'student-lt',
      rowIndex: 0,
      colIndex: 6,
      isHidden: false,
      student: {
        id: 'student-lt',
        classId: 'class-6a6',
        fullName: 'Phan Minh Khang',
        gender: 'Nam',
        classRole: 'Lớp trưởng',
        points: 100,
        stars: 5,
        groupName: 'Tổ 4',
        groupColorClass: 'bg-amber-500',
      },
    });
    // PHT 1: Nguyễn Thị Ánh Viên
    gridWith2PHT.set('0_7', {
      id: 'seat-pht1',
      layoutId: 'layout-1',
      studentId: 'student-pht1',
      rowIndex: 0,
      colIndex: 7,
      isHidden: false,
      student: {
        id: 'student-pht1',
        classId: 'class-6a6',
        fullName: 'Nguyễn Thị Ánh Viên',
        gender: 'Nữ',
        classRole: 'Lớp phó học tập',
        points: 95,
        stars: 4,
        groupName: 'Tổ 4',
        groupColorClass: 'bg-amber-500',
      },
    });
    // PHT 2: Lê Hoàng Long
    gridWith2PHT.set('1_6', {
      id: 'seat-pht2',
      layoutId: 'layout-1',
      studentId: 'student-pht2',
      rowIndex: 1,
      colIndex: 6,
      isHidden: false,
      student: {
        id: 'student-pht2',
        classId: 'class-6a6',
        fullName: 'Lê Hoàng Long',
        gender: 'Nam',
        classRole: 'PHT',
        points: 92,
        stars: 4,
        groupName: 'Tổ 4',
        groupColorClass: 'bg-amber-500',
      },
    });

    render(
      <SeatingPrintLayout
        schoolName="TRƯỜNG THCS TÂN HẢI"
        className="6A6"
        isRotationEnabled={false}
        activeWeekMode="odd"
        schoolWeekInfo={{ weekNumber: 1, mode: 'odd' }}
        totalRows={6}
        aisles={mockAisles}
        assignmentGrid={gridWith2PHT}
        customHeader={{
          showRoleBadges: true,
        }}
      />
    );

    // 1. Cả 2 học sinh PHT đều có huy hiệu PHT gắn trực tiếp trên thẻ bàn học
    const phtBadges = screen.getAllByText('PHT');
    expect(phtBadges.length).toBeGreaterThanOrEqual(2);

    // Cả 2 thẻ bàn học của PHT đều mang phong cách xanh dương tri thức (bg-blue-100)
    phtBadges.forEach((badge) => {
      expect(badge.parentElement).toHaveClass('bg-blue-100');
      expect(badge.parentElement).toHaveClass('text-blue-950');
    });

    // 2. Dải Ban Cán Sự Lớp cũ đã được loại bỏ hoàn toàn để mở rộng diện tích sơ đồ
    expect(screen.queryByTestId('officer-roster-strip')).not.toBeInTheDocument();
    expect(screen.queryByText('BAN CÁN SỰ LỚP:')).not.toBeInTheDocument();
  });
});

