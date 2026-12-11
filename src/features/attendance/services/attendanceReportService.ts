import { supabase } from '../../../services/supabaseClient';
import { studentService } from '../../students/services/studentService';
import {
  CLASS_6A6_ID,
  DEFAULT_CLASS_6A6_STUDENTS,
  DEFAULT_GROUPS_6A6,
} from '../../students/constants/defaultClass6A6Students';
import { sortVietnameseList } from '../../../utils/vietnameseNameSort';
import type {
  AttendanceStatus,
  SessionType,
  MonthlyAttendanceReport,
  StudentMonthlyAttendance,
  MonthlyGroupAttendance,
  DailyAttendanceTrend,
  AbsenceDetail,
  TopAbsenceReason,
  EpidemicAlert,
  EpidemicSickStudent,
} from '../../../types/attendance';

interface RawMonthlyRecordRow {
  session_id: string;
  student_id: string;
  status: AttendanceStatus;
  note: string | null;
}

interface RawGroupLike {
  id: string;
  name: string;
  colorClass?: string;
  color_class?: string;
}

interface RawStudentLike {
  id: string;
  fullName?: string;
  full_name?: string;
  gender: 'Nam' | 'Nữ';
  groupId?: string;
  group_id?: string;
  groupName?: string;
  classRole?: string;
  class_role?: string;
}

const SICK_KEYWORDS = [
  'ốm',
  'sốt',
  'cảm',
  'cúm',
  'khám',
  'viện',
  'đau mắt',
  'thủy đậu',
  'ho',
  'mệt',
  'tiêu chảy',
  'nôn',
  'bệnh',
  'nhiễm',
  'dịch',
  'fever',
  'flu',
];

/**
 * Tổng hợp báo cáo và thống kê chuyên cần theo tháng cho 4 Tổ và danh sách học sinh
 */
