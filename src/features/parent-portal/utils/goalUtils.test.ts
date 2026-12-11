import { describe, it, expect } from 'vitest';
import {
  evaluateGoalAccomplishment,
  evaluateAnnualHonors,
  isBreakthroughProgressAchieved,
  isMovementDedicationAchieved,
} from './goalUtils';

describe('goalUtils Unit Tests', () => {
  it('đánh giá hoàn thành mục tiêu khi đủ điểm thi đua và chuyên cần tốt', () => {
    const result = evaluateGoalAccomplishment(
      'Học sinh xuất sắc',
      25,
      12,
      95,
      'Nguyễn Văn An'
    );

    expect(result.isAccomplished).toBe(true);
    expect(result.badgeTheme).toBe('gold');
    expect(result.statusTitle).toBe('Đã hoàn thành mục tiêu năm học');
    expect(result.progressPercent).toBe(100);
    expect(result.criteriaMet.points).toBe(true);
    expect(result.criteriaMet.stars).toBe(true);
    expect(result.criteriaMet.attendance).toBe(true);
    expect(result.celebrationMessage).toContain('Chúc mừng em Nguyễn Văn An');
    expect(result.celebrationMessage).toContain('Học sinh xuất sắc');
  });

  it('đánh giá hoàn thành mục tiêu khi đủ sao tích lũy dù điểm thi đua dưới 20', () => {
    const result = evaluateGoalAccomplishment(
      'Đậu trường chuyên',
      15,
      14,
      92,
      'Lê Ngọc Anh'
    );

    expect(result.isAccomplished).toBe(true);
    expect(result.criteriaMet.stars).toBe(true);
    expect(result.criteriaMet.attendance).toBe(true);
    expect(result.progressPercent).toBe(100);
  });

  it('không công nhận hoàn thành khi chuyên cần dưới 90% dù điểm cao', () => {
    const result = evaluateGoalAccomplishment(
      'Học sinh giỏi',
      30,
      15,
      85,
      'Trần Minh Quân'
    );

    expect(result.isAccomplished).toBe(false);
    expect(result.badgeTheme).toBe('progress');
    expect(result.criteriaMet.attendance).toBe(false);
    expect(result.statusTitle).toContain('Đang phấn đấu');
  });

  it('xử lý trường hợp chưa có mục tiêu năm học', () => {
    const result = evaluateGoalAccomplishment('', 5, 2, 90, 'Hà Thảo An');
    expect(result.hasGoal).toBe(false);
    expect(result.isAccomplished).toBe(false);
    expect(result.statusTitle).toBe('Chưa thiết lập mục tiêu năm học');
    expect(result.celebrationMessage).toContain('đặt ra mục tiêu phấn đấu');
  });

  describe('Hệ sinh thái Đa Huy Hiệu Danh Dự Cuối Năm', () => {
    it('đánh giá đạt huy hiệu Dũng sĩ tiến bộ vượt bậc khi có ghi nhận khen ngợi tiến bộ trong lịch sử điểm', () => {
      const res = isBreakthroughProgressAchieved(15, 6, 92, [
        { reason: 'Có nỗ lực và tiến bộ vượt bậc trong giờ Toán', points: 3 },
      ]);
      expect(res.isAchieved).toBe(true);
      expect(res.reason).toContain('khen ngợi tiến bộ');
    });

    it('đánh giá đạt huy hiệu Dũng sĩ tiến bộ vượt bậc khi điểm số tích lũy cao và kiên trì', () => {
      const res = isBreakthroughProgressAchieved(24, 12, 95, []);
      expect(res.isAchieved).toBe(true);
    });

    it('đánh giá đạt huy hiệu Chiến binh cống hiến phong trào khi có năng khiếu và điểm thưởng phong trào', () => {
      const res = isMovementDedicationAchieved('Bóng đá, Cầu lông', 14, [
        { reason: 'Tích cực tham gia giải bóng đá Hội khỏe Phù Đổng', points: 5 },
      ]);
      expect(res.isAchieved).toBe(true);
      expect(res.reason).toContain('Bóng đá, Cầu lông');
    });

    it('đánh giá đạt huy hiệu Chiến binh cống hiến phong trào khi có năng khiếu và điểm tích lũy >= 18', () => {
      const res = isMovementDedicationAchieved('Vẽ tranh, MC', 20, []);
      expect(res.isAchieved).toBe(true);
    });

    it('tổng hợp đầy đủ cả 3 huy hiệu danh dự trong evaluateAnnualHonors', () => {
      const summary = evaluateAnnualHonors(
        {
          fullName: 'Lê Ngọc Anh',
          goals: 'Học sinh xuất sắc',
          talents: 'MC, Dẫn chương trình',
        },
        25,
        14,
        96,
        [
          { reason: 'Dẫn chương trình đại hội chi đội xuất sắc', points: 5 },
          { reason: 'Có tiến bộ vượt bậc môn Văn', points: 4 },
        ]
      );

      expect(summary.badges).toHaveLength(3);
      expect(summary.achievedCount).toBe(3);
      expect(summary.hasAnyAchieved).toBe(true);

      const ids = summary.achievedBadges.map((b) => b.id);
      expect(ids).toContain('goal_accomplished');
      expect(ids).toContain('breakthrough_progress');
      expect(ids).toContain('movement_dedication');
    });
  });
});
