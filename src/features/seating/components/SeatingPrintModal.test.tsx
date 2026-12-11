import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SeatingPrintModal } from './SeatingPrintModal';

describe('SeatingPrintModal Component', () => {
  const mockConfig = {
    schoolName: 'TRƯỜNG THCS TÂN HẢI',
    className: 'LỚP 6A6',
    teacherName: 'Thầy Phan Văn Bộ',
    phoneNumber: '0866.732.848',
    phoneFormat: 'dots' as const,
    academicYear: '2026 - 2027',
    title: 'SƠ ĐỒ CHỖ NGỒI HỌC SINH',
    appliedDate: '18/09/2026',
    modeNote: 'Chế độ: Chỗ ngồi cố định',
    colorMode: 'color' as const,
  };

  it('hiển thị đầy đủ form nhập liệu và xem trước tiêu đề khi modal mở', () => {
    render(
      <SeatingPrintModal
        isOpen={true}
        onClose={vi.fn()}
        headerConfig={mockConfig}
        onUpdateHeaderConfig={vi.fn()}
        onResetHeaderConfig={vi.fn()}
        onExportPdf={vi.fn()}
        isExportingPdf={false}
      />
    );

    expect(screen.getByText('Tùy Chỉnh Tiêu Đề Văn Bản Hành Chính & In Sơ Đồ A4')).toBeInTheDocument();
    expect(screen.getByDisplayValue('TRƯỜNG THCS TÂN HẢI')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Thầy Phan Văn Bộ')).toBeInTheDocument();
    expect(screen.getByDisplayValue('0866.732.848')).toBeInTheDocument();
    expect(screen.getByDisplayValue('2026 - 2027')).toBeInTheDocument();
    expect(screen.getByDisplayValue('18/09/2026')).toBeInTheDocument();
    expect(screen.getAllByText(/In Màu Rực Rỡ/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('In Đen Trắng Nét Đậm')).toBeInTheDocument();
    expect(screen.getByText(/(Tải tệp PDF|XUẤT FILE PDF)/i)).toBeInTheDocument();
    expect(screen.getByText(/IN NGAY/i)).toBeInTheDocument();
  });

  it('gọi hàm onUpdateHeaderConfig khi người dùng chuyển sang chế độ đen trắng', () => {
    const onUpdate = vi.fn();
    render(
      <SeatingPrintModal
        isOpen={true}
        onClose={vi.fn()}
        headerConfig={mockConfig}
        onUpdateHeaderConfig={onUpdate}
        onResetHeaderConfig={vi.fn()}
        onExportPdf={vi.fn()}
        isExportingPdf={false}
      />
    );

    const monoBtn = screen.getByText(/In Đen Trắng Nét Đậm/i);
    fireEvent.click(monoBtn);

    expect(onUpdate).toHaveBeenCalledWith({
      colorMode: 'monochrome',
    });
  });

  it('gọi hàm onUpdateHeaderConfig khi người dùng nhập thông tin', () => {
    const onUpdate = vi.fn();
    render(
      <SeatingPrintModal
        isOpen={true}
        onClose={vi.fn()}
        headerConfig={mockConfig}
        onUpdateHeaderConfig={onUpdate}
        onResetHeaderConfig={vi.fn()}
        onExportPdf={vi.fn()}
        isExportingPdf={false}
      />
    );

    const schoolInput = screen.getByDisplayValue('TRƯỜNG THCS TÂN HẢI');
    fireEvent.change(schoolInput, {
      target: { value: 'TRƯỜNG THCS TÂN HẢI - NĂM HỌC 2025-2026' },
    });

    expect(onUpdate).toHaveBeenCalledWith({
      schoolName: 'TRƯỜNG THCS TÂN HẢI - NĂM HỌC 2025-2026',
    });

    const phoneInput = screen.getByDisplayValue('0866.732.848');
    fireEvent.change(phoneInput, {
      target: { value: '0988888888' },
    });

    expect(onUpdate).toHaveBeenCalledWith({
      phoneNumber: '0988888888',
    });
  });

  it('cho phép chuyển đổi định dạng SĐT sang khoảng cách hoặc viết liền', () => {
    const onUpdate = vi.fn();
    render(
      <SeatingPrintModal
        isOpen={true}
        onClose={vi.fn()}
        headerConfig={mockConfig}
        onUpdateHeaderConfig={onUpdate}
        onResetHeaderConfig={vi.fn()}
        onExportPdf={vi.fn()}
        isExportingPdf={false}
      />
    );

    const spacesBtn = screen.getByText(/0866 732 848/i);
    fireEvent.click(spacesBtn);

    expect(onUpdate).toHaveBeenCalledWith({
      phoneFormat: 'spaces',
      phoneNumber: '0866 732 848',
    });

    const rawBtn = screen.getByText(/0866732848/i);
    fireEvent.click(rawBtn);

    expect(onUpdate).toHaveBeenCalledWith({
      phoneFormat: 'raw',
      phoneNumber: '0866732848',
    });
  });

  it('cho phép bấm nút Lấy từ Hồ sơ để tự động điền SĐT cá nhân', () => {
    const onUpdate = vi.fn();
    render(
      <SeatingPrintModal
        isOpen={true}
        onClose={vi.fn()}
        headerConfig={{ ...mockConfig, phoneNumber: '0123456789' }}
        onUpdateHeaderConfig={onUpdate}
        onResetHeaderConfig={vi.fn()}
        onExportPdf={vi.fn()}
        isExportingPdf={false}
        userPhone="0987654321"
      />
    );

    const profileSyncBtn = screen.getByText(/Lấy từ Hồ sơ/i);
    fireEvent.click(profileSyncBtn);

    expect(onUpdate).toHaveBeenCalledWith({
      phoneNumber: '0987.654.321',
    });
  });

  it('gọi onClose và kích hoạt window.print sau thời gian chờ khi nhấn nút IN NGAY', () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    render(
      <SeatingPrintModal
        isOpen={true}
        onClose={onClose}
        headerConfig={mockConfig}
        onUpdateHeaderConfig={vi.fn()}
        onResetHeaderConfig={vi.fn()}
        onExportPdf={vi.fn()}
        isExportingPdf={false}
      />
    );

    const printBtn = screen.getByText(/IN NGAY/i);
    fireEvent.click(printBtn);

    // Modal phải được đóng ngay lập tức để không che sơ đồ
    expect(onClose).toHaveBeenCalledTimes(1);

    // Chạy qua timeout 150ms
    vi.advanceTimersByTime(150);
    expect(printSpy).toHaveBeenCalledTimes(1);

    printSpy.mockRestore();
    vi.useRealTimers();
  });

  it('áp dụng thuộc tính ẩn khi in trên modal để tránh che sơ đồ khi bấm Ctrl+P', () => {
    render(
      <SeatingPrintModal
        isOpen={true}
        onClose={vi.fn()}
        headerConfig={mockConfig}
        onUpdateHeaderConfig={vi.fn()}
        onResetHeaderConfig={vi.fn()}
        onExportPdf={vi.fn()}
        isExportingPdf={false}
      />
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('data-print-hidden', 'true');
    expect(dialog.className).toContain('print:hidden');
  });

  it('gọi onUpdateHeaderConfig khi người dùng chọn cỡ chữ in 12pt, 13pt hoặc 14pt', () => {
    const onUpdate = vi.fn();
    render(
      <SeatingPrintModal
        isOpen={true}
        onClose={vi.fn()}
        headerConfig={mockConfig}
        onUpdateHeaderConfig={onUpdate}
        onResetHeaderConfig={vi.fn()}
        onExportPdf={vi.fn()}
        isExportingPdf={false}
      />
    );

    const btn12 = screen.getByText('12pt');
    fireEvent.click(btn12);
    expect(onUpdate).toHaveBeenCalledWith({ fontSize: 12 });

    const btn13 = screen.getByText('13pt');
    fireEvent.click(btn13);
    expect(onUpdate).toHaveBeenCalledWith({ fontSize: 13 });
  });

  it('gọi onUpdateHeaderConfig khi người dùng chọn kiểu chữ VIẾT HOA và bật/tắt tự động co chữ', () => {
    const onUpdate = vi.fn();
    render(
      <SeatingPrintModal
        isOpen={true}
        onClose={vi.fn()}
        headerConfig={mockConfig}
        onUpdateHeaderConfig={onUpdate}
        onResetHeaderConfig={vi.fn()}
        onExportPdf={vi.fn()}
        isExportingPdf={false}
      />
    );

    const upperBtn = screen.getByText('VIẾT HOA');
    fireEvent.click(upperBtn);
    expect(onUpdate).toHaveBeenCalledWith({ nameCase: 'uppercase' });

    const checkbox = screen.getByLabelText('Tự động co nhỏ 1 cỡ cho tên dài');
    fireEvent.click(checkbox);
    expect(onUpdate).toHaveBeenCalledWith({ autoFitLongNames: false });
  });

  it('cho phép bật/tắt và tùy chỉnh nội dung Sĩ số lớp', () => {
    const onUpdate = vi.fn();
    render(
      <SeatingPrintModal
        isOpen={true}
        onClose={vi.fn()}
        headerConfig={mockConfig}
        onUpdateHeaderConfig={onUpdate}
        onResetHeaderConfig={vi.fn()}
        onExportPdf={vi.fn()}
        isExportingPdf={false}
        totalStudents={42}
        femaleStudents={22}
      />
    );

    // Kiểm tra hiển thị mặc định
    expect(screen.getByText(/In kèm Sĩ số lớp cạnh tên phòng học/i)).toBeInTheDocument();
    expect(screen.getAllByText(/\(Sĩ số: 42\/Nữ: 22\)/i).length).toBeGreaterThanOrEqual(1);

    // Bật tắt checkbox Sĩ số
    const sizeCheckbox = screen.getByLabelText('In kèm Sĩ số lớp');
    fireEvent.click(sizeCheckbox);
    expect(onUpdate).toHaveBeenCalledWith({ showClassSize: false });

    // Thay đổi nội dung tùy chỉnh
    const inputCustom = screen.getByPlaceholderText('(Sĩ số: 42/Nữ: 22)');
    fireEvent.change(inputCustom, { target: { value: '(Sĩ số: 42/nữ)' } });
    expect(onUpdate).toHaveBeenCalledWith({ classSizeText: '(Sĩ số: 42/nữ)' });
  });

  it('cho phép bật/tắt hiển thị Mũi tên Cửa Ra Vào trên bản in', () => {
    const onUpdate = vi.fn();
    render(
      <SeatingPrintModal
        isOpen={true}
        onClose={vi.fn()}
        headerConfig={{ ...mockConfig, showDoorArrow: true }}
        onUpdateHeaderConfig={onUpdate}
        onResetHeaderConfig={vi.fn()}
        onExportPdf={vi.fn()}
        isExportingPdf={false}
        elementsConfig={{
          doorPosition: 'right',
          doorAngle: 180,
          teacherDeskPosition: 'right',
        }}
      />
    );

    expect(screen.getByText(/In kèm Mũi tên Cửa Ra Vào/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Bên Phải/i).length).toBeGreaterThanOrEqual(1);

    const doorCheckbox = screen.getByLabelText('In kèm Mũi tên Cửa Ra Vào');
    fireEvent.click(doorCheckbox);
    expect(onUpdate).toHaveBeenCalledWith({ showDoorArrow: false });
  });

  it('cho phép bật/tắt hiển thị Huy hiệu Chức vụ Ban cán sự học sinh trên bản in', () => {
    const onUpdate = vi.fn();
    const { rerender } = render(
      <SeatingPrintModal
        isOpen={true}
        onClose={vi.fn()}
        headerConfig={{ ...mockConfig, showRoleBadges: true }}
        onUpdateHeaderConfig={onUpdate}
        onResetHeaderConfig={vi.fn()}
        onExportPdf={vi.fn()}
        isExportingPdf={false}
      />
    );

    expect(screen.getByText(/In kèm chức vụ học sinh/i)).toBeInTheDocument();

    const roleCheckbox = screen.getByLabelText('In kèm chức vụ học sinh');
    expect(roleCheckbox).toBeChecked();
    fireEvent.click(roleCheckbox);
    expect(onUpdate).toHaveBeenCalledWith({ showRoleBadges: false });

    // Khi showRoleBadges: false -> Huy hiệu xem trước biến mất
    rerender(
      <SeatingPrintModal
        isOpen={true}
        onClose={vi.fn()}
        headerConfig={{ ...mockConfig, showRoleBadges: false }}
        onUpdateHeaderConfig={onUpdate}
        onResetHeaderConfig={vi.fn()}
        onExportPdf={vi.fn()}
        isExportingPdf={false}
      />
    );
    expect(screen.queryByText('LT')).not.toBeInTheDocument();
  });

  it('cho phép tùy chọn vị trí huy hiệu chức vụ: dưới tên học sinh hoặc góc trên bên phải', () => {
    const onUpdate = vi.fn();
    render(
      <SeatingPrintModal
        isOpen={true}
        onClose={vi.fn()}
        headerConfig={{ ...mockConfig, showRoleBadges: true, roleBadgePosition: 'below_name' }}
        onUpdateHeaderConfig={onUpdate}
        onResetHeaderConfig={vi.fn()}
        onExportPdf={vi.fn()}
        isExportingPdf={false}
      />
    );

    // Chọn Góc trên bên phải
    const topRightBtn = screen.getByRole('button', { name: /Góc trên bên phải/i });
    expect(topRightBtn).toBeInTheDocument();
    fireEvent.click(topRightBtn);
    expect(onUpdate).toHaveBeenCalledWith({ roleBadgePosition: 'top_right' });

    // Chọn Dưới tên học sinh (Chính giữa)
    const belowNameBtn = screen.getByRole('button', { name: /Dưới tên học sinh \(Chính giữa\)/i });
    expect(belowNameBtn).toBeInTheDocument();
    fireEvent.click(belowNameBtn);
    expect(onUpdate).toHaveBeenCalledWith({ roleBadgePosition: 'below_name' });
  });

  it('đồng bộ chính xác vị trí Bàn Giáo Viên (Trái, Giữa, Phải) và Cửa Ra Vào trên bản xem trước in', () => {
    const { rerender } = render(
      <SeatingPrintModal
        isOpen={true}
        onClose={vi.fn()}
        headerConfig={mockConfig}
        onUpdateHeaderConfig={vi.fn()}
        onResetHeaderConfig={vi.fn()}
        onExportPdf={vi.fn()}
        isExportingPdf={false}
        elementsConfig={{
          doorPosition: 'left',
          doorAngle: 180,
          teacherDeskPosition: 'left',
          teacherDeskLabel: 'Bàn Giáo Viên 6A6',
        }}
      />
    );

    // Kiểm tra Bàn Giáo Viên và Cửa đều ở bên Trái
    expect(screen.getByText(/Bàn Giáo Viên 6A6/i)).toBeInTheDocument();
    expect(screen.getByText('Cửa ra vào')).toBeInTheDocument();
    expect(screen.getByLabelText(/Mũi tên Cửa Ra Vào hướng Trái/i)).toBeInTheDocument();

    // Rerender với Bàn Giáo Viên ở CHÍNH GIỮA và Cửa ở bên Phải
    rerender(
      <SeatingPrintModal
        isOpen={true}
        onClose={vi.fn()}
        headerConfig={mockConfig}
        onUpdateHeaderConfig={vi.fn()}
        onResetHeaderConfig={vi.fn()}
        onExportPdf={vi.fn()}
        isExportingPdf={false}
        elementsConfig={{
          doorPosition: 'right',
          doorAngle: 0,
          teacherDeskPosition: 'center',
          teacherDeskLabel: 'Bàn GV Giữa',
        }}
      />
    );

    expect(screen.getByText(/Bàn GV Giữa/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Mũi tên Cửa Ra Vào hướng Phải/i)).toBeInTheDocument();
  });

  it('cho phép tùy biến vị trí Bàn Giáo Viên: Trái - Giữa - Phải và gọi onUpdateHeaderConfig', () => {
    const onUpdate = vi.fn();
    render(
      <SeatingPrintModal
        isOpen={true}
        onClose={vi.fn()}
        headerConfig={mockConfig}
        onUpdateHeaderConfig={onUpdate}
        onResetHeaderConfig={vi.fn()}
        onExportPdf={vi.fn()}
        isExportingPdf={false}
      />
    );

    // Bấm chọn Trái
    const leftBtn = screen.getByRole('button', { name: /👈 Trái/i });
    fireEvent.click(leftBtn);
    expect(onUpdate).toHaveBeenCalledWith({ teacherDeskPosition: 'left' });

    // Bấm chọn Giữa
    const centerBtn = screen.getByRole('button', { name: /🎯 Giữa/i });
    fireEvent.click(centerBtn);
    expect(onUpdate).toHaveBeenCalledWith({ teacherDeskPosition: 'center' });

    // Bấm chọn Phải
    const rightBtn = screen.getByRole('button', { name: /👉 Phải/i });
    fireEvent.click(rightBtn);
    expect(onUpdate).toHaveBeenCalledWith({ teacherDeskPosition: 'right' });
  });

  it('cho phép đồng bộ nhanh vị trí Bàn Giáo Viên từ sơ đồ 2D khi bấm nút "Lấy theo vị trí trên sơ đồ 2D"', () => {
    const onUpdate = vi.fn();
    render(
      <SeatingPrintModal
        isOpen={true}
        onClose={vi.fn()}
        headerConfig={{ ...mockConfig, teacherDeskPosition: 'center' }}
        onUpdateHeaderConfig={onUpdate}
        onResetHeaderConfig={vi.fn()}
        onExportPdf={vi.fn()}
        isExportingPdf={false}
        elementsConfig={{
          teacherDeskPosition: 'left',
          doorPosition: 'right',
          doorAngle: 0,
        }}
      />
    );

    const syncBtn = screen.getByRole('button', { name: /Lấy theo vị trí trên sơ đồ 2D \(Bên Trái\)/i });
    expect(syncBtn).toBeInTheDocument();
    expect(syncBtn).toHaveTextContent(/Bên Trái/i);

    fireEvent.click(syncBtn);
    expect(onUpdate).toHaveBeenCalledWith({ teacherDeskPosition: 'left' });
  });

  it('cho phép tùy biến vị trí và góc xoay mũi tên Cửa Ra Vào trên modal in', () => {
    const onUpdate = vi.fn();
    render(
      <SeatingPrintModal
        isOpen={true}
        onClose={vi.fn()}
        headerConfig={{ ...mockConfig, showDoorArrow: true }}
        onUpdateHeaderConfig={onUpdate}
        onResetHeaderConfig={vi.fn()}
        onExportPdf={vi.fn()}
        isExportingPdf={false}
      />
    );

    // Chọn Cửa Bên Trái
    const leftDoorBtn = screen.getByRole('button', { name: /👈 Bên Trái/i });
    fireEvent.click(leftDoorBtn);
    expect(onUpdate).toHaveBeenCalledWith({ doorPosition: 'left' });

    // Chọn góc 90° (Vào Phải)
    const angle90Btn = screen.getByRole('button', { name: /⇨ Vào Phải/i });
    fireEvent.click(angle90Btn);
    expect(onUpdate).toHaveBeenCalledWith({ doorAngle: 90 });
  });

  it('cho phép đồng bộ nhanh vị trí và góc mở Cửa Ra Vào từ sơ đồ 2D', () => {
    const onUpdate = vi.fn();
    render(
      <SeatingPrintModal
        isOpen={true}
        onClose={vi.fn()}
        headerConfig={{ ...mockConfig, showDoorArrow: true, doorPosition: 'right', doorAngle: 180 }}
        onUpdateHeaderConfig={onUpdate}
        onResetHeaderConfig={vi.fn()}
        onExportPdf={vi.fn()}
        isExportingPdf={false}
        elementsConfig={{
          teacherDeskPosition: 'center',
          doorPosition: 'left',
          doorAngle: 90,
        }}
      />
    );

    const doorSyncBtn = screen.getByRole('button', { name: /Lấy theo vị trí trên sơ đồ 2D \(Cửa Trái • 90°\)/i });
    expect(doorSyncBtn).toBeInTheDocument();

    fireEvent.click(doorSyncBtn);
    expect(onUpdate).toHaveBeenCalledWith({ doorPosition: 'left', doorAngle: 90 });
  });

  it('cho phép bật/tắt tùy chọn đánh số Bàn 1 từ Bảng lớp học trên modal in', () => {
    const onUpdate = vi.fn();
    render(
      <SeatingPrintModal
        isOpen={true}
        onClose={vi.fn()}
        headerConfig={{ ...mockConfig, reverseDeskNumbering: true }}
        onUpdateHeaderConfig={onUpdate}
        onResetHeaderConfig={vi.fn()}
        onExportPdf={vi.fn()}
        isExportingPdf={false}
      />
    );

    const checkbox = screen.getByRole('checkbox', { name: /Đánh số Bàn 1 từ Bảng lớp học/i });
    expect(checkbox).toBeInTheDocument();
    expect(checkbox).toBeChecked();

    fireEvent.click(checkbox);
    expect(onUpdate).toHaveBeenCalledWith({ reverseDeskNumbering: false });
  });

  it('cho phép tùy biến định dạng tiêu đề Dãy / Tổ: DÃY TỔ, CHỈ DÃY và CHỈ TỔ', () => {
    const onUpdate = vi.fn();
    render(
      <SeatingPrintModal
        isOpen={true}
        onClose={vi.fn()}
        headerConfig={{ ...mockConfig, aisleHeaderFormat: 'day_to' }}
        onUpdateHeaderConfig={onUpdate}
        onResetHeaderConfig={vi.fn()}
        onExportPdf={vi.fn()}
        isExportingPdf={false}
      />
    );

    // Bấm chọn CHỈ DÃY
    const dayOnlyBtn = screen.getByRole('button', { name: /CHỈ DÃY/i });
    expect(dayOnlyBtn).toBeInTheDocument();
    fireEvent.click(dayOnlyBtn);
    expect(onUpdate).toHaveBeenCalledWith({ aisleHeaderFormat: 'day_only' });

    // Bấm chọn CHỈ TỔ
    const toOnlyBtn = screen.getByRole('button', { name: /CHỈ TỔ/i });
    expect(toOnlyBtn).toBeInTheDocument();
    fireEvent.click(toOnlyBtn);
    expect(onUpdate).toHaveBeenCalledWith({ aisleHeaderFormat: 'to_only' });

    // Bấm chọn DÃY TỔ
    const dayToBtn = screen.getByRole('button', { name: /DÃY TỔ/i });
    expect(dayToBtn).toBeInTheDocument();
    fireEvent.click(dayToBtn);
    expect(onUpdate).toHaveBeenCalledWith({ aisleHeaderFormat: 'day_to' });
  });

  it('cho phép tùy chọn thứ tự đánh số Dãy: Theo Cửa, Trái->Phải, Phải->Trái và Tùy chọn từng cột', () => {
    const onUpdate = vi.fn();
    const { rerender } = render(
      <SeatingPrintModal
        isOpen={true}
        onClose={vi.fn()}
        headerConfig={{ ...mockConfig, aisleNumberingMode: 'auto_door' }}
        onUpdateHeaderConfig={onUpdate}
        onResetHeaderConfig={vi.fn()}
        onExportPdf={vi.fn()}
        isExportingPdf={false}
      />
    );

    // 1. Chuyển sang Trái ➔ Phải
    const l2rBtn = screen.getByRole('button', { name: /Trái ➔ Phải/i });
    fireEvent.click(l2rBtn);
    expect(onUpdate).toHaveBeenCalledWith({ aisleNumberingMode: 'left_to_right' });

    // 2. Chuyển sang Phải ➔ Trái
    const r2lBtn = screen.getByRole('button', { name: /Phải ➔ Trái/i });
    fireEvent.click(r2lBtn);
    expect(onUpdate).toHaveBeenCalledWith({ aisleNumberingMode: 'right_to_left' });

    // 3. Chuyển sang Tùy chọn
    const customBtn = screen.getByRole('button', { name: /Tùy chọn/i });
    fireEvent.click(customBtn);
    expect(onUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ aisleNumberingMode: 'custom' })
    );

    // 4. Khi ở chế độ Tùy chọn, hiển thị 4 dropdown select cho 4 cột
    rerender(
      <SeatingPrintModal
        isOpen={true}
        onClose={vi.fn()}
        headerConfig={{
          ...mockConfig,
          aisleNumberingMode: 'custom',
          customAisleNumbers: { 0: 1, 1: 2, 2: 3, 3: 4 },
        }}
        onUpdateHeaderConfig={onUpdate}
        onResetHeaderConfig={vi.fn()}
        onExportPdf={vi.fn()}
        isExportingPdf={false}
      />
    );

    const col1Select = screen.getByLabelText('Chọn số dãy cho Cột 1');
    expect(col1Select).toBeInTheDocument();

    fireEvent.change(col1Select, { target: { value: '4' } });
    expect(onUpdate).toHaveBeenCalledWith({
      customAisleNumbers: { 0: 4, 1: 2, 2: 3, 3: 4 },
    });
  });
});

