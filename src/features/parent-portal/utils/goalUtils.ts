export interface GoalEvaluationResult {
  hasGoal: boolean;
  goalText: string;
  isAccomplished: boolean;
  progressPercent: number;
  statusTitle: string;
  celebrationMessage: string;
  badgeTheme: 'gold' | 'progress';
  criteriaMet: {
    points: boolean;
    stars: boolean;
    attendance: boolean;
  };
  statsSummary: {
    totalPoints: number;
    totalStars: number;
    attendanceRate: number;
  };
}

export type AnnualHonorBadgeId =
  | 'goal_accomplished'
  | 'breakthrough_progress'
  | 'movement_dedication';

export interface AnnualHonorBadge {
  id: AnnualHonorBadgeId;
  title: string;
  shortTitle: string;
  icon: string;
  colorTheme: 'amber' | 'emerald' | 'rose';
  tagline: string;
  description: string;
  celebrationMessage: string;
  isAchieved: boolean;
  progressPercent: number;
  criteriaLabel: string;
}

export interface AnnualHonorsSummary {
  badges: AnnualHonorBadge[];
  achievedBadges: AnnualHonorBadge[];
  achievedCount: number;
  hasAnyAchieved: boolean;
  goalResult: GoalEvaluationResult;
}

export interface StudentHonorInput {
  fullName: string;
  goals?: string;
  talents?: string;
  points?: number;
  stars?: number;
  boardingType?: string;
}

export interface PointTransactionLike {
  reason?: string;
  points?: number;
  occurredAt?: string;
  stars?: number;
}

/**
 * Đánh giá kết quả rèn luyện học sinh đối chiếu với mục tiêu năm học (Huy hiệu 1)
 */
export function evaluateGoalAccomplishment(
  goals?: string,
  totalPoints: number = 0,
  totalStars: number = 0,
  attendanceRate: number = 100,
  studentName: string = 'Học sinh'
): GoalEvaluationResult {
  const cleanGoal = (goals || '').trim();
  const hasGoal = cleanGoal.length > 0;

  // Tiêu chí thành phần
  const isPointsMet = totalPoints >= 20;
  const isStarsMet = totalStars >= 10;
  const isAttendanceMet = attendanceRate >= 90;

  // Tính điểm tiến độ (tối đa 100%)
  const pointsProgress = Math.min(100, Math.round((Math.max(0, totalPoints) / 20) * 100));
  const starsProgress = Math.min(100, Math.round((Math.max(0, totalStars) / 10) * 100));
  const attProgress = Math.min(100, Math.max(0, attendanceRate));

  const performanceProgress = Math.max(pointsProgress, starsProgress);
  const rawProgress = Math.round(performanceProgress * 0.6 + attProgress * 0.4);
  const progressPercent = Math.min(100, Math.max(0, rawProgress));

  const isAccomplished = (isPointsMet || isStarsMet) && isAttendanceMet;

  let statusTitle = 'Đang nỗ lực phấn đấu';
  let celebrationMessage = '';

  if (isAccomplished) {
    statusTitle = 'Đã hoàn thành mục tiêu năm học';
    celebrationMessage = `Chúc mừng em ${studentName} đã xuất sắc hoàn thành mục tiêu phấn đấu: "${cleanGoal || 'Học sinh rèn luyện tốt, toàn diện'}" nhờ tinh thần tự giác, nề nếp gương mẫu và thành tích thi đua nổi bật!`;
  } else if (!hasGoal) {
    statusTitle = 'Chưa thiết lập mục tiêu năm học';
    celebrationMessage = `Em ${studentName} hãy cùng Thầy GVCN và gia đình đặt ra mục tiêu phấn đấu trong năm học để cùng nhau bứt phá nhé!`;
  } else {
    statusTitle = `Đang phấn đấu (${progressPercent}%)`;
    celebrationMessage = `Em ${studentName} đang tiến gần tới mục tiêu: "${cleanGoal}". Hãy tiếp tục duy trì chuyên cần và tích cực phát biểu xây dựng bài để sớm nhận Huy hiệu vinh danh cuối năm!`;
  }

  return {
    hasGoal,
    goalText: cleanGoal,
    isAccomplished,
    progressPercent: isAccomplished ? 100 : progressPercent,
    statusTitle,
    celebrationMessage,
    badgeTheme: isAccomplished ? 'gold' : 'progress',
    criteriaMet: {
      points: isPointsMet,
      stars: isStarsMet,
      attendance: isAttendanceMet,
    },
    statsSummary: {
      totalPoints,
      totalStars,
      attendanceRate,
    },
  };
}

