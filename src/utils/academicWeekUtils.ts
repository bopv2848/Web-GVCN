export interface AcademicWeekCustomConfig {
  startDate?: string; // e.g. "2026-09-07" (ngày Thứ Hai của tuần 1)
  weekOffset?: number; // Độ lệch tuần: +1, -1, 0 (bù / nghỉ lễ)
  semester1Weeks?: number; // Số tuần thực học HK1 (mặc định: 18)
}

export interface AcademicWeekInfo {
  weekNumber: number; // Tuần thứ mấy trong năm học (1, 2, ..., 35)
  semester: 'I' | 'II' | 'Hè' | 'Chuẩn bị'; // Học kỳ hiện tại
  semesterWeekNumber: number; // Tuần thứ mấy trong học kỳ hiện tại (HK1: 1-18, HK2: 1-17)
  weekLabel: string; // Chuỗi hiển thị chuẩn (ví dụ: "Tuần 2 - Học kỳ I")
  academicYear: string; // Niên khóa (ví dụ: "2026 - 2027")
  weekStartDate: string; // Ngày Thứ Hai của tuần (DD/MM/YYYY)
  weekEndDate: string; // Ngày Chủ Nhật của tuần (DD/MM/YYYY)
  mondayDate: Date; // Đối tượng Date của ngày Thứ Hai đầu tuần
  appliedDateText: string; // Chuỗi tiếng Việt: "ngày 14 tháng 9 năm 2026"
  fullAppliedText: string; // Chuỗi chuẩn: "Tuần 2, áp dụng từ ngày 14 tháng 9 năm 2026"
}

export const ACADEMIC_WEEK_STORAGE_KEY = 'gvcn_academic_week_config';

export function getStoredAcademicWeekConfig(): AcademicWeekCustomConfig {
  try {
    const raw = localStorage.getItem(ACADEMIC_WEEK_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // Bỏ qua lỗi truy cập localStorage
  }
  return {};
}

export function saveStoredAcademicWeekConfig(config: AcademicWeekCustomConfig): void {
  try {
    localStorage.setItem(ACADEMIC_WEEK_STORAGE_KEY, JSON.stringify(config));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('academic-week-config-changed'));
    }
  } catch {
    // Bỏ qua lỗi ghi localStorage
  }
}

/**
 * Tính toán tuần học hiện tại và học kỳ theo quy chuẩn trường học THCS Việt Nam,
 * có hỗ trợ cấu hình tùy biến ngày bắt đầu và độ lệch tuần bù/nghỉ lễ.
 */