export async function getMonthlyAttendanceReport(
  classId: string,
  year: number,
  month: number
): Promise<MonthlyAttendanceReport> {
  const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const endDate = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

  const targetClassId = classId || CLASS_6A6_ID;
  let students = await studentService.getStudents(targetClassId);
  let groups = await studentService.getGroups(targetClassId);

  if (!students || students.length === 0) {
    students = DEFAULT_CLASS_6A6_STUDENTS;
  }
  if (!groups || groups.length === 0) {
    groups = DEFAULT_GROUPS_6A6;
  }

  const groupMap = new Map<string, { id: string; name: string; colorClass: string }>();
  (groups as RawGroupLike[]).forEach((g) => {
    const color = g.colorClass || g.color_class || 'text-slate-500';
    groupMap.set(g.id, { id: g.id, name: g.name, colorClass: color });
  });

  const { data: sessions } = await supabase
    .from('attendance_sessions')
    .select('id, session_date, session_type')
    .eq('class_id', classId)
    .gte('session_date', startDate)
    .lte('session_date', endDate)
    .order('session_date', { ascending: true });

  const validSessions = sessions || [];
  const totalSessions = validSessions.length;
  const sessionIds = validSessions.map((s) => s.id);

  let records: RawMonthlyRecordRow[] = [];
  if (sessionIds.length > 0) {
    const { data: recs } = await supabase
      .from('attendance_records')
      .select('session_id, student_id, status, note')
      .in('session_id', sessionIds);
    records = (recs as RawMonthlyRecordRow[]) || [];
  }

  const studentRecordsMap = new Map<
    string,
    {
      present: number;
      late: number;
      excused: number;
      unexcused: number;
      absenceDetails: AbsenceDetail[];
    }
  >();
  students.forEach((s) => {
    studentRecordsMap.set(s.id, {
      present: 0,
      late: 0,
      excused: 0,
      unexcused: 0,
      absenceDetails: [],
    });
  });

  const sessionMap = new Map<
    string,
    { date: string; sessionType: SessionType; present: number; late: number; absent: number }
  >();
  validSessions.forEach((ses) => {
    sessionMap.set(ses.id, {
      date: ses.session_date,
      sessionType: ses.session_type as SessionType,
      present: 0,
      late: 0,
      absent: 0,
    });
  });

  records.forEach((r) => {
    const st = studentRecordsMap.get(r.student_id);
    const ses = sessionMap.get(r.session_id);

    if (st) {
      if (r.status === 'present') {
        st.present++;
      } else {
        if (r.status === 'late') st.late++;
        else if (r.status === 'excused_absence') st.excused++;
        else if (r.status === 'unexcused_absence') st.unexcused++;

        if (ses) {
          st.absenceDetails.push({
            date: ses.date,
            sessionType: ses.sessionType,
            status: r.status,
            reason:
              r.note ||
              (r.status === 'excused_absence'
                ? 'Có phép'
                : r.status === 'late'
                ? 'Đi muộn'
                : 'Không phép'),
            note: r.note,
          });
        }
      }
    }

    if (ses) {
      if (r.status === 'present') ses.present++;
      else if (r.status === 'late') ses.late++;
      else ses.absent++;
    }
  });

  const studentSummaries: StudentMonthlyAttendance[] = (students as RawStudentLike[]).map((s) => {
    const st = studentRecordsMap.get(s.id) || {
      present: 0,
      late: 0,
      excused: 0,
      unexcused: 0,
      absenceDetails: [],
    };
    const grp = s.groupId ? groupMap.get(s.groupId) : null;
    const rate =
      totalSessions === 0 ? 100 : Math.round(((st.present + st.late) / totalSessions) * 100);

    return {
      studentId: s.id,
      fullName: s.fullName || s.full_name || 'Học sinh',
      gender: s.gender,
      groupName: s.groupName || grp?.name || 'Chưa chia tổ',
      classRole: s.classRole || s.class_role || 'Thành viên',
      presentCount: st.present,
      lateCount: st.late,
      excusedCount: st.excused,
      unexcusedCount: st.unexcused,
      totalSessions,
      attendanceRate: rate,
      absenceDetails: st.absenceDetails,
    };
  });

  const groupStats: MonthlyGroupAttendance[] = groups.map((g) => {
    const groupStudents = (students as RawStudentLike[]).filter(
      (s) => s.groupId === g.id || s.group_id === g.id || s.groupName === g.name
    );
    const memberCount = groupStudents.length;

    let presentCount = 0;
    let lateCount = 0;
    let excusedCount = 0;
    let unexcusedCount = 0;

    groupStudents.forEach((s) => {
      const st = studentRecordsMap.get(s.id);
      if (st) {
        presentCount += st.present;
        lateCount += st.late;
        excusedCount += st.excused;
        unexcusedCount += st.unexcused;
      }
    });

    const totalSlots = memberCount * totalSessions;
    const attendanceRate =
      totalSlots === 0 ? 100 : Math.round(((presentCount + lateCount) / totalSlots) * 100);

    return {
      groupId: g.id,
      groupName: g.name,
      colorClass: g.colorClass,
      memberCount,
      presentCount,
      lateCount,
      excusedCount,
      unexcusedCount,
      attendanceRate,
      rank: 1,
    };
  });

  groupStats.sort((a, b) => b.attendanceRate - a.attendanceRate);
  groupStats.forEach((item, idx) => {
    item.rank = idx + 1;
  });

  const dailyTrends: DailyAttendanceTrend[] = Array.from(sessionMap.values()).map((ses) => {
    const totalInDay = ses.present + ses.late + ses.absent;
    const rate =
      totalInDay === 0 ? 100 : Math.round(((ses.present + ses.late) / totalInDay) * 100);
    return {
      date: ses.date,
      sessionType: ses.sessionType,
      presentCount: ses.present,
      lateCount: ses.late,
      absentCount: ses.absent,
      attendanceRate: rate,
    };
  });

  const atRiskStudents = sortVietnameseList(
    studentSummaries.filter((s) => s.unexcusedCount >= 1 || s.excusedCount + s.lateCount >= 2),
    (s) => s.fullName
  );

  const reasonCounts: Record<string, number> = {};
  let totalAbsencesWithReason = 0;

  studentSummaries.forEach((s) => {
    s.absenceDetails.forEach((d) => {
      totalAbsencesWithReason++;
      const rKey = d.reason.replace(/^[^\w\s\u00C0-\u1EF9]+/u, '').trim() || d.reason;
      reasonCounts[rKey] = (reasonCounts[rKey] || 0) + 1;
    });
  });

  const topAbsenceReasons: TopAbsenceReason[] = Object.entries(reasonCounts)
    .map(([reason, count]) => ({
      reason,
      count,
      percentage:
        totalAbsencesWithReason === 0 ? 0 : Math.round((count / totalAbsencesWithReason) * 100),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  let totalPresent = 0;
  let totalLate = 0;
  let totalExcused = 0;
  let totalUnexcused = 0;

  studentSummaries.forEach((s) => {
    totalPresent += s.presentCount;
    totalLate += s.lateCount;
    totalExcused += s.excusedCount;
    totalUnexcused += s.unexcusedCount;
  });

  const totalPossibleSlots = students.length * totalSessions;
  const overallRate =
    totalPossibleSlots === 0
      ? 100
      : Math.round(((totalPresent + totalLate) / totalPossibleSlots) * 100);

  return {
    classId,
    year,
    month,
    totalSessions,
    totalStudents: students.length,
    overallRate,
    totalPresent,
    totalLate,
    totalExcused,
    totalUnexcused,
    groupStats,
    dailyTrends,
    studentSummaries: sortVietnameseList(studentSummaries, (s) => s.fullName),
    atRiskStudents,
    topAbsenceReasons,
  };
}

/**
 * Quét và phát hiện cảnh báo dịch bệnh theo mùa trong khung 7 ngày gần nhất
 */
export async function checkEpidemicAlert(
  classId: string,
  referenceDate: string
): Promise<EpidemicAlert> {
  const ref = new Date(referenceDate);
  const start = new Date(ref);
  start.setDate(start.getDate() - 6);
  const startDateStr = start.toISOString().split('T')[0];
  const endDateStr = referenceDate;

  const defaultAlert: EpidemicAlert = {
    level: 'none',
    sickStudentCount: 0,
    threshold: { warning: 3, critical: 4 },
    windowDays: 7,
    startDate: startDateStr,
    endDate: endDateStr,
    sickStudents: [],
    dominantSymptoms: [],
  };

  try {
    const { data: sessions, error: sesError } = await supabase
      .from('attendance_sessions')
      .select('id, session_date, session_type')
      .eq('class_id', classId)
      .gte('session_date', startDateStr)
      .lte('session_date', endDateStr);

    if (sesError || !sessions || sessions.length === 0) {
      return defaultAlert;
    }

    const sessionIds = sessions.map((s) => s.id);
    const sessionDateMap = new Map(sessions.map((s) => [s.id, s.session_date]));

    const { data: records, error: recError } = await supabase
      .from('attendance_records')
      .select('id, session_id, student_id, status, note')
      .in('session_id', sessionIds)
      .in('status', ['excused_absence', 'unexcused_absence', 'late']);

    if (recError || !records || records.length === 0) {
      return defaultAlert;
    }

    const targetClassId = classId || CLASS_6A6_ID;
    const students = await studentService.getStudents(targetClassId);
    const studentMap = new Map(
      students.map((s) => [s.id, { id: s.id, full_name: s.fullName, group_name: s.groupName }])
    );

    const studentSickMap = new Map<
      string,
      {
        studentName: string;
        groupName: string;
        dates: Set<string>;
        reasons: Set<string>;
      }
    >();

    const symptomCounter: Record<string, number> = {};

    records.forEach((r) => {
      if (!r.note) return;
      const noteLower = r.note.toLowerCase();
      const isSick =
        SICK_KEYWORDS.some((kw) => noteLower.includes(kw)) ||
        r.note.includes('🤒') ||
        r.note.includes('🏥');

      if (!isSick) return;

      const student = studentMap.get(r.student_id);
      const studentName = student?.full_name || 'Học sinh';
      const groupName = student?.group_name || 'Tổ —';
      const dateStr = sessionDateMap.get(r.session_id) || startDateStr;

      if (!studentSickMap.has(r.student_id)) {
        studentSickMap.set(r.student_id, {
          studentName,
          groupName,
          dates: new Set(),
          reasons: new Set(),
        });
      }

      const entry = studentSickMap.get(r.student_id)!;
      entry.dates.add(dateStr);
      entry.reasons.add(r.note);

      let categorized = 'Ốm sốt / Cảm cúm';
      if (noteLower.includes('khám') || noteLower.includes('viện') || r.note.includes('🏥')) {
        categorized = 'Khám bệnh / Nằm viện';
      } else if (noteLower.includes('đau mắt')) {
        categorized = 'Đau mắt đỏ';
      } else if (noteLower.includes('thủy đậu')) {
        categorized = 'Thủy đậu';
      } else if (noteLower.includes('tiêu chảy') || noteLower.includes('nôn')) {
        categorized = 'Rối loạn tiêu hóa';
      }

      symptomCounter[categorized] = (symptomCounter[categorized] || 0) + 1;
    });

    const sickStudents: EpidemicSickStudent[] = Array.from(studentSickMap.entries()).map(
      ([studentId, info]) => ({
        studentId,
        studentName: info.studentName,
        groupName: info.groupName,
        dates: Array.from(info.dates).sort(),
        reasons: Array.from(info.reasons),
      })
    );

    const sickStudentCount = sickStudents.length;
    const level: 'none' | 'warning' | 'critical' =
      sickStudentCount >= 4 ? 'critical' : sickStudentCount >= 3 ? 'warning' : 'none';

    const dominantSymptoms = Object.entries(symptomCounter)
      .map(([symptom, count]) => ({ symptom, count }))
      .sort((a, b) => b.count - a.count);

    return {
      level,
      sickStudentCount,
      threshold: { warning: 3, critical: 4 },
      windowDays: 7,
      startDate: startDateStr,
      endDate: endDateStr,
      sickStudents,
      dominantSymptoms,
    };
  } catch (err) {
    console.error('Lỗi kiểm tra cảnh báo dịch bệnh:', err);
    return defaultAlert;
  }
}
