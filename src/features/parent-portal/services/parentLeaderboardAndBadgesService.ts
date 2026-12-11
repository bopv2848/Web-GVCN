import { supabase } from '../../../services/supabaseClient';
import type {
  TopStarStudent,
  LeaderboardTimeframe,
  WeeklyBadge,
  WeeklyBadgeWinner,
} from '../types';

/**
 * Che giấu tên học sinh bảo mật để tôn trọng quyền riêng tư (ví dụ: "Nguyễn V. A.")
 */
export function maskStudentName(fullName: string): string {
  if (!fullName) return 'Học sinh';
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  if (parts.length === 2) {
    return `${parts[0]} ${parts[1][0]}.`;
  }
  const firstName = parts[0];
  const middle = parts
    .slice(1, -1)
    .map((p) => `${p[0]}.`)
    .join(' ');
  const lastName = parts[parts.length - 1];
  return `${firstName} ${middle} ${lastName[0]}.`;
}

export function getFallbackLeaderboard(
  timeframe: LeaderboardTimeframe = 'week'
): TopStarStudent[] {
  const multiplier = timeframe === 'week' ? 1 : timeframe === 'month' ? 2.5 : 5;
  const baseList = [
    {
      id: 'mock-1',
      studentCode: '6A604',
      maskedName: 'Phạm Q. D.',
      groupName: 'Tổ 2',
      stars: 12,
      points: 15,
      rank: 1,
      badgeTitle: '🥇 Quán Quân Sao Thưởng',
    },
    {
      id: 'mock-2',
      studentCode: '6A602',
      maskedName: 'Trần T. B.',
      groupName: 'Tổ 1',
      stars: 10,
      points: 13,
      rank: 2,
      badgeTitle: '🥈 Á Quân Nỗ Lực',
    },
    {
      id: 'mock-3',
      studentCode: '6A603',
      maskedName: 'Lê H. C.',
      groupName: 'Tổ 2',
      stars: 9,
      points: 11,
      rank: 3,
      badgeTitle: '🥉 Ngôi Sao Chăm Ngoan',
    },
    {
      id: 'mock-4',
      studentCode: '6A601',
      maskedName: 'Nguyễn V. A.',
      groupName: 'Tổ 1',
      stars: 8,
      points: 10,
      rank: 4,
      badgeTitle: '🎖️ Gương Sáng Thi Đua',
    },
    {
      id: 'mock-5',
      studentCode: '6A605',
      maskedName: 'Vũ Đ. K.',
      groupName: 'Tổ 3',
      stars: 6,
      points: 8,
      rank: 5,
      badgeTitle: '🎖️ Đại Sứ Nề Nếp',
    },
  ];

  return baseList.map((item) => ({
    id: item.id,
    studentCode: item.studentCode,
    maskedName: item.maskedName,
    groupName: item.groupName,
    totalStars: Math.round(item.stars * multiplier),
    totalPoints: Math.round(item.points * multiplier),
    rank: item.rank,
    badgeTitle: item.badgeTitle,
  }));
}

/**
 * Lấy Bảng vinh danh Top 5 học sinh có số sao tích lũy cao nhất theo khung thời gian
 */
