import { supabase } from './supabaseClient';
import type { AttendanceStatus } from '../types/attendance';

export interface PendingPointTransaction {
  id: string;
  classId: string;
  studentId: string;
  categoryId?: string | null;
  points: number;
  stars: number;
  reason: string;
  note?: string | null;
  occurredAt: string;
  queuedAt: string;
}

export interface PendingAttendanceUpdate {
  id: string;
  recordId: string;
  status: AttendanceStatus;
  note?: string | null;
  queuedAt: string;
}

const POINTS_QUEUE_KEY = 'gvcn_offline_points_queue';
const ATTENDANCE_QUEUE_KEY = 'gvcn_offline_attendance_queue';

class OfflineSyncService {
  private isSyncing = false;

  constructor() {
    this.setupListeners();
  }

  private setupListeners() {
    if (typeof window === 'undefined') return;

    // 1. Lắng nghe sự kiện Online của trình duyệt
    window.addEventListener('online', () => {
      console.log('[OfflineSync] Đã phát hiện kết nối Internet trở lại. Bắt đầu đồng bộ...');
      this.syncAllPendingData();
    });

    // 2. Lắng nghe thông điệp từ Service Worker (Background Sync API)
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data?.type === 'TRIGGER_OFFLINE_SYNC') {
          console.log('[OfflineSync] Nhận tín hiệu Background Sync từ Service Worker.');
          this.syncAllPendingData();
        }
      });
    }

    // 3. Tự động kiểm tra đồng bộ ngay khi nạp ứng dụng (nếu đang online)
    setTimeout(() => {
      if (navigator.onLine) {
        this.syncAllPendingData();
      }
    }, 2000);
  }

  /**
   * Đăng ký thẻ Background Sync với Service Worker nếu trình duyệt hỗ trợ
   */
  async requestBackgroundSync(): Promise<boolean> {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return false;

    try {
      const registration = await navigator.serviceWorker.ready;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if ('sync' in registration && typeof (registration as any).sync?.register === 'function') {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (registration as any).sync.register('sync-offline-gvcn');
        return true;
      }
    } catch (err) {
      console.warn('[OfflineSync] Background Sync không được trình duyệt này hỗ trợ:', err);
    }
    return false;
  }

  // ==========================================
  // HÀNG ĐỢI SỔ CÁI ĐIỂM THI ĐUA (POINTS QUEUE)
  // ==========================================
  getPendingPoints(): PendingPointTransaction[] {
    try {
      const raw = localStorage.getItem(POINTS_QUEUE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private savePendingPoints(queue: PendingPointTransaction[]) {
    try {
      localStorage.setItem(POINTS_QUEUE_KEY, JSON.stringify(queue));
    } catch (e) {
      console.warn('[OfflineSync] Không thể lưu hàng đợi điểm:', e);
    }
  }

  enqueuePointTransactions(items: Omit<PendingPointTransaction, 'id' | 'queuedAt'>[]) {
    const current = this.getPendingPoints();
    const newItems: PendingPointTransaction[] = items.map((item) => ({
      ...item,
      id: `queue-pt-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      queuedAt: new Date().toISOString(),
    }));

    const next = [...current, ...newItems];
    this.savePendingPoints(next);
    console.log(`[OfflineSync] Đã đưa ${newItems.length} giao dịch điểm vào hàng đợi đồng bộ ngoại tuyến.`);

    this.requestBackgroundSync();
    this.dispatchQueueStatusChange();
  }

  // ==========================================
  // HÀNG ĐỢI ĐIỂM DANH (ATTENDANCE QUEUE)
  // ==========================================
  getPendingAttendance(): PendingAttendanceUpdate[] {
    try {
      const raw = localStorage.getItem(ATTENDANCE_QUEUE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private savePendingAttendance(queue: PendingAttendanceUpdate[]) {
    try {
      localStorage.setItem(ATTENDANCE_QUEUE_KEY, JSON.stringify(queue));
    } catch (e) {
      console.warn('[OfflineSync] Không thể lưu hàng đợi điểm danh:', e);
    }
  }

  enqueueAttendanceUpdate(recordId: string, status: AttendanceStatus, note?: string | null) {
    const current = this.getPendingAttendance();
    // Khử trùng lặp: nếu cùng recordId thì cập nhật bản ghi mới nhất
    const filtered = current.filter((item) => item.recordId !== recordId);
    filtered.push({
      id: `queue-att-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      recordId,
      status,
      note: note !== undefined ? note : null,
      queuedAt: new Date().toISOString(),
    });

    this.savePendingAttendance(filtered);
    console.log(`[OfflineSync] Đã đưa điểm danh record ${recordId} (${status}) vào hàng đợi.`);

    this.requestBackgroundSync();
    this.dispatchQueueStatusChange();
  }

  // ==========================================
  // TRẠNG THÁI & ĐỒNG BỘ TỔNG HỢP (SYNC ALL)
  // ==========================================
  getPendingCounts() {
    const points = this.getPendingPoints().length;
    const attendance = this.getPendingAttendance().length;
    return {
      points,
      attendance,
      total: points + attendance,
    };
  }

  private dispatchQueueStatusChange() {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('gvcn:offline-queue-changed', {
          detail: this.getPendingCounts(),
        })
      );
    }
  }

  /**
   * Tự động đẩy tất cả các bản ghi đang chờ lên Supabase
   */
  async syncAllPendingData(): Promise<{
    success: boolean;
    syncedPoints: number;
    syncedAttendance: number;
  }> {
    if (this.isSyncing) {
      return { success: false, syncedPoints: 0, syncedAttendance: 0 };
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return { success: false, syncedPoints: 0, syncedAttendance: 0 };
    }

    this.isSyncing = true;
    let syncedPoints = 0;
    let syncedAttendance = 0;

    try {
      // 1. Đồng bộ điểm thi đua
      const pendingPoints = this.getPendingPoints();
      if (pendingPoints.length > 0) {
        let userUuid: string | undefined = undefined;
        try {
          const { data: { user } } = await supabase.auth.getUser();
          if (user?.id) userUuid = user.id;
        } catch {
          // Unauthenticated fallback
        }

        const rowsToInsert = pendingPoints.map((p) => ({
          class_id: p.classId,
          student_id: p.studentId,
          category_id: p.categoryId || null,
          points: p.points,
          stars: p.stars,
          reason: p.reason,
          note: p.note || null,
          occurred_at: p.occurredAt,
          ...(userUuid ? { created_by: userUuid } : {}),
        }));

        const { error: insertError } = await supabase
          .from('point_transactions')
          .insert(rowsToInsert);

        if (!insertError) {
          syncedPoints = pendingPoints.length;
          this.savePendingPoints([]);
          console.log(`[OfflineSync] ✓ Đồng bộ thành công ${syncedPoints} giao dịch điểm lên Supabase!`);
        } else {
          console.warn('[OfflineSync] Lỗi đồng bộ giao dịch điểm:', insertError);
        }
      }

      // 2. Đồng bộ điểm danh
      const pendingAtt = this.getPendingAttendance();
      if (pendingAtt.length > 0) {
        let userUuid: string | undefined = undefined;
        try {
          const { data: { user } } = await supabase.auth.getUser();
          if (user?.id) userUuid = user.id;
        } catch {
          // Unauthenticated fallback
        }

        const remainingQueue: PendingAttendanceUpdate[] = [];

        for (const item of pendingAtt) {
          // Chỉ đẩy lên khi recordId là UUID hợp lệ của Supabase
          if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.recordId)) {
            const { error: updateError } = await supabase
              .from('attendance_records')
              .update({
                status: item.status,
                note: item.note,
                updated_by: userUuid,
                updated_at: new Date().toISOString(),
              })
              .eq('id', item.recordId);

            if (!updateError) {
              syncedAttendance++;
            } else {
              remainingQueue.push(item);
            }
          }
        }

        this.savePendingAttendance(remainingQueue);
        if (syncedAttendance > 0) {
          console.log(`[OfflineSync] ✓ Đồng bộ thành công ${syncedAttendance} bản ghi điểm danh lên Supabase!`);
        }
      }

      const totalSynced = syncedPoints + syncedAttendance;
      if (totalSynced > 0 && typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('gvcn:offline-sync-completed', {
            detail: { syncedPoints, syncedAttendance, total: totalSynced },
          })
        );
      }

      this.dispatchQueueStatusChange();
      return { success: true, syncedPoints, syncedAttendance };
    } catch (err) {
      console.error('[OfflineSync] Ngoại lệ khi chạy đồng bộ ngầm:', err);
      return { success: false, syncedPoints, syncedAttendance };
    } finally {
      this.isSyncing = false;
    }
  }
}

export const offlineSyncService = new OfflineSyncService();