export function getAcademicWeekInfo(
  currentDate: Date = new Date(),
  customConfig?: AcademicWeekCustomConfig
): AcademicWeekInfo {
  const d = new Date(currentDate.getTime());
  const year = d.getFullYear();
  const month = d.getMonth(); // 0 - 11

  // Lấy cấu hình tùy biến nếu không truyền vào
  const config = customConfig || (typeof window !== 'undefined' ? getStoredAcademicWeekConfig() : {});

  // Quy ước năm học: Tháng 8 trở đi tính là năm học mới (year - year+1)
  const startYear = month >= 7 ? year : year - 1;
  const endYear = startYear + 1;
  const academicYear = `${startYear} - ${endYear}`;

  // Xác định ngày Thứ Hai của Tuần 1
  let startMonday: Date;
  if (config.startDate && /^\d{4}-\d{2}-\d{2}$/.test(config.startDate)) {
    const parts = config.startDate.split('-').map(Number);
    startMonday = new Date(parts[0], parts[1] - 1, parts[2]);
    startMonday.setHours(0, 0, 0, 0);
  } else {
    // Mặc định: Thứ Hai đầu tiên sau ngày khai giảng 05/09
    const sept5 = new Date(startYear, 8, 5);
    const daySept5 = sept5.getDay();
    const daysUntilMonday = daySept5 === 1 ? 0 : (8 - daySept5) % 7;
    startMonday = new Date(
      startYear,
      8,
      5 + (daysUntilMonday === 0 && daySept5 !== 1 ? 7 : daysUntilMonday)
    );
    startMonday.setHours(0, 0, 0, 0);
  }

  // Tìm ngày Thứ Hai của tuần hiện tại
  const currentMonday = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const curDay = currentMonday.getDay();
  const diffToMonday = curDay === 0 ? -6 : 1 - curDay;
  currentMonday.setDate(currentMonday.getDate() + diffToMonday);
  currentMonday.setHours(0, 0, 0, 0);

  // Ngày Chủ Nhật của tuần hiện tại
  const currentSunday = new Date(currentMonday);
  currentSunday.setDate(currentSunday.getDate() + 6);

  const formatSimpleDate = (dt: Date) => {
    const day = String(dt.getDate()).padStart(2, '0');
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    return `${day}/${m}/${dt.getFullYear()}`;
  };

  const weekStartDate = formatSimpleDate(currentMonday);
  const weekEndDate = formatSimpleDate(currentSunday);

  // Tính số ngày và số tuần chênh lệch kèm độ lệch cấu hình (weekOffset)
  const diffMs = currentMonday.getTime() - startMonday.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
  const rawWeekNumber = Math.floor(diffDays / 7) + 1;
  const offset = Number(config.weekOffset) || 0;
  const weekNumber = rawWeekNumber + offset;

  const s1Weeks = Number(config.semester1Weeks) || 18;

  let semester: 'I' | 'II' | 'Hè' | 'Chuẩn bị' = 'I';
  let semesterWeekNumber = weekNumber;
  let weekLabel = '';

  if (weekNumber < 1) {
    semester = 'Chuẩn bị';
    semesterWeekNumber = 0;
    weekLabel = 'Chuẩn bị năm học mới';
  } else if (weekNumber <= s1Weeks) {
    semester = 'I';
    semesterWeekNumber = weekNumber;
    weekLabel = `Tuần ${weekNumber} - Học kỳ I`;
  } else if (weekNumber <= s1Weeks + 17) {
    semester = 'II';
    semesterWeekNumber = weekNumber - s1Weeks;
    weekLabel = `Tuần ${weekNumber} - Học kỳ II`;
  } else {
    semester = 'Hè';
    semesterWeekNumber = 0;
    weekLabel = 'Kỳ nghỉ hè';
  }

  const mondayDay = currentMonday.getDate();
  const mondayMonth = currentMonday.getMonth() + 1;
  const mondayYear = currentMonday.getFullYear();
  const appliedDateText = `ngày ${mondayDay} tháng ${mondayMonth} năm ${mondayYear}`;
  const fullAppliedText = `Tuần ${weekNumber}, áp dụng từ ngày ${mondayDay} tháng ${mondayMonth} năm ${mondayYear}`;

  return {
    weekNumber,
    semester,
    semesterWeekNumber,
    weekLabel,
    academicYear,
    weekStartDate,
    weekEndDate,
    mondayDate: currentMonday,
    appliedDateText,
    fullAppliedText,
  };
}

export interface SchoolWeekDayInfo {
  day: number; // 2 -> 6 (Thứ 2 đến Thứ 6)
  name: string; // 'Thứ 2', 'Thứ 3', ...
  dateStr: string; // '14/09'
  fullDateStr: string; // '14/09/2026'
  isToday: boolean;
}

/**
 * Lấy danh sách các ngày trong tuần học (Thứ 2 đến Thứ 6) dựa trên ngày Thứ Hai đầu tuần
 */