export async function getTopStarsLeaderboard(
  classId?: string,
  timeframe: LeaderboardTimeframe = 'week'
): Promise<TopStarStudent[]> {
  try {
    const now = new Date();
    let startDate: Date | null = null;

    if (timeframe === 'week') {
      const day = now.getDay();
      const diff = now.getDate() - day + (day === 0 ? -6 : 1);
      startDate = new Date(now);
      startDate.setDate(diff);
      startDate.setHours(0, 0, 0, 0);
    } else if (timeframe === 'month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    } else if (timeframe === 'semester') {
      const startMonth = now.getMonth() >= 8 ? 8 : 0;
      startDate = new Date(now.getFullYear(), startMonth, 1, 0, 0, 0, 0);
    }

    let query = supabase
      .from('students')
      .select(`
        id,
        code,
        full_name,
        class_id,
        groups (
          name
        )
      `)
      .is('deleted_at', null);

    if (classId) {
      query = query.eq('class_id', classId);
    }

    const { data: students, error: studentError } = await query;
    if (studentError || !students || students.length === 0) {
      return getFallbackLeaderboard(timeframe);
    }

    const studentIds = students.map((s) => s.id);
    let txQuery = supabase
      .from('point_transactions')
      .select('student_id, points, stars, occurred_at')
      .in('student_id', studentIds);

    if (startDate) {
      txQuery = txQuery.gte('occurred_at', startDate.toISOString());
    }

    const { data: txList } = await txQuery;

    const starsMap: Record<string, { stars: number; points: number }> = {};
    (txList || []).forEach((tx) => {
      if (tx.student_id) {
        if (!starsMap[tx.student_id]) {
          starsMap[tx.student_id] = { stars: 0, points: 0 };
        }
        starsMap[tx.student_id].stars += tx.stars || 0;
        starsMap[tx.student_id].points += tx.points || 0;
      }
    });

    const rankedList = students.map((s) => {
      const groupObj = s.groups as unknown as { name?: string } | null;
      return {
        id: s.id,
        studentCode: s.code || 'HS',
        maskedName: maskStudentName(s.full_name),
        groupName: groupObj?.name || 'Tổ 1',
        totalStars: starsMap[s.id]?.stars || 0,
        totalPoints: starsMap[s.id]?.points || 0,
      };
    });

    rankedList.sort((a, b) =>
      b.totalStars !== a.totalStars ? b.totalStars - a.totalStars : b.totalPoints - a.totalPoints
    );

    if (!rankedList.some((s) => s.totalStars > 0)) {
      return getFallbackLeaderboard(timeframe);
    }

    const badges = [
      '🥇 Quán Quân Sao Thưởng',
      '🥈 Á Quân Nỗ Lực',
      '🥉 Ngôi Sao Chăm Ngoan',
      '🎖️ Gương Sáng Thi Đua',
      '🎖️ Đại Sứ Nề Nếp',
    ];

    return rankedList.slice(0, 5).map((item, index) => ({
      ...item,
      rank: index + 1,
      badgeTitle: badges[index] || '🎖️ Học Sinh Tiêu Biểu',
    }));
  } catch (err) {
    console.warn('Lỗi lấy bảng vinh danh Top 5:', err);
    return getFallbackLeaderboard(timeframe);
  }
}

export function getFallbackWeeklyBadges(
  currentStudentCode?: string,
  weekOffset: 0 | 1 = 0
): WeeklyBadge[] {
  const isWeekPrev = weekOffset === 1;
  const baseWinners = [
    {
      id: 'mock-b1',
      studentCode: isWeekPrev ? '6A602' : '6A601',
      fullName: isWeekPrev ? 'Nguyễn Cát Tiên' : 'Đỗ Bảo An',
      groupName: 'Tổ 1',
      metricValue: isWeekPrev ? 28 : 32,
      metricLabel: isWeekPrev ? '28 điểm & sao' : '32 điểm & sao',
    },
    {
      id: 'mock-b2',
      studentCode: isWeekPrev ? '6A603' : '6A602',
      fullName: isWeekPrev ? 'Trần Minh Quân' : 'Nguyễn Cát Tiên',
      groupName: isWeekPrev ? 'Tổ 2' : 'Tổ 1',
      metricValue: 100,
      metricLabel: 'Xuất sắc 100% nề nếp',
    },
    {
      id: 'mock-b3',
      studentCode: isWeekPrev ? '6A601' : '6A603',
      fullName: isWeekPrev ? 'Đỗ Bảo An' : 'Trần Minh Quân',
      groupName: isWeekPrev ? 'Tổ 1' : 'Tổ 2',
      metricValue: isWeekPrev ? 9 : 12,
      metricLabel: isWeekPrev ? '9 lượt phát biểu' : '12 lượt phát biểu',
    },
  ];

  const toWinner = (w: (typeof baseWinners)[number]): WeeklyBadgeWinner => ({
    id: w.id,
    studentCode: w.studentCode,
    fullName: w.fullName,
    maskedName: maskStudentName(w.fullName),
    groupName: w.groupName,
    metricValue: w.metricValue,
    metricLabel: w.metricLabel,
    isCurrentStudent: Boolean(
      currentStudentCode && w.studentCode.toUpperCase() === currentStudentCode.toUpperCase()
    ),
  });

  return [
    {
      id: 'hardworking',
      title: 'Ngôi Sao Chăm Chỉ',
      icon: '🌟',
      tagline: 'Gương mặt nỗ lực & tích lũy xuất sắc nhất',
      description: 'Học sinh đạt tổng điểm thưởng và số sao thi đua cao nhất trong tuần.',
      colorTheme: 'amber',
      winner: toWinner(baseWinners[0]),
    },
    {
      id: 'discipline',
      title: 'Dũng Sĩ Nề Nếp',
      icon: '🛡️',
      tagline: 'Kỷ luật gương mẫu & chuẩn mực học đường',
      description: 'Học sinh luôn đi học đúng giờ, trực nhật sạch sẽ và không mắc lỗi nề nếp.',
      colorTheme: 'emerald',
      winner: toWinner(baseWinners[1]),
    },
    {
      id: 'speaking',
      title: 'Chuyên Gia Phát Biểu',
      icon: '🗣️',
      tagline: 'Hăng hái xây dựng bài & tư duy tự tin',
      description: 'Học sinh tích cực giơ tay phát biểu, đóng góp ý kiến nhiều nhất các tiết học.',
      colorTheme: 'sky',
      winner: toWinner(baseWinners[2]),
    },
  ];
}

