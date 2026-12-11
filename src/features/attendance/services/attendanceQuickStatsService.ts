import { studentService } from '../../students/services/studentService';
import { CLASS_6A6_ID } from '../../students/constants/defaultClass6A6Students';
import { dispatchAttendanceChangedEvent } from './attendanceCacheHelpers';
import type {
  AttendanceRecord,
  AttendanceSession,
  AttendanceStatus,
  SessionType,
} from '../../../types/attendance';

export interface AttendanceCoreGateway {
  getOrCreateSession: (
    classId: string,
    date: string,
    type?: SessionType
  ) => Promise<AttendanceSession>;
  getSessionRecords: (sessionId: string, classId?: string) => Promise<AttendanceRecord[]>;
  updateRecordStatus: (
    recordId: string,
    status: AttendanceStatus,
    note?: string
  ) => Promise<void>;
}

/**
 * Lấy số liệu điểm danh theo thời gian thực đồng bộ theo từng tiết học / buổi học riêng biệt
 */
export async function getTodayClassAttendanceStats(
  gateway: AttendanceCoreGateway,
  classId: string,
  dateStr?: string,
  period?: number | null,
  forcedSessionType?: SessionType
): Promise<{
  total: number;
  present: number;
  absent: number;
  excused: number;
  unexcused: number;
  sessionType: SessionType;
  sessionName: string;
  absentStudents: Array<{ id: string; name: string; reason?: string }>;
}> {
  const today = dateStr || new Date().toISOString().split('T')[0];
  const targetClassId = classId || CLASS_6A6_ID;

  let sessionType: SessionType = forcedSessionType || 'morning';
  if (!forcedSessionType) {
    if (period !== undefined && period !== null) {
      sessionType = period > 5 ? 'afternoon' : 'morning';
    } else {
      const currentHour = new Date().getHours();
      sessionType = currentHour >= 12 ? 'afternoon' : 'morning';
    }
  }

  const sessionName = sessionType === 'morning' ? 'Sáng' : 'Chiều';

  try {
    const session = await gateway.getOrCreateSession(targetClassId, today, sessionType);
    const records = await gateway.getSessionRecords(session.id, targetClassId);

    if (records && records.length > 0) {
      const total = records.length;
      const absentRecs = records.filter(
        (r) => r.status === 'excused_absence' || r.status === 'unexcused_absence'
      );

      const additionalEarlyLeaveRecs = period
        ? records.filter((r) => {
            if (r.status === 'present' && r.note) {
              const noteLower = r.note.toLowerCase();
              const match = noteLower.match(/(?:về sớm|nghỉ|vắng)\s+từ\s+tiết\s+(\d+)/i);
              if (match && match[1]) {
                const leavePeriod = parseInt(match[1], 10);
                return period >= leavePeriod;
              }
            }
            return false;
          })
        : [];

      const allAbsentIds = new Set([
        ...absentRecs.map((r) => r.id),
        ...additionalEarlyLeaveRecs.map((r) => r.id),
      ]);

      const excused =
        records.filter((r) => allAbsentIds.has(r.id) && r.status === 'excused_absence').length +
        additionalEarlyLeaveRecs.length;
      const unexcused = records.filter(
        (r) => allAbsentIds.has(r.id) && r.status === 'unexcused_absence'
      ).length;
      const absent = allAbsentIds.size;
      const present = Math.max(0, total - absent);

      const absentStudentsMap = new Map<string, { id: string; name: string; reason?: string }>();
      absentRecs.forEach((r) => {
        absentStudentsMap.set(r.studentId, {
          id: r.studentId,
          name: r.studentName,
          reason: r.note || (r.status === 'excused_absence' ? 'Có phép' : 'Không phép'),
        });
      });
      additionalEarlyLeaveRecs.forEach((r) => {
        if (!absentStudentsMap.has(r.studentId)) {
          absentStudentsMap.set(r.studentId, {
            id: r.studentId,
            name: r.studentName,
            reason: r.note || 'Xin về sớm',
          });
        }
      });

      return {
        total,
        present,
        absent,
        excused,
        unexcused,
        sessionType,
        sessionName,
        absentStudents: Array.from(absentStudentsMap.values()),
      };
    }
  } catch (err) {
    console.warn('Lỗi lấy thống kê điểm danh hôm nay:', err);
  }

  try {
    const students = await studentService.getStudents(targetClassId);
    const total = students.length > 0 ? students.length : 47;
    return {
      total,
      present: total,
      absent: 0,
      excused: 0,
      unexcused: 0,
      sessionType,
      sessionName,
      absentStudents: [],
    };
  } catch {
    return {
      total: 47,
      present: 47,
      absent: 0,
      excused: 0,
      unexcused: 0,
      sessionType,
      sessionName,
      absentStudents: [],
    };
  }
}

/**
 * Ghi nhận vắng nhanh / về sớm từ 1 tiết cụ thể trực tiếp từ Bảng lớp học
 */
export async function quickRecordAbsence(
  gateway: AttendanceCoreGateway,
  options: {
    classId: string;
    studentId: string;
    startPeriod: number;
    reason: string;
    sessionType?: SessionType;
    dateStr?: string;
  }
): Promise<boolean> {
  const { classId, studentId, startPeriod, reason, sessionType, dateStr } = options;
  const targetClassId = classId || CLASS_6A6_ID;
  const today = dateStr || new Date().toISOString().split('T')[0];
  const sessType = sessionType || (startPeriod > 5 ? 'afternoon' : 'morning');

  try {
    const session = await gateway.getOrCreateSession(targetClassId, today, sessType);
    const records = await gateway.getSessionRecords(session.id, targetClassId);
    const targetRecord = records.find((r) => r.studentId === studentId);

    if (!targetRecord) {
      console.warn('Không tìm thấy bản ghi điểm danh cho học sinh:', studentId);
      return false;
    }

    const isFirstPeriodOfSession = sessType === 'morning' ? startPeriod <= 1 : startPeriod <= 6;
    const status: AttendanceStatus = isFirstPeriodOfSession ? 'excused_absence' : 'present';
    const note = isFirstPeriodOfSession
      ? reason
      : `Xin về sớm từ tiết ${startPeriod}: ${reason}`;

    await gateway.updateRecordStatus(targetRecord.id, status, note);
    dispatchAttendanceChangedEvent();
    return true;
  } catch (err) {
    console.error('Lỗi ghi nhận vắng nhanh:', err);
    return false;
  }
}

/**
 * Hủy ghi nhận vắng / Cho học sinh quay trở lại lớp học
 */
export async function cancelQuickAbsence(
  gateway: AttendanceCoreGateway,
  options: {
    classId: string;
    studentId: string;
    sessionType?: SessionType;
    dateStr?: string;
  }
): Promise<boolean> {
  const { classId, studentId, sessionType, dateStr } = options;
  const targetClassId = classId || CLASS_6A6_ID;
  const today = dateStr || new Date().toISOString().split('T')[0];
  const sessType = sessionType || 'morning';

  try {
    const session = await gateway.getOrCreateSession(targetClassId, today, sessType);
    const records = await gateway.getSessionRecords(session.id, targetClassId);
    const targetRecord = records.find((r) => r.studentId === studentId);

    if (!targetRecord) {
      console.warn('Không tìm thấy bản ghi điểm danh để phục hồi:', studentId);
      return false;
    }

    await gateway.updateRecordStatus(targetRecord.id, 'present', '');
    dispatchAttendanceChangedEvent();
    return true;
  } catch (err) {
    console.error('Lỗi hủy vắng:', err);
    return false;
  }
}
