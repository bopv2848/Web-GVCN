import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { AwardPointsModal } from './AwardPointsModal';
import { pointsService } from '../services/pointsService';
import * as feedbackService from '../../../services/feedbackService';
import type { PointCategory } from '../../../types/points';
import type { Student, Group } from '../../../types/student';

vi.mock('../services/pointsService', () => ({
  pointsService: {
    createTransaction: vi.fn(),
    createCategory: vi.fn(),
    deleteCategory: vi.fn(),
    updateCategory: vi.fn(),
  },
}));

describe('AwardPointsModal Component', () => {
  const mockStudents: Student[] = [
    {
      id: 'std-1',
      classId: 'class-1',
      fullName: 'Đỗ Bảo An',
      gender: 'Nam',
      code: '6A601',
      groupName: 'Tổ 1',
      groupColorClass: 'text-blue-500',
      classRole: 'Thành viên',
      points: 10,
      stars: 5,
      createdAt: '2026-09-01',
    },
  ];

  const mockGroups: Group[] = [
    {
      id: 'grp-1',
      classId: 'class-1',
      name: 'Tổ 1',
      orderIndex: 1,
      colorClass: 'text-blue-500',
    },
  ];

  const mockCategories: PointCategory[] = [
    {
      id: 'cat-add-1',
      type: 'add',
      categoryGroup: 'Học tập',
      title: 'Phát biểu xây dựng bài tích cực',
      defaultPoints: 3,
      defaultStars: 3,
    },
    {
      id: 'cat-add-2',
      type: 'add',
      categoryGroup: 'Nề nếp',
      title: 'Đi học đầy đủ cả tuần',
      defaultPoints: 5,
      defaultStars: 5,
    },
    {
      id: 'cat-sub-1',
      type: 'subtract',
      categoryGroup: 'Nề nếp',
      title: 'Đi học trễ',
      defaultPoints: -5,
      defaultStars: 0,
    },
    {
      id: 'cat-sub-2',
      type: 'subtract',
      categoryGroup: 'Nề nếp',
      title: 'Nói chuyện riêng trong giờ',
      defaultPoints: -5,
      defaultStars: 0,
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('hiển thị 2 tab phân chia rõ rệt: Phần Điểm Cộng và Phần Điểm Trừ kèm nút Tiêu chí khác', () => {
    render(
      <AwardPointsModal
        isOpen={true}
        onClose={vi.fn()}
        classId="class-1"
        onSuccess={vi.fn()}
        students={mockStudents}
        groups={mockGroups}
        categories={mockCategories}
      />
    );

    expect(screen.getByRole('button', { name: /PHẦN ĐIỂM CỘNG/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /PHẦN ĐIỂM TRỪ/i })).toBeInTheDocument();

    // Mặc định tab Phần Điểm Cộng đang mở -> Lưới chỉ có tiêu chí cộng + Tiêu chí khác
    expect(screen.getByText(/Phát biểu xây dựng bài tích cực/i)).toBeInTheDocument();
    expect(screen.getByText(/Đi học đầy đủ cả tuần/i)).toBeInTheDocument();
    expect(screen.getByText(/Tiêu chí thưởng khác/i)).toBeInTheDocument();
    expect(screen.queryByText(/Đi học trễ/i)).not.toBeInTheDocument();
  });

  it('chuyển đổi sang Phần Điểm Trừ sẽ lọc danh sách tiêu chí chỉ còn điểm vi phạm kèm nút Tiêu chí khác', () => {
    render(
      <AwardPointsModal
        isOpen={true}
        onClose={vi.fn()}
        classId="class-1"
        onSuccess={vi.fn()}
        students={mockStudents}
        groups={mockGroups}
        categories={mockCategories}
      />
    );

    // Bấm sang tab Phần Điểm Trừ
    const subTabBtn = screen.getByRole('button', { name: /PHẦN ĐIỂM TRỪ/i });
    fireEvent.click(subTabBtn);

    // Lưới bây giờ chỉ chứa các tiêu chí vi phạm + Vi phạm khác
    expect(screen.getByText(/Đi học trễ/i)).toBeInTheDocument();
    expect(screen.getByText(/Nói chuyện riêng trong giờ/i)).toBeInTheDocument();
    expect(screen.getByText(/Vi phạm \/ Nhắc nhở khác/i)).toBeInTheDocument();
    expect(screen.queryByText(/Phát biểu xây dựng bài tích cực/i)).not.toBeInTheDocument();
  });

  it('cho phép chọn nhiều tiêu chí cùng lúc và tự động tính tổng dồn điểm, sao và lý do', () => {
    render(
      <AwardPointsModal
        isOpen={true}
        onClose={vi.fn()}
        classId="class-1"
        onSuccess={vi.fn()}
        students={mockStudents}
        groups={mockGroups}
        categories={mockCategories}
      />
    );

    // Chọn tiêu chí 1 (+3đ, ⭐+3)
    const cat1Btn = screen.getByRole('button', { name: /Phát biểu xây dựng bài tích cực/i });
    fireEvent.click(cat1Btn);

    // Chọn thêm tiêu chí 2 (+5đ, ⭐+5)
    const cat2Btn = screen.getByRole('button', { name: /Đi học đầy đủ cả tuần/i });
    fireEvent.click(cat2Btn);

    // Kiểm tra đếm số tiêu chí đã chọn
    expect(screen.getByText(/Đã chọn: 2 tiêu chí/i)).toBeInTheDocument();

    // Khung xem trước Live Preview tính tổng cộng dồn (+8đ / ⭐+8)
    const previewBadge = screen.getByTestId('live-preview-badge');
    expect(previewBadge).toHaveTextContent('10đ'); // điểm ban đầu
    expect(previewBadge).toHaveTextContent('18đ'); // 10 + 8
    expect(previewBadge).toHaveTextContent('(+8đ)');
    expect(previewBadge).toHaveTextContent('5⭐');  // sao ban đầu
    expect(previewBadge).toHaveTextContent('13⭐'); // 5 + 8
    expect(previewBadge).toHaveTextContent('(+8⭐)');
  });

  it('cho phép chọn Tiêu chí khác hoặc không chọn tiêu chí nào để tự do nhập lý do', () => {
    render(
      <AwardPointsModal
        isOpen={true}
        onClose={vi.fn()}
        classId="class-1"
        onSuccess={vi.fn()}
        students={mockStudents}
        groups={mockGroups}
        categories={mockCategories}
      />
    );

    // Bấm chọn nút Tiêu chí khác
    const customBtn = screen.getByRole('button', { name: /Tiêu chí thưởng khác/i });
    fireEvent.click(customBtn);

    expect(screen.getByText(/Chế độ nhập tự do/i)).toBeInTheDocument();

    // Nhập lý do tự do
    const reasonInput = screen.getByPlaceholderText(/VD: Giúp đỡ bạn học tiến bộ/i) as HTMLInputElement;
    fireEvent.change(reasonInput, { target: { value: 'Nhặt được ví tiền trả lại bạn' } });
    expect(reasonInput.value).toBe('Nhặt được ví tiền trả lại bạn');
  });

  it('cho phép submit ghi nhận điểm thi đua vào sổ cái thành công', async () => {
    const handleSuccess = vi.fn();
    const handleClose = vi.fn();
    (pointsService.createTransaction as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({});

    render(
      <AwardPointsModal
        isOpen={true}
        onClose={handleClose}
        classId="class-1"
        onSuccess={handleSuccess}
        students={mockStudents}
        groups={mockGroups}
        categories={mockCategories}
      />
    );

    // Chọn 1 tiêu chí
    const catBtn = screen.getByRole('button', { name: /Phát biểu xây dựng bài tích cực/i });
    fireEvent.click(catBtn);

    const submitBtn = screen.getByRole('button', { name: /GHI NHẬN VÀO SỔ CÁI/i });
    await act(async () => {
      fireEvent.click(submitBtn);
    });

    expect(pointsService.createTransaction).toHaveBeenCalledTimes(1);
    expect(pointsService.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        classId: 'class-1',
        targetType: 'student',
        studentId: 'std-1',
        points: 3,
        stars: 3,
        reason: 'Phát biểu xây dựng bài tích cực',
      })
    );
  });

  it('cho phép mở form bổ sung tiêu chí mới vào phần điểm cộng và tự động kích hoạt tiêu chí vừa tạo', async () => {
    const handleCategoryAdded = vi.fn();
    const mockNewCategory: PointCategory = {
      id: 'cat-new-999',
      type: 'add',
      categoryGroup: 'Học tập',
      title: 'Đạt giải Nhất thi Olympic Tiếng Anh',
      defaultPoints: 10,
      defaultStars: 10,
    };
    (pointsService.createCategory as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockNewCategory);

    render(
      <AwardPointsModal
        isOpen={true}
        onClose={vi.fn()}
        classId="class-1"
        onSuccess={vi.fn()}
        onCategoryAdded={handleCategoryAdded}
        students={mockStudents}
        groups={mockGroups}
        categories={mockCategories}
      />
    );

    // Bấm nút "➕ Bổ sung tiêu chí"
    const addCatBtn = screen.getByRole('button', { name: /➕ Bổ sung tiêu chí/i });
    fireEvent.click(addCatBtn);

    // Form bổ sung tiêu chí xuất hiện
    expect(screen.getByText(/Bổ sung tiêu chí Điểm Cộng mới/i)).toBeInTheDocument();

    // Nhập tên tiêu chí mới
    const titleInput = screen.getByPlaceholderText(/VD: Đạt giải Nhất thể thao/i);
    fireEvent.change(titleInput, { target: { value: 'Đạt giải Nhất thi Olympic Tiếng Anh' } });

    // Bấm lưu tiêu chí mới
    const saveCatBtn = screen.getByRole('button', { name: /Lưu tiêu chí mới/i });
    await act(async () => {
      fireEvent.click(saveCatBtn);
    });

    expect(pointsService.createCategory).toHaveBeenCalledWith(
      expect.objectContaining({
        classId: 'class-1',
        type: 'add',
        title: 'Đạt giải Nhất thi Olympic Tiếng Anh',
      })
    );
    expect(handleCategoryAdded).toHaveBeenCalledWith(mockNewCategory);

    // Tiêu chí mới xuất hiện trên giao diện và được tự động chọn (+10đ, ⭐+10)
    expect(screen.getByText('Đạt giải Nhất thi Olympic Tiếng Anh')).toBeInTheDocument();
    expect(screen.getByText(/Đã bổ sung tiêu chí "Đạt giải Nhất thi Olympic Tiếng Anh"/i)).toBeInTheDocument();
  });

  it('cho phép xóa tiêu chí khỏi danh mục khi có xác nhận của giáo viên', async () => {
    const confirmSpy = vi.spyOn(feedbackService, 'confirmDialog').mockResolvedValue(true);
    (pointsService.deleteCategory as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(true);

    render(
      <AwardPointsModal
        isOpen={true}
        onClose={vi.fn()}
        classId="class-1"
        onSuccess={vi.fn()}
        students={mockStudents}
        groups={mockGroups}
        categories={mockCategories}
      />
    );

    expect(screen.getByText('Đi học đầy đủ cả tuần')).toBeInTheDocument();

    // Tìm nút xóa của tiêu chí "Đi học đầy đủ cả tuần" (cat-add-2)
    const deleteBtn = screen.getByTestId('delete-cat-cat-add-2');
    await act(async () => {
      fireEvent.click(deleteBtn);
    });

    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(pointsService.deleteCategory).toHaveBeenCalledWith('cat-add-2');
    expect(screen.queryByText('Đi học đầy đủ cả tuần')).not.toBeInTheDocument();
    confirmSpy.mockRestore();
  });

  it('cho phép chọn Nhiều học sinh (Batch Multi-Select) và ghi nhận điểm hàng loạt qua pointsService', async () => {
    (pointsService.createTransaction as unknown as ReturnType<typeof vi.fn>).mockResolvedValue([{ id: 'tx-1' }, { id: 'tx-2' }]);
    const mockMultiStudents: Student[] = [
      {
        id: 'std-1',
        classId: 'class-1',
        fullName: 'Đỗ Bảo An',
        gender: 'Nam',
        code: '6A601',
        groupName: 'Tổ 1',
        groupColorClass: 'text-blue-500',
        classRole: 'Thành viên',
        points: 10,
        stars: 5,
        createdAt: '2026-09-01',
      },
      {
        id: 'std-2',
        classId: 'class-1',
        fullName: 'Nguyễn Cát Tiên',
        gender: 'Nữ',
        code: '6A602',
        groupName: 'Tổ 1',
        groupColorClass: 'text-blue-500',
        classRole: 'Lớp phó',
        points: 15,
        stars: 8,
        createdAt: '2026-09-01',
      },
      {
        id: 'std-3',
        classId: 'class-1',
        fullName: 'Trần Minh Quân',
        gender: 'Nam',
        code: '6A603',
        groupName: 'Tổ 2',
        groupColorClass: 'text-emerald-500',
        classRole: 'Thành viên',
        points: 8,
        stars: 2,
        createdAt: '2026-09-01',
      },
    ];

    render(
      <AwardPointsModal
        isOpen={true}
        onClose={vi.fn()}
        classId="class-1"
        onSuccess={vi.fn()}
        students={mockMultiStudents}
        groups={mockGroups}
        categories={mockCategories}
      />
    );

    // Kiểm tra giao diện tìm kiếm và danh sách học sinh xuất hiện trực tiếp
    expect(screen.getByPlaceholderText(/Tìm nhanh học sinh theo tên/i)).toBeInTheDocument();
    expect(screen.getAllByText('Đỗ Bảo An').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Nguyễn Cát Tiên')).toBeInTheDocument();
    expect(screen.getByText('Trần Minh Quân')).toBeInTheDocument();

    // Đỗ Bảo An đã được chọn mặc định, ta tick thêm Nguyễn Cát Tiên
    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[1]); // Nguyễn Cát Tiên

    // Thẻ chip hiển thị và số lượng đã chọn
    expect(screen.getByTestId('selected-students-count')).toHaveTextContent('Đã chọn: 2 / 3 em');

    // Khung xem trước trực tiếp hiển thị tên nhóm 2 học sinh
    expect(screen.getByText(/Nhóm 2 học sinh: Đỗ Bảo An, Nguyễn Cát Tiên/i)).toBeInTheDocument();

    // Chọn tiêu chí "Phát biểu xây dựng bài tích cực" (+3đ, +3⭐)
    const criteriaCard = screen.getByText('Phát biểu xây dựng bài tích cực');
    fireEvent.click(criteriaCard);

    // Bấm nút ghi nhận vào sổ cái
    const submitBtn = screen.getByRole('button', { name: /GHI NHẬN VÀO SỔ CÁI/i });
    await act(async () => {
      fireEvent.click(submitBtn);
    });

    // Xác minh pointsService.createTransaction được gọi với studentIds: ['std-1', 'std-2']
    expect(pointsService.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        classId: 'class-1',
        targetType: 'students',
        studentIds: ['std-1', 'std-2'],
        points: 3,
        stars: 3,
        reason: 'Phát biểu xây dựng bài tích cực',
      })
    );
  });

  it('báo lỗi yêu cầu chọn ít nhất 1 học sinh khi chưa chọn em nào', async () => {
    render(
      <AwardPointsModal
        isOpen={true}
        onClose={vi.fn()}
        classId="class-1"
        onSuccess={vi.fn()}
        students={mockStudents}
        groups={mockGroups}
        categories={mockCategories}
      />
    );

    // Bỏ chọn tất cả học sinh
    const clearBtn = screen.getByText(/✕ Bỏ chọn tất cả/i);
    fireEvent.click(clearBtn);

    // Chọn tiêu chí
    const criteriaCard = screen.getByText('Phát biểu xây dựng bài tích cực');
    fireEvent.click(criteriaCard);

    // Chưa tick chọn học sinh nào mà bấm Ghi nhận
    const submitBtn = screen.getByRole('button', { name: /GHI NHẬN VÀO SỔ CÁI/i });
    await act(async () => {
      fireEvent.click(submitBtn);
    });

    // Hiển thị thông báo lỗi
    expect(screen.getByText(/Vui lòng chọn ít nhất 1 học sinh trong danh sách/i)).toBeInTheDocument();
    expect(pointsService.createTransaction).not.toHaveBeenCalled();
  });

  it('cho phép giáo viên bấm chỉnh sửa tiêu chí để điều chỉnh điểm cộng, điểm trừ và số sao', async () => {
    const mockUpdatedCategory: PointCategory = {
      id: 'cat-add-1',
      type: 'add',
      categoryGroup: 'Học tập',
      title: 'Phát biểu xây dựng bài tích cực',
      defaultPoints: 10,
      defaultStars: 10,
    };
    (pointsService.updateCategory as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(mockUpdatedCategory);
    const onCategoryUpdatedMock = vi.fn();

    render(
      <AwardPointsModal
        isOpen={true}
        onClose={vi.fn()}
        classId="class-1"
        onSuccess={vi.fn()}
        students={mockStudents}
        groups={mockGroups}
        categories={mockCategories}
        onCategoryUpdated={onCategoryUpdatedMock}
      />
    );

    // Tìm nút chỉnh sửa tiêu chí cat-add-1
    const editBtn = screen.getByTestId('edit-cat-cat-add-1');
    expect(editBtn).toBeInTheDocument();

    // Bấm nút chỉnh sửa để mở modal
    fireEvent.click(editBtn);

    // Modal chỉnh sửa tiêu chí xuất hiện
    expect(screen.getByText(/Điều Chỉnh Tiêu Chí Khen Thưởng/i)).toBeInTheDocument();

    // Bấm mốc điểm nhanh +10đ
    const quickPoint10 = screen.getByRole('button', { name: '+10đ' });
    fireEvent.click(quickPoint10);

    // Bấm mốc sao nhanh ⭐ 10
    const quickStar10 = screen.getByRole('button', { name: '⭐ 10' });
    fireEvent.click(quickStar10);

    // Bấm nút "💾 Lưu thay đổi"
    const saveBtn = screen.getByRole('button', { name: /💾 Lưu thay đổi/i });
    await act(async () => {
      fireEvent.click(saveBtn);
    });

    // Xác minh pointsService.updateCategory được gọi đúng thông số
    expect(pointsService.updateCategory).toHaveBeenCalledWith(
      'cat-add-1',
      expect.objectContaining({
        title: 'Phát biểu xây dựng bài tích cực',
        defaultPoints: 10,
        defaultStars: 10,
      })
    );

    // Callback onCategoryUpdatedMock được gọi
    expect(onCategoryUpdatedMock).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'cat-add-1',
        defaultPoints: 10,
        defaultStars: 10,
      })
    );
  });

  it('hiển thị khung chọn thời gian chấm điểm với Tuần học và các nút Thứ 2 đến Thứ 6', () => {
    render(
      <AwardPointsModal
        isOpen={true}
        onClose={vi.fn()}
        classId="class-1"
        onSuccess={vi.fn()}
        students={mockStudents}
        groups={mockGroups}
        categories={mockCategories}
      />
    );

    expect(screen.getByText(/Thời Gian Chấm Điểm \(Tuần & Thứ\)/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Thứ 2/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Thứ 3/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Thứ 4/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Thứ 5/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Thứ 6/i })).toBeInTheDocument();
  });

  it('cho phép bấm chọn đổi Thứ để chấm bù và truyền occurredAt vào createTransaction', async () => {
    (pointsService.createTransaction as unknown as ReturnType<typeof vi.fn>).mockResolvedValue([
      { id: 'tx-1', points: 3 },
    ]);

    render(
      <AwardPointsModal
        isOpen={true}
        onClose={vi.fn()}
        classId="class-1"
        onSuccess={vi.fn()}
        students={mockStudents}
        groups={mockGroups}
        categories={mockCategories}
      />
    );

    // Bấm chọn tiêu chí
    const catItem = screen.getByText(/Phát biểu xây dựng bài tích cực/i);
    fireEvent.click(catItem);

    // Bấm đổi sang Thứ 2 để chấm bù
    const thu2Btn = screen.getByRole('button', { name: /Thứ 2/i });
    fireEvent.click(thu2Btn);

    // Bấm nút GHI NHẬN VÀO SỔ CÁI
    const submitBtn = screen.getByRole('button', { name: /GHI NHẬN VÀO SỔ CÁI/i });
    await act(async () => {
      fireEvent.click(submitBtn);
    });

    expect(pointsService.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        classId: 'class-1',
        points: 3,
        occurredAt: expect.any(String),
      })
    );
  });

  it('hỗ trợ chuyển đổi giữa chế độ 1 cột và 2 cột chia đôi màn hình', () => {
    render(
      <AwardPointsModal
        isOpen={true}
        onClose={vi.fn()}
        classId="class-1"
        onSuccess={vi.fn()}
        students={mockStudents}
        groups={mockGroups}
        categories={mockCategories}
      />
    );

    const toggle1Col = screen.getByTestId('toggle-view-1col');
    const toggle2Col = screen.getByTestId('toggle-view-2col');

    expect(toggle1Col).toBeInTheDocument();
    expect(toggle2Col).toBeInTheDocument();

    // Bấm chuyển sang 1 cột
    fireEvent.click(toggle1Col);
    expect(screen.getByText(/Hiển thị cuộn dọc 1 cột truyền thống/i)).toBeInTheDocument();

    // Bấm chuyển lại sang 2 cột chia đôi
    fireEvent.click(toggle2Col);
    expect(screen.getByText(/Nửa trái: Chọn học sinh theo Tổ • Nửa phải: Lưới 39 tiêu chí 5 nhóm/i)).toBeInTheDocument();
  });
});