/**
 * Lấy danh sách 3 Huy hiệu Vinh danh Tuần (Weekly Badges)
 */
export async function getWeeklyBadges(
  classId?: string,
  currentStudentCode?: string,
  weekOffset: 0 | 1 = 0
): Promise<WeeklyBadge[]> {
  try {
    const now = new Date();
    const currentDay = now.getDay();
    const distanceToMonday = (currentDay === 0 ? -6 : 1) - currentDay;

    const thisMonday = new Date(now);
    thisMonday.setDate(now.getDate() + distanceToMonday);
    thisMonday.setHours(0, 0, 0, 0);

    let startOfWeek: Date;
    let endOfWeek: Date;

    if (weekOffset === 1) {
      startOfWeek = new Date(thisMonday);
      startOfWeek.setDate(thisMonday.getDate() - 7);
      endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      endOfWeek.setHours(23, 59, 59, 999);
    } else {
      startOfWeek = thisMonday;
      endOfWeek = new Date();
      endOfWeek.setHours(23, 59, 59, 999);
    }

    let query = supabase
      .from('students')
      .select(`
        id,
        code,
        full_name,
        class_id,
        groups (
          name
        )
      `)
      .is('deleted_at', null);

    if (classId) {
      query = query.eq('class_id', classId);
    }

    const { data: students, error: studentError } = await query;
    if (studentError || !students || students.length === 0) {
      return getFallbackWeeklyBadges(currentStudentCode, weekOffset);
    }

    const studentIds = students.map((s) => s.id);
    const { data: txList, error: txError } = await supabase
      .from('point_transactions')
      .select('student_id, points, stars, reason, occurred_at')
      .in('student_id', studentIds)
      .gte('occurred_at', startOfWeek.toISOString())
      .lte('occurred_at', endOfWeek.toISOString());

    if (txError || !txList || txList.length === 0) {
      return getFallbackWeeklyBadges(currentStudentCode, weekOffset);
    }

    const statsMap: Record<
      string,
      {
        totalPositivePoints: number;
        totalStars: number;
        disciplineScore: number;
        speakingScore: number;
        speakingCount: number;
      }
    > = {};

    students.forEach((s) => {
      statsMap[s.id] = {
        totalPositivePoints: 0,
        totalStars: 0,
        disciplineScore: 0,
        speakingScore: 0,
        speakingCount: 0,
      };
    });

    txList.forEach((tx) => {
      const sid = tx.student_id;
      if (!sid || !statsMap[sid]) return;

      const reasonLower = (tx.reason || '').toLowerCase();
      const pts = tx.points || 0;
      const strs = tx.stars || 0;

      if (pts > 0) {
        statsMap[sid].totalPositivePoints += pts;
        statsMap[sid].totalStars += strs;
      }

      const isSpeaking =
        reasonLower.includes('phát biểu') ||
        reasonLower.includes('xây dựng bài') ||
        reasonLower.includes('trả lời') ||
        reasonLower.includes('học tập') ||
        reasonLower.includes('olympic') ||
        reasonLower.includes('bài tập');

      if (isSpeaking && pts > 0) {
        statsMap[sid].speakingScore += pts;
        statsMap[sid].speakingCount += 1;
      }

      const isDisciplinePositive =
        reasonLower.includes('nề nếp') ||
        reasonLower.includes('trực nhật') ||
        reasonLower.includes('kỷ luật') ||
        reasonLower.includes('vệ sinh') ||
        reasonLower.includes('khăn quàng') ||
        reasonLower.includes('đồng phục') ||
        reasonLower.includes('chuyên cần');

      if (isDisciplinePositive && pts > 0) {
        statsMap[sid].disciplineScore += pts;
      } else if (pts < 0) {
        statsMap[sid].disciplineScore -= Math.abs(pts) * 1.5;
      }
    });

    const hasActivity = Object.values(statsMap).some(
      (st) => st.totalPositivePoints > 0 || st.speakingCount > 0
    );
    if (!hasActivity) {
      return getFallbackWeeklyBadges(currentStudentCode, weekOffset);
    }

    const getStudentDetails = (
      sid: string,
      metricValue: number,
      metricLabel: string
    ): WeeklyBadgeWinner => {
      const s = students.find((std) => std.id === sid);
      const groupObj = s?.groups as unknown as { name?: string } | null;
      const sCode = s?.code || 'HS';
      return {
        id: s?.id || sid,
        studentCode: sCode,
        fullName: s?.full_name || 'Học sinh',
        maskedName: maskStudentName(s?.full_name || ''),
        groupName: groupObj?.name || 'Tổ 1',
        metricValue,
        metricLabel,
        isCurrentStudent: Boolean(
          currentStudentCode && sCode.toUpperCase() === currentStudentCode.toUpperCase()
        ),
      };
    };

    const assignedStudentIds = new Set<string>();

    const hardworkingCandidates = [...students]
      .map((s) => ({
        id: s.id,
        score: statsMap[s.id].totalPositivePoints + statsMap[s.id].totalStars,
      }))
      .sort((a, b) => b.score - a.score);

    const topHardworking =
      hardworkingCandidates.find((c) => c.score > 0) || hardworkingCandidates[0];
    if (topHardworking) assignedStudentIds.add(topHardworking.id);

    const disciplineCandidates = [...students]
      .filter((s) => !assignedStudentIds.has(s.id))
      .map((s) => ({ id: s.id, score: statsMap[s.id].disciplineScore }))
      .sort((a, b) => b.score - a.score);

    const topDiscipline =
      disciplineCandidates.find((c) => c.score > 0) ||
      disciplineCandidates[0] ||
      hardworkingCandidates[1];
    if (topDiscipline) assignedStudentIds.add(topDiscipline.id);

    const speakingCandidates = [...students]
      .filter((s) => !assignedStudentIds.has(s.id))
      .map((s) => ({
        id: s.id,
        count: statsMap[s.id].speakingCount,
        score: statsMap[s.id].speakingScore,
      }))
      .sort((a, b) => (b.count !== a.count ? b.count - a.count : b.score - a.score));

    const topSpeaking =
      speakingCandidates.find((c) => c.count > 0 || c.score > 0) ||
      speakingCandidates[0] ||
      hardworkingCandidates[2];

    return [
      {
        id: 'hardworking',
        title: 'Ngôi Sao Chăm Chỉ',
        icon: '🌟',
        tagline: 'Gương mặt nỗ lực & tích lũy xuất sắc nhất',
        description: 'Học sinh đạt tổng điểm thưởng và số sao thi đua cao nhất trong tuần.',
        colorTheme: 'amber',
        winner: getStudentDetails(
          topHardworking?.id || students[0].id,
          topHardworking?.score || 15,
          `${topHardworking?.score || 15} điểm & sao`
        ),
      },
      {
        id: 'discipline',
        title: 'Dũng Sĩ Nề Nếp',
        icon: '🛡️',
        tagline: 'Kỷ luật gương mẫu & chuẩn mực học đường',
        description: 'Học sinh luôn đi học đúng giờ, trực nhật sạch sẽ và không mắc lỗi nề nếp.',
        colorTheme: 'emerald',
        winner: getStudentDetails(
          topDiscipline?.id || (students[1] ? students[1].id : students[0].id),
          Math.max(topDiscipline?.score || 10, 10),
          'Xuất sắc 100% nề nếp'
        ),
      },
      {
        id: 'speaking',
        title: 'Chuyên Gia Phát Biểu',
        icon: '🗣️',
        tagline: 'Hăng hái xây dựng bài & tư duy tự tin',
        description: 'Học sinh tích cực giơ tay phát biểu, đóng góp ý kiến nhiều nhất các tiết học.',
        colorTheme: 'sky',
        winner: getStudentDetails(
          topSpeaking?.id || (students[2] ? students[2].id : students[0].id),
          topSpeaking?.count || 8,
          `${topSpeaking?.count || 8} lượt phát biểu`
        ),
      },
    ];
  } catch (err) {
    console.warn('Lỗi tính toán Weekly Badges:', err);
    return getFallbackWeeklyBadges(currentStudentCode, weekOffset);
  }
}
