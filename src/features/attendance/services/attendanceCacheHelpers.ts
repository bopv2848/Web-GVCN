import { supabase } from '../../../services/supabaseClient';
import { sortVietnameseList } from '../../../utils/vietnameseNameSort';
import type { AttendanceRecord, AttendanceStatus } from '../../../types/attendance';
import type { Student } from '../../../types/student';

export const isUuid = (str?: string | null): boolean =>
  !!str && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);

export const getAttendanceCacheKey = (sessionId: string): string =>
  `gvcn_attendance_records_${sessionId}`;

export async function getCurrentUserUuid(): Promise<string | null> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user?.id && isUuid(user.id)) return user.id;
  } catch {
    // Không có Supabase session hợp lệ
  }
  return null;
}

export function buildDefaultAttendanceRecords(
  sessionId: string,
  students: Student[]
): AttendanceRecord[] {
  const now = new Date().toISOString();
  return students.map((s) => ({
    id: `rec-${sessionId}-${s.id}`,
    sessionId,
    studentId: s.id,
    studentName: s.fullName,
    gender: s.gender,
    classRole: s.classRole || 'Thành viên',
    groupName: s.groupName || 'Tổ 1',
    status: 'present',
    note: null,
    updatedAt: now,
  }));
}

export function readCachedSessionRecords(sessionId: string): AttendanceRecord[] | null {
  const cacheKey = getAttendanceCacheKey(sessionId);
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return sortVietnameseList(parsed as AttendanceRecord[], (r) => r.studentName);
      }
    }
  } catch {
    // Bỏ qua lỗi parse JSON
  }
  return null;
}

export function writeCachedSessionRecords(sessionId: string, records: AttendanceRecord[]): void {
  try {
    localStorage.setItem(getAttendanceCacheKey(sessionId), JSON.stringify(records));
  } catch {
    // Bỏ qua lỗi lưu localStorage
  }
}

export function ensureCachedSessionRecords(sessionId: string, students: Student[]): void {
  const cacheKey = getAttendanceCacheKey(sessionId);
  if (!localStorage.getItem(cacheKey)) {
    const defaultRecords = buildDefaultAttendanceRecords(sessionId, students);
    writeCachedSessionRecords(sessionId, defaultRecords);
  }
}

export function updateSandboxRecordStatus(
  recordId: string,
  status: AttendanceStatus,
  note?: string
): void {
  try {
    const now = new Date().toISOString();
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (
        key &&
        (key.startsWith('gvcn_attendance_records_') || key === 'gvcn_sandbox_att_records')
      ) {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const next = parsed.map((item: AttendanceRecord) =>
            item.id === recordId
              ? {
                  ...item,
                  status,
                  note: note !== undefined ? note : item.note,
                  updatedAt: now,
                }
              : item
          );
          localStorage.setItem(key, JSON.stringify(next));
        } else if (parsed && typeof parsed === 'object') {
          Object.keys(parsed).forEach((sId) => {
            if (Array.isArray(parsed[sId])) {
              parsed[sId] = parsed[sId].map((item: AttendanceRecord) =>
                item.id === recordId
                  ? {
                      ...item,
                      status,
                      note: note !== undefined ? note : item.note,
                      updatedAt: now,
                    }
                  : item
              );
            }
          });
          localStorage.setItem(key, JSON.stringify(parsed));
        }
      }
    }
  } catch (e) {
    console.warn('Lỗi cập nhật điểm danh sandbox:', e);
  }
}

export function updateCachedRecordStatus(
  recordId: string,
  status: AttendanceStatus,
  note?: string
): void {
  try {
    const now = new Date().toISOString();
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('gvcn_attendance_records_')) {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const list = JSON.parse(raw);
        if (Array.isArray(list)) {
          let changed = false;
          const nextList = list.map((item: AttendanceRecord) => {
            if (item.id === recordId) {
              changed = true;
              return {
                ...item,
                status,
                note: note !== undefined ? note : item.note,
                updatedAt: now,
              };
            }
            return item;
          });
          if (changed) {
            localStorage.setItem(key, JSON.stringify(nextList));
            break;
          }
        }
      }
    }
  } catch {
    // Bỏ qua lỗi lưu localStorage
  }
}

export function updateCachedMarkAllPresent(sessionId: string): void {
  try {
    const cacheKey = getAttendanceCacheKey(sessionId);
    const raw = localStorage.getItem(cacheKey);
    if (!raw) return;
    const list = JSON.parse(raw);
    if (Array.isArray(list)) {
      const now = new Date().toISOString();
      const updated = list.map((item: AttendanceRecord) => ({
        ...item,
        status: 'present' as AttendanceStatus,
        updatedAt: now,
      }));
      localStorage.setItem(cacheKey, JSON.stringify(updated));
    }
  } catch {
    // Bỏ qua lỗi lưu
  }
}

export function updateCachedGroupStatus(
  sessionId: string,
  groupName: string,
  status: AttendanceStatus,
  note?: string | null
): void {
  try {
    const cacheKey = getAttendanceCacheKey(sessionId);
    const raw = localStorage.getItem(cacheKey);
    if (!raw) return;
    const list = JSON.parse(raw);
    if (Array.isArray(list)) {
      const now = new Date().toISOString();
      const updated = list.map((item: AttendanceRecord) => {
        if (item.groupName === groupName) {
          return {
            ...item,
            status,
            note: note !== undefined ? note : status === 'present' ? null : item.note,
            updatedAt: now,
          };
        }
        return item;
      });
      localStorage.setItem(cacheKey, JSON.stringify(updated));
    }
  } catch {
    // Bỏ qua lỗi lưu
  }
}

export function restoreCachedGroupRecords(
  sessionId: string,
  recordsToRestore: Array<{ id: string; status: AttendanceStatus; note?: string | null }>
): void {
  try {
    const cacheKey = getAttendanceCacheKey(sessionId);
    const raw = localStorage.getItem(cacheKey);
    if (!raw) return;
    const list = JSON.parse(raw);
    if (Array.isArray(list)) {
      const map = new Map(recordsToRestore.map((r) => [r.id, r]));
      const now = new Date().toISOString();
      const updated = list.map((item: AttendanceRecord) => {
        const prevRec = map.get(item.id);
        if (prevRec) {
          return {
            ...item,
            status: prevRec.status,
            note: prevRec.note !== undefined ? prevRec.note : item.note,
            updatedAt: now,
          };
        }
        return item;
      });
      localStorage.setItem(cacheKey, JSON.stringify(updated));
    }
  } catch {
    // Bỏ qua lỗi lưu
  }
}

export function dispatchAttendanceChangedEvent(detail?: Record<string, unknown>): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      detail
        ? new CustomEvent('gvcn:attendance-changed', { detail })
        : new CustomEvent('gvcn:attendance-changed')
    );
  }
}
