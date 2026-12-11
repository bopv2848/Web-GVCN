import { supabase } from '../../../services/supabaseClient';
import { studentService } from '../../students/services/studentService';
import { CLASS_6A6_ID } from '../../students/constants/defaultClass6A6Students';
import { sortVietnameseList } from '../../../utils/vietnameseNameSort';
import { sandboxService } from '../../sandbox/services/sandboxService';
import { offlineSyncService } from '../../../services/offlineSyncService';
import {
  isUuid,
  getCurrentUserUuid,
  getAttendanceCacheKey,
  buildDefaultAttendanceRecords,
  readCachedSessionRecords,
  writeCachedSessionRecords,
  ensureCachedSessionRecords,
  updateSandboxRecordStatus,
  updateCachedRecordStatus,
  updateCachedMarkAllPresent,
  updateCachedGroupStatus,
  restoreCachedGroupRecords,
  dispatchAttendanceChangedEvent,
} from './attendanceCacheHelpers';
import { getMonthlyAttendanceReport, checkEpidemicAlert } from './attendanceReportService';
import {
  getTodayClassAttendanceStats,
  quickRecordAbsence,
  cancelQuickAbsence,
} from './attendanceQuickStatsService';
import type {
  AttendanceSession,
  AttendanceRecord,
  AttendanceStatus,
  SessionType,
  MonthlyAttendanceReport,
  EpidemicAlert,
} from '../../../types/attendance';

interface RawSupabaseSession {
  id: string;
  class_id: string;
  session_date: string;
  session_type: string;
  is_locked: boolean;
  created_by: string;
  created_at: string;
}

interface RawSupabaseAttendanceRecord {
  id: string;
  session_id: string;
  student_id: string;
  status: string;
  note: string | null;
  updated_at: string;
  student?: {
    id?: string;
    full_name?: string;
    gender?: 'Nam' | 'Nữ';
    class_role?: string;
    group?: { name?: string } | null;
  } | null;
}

const mapSupabaseSession = (row: RawSupabaseSession): AttendanceSession => ({
  id: row.id,
  classId: row.class_id,
  sessionDate: row.session_date,
  sessionType: row.session_type as SessionType,
  isLocked: row.is_locked,
  createdBy: row.created_by,
  createdAt: row.created_at,
});

// Bộ nhớ đệm giữ Promise đang chạy để chống race condition khi React 18 mount đồng thời
const inFlightSessionPromises = new Map<string, Promise<AttendanceSession>>();

