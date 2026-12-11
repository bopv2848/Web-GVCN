import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AwardCriteriaGrid } from './AwardCriteriaGrid';
import type { PointCategory } from '../../../types/points';

describe('AwardCriteriaGrid Component', () => {
  const mockCategories: PointCategory[] = [
    {
      id: 'cat-1',
      type: 'add',
      categoryGroup: 'Học tập',
      title: 'Hăng hái phát biểu bài',
      defaultPoints: 3,
      defaultStars: 1,
    },
    {
      id: 'cat-2',
      type: 'add',
      categoryGroup: 'Nề nếp',
      title: 'Đúng giờ cả tuần',
      defaultPoints: 5,
      defaultStars: 1,
    },
    {
      id: 'cat-3',
      type: 'add',
      categoryGroup: 'Vệ sinh',
      title: 'Trực nhật sạch sẽ',
      defaultPoints: 10,
      defaultStars: 2,
    },
    {
      id: 'cat-4',
      type: 'add',
      categoryGroup: 'Phong trào',
      title: 'Tham gia văn nghệ',
      defaultPoints: 10,
      defaultStars: 3,
    },
    {
      id: 'cat-5',
      type: 'add',
      categoryGroup: 'Điểm thưởng',
      title: 'Nhặt được của rơi',
      defaultPoints: 15,
      defaultStars: 5,
    },
  ];

  const defaultProps = {
    classId: 'class-test',
    pointType: 'add' as const,
    onSwitchPointType: vi.fn(),
    activeCategories: mockCategories,
    selectedAddCategoryIds: [],
    selectedSubCategoryIds: [],
    isCustomAdd: false,
    isCustomSub: false,
    onToggleCategory: vi.fn(),
    onSelectCustomCategory: vi.fn(),
    onClearCategories: vi.fn(),
    onEditCategory: vi.fn(),
    onDeleteCategory: vi.fn(),
    onCategoryCreated: vi.fn(),
    categorySuccessMessage: '',
  };

  it('hiển thị đầy đủ thanh lọc 5 nhóm nội dung: Học tập, Nề nếp, Vệ sinh, Phong trào, Điểm thưởng', () => {
    render(<AwardCriteriaGrid {...defaultProps} />);

    expect(screen.getByTestId('filter-group-all')).toBeInTheDocument();
    expect(screen.getByTestId('filter-group-Học tập')).toBeInTheDocument();
    expect(screen.getByTestId('filter-group-Nề nếp')).toBeInTheDocument();
    expect(screen.getByTestId('filter-group-Vệ sinh')).toBeInTheDocument();
    expect(screen.getByTestId('filter-group-Phong trào')).toBeInTheDocument();
    expect(screen.getByTestId('filter-group-Điểm thưởng')).toBeInTheDocument();
  });

  it('hiển thị đúng các tiêu chí của cả 5 nhóm khi ở chế độ Tất cả', () => {
    render(<AwardCriteriaGrid {...defaultProps} />);

    expect(screen.getByText('Hăng hái phát biểu bài')).toBeInTheDocument();
    expect(screen.getByText('Đúng giờ cả tuần')).toBeInTheDocument();
    expect(screen.getByText('Trực nhật sạch sẽ')).toBeInTheDocument();
    expect(screen.getByText('Tham gia văn nghệ')).toBeInTheDocument();
    expect(screen.getByText('Nhặt được của rơi')).toBeInTheDocument();
  });

  it('khi bấm chọn lọc nhóm Vệ sinh, chỉ hiển thị tiêu chí của nhóm Vệ sinh', () => {
    render(<AwardCriteriaGrid {...defaultProps} />);

    // Bấm vào nút lọc Vệ sinh qua testid
    const hygieneBtn = screen.getByTestId('filter-group-Vệ sinh');
    fireEvent.click(hygieneBtn);

    // Tiêu chí Vệ sinh phải hiển thị
    expect(screen.getByText('Trực nhật sạch sẽ')).toBeInTheDocument();

    // Tiêu chí Học tập và Phong trào không hiển thị
    expect(screen.queryByText('Hăng hái phát biểu bài')).not.toBeInTheDocument();
    expect(screen.queryByText('Tham gia văn nghệ')).not.toBeInTheDocument();
  });

  it('gọi onToggleCategory khi người dùng bấm vào một thẻ tiêu chí', () => {
    render(<AwardCriteriaGrid {...defaultProps} />);

    const cardBtn = screen.getByText('Hăng hái phát biểu bài');
    fireEvent.click(cardBtn);

    expect(defaultProps.onToggleCategory).toHaveBeenCalledWith(mockCategories[0]);
  });

  it('hiển thị tối đa 2 cột ở chế độ chia đôi và 3 cột ở chế độ 1 cột để tránh cắt chữ tiêu chí', () => {
    const { rerender } = render(<AwardCriteriaGrid {...defaultProps} isTwoColumnMode={true} />);

    const splitGrid = screen.getByTestId('criteria-grid-Học tập');
    expect(splitGrid.className).toContain('sm:grid-cols-2');
    expect(splitGrid.className).not.toContain('xl:grid-cols-4');
    expect(splitGrid.className).not.toContain('lg:grid-cols-3');

    rerender(<AwardCriteriaGrid {...defaultProps} isTwoColumnMode={false} />);
    const singleGrid = screen.getByTestId('criteria-grid-Học tập');
    expect(singleGrid.className).toContain('lg:grid-cols-3');
    expect(singleGrid.className).not.toContain('xl:grid-cols-4');
  });
});