/**
 * Kiểm tra xem lịch sử điểm có chứa dấu ấn tiến bộ vượt bậc hay không (Huy hiệu 2)
 */
export function isBreakthroughProgressAchieved(
  points: number = 0,
  stars: number = 0,
  attendanceRate: number = 100,
  pointTransactions: PointTransactionLike[] = []
): { isAchieved: boolean; progressPercent: number; reason: string } {
  // 1. Kiểm tra từ khóa tiến bộ trong lý do cộng điểm
  const progressKeywords = [
    'tiến bộ',
    'nỗ lực',
    'cố gắng',
    'vươn lên',
    'chăm chỉ hơn',
    'bứt phá',
    'cải thiện',
    'tích cực hơn',
  ];

  const hasProgressTransaction = pointTransactions.some((tx) => {
    const r = (tx.reason || '').toLowerCase();
    return progressKeywords.some((kw) => r.includes(kw));
  });

  // 2. Kiểm tra đà tăng điểm (recent vs older)
  let hasRisingTrend = false;
  if (pointTransactions.length >= 4) {
    const half = Math.floor(pointTransactions.length / 2);
    const recent = pointTransactions.slice(0, half);
    const older = pointTransactions.slice(half);
    const recentSum = recent.reduce((sum, t) => sum + (t.points || 0), 0);
    const olderSum = older.reduce((sum, t) => sum + (t.points || 0), 0);
    if (recentSum - olderSum >= 5) {
      hasRisingTrend = true;
    }
  }

  // 3. Tiêu chí tổng hợp: Có ghi nhận tiến bộ HOẶC đà tăng điểm HOẶC điểm cao ổn định (stars >= 12 hoặc points >= 22)
  const isAchieved =
    (hasProgressTransaction || hasRisingTrend || stars >= 12 || points >= 22) &&
    attendanceRate >= 85;

  let progressPercent = 100;
  if (!isAchieved) {
    const target = 22;
    progressPercent = Math.min(95, Math.max(20, Math.round((points / target) * 100)));
  }

  const reason = hasProgressTransaction
    ? 'Có ghi nhận khen ngợi tiến bộ vượt bậc trong sổ theo dõi'
    : hasRisingTrend
      ? 'Điểm thi đua các tuần gần đây tăng trưởng vượt trội so với giai đoạn đầu'
      : 'Thành tích sao và điểm tích lũy bền bỉ suốt học kỳ';

  return { isAchieved, progressPercent, reason };
}

/**
 * Kiểm tra xem học sinh có đạt huy hiệu Chiến binh cống hiến phong trào hay không (Huy hiệu 3)
 */
export function isMovementDedicationAchieved(
  talents?: string,
  points: number = 0,
  pointTransactions: PointTransactionLike[] = []
): { isAchieved: boolean; progressPercent: number; reason: string } {
  const cleanTalents = (talents || '').trim();
  const hasTalent = cleanTalents.length > 0;

  const movementKeywords = [
    'phong trào',
    'văn nghệ',
    'thể thao',
    'hội khỏe',
    'phù đổng',
    'bóng đá',
    'vẽ',
    'mc',
    'kéo co',
    'cờ vua',
    'cầu lông',
    'bơi lội',
    'thi đấu',
    'báo tường',
    'tiết mục',
    'đồng diễn',
    'hoạt động',
    'ngoại khóa',
  ];

  const hasMovementTransaction = pointTransactions.some((tx) => {
    const r = (tx.reason || '').toLowerCase();
    return movementKeywords.some((kw) => r.includes(kw));
  });

  // Đạt khi: Có khai báo năng khiếu VÀ (có giao dịch điểm phong trào HOẶC tổng điểm >= 18)
  const isAchieved = hasTalent && (hasMovementTransaction || points >= 18);

  let progressPercent = 100;
  if (!isAchieved) {
    if (!hasTalent) {
      progressPercent = 10;
    } else {
      progressPercent = Math.min(90, Math.max(30, Math.round((points / 18) * 100)));
    }
  }

  const reason = hasMovementTransaction
    ? `Tích cực đóng góp năng khiếu "${cleanTalents}" và đạt điểm thưởng phong trào`
    : hasTalent
      ? `Sở hữu năng khiếu "${cleanTalents}" và hăng hái tham gia hoạt động tập thể`
      : 'Chưa khai báo năng khiếu thể thao, văn nghệ';

  return { isAchieved, progressPercent, reason };
}