export function getSchoolWeekDays(mondayDate: Date, todayDate: Date = new Date()): SchoolWeekDayInfo[] {
  const dayNames = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6'];
  const todayStr = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, '0')}-${String(todayDate.getDate()).padStart(2, '0')}`;

  return dayNames.map((name, index) => {
    const d = new Date(mondayDate);
    d.setDate(d.getDate() + index);
    const day = index + 2; // 2 to 6
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    const dStr = `${yyyy}-${mm}-${dd}`;

    return {
      day,
      name,
      dateStr: `${dd}/${mm}`,
      fullDateStr: `${dd}/${mm}/${yyyy}`,
      isToday: dStr === todayStr,
    };
  });
}

/**
 * Lấy ngày Thứ Hai của một tuần học bất kỳ (ví dụ: tuần 4 -> 28/09/2026)
 */
export function getMondayForWeek(
  weekNumber: number,
  customConfig?: AcademicWeekCustomConfig
): Date {
  const config = customConfig || (typeof window !== 'undefined' ? getStoredAcademicWeekConfig() : {});
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const startYear = month >= 7 ? year : year - 1;

  let startMonday: Date;
  if (config.startDate && /^\d{4}-\d{2}-\d{2}$/.test(config.startDate)) {
    const parts = config.startDate.split('-').map(Number);
    startMonday = new Date(parts[0], parts[1] - 1, parts[2]);
    startMonday.setHours(0, 0, 0, 0);
  } else {
    const sept5 = new Date(startYear, 8, 5);
    const daySept5 = sept5.getDay();
    const daysUntilMonday = daySept5 === 1 ? 0 : (8 - daySept5) % 7;
    startMonday = new Date(
      startYear,
      8,
      5 + (daysUntilMonday === 0 && daySept5 !== 1 ? 7 : daysUntilMonday)
    );
    startMonday.setHours(0, 0, 0, 0);
  }

  const offset = Number(config.weekOffset) || 0;
  const rawWeek = weekNumber - offset;
  const targetMonday = new Date(startMonday);
  targetMonday.setDate(startMonday.getDate() + (rawWeek - 1) * 7);
  return targetMonday;
}

/**
 * Tính ngày Date chuẩn xác cho Thứ (từ Thứ 2 đến Thứ 6) trong Tuần học được chọn,
 * giữ nguyên giờ, phút, giây thực tế
 */
export function getDateForWeekAndDay(
  weekNumber: number,
  dayNumber: number, // 2 (Thứ 2) -> 6 (Thứ 6)
  referenceTime: Date = new Date(),
  customConfig?: AcademicWeekCustomConfig
): Date {
  const monday = getMondayForWeek(weekNumber, customConfig);
  const targetDate = new Date(monday);
  const offsetDays = Math.max(0, Math.min(6, dayNumber - 2));
  targetDate.setDate(monday.getDate() + offsetDays);
  targetDate.setHours(
    referenceTime.getHours(),
    referenceTime.getMinutes(),
    referenceTime.getSeconds(),
    referenceTime.getMilliseconds()
  );
  return targetDate;
}

export interface FormattedAcademicTime {
  dayName: string; // 'Thứ 2', 'Thứ 3', ..., 'Thứ 6'
  fullDayName: string; // 'Thứ Hai', 'Thứ Ba', ...
  weekNumber: number; // 4
  weekLabel: string; // 'Tuần 4'
  dateStr: string; // '02/10/2026'
  timeStr: string; // '12:20'
  badgeLabel: string; // 'Thứ 6 • Tuần 4'
  fullDisplay: string; // 'Thứ Sáu, 02/10/2026 (Tuần 4) lúc 12:20'
}

/**
 * Định dạng thời gian giao dịch điểm sang Thứ và Tuần học chuẩn Việt Nam
 */
export function formatTransactionAcademicTime(
  occurredAt: string | Date,
  customConfig?: AcademicWeekCustomConfig
): FormattedAcademicTime {
  const d = typeof occurredAt === 'string' ? new Date(occurredAt) : occurredAt;
  const dayIndex = isNaN(d.getTime()) ? new Date().getDay() : d.getDay();
  const safeDate = isNaN(d.getTime()) ? new Date() : d;

  const shortDayNames = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  const fullDayNames = [
    'Chủ Nhật',
    'Thứ Hai',
    'Thứ Ba',
    'Thứ Tư',
    'Thứ Năm',
    'Thứ Sáu',
    'Thứ Bảy',
  ];

  const dayName = shortDayNames[dayIndex] || 'Thứ 2';
  const fullDayName = fullDayNames[dayIndex] || 'Thứ Hai';

  const weekInfo = getAcademicWeekInfo(safeDate, customConfig);
  const weekNumber = weekInfo.weekNumber;
  const weekLabel = `Tuần ${weekNumber}`;

  const dd = String(safeDate.getDate()).padStart(2, '0');
  const mm = String(safeDate.getMonth() + 1).padStart(2, '0');
  const yyyy = safeDate.getFullYear();
  const dateStr = `${dd}/${mm}/${yyyy}`;

  const hh = String(safeDate.getHours()).padStart(2, '0');
  const min = String(safeDate.getMinutes()).padStart(2, '0');
  const timeStr = `${hh}:${min}`;

  return {
    dayName,
    fullDayName,
    weekNumber,
    weekLabel,
    dateStr,
    timeStr,
    badgeLabel: `${dayName} • ${weekLabel}`,
    fullDisplay: `${fullDayName}, ${dateStr} (${weekLabel}) lúc ${timeStr}`,
  };
}