export const attendanceService = {
  /**
   * Lấy hoặc tự động khởi tạo phiên điểm danh theo ngày và buổi
   */
  async getOrCreateSession(
    classId: string,
    date: string,
    type: SessionType = 'morning'
  ): Promise<AttendanceSession> {
    const targetClassId = classId || CLASS_6A6_ID;
    const cacheKey = `${targetClassId}_${date}_${type}`;
    const existingPromise = inFlightSessionPromises.get(cacheKey);
    if (existingPromise) {
      return existingPromise;
    }

    const fetchExistingSession = async () => {
      const { data } = await supabase
        .from('attendance_sessions')
        .select('*')
        .eq('class_id', targetClassId)
        .eq('session_date', date)
        .eq('session_type', type)
        .maybeSingle();
      return data as RawSupabaseSession | null;
    };

    const sessionTask = (async (): Promise<AttendanceSession> => {
      if (sandboxService.isSandboxActive()) {
        const sessions = sandboxService.getAttendanceSessions();
        const existing = sessions.find((s) => s.sessionDate === date && s.sessionType === type);
        if (existing) return existing;
        return {
          id: `att-mock-session-${date}-${type}`,
          classId: targetClassId,
          sessionDate: date,
          sessionType: type,
          isLocked: false,
          createdBy: 'Thầy Phan Văn Bộ (GVCN)',
          createdAt: new Date().toISOString(),
        };
      }

      // 1. Kiểm tra phiên đã có trên Supabase chưa
      try {
        const { data: existingSession, error: checkError } = await supabase
          .from('attendance_sessions')
          .select('*')
          .eq('class_id', targetClassId)
          .eq('session_date', date)
          .eq('session_type', type)
          .maybeSingle();

        if (!checkError && existingSession) {
          await this.ensureAllStudentsHaveRecords(existingSession.id, targetClassId);
          return mapSupabaseSession(existingSession as RawSupabaseSession);
        }
      } catch {
        // Supabase offline/error
      }

      // 2. Xác định userId hợp lệ (chỉ truyền UUID để tránh lỗi Postgres 22P02)
      const userId = (await getCurrentUserUuid()) ?? undefined;

      // 3. Cố gắng tạo phiên mới trên Supabase
      try {
        const insertPayload: Record<string, unknown> = {
          class_id: targetClassId,
          session_date: date,
          session_type: type,
          is_locked: false,
        };
        if (userId) insertPayload.created_by = userId;

        const { data: newSession, error: createError } = await supabase
          .from('attendance_sessions')
          .insert(insertPayload)
          .select()
          .single();

        if (!createError && newSession) {
          await this.ensureAllStudentsHaveRecords(newSession.id, targetClassId);
          return mapSupabaseSession(newSession as RawSupabaseSession);
        }

        if (createError) {
          const retrySession = await fetchExistingSession();
          if (retrySession) {
            await this.ensureAllStudentsHaveRecords(retrySession.id, targetClassId);
            return mapSupabaseSession(retrySession);
          }
        }
      } catch {
        try {
          const retrySession = await fetchExistingSession();
          if (retrySession) {
            await this.ensureAllStudentsHaveRecords(retrySession.id, targetClassId);
            return mapSupabaseSession(retrySession);
          }
        } catch {
          // Supabase hoàn toàn offline
        }
      }

      // 4. Dự phòng phiên cục bộ (Local fallback) khi mất mạng
      const localSessionId = `session-${targetClassId}-${date}-${type}`;
      const localSession: AttendanceSession = {
        id: localSessionId,
        classId: targetClassId,
        sessionDate: date,
        sessionType: type,
        isLocked: false,
        createdBy: userId || '601dce7f-13e4-4680-b2f9-f86ed1a17079',
        createdAt: new Date().toISOString(),
      };
      await this.ensureAllStudentsHaveRecords(localSessionId, targetClassId);
      return localSession;
    })();

    inFlightSessionPromises.set(cacheKey, sessionTask);
    try {
      return await sessionTask;
    } finally {
      setTimeout(() => {
        inFlightSessionPromises.delete(cacheKey);
      }, 500);
    }
  },

  /**
   * Đảm bảo mọi học sinh trong lớp đều có bản ghi điểm danh trong phiên
   */
  async ensureAllStudentsHaveRecords(sessionId: string, classId: string) {
    const targetClassId = classId || CLASS_6A6_ID;
    const students = await studentService.getStudents(targetClassId);
    if (!students || students.length === 0) return;

    if (isUuid(sessionId)) {
      try {
        const { data: existingRecords } = await supabase
          .from('attendance_records')
          .select('student_id')
          .eq('session_id', sessionId);

        if (existingRecords) {
          const existingStudentIds = new Set(existingRecords.map((r) => r.student_id));
          const missingStudents = students.filter(
            (s) => !existingStudentIds.has(s.id) && isUuid(s.id)
          );

          if (missingStudents.length > 0) {
            const recordsToInsert = missingStudents.map((s) => ({
              session_id: sessionId,
              student_id: s.id,
              status: 'present',
            }));
            await supabase.from('attendance_records').insert(recordsToInsert);
          }
        }
      } catch {
        // Supabase offline
      }
    }

    ensureCachedSessionRecords(sessionId, students);
  },

  /**
   * Lấy danh sách điểm danh chi tiết của phiên (kèm họ tên học sinh, tổ)
   */
  async getSessionRecords(sessionId: string, classId?: string): Promise<AttendanceRecord[]> {
    const targetClassId = classId || CLASS_6A6_ID;
    if (sandboxService.isSandboxActive()) {
      const records = sandboxService.getAttendanceRecords(sessionId);
      if (records.length > 0) {
        return sortVietnameseList(records, (r) => r.studentName);
      }
    }

    let dbRecords: AttendanceRecord[] = [];
    if (isUuid(sessionId)) {
      try {
        const { data, error } = await supabase
          .from('attendance_records')
          .select(`
            id,
            session_id,
            student_id,
            status,
            note,
            updated_at,
            student:student_id (
              id,
              full_name,
              gender,
              class_role,
              group:group_id (
                name
              )
            )
          `)
          .eq('session_id', sessionId);

        if (!error && data && data.length > 0) {
          dbRecords = (data as unknown as RawSupabaseAttendanceRecord[]).map((item) => ({
            id: item.id,
            sessionId: item.session_id,
            studentId: item.student_id,
            studentName: item.student?.full_name || 'Học sinh',
            gender: item.student?.gender || 'Nam',
            classRole: item.student?.class_role || 'Thành viên',
            groupName: item.student?.group?.name || 'Chưa chia tổ',
            status: item.status as AttendanceStatus,
            note: item.note,
            updatedAt: item.updated_at,
          }));
        }
      } catch {
        // Supabase offline
      }
    }

    if (dbRecords.length > 0) {
      return sortVietnameseList(dbRecords, (r) => r.studentName);
    }

    const cached = readCachedSessionRecords(sessionId);
    if (cached) return cached;

    const students = await studentService.getStudents(targetClassId);
    const sortedInitial = sortVietnameseList(
      buildDefaultAttendanceRecords(sessionId, students),
      (r) => r.studentName
    );
    writeCachedSessionRecords(sessionId, sortedInitial);
    return sortedInitial;
  },

  /**
   * Cập nhật trạng thái điểm danh cho 1 học sinh
   */
  async updateRecordStatus(recordId: string, status: AttendanceStatus, note?: string) {
    if (sandboxService.isSandboxActive()) {
      updateSandboxRecordStatus(recordId, status, note);
      return;
    }

    const isBrowserOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

    if (isUuid(recordId) && !isBrowserOffline) {
      try {
        const userUuid = await getCurrentUserUuid();
        const { error } = await supabase
          .from('attendance_records')
          .update({
            status,
            note: note !== undefined ? note : null,
            updated_by: userUuid,
            updated_at: new Date().toISOString(),
          })
          .eq('id', recordId);

        if (error) {
          offlineSyncService.enqueueAttendanceUpdate(recordId, status, note);
        }
      } catch {
        offlineSyncService.enqueueAttendanceUpdate(recordId, status, note);
      }
    } else {
      offlineSyncService.enqueueAttendanceUpdate(recordId, status, note);
    }

    updateCachedRecordStatus(recordId, status, note);
    dispatchAttendanceChangedEvent({ recordId, status, note });
  },

  /**
   * Điểm danh nhanh 1 chạm: Đánh dấu tất cả học sinh trong phiên là "Có mặt"
   */
  async markAllPresent(sessionId: string) {
    if (isUuid(sessionId)) {
      try {
        const userUuid = await getCurrentUserUuid();
        await supabase
          .from('attendance_records')
          .update({
            status: 'present',
            updated_by: userUuid,
            updated_at: new Date().toISOString(),
          })
          .eq('session_id', sessionId);
      } catch {
        // Supabase offline
      }
    }

    if (!localStorage.getItem(getAttendanceCacheKey(sessionId))) {
      await this.getSessionRecords(sessionId, CLASS_6A6_ID);
    }
    updateCachedMarkAllPresent(sessionId);
    dispatchAttendanceChangedEvent({ sessionId, action: 'markAllPresent' });
  },

  /**
   * Điểm danh nhanh theo Tổ
   */
  async markGroupStatus(
    sessionId: string,
    groupName: string,
    status: AttendanceStatus,
    note?: string | null
  ) {
    if (isUuid(sessionId)) {
      try {
        const userUuid = await getCurrentUserUuid();
        const payload: Record<string, unknown> = {
          status,
          updated_by: userUuid,
          updated_at: new Date().toISOString(),
        };
        if (note !== undefined) payload.note = note;

        const students = await studentService.getStudents(CLASS_6A6_ID);
        const groupStudentIds = students
          .filter((s) => s.groupName === groupName && isUuid(s.id))
          .map((s) => s.id);

        if (groupStudentIds.length > 0) {
          await supabase
            .from('attendance_records')
            .update(payload)
            .eq('session_id', sessionId)
            .in('student_id', groupStudentIds);
        }
      } catch {
        // Supabase offline
      }
    }

    if (!localStorage.getItem(getAttendanceCacheKey(sessionId))) {
      await this.getSessionRecords(sessionId, CLASS_6A6_ID);
    }
    updateCachedGroupStatus(sessionId, groupName, status, note);
    dispatchAttendanceChangedEvent({ sessionId, groupName, status });
  },

  /**
   * Hoàn tác (Undo) trạng thái cũ của danh sách học sinh
   */
  async restoreGroupRecords(
    sessionId: string,
    recordsToRestore: Array<{ id: string; status: AttendanceStatus; note?: string | null }>
  ) {
    const validUuidRecords = recordsToRestore.filter((r) => isUuid(r.id));
    if (validUuidRecords.length > 0 && isUuid(sessionId)) {
      try {
        const userUuid = await getCurrentUserUuid();
        await Promise.all(
          validUuidRecords.map((r) =>
            supabase
              .from('attendance_records')
              .update({
                status: r.status,
                note: r.note !== undefined ? r.note : null,
                updated_by: userUuid,
                updated_at: new Date().toISOString(),
              })
              .eq('id', r.id)
          )
        );
      } catch {
        // Supabase offline
      }
    }

    restoreCachedGroupRecords(sessionId, recordsToRestore);
  },

  /**
   * Khóa hoặc mở khóa phiên điểm danh
   */
  async toggleLockSession(sessionId: string, isLocked: boolean) {
    try {
      await supabase
        .from('attendance_sessions')
        .update({ is_locked: isLocked })
        .eq('id', sessionId);
    } catch {
      // Supabase offline
    }
    return { id: sessionId, isLocked };
  },

  /**
   * Đăng ký lắng nghe sự kiện Realtime WebSockets cho phiên điểm danh
   */
  subscribeToAttendance(
    sessionId: string,
    onRecordChange: (payload: {
      eventType?: string;
      new?: { id: string; status: string; note: string | null; updated_at: string };
      old?: Record<string, unknown>;
    }) => void
  ) {
    const channelName = `realtime-attendance-${sessionId}`;
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'attendance_records',
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          onRecordChange(
            payload as unknown as {
              eventType?: string;
              new?: { id: string; status: string; note: string | null; updated_at: string };
              old?: Record<string, unknown>;
            }
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },

  /**
   * Cập nhật nhanh ghi chú chuyên cần cho 1 học sinh
   */
  async updateRecordNote(recordId: string, note: string | null) {
    if (!isUuid(recordId)) return null;

    const userUuid = await getCurrentUserUuid();
    const { data, error } = await supabase
      .from('attendance_records')
      .update({
        note: note !== undefined ? note : null,
        updated_by: userUuid,
        updated_at: new Date().toISOString(),
      })
      .eq('id', recordId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  getMonthlyAttendanceReport(
    classId: string,
    year: number,
    month: number
  ): Promise<MonthlyAttendanceReport> {
    return getMonthlyAttendanceReport(classId, year, month);
  },

  checkEpidemicAlert(classId: string, referenceDate: string): Promise<EpidemicAlert> {
    return checkEpidemicAlert(classId, referenceDate);
  },

  getTodayClassAttendanceStats(
    classId: string,
    dateStr?: string,
    period?: number | null,
    forcedSessionType?: SessionType
  ) {
    return getTodayClassAttendanceStats(this, classId, dateStr, period, forcedSessionType);
  },

  quickRecordAbsence(options: {
    classId: string;
    studentId: string;
    startPeriod: number;
    reason: string;
    sessionType?: SessionType;
    dateStr?: string;
  }): Promise<boolean> {
    return quickRecordAbsence(this, options);
  },

  cancelQuickAbsence(options: {
    classId: string;
    studentId: string;
    sessionType?: SessionType;
    dateStr?: string;
  }): Promise<boolean> {
    return cancelQuickAbsence(this, options);
  },
};