/**
 * Đánh giá Hệ sinh thái Đa Huy Hiệu Danh Dự Cuối Năm
 */
export function evaluateAnnualHonors(
  student: StudentHonorInput,
  totalPoints: number = 0,
  totalStars: number = 0,
  attendanceRate: number = 100,
  pointTransactions: PointTransactionLike[] = []
): AnnualHonorsSummary {
  const goalResult = evaluateGoalAccomplishment(
    student.goals,
    totalPoints,
    totalStars,
    attendanceRate,
    student.fullName
  );

  const progressResult = isBreakthroughProgressAchieved(
    totalPoints,
    totalStars,
    attendanceRate,
    pointTransactions
  );

  const movementResult = isMovementDedicationAchieved(
    student.talents,
    totalPoints,
    pointTransactions
  );

  const badges: AnnualHonorBadge[] = [
    // 1. Đạt mục tiêu năm học
    {
      id: 'goal_accomplished',
      title: 'Đã Hoàn Thành Mục Tiêu Năm Học',
      shortTitle: 'Đạt mục tiêu',
      icon: '🏆',
      colorTheme: 'amber',
      tagline: 'Vinh quang kiên trì & Cam kết trọn vẹn',
      description: 'Học sinh đạt kết quả chuyên cần nề nếp và tích lũy điểm thi đua đáp ứng mục tiêu đăng ký đầu năm.',
      celebrationMessage: goalResult.celebrationMessage,
      isAchieved: goalResult.isAccomplished,
      progressPercent: goalResult.progressPercent,
      criteriaLabel: 'Chuyên cần ≥ 90% & Điểm thi đua ≥ 20đ',
    },
    // 2. Dũng sĩ tiến bộ vượt bậc
    {
      id: 'breakthrough_progress',
      title: 'Dũng Sĩ Tiến Bộ Vượt Bậc',
      shortTitle: 'Tiến bộ vượt bậc',
      icon: '🚀',
      colorTheme: 'emerald',
      tagline: 'Ý chí bứt phá & Tinh thần không lùi bước',
      description: 'Tuyên dương học sinh có điểm khởi đầu thử thách nhưng đã kiên trì vươn lên mạnh mẽ qua từng tuần học.',
      celebrationMessage: `Tuyên dương em ${student.fullName} với tinh thần không ngừng nỗ lực, bứt phá giới hạn và có những bước tiến vượt bậc trong rèn luyện và học tập suốt năm học!`,
      isAchieved: progressResult.isAchieved,
      progressPercent: progressResult.progressPercent,
      criteriaLabel: 'Có lời khen tiến bộ hoặc đà tăng trưởng điểm xuất sắc',
    },
    // 3. Chiến binh cống hiến phong trào
    {
      id: 'movement_dedication',
      title: 'Chiến Binh Cống Hiến Phong Trào',
      shortTitle: 'Cống hiến phong trào',
      icon: '🎨',
      colorTheme: 'rose',
      tagline: 'Tài năng tỏa sáng & Cống hiến hết mình',
      description: 'Ghi nhận học sinh hăng hái mang năng khiếu văn nghệ, thể thao, báo tường đóng góp vào thành tích chung của lớp.',
      celebrationMessage: `Biểu dương em ${student.fullName} đã tích cực phát huy sở trường (${student.talents || 'văn thể mỹ'}), nhiệt tình tham gia và mang lại nhiều niềm tự hào cho phong trào tập thể!`,
      isAchieved: movementResult.isAchieved,
      progressPercent: movementResult.progressPercent,
      criteriaLabel: 'Có năng khiếu sở trường & Đóng góp điểm phong trào',
    },
  ];

  const achievedBadges = badges.filter((b) => b.isAchieved);

  return {
    badges,
    achievedBadges,
    achievedCount: achievedBadges.length,
    hasAnyAchieved: achievedBadges.length > 0,
    goalResult,
  };
}
