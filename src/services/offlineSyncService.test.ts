import { describe, it, expect, beforeEach, vi } from 'vitest';
import { offlineSyncService } from './offlineSyncService';

describe('offlineSyncService', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('thêm các giao dịch điểm vào hàng đợi ngoại tuyến và lấy ra chính xác', () => {
    expect(offlineSyncService.getPendingPoints()).toHaveLength(0);

    offlineSyncService.enqueuePointTransactions([
      {
        classId: 'class-6a6',
        studentId: 'student-01',
        points: 5,
        stars: 1,
        reason: 'Học sinh ngoan phát biểu',
        occurredAt: new Date().toISOString(),
      },
    ]);

    const pending = offlineSyncService.getPendingPoints();
    expect(pending).toHaveLength(1);
    expect(pending[0].points).toBe(5);
    expect(pending[0].studentId).toBe('student-01');

    const counts = offlineSyncService.getPendingCounts();
    expect(counts.points).toBe(1);
    expect(counts.total).toBe(1);
  });

  it('thêm và khử trùng lặp bản ghi điểm danh theo recordId', () => {
    expect(offlineSyncService.getPendingAttendance()).toHaveLength(0);

    offlineSyncService.enqueueAttendanceUpdate('record-01', 'excused_absence', 'Sốt nhẹ');
    expect(offlineSyncService.getPendingAttendance()).toHaveLength(1);
    expect(offlineSyncService.getPendingAttendance()[0].status).toBe('excused_absence');

    // Cập nhật lại cùng recordId với trạng thái khác
    offlineSyncService.enqueueAttendanceUpdate('record-01', 'present', '');
    const updated = offlineSyncService.getPendingAttendance();
    expect(updated).toHaveLength(1);
    expect(updated[0].status).toBe('present');

    const counts = offlineSyncService.getPendingCounts();
    expect(counts.attendance).toBe(1);
  });

  it('không cố đồng bộ nếu thiết bị đang offline', async () => {
    Object.defineProperty(navigator, 'onLine', {
      value: false,
      configurable: true,
    });

    offlineSyncService.enqueuePointTransactions([
      {
        classId: 'class-6a6',
        studentId: 'student-02',
        points: 10,
        stars: 2,
        reason: 'Điểm 10 miệng',
        occurredAt: new Date().toISOString(),
      },
    ]);

    const result = await offlineSyncService.syncAllPendingData();
    expect(result.success).toBe(false);
    expect(result.syncedPoints).toBe(0);
    expect(offlineSyncService.getPendingPoints()).toHaveLength(1);
  });
});
