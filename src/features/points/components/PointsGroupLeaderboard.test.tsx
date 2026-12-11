import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { PointsGroupLeaderboard } from './PointsGroupLeaderboard';
import type { GroupPointsSummary } from '../services/pointsService';

describe('PointsGroupLeaderboard', () => {
  const mockSummaries: GroupPointsSummary[] = [
    { id: 'g-2', name: 'Tổ 2', totalPoints: 213, totalStars: 45, rank: 1, colorClass: 'text-emerald-600' },
    { id: 'g-1', name: 'Tổ 1', totalPoints: 185, totalStars: 38, rank: 2, colorClass: 'text-rose-600' },
    { id: 'g-3', name: 'Tổ 3', totalPoints: -5, totalStars: 12, rank: 3, colorClass: 'text-amber-600' },
    { id: 'g-4', name: 'Tổ 4', totalPoints: 0, totalStars: 8, rank: 4, colorClass: 'text-sky-600' },
  ];

  it('hiển thị đúng thứ hạng, điểm dương/âm và sao của 4 Tổ theo tuần học', () => {
    render(
      <PointsGroupLeaderboard
        groupSummaries={mockSummaries}
        leaderboardPeriod="week"
        activeWeekNumber={14}
        onChangePeriod={vi.fn()}
      />
    );

    expect(screen.getByText(/Bảng Xếp Hạng Thi Đua 4 Tổ/i)).toBeInTheDocument();
    expect(screen.getByText('Điểm tích lũy trong Tuần 14')).toBeInTheDocument();
    expect(screen.getByText('+213')).toBeInTheDocument();
    expect(screen.getByText('-5')).toBeInTheDocument();
    expect(screen.getByText('⭐ 45 sao')).toBeInTheDocument();
    expect(screen.getByText('Tổ 2')).toBeInTheDocument();
  });

  it('gọi onChangePeriod khi chuyển đổi giữa Tuần này và Cả học kỳ', () => {
    const handleChangePeriod = vi.fn();

    render(
      <PointsGroupLeaderboard
        groupSummaries={mockSummaries}
        leaderboardPeriod="all"
        activeWeekNumber={14}
        onChangePeriod={handleChangePeriod}
      />
    );

    expect(screen.getByText('Điểm tổng tích lũy toàn bộ học kỳ')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Xem điểm Tuần 14/i }));
    expect(handleChangePeriod).toHaveBeenCalledWith('week');

    fireEvent.click(screen.getByRole('button', { name: /Xem điểm Cả học kỳ/i }));
    expect(handleChangePeriod).toHaveBeenCalledWith('all');
  });
});
