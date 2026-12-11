import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getMonthlyAttendanceReport, checkEpidemicAlert } from './attendanceReportService';
import { supabase } from '../../../services/supabaseClient';
import { studentService } from '../../students/services/studentService';
import type { Student, Group } from '../../../types/student';

vi.mock('../../../services/supabaseClient', () => ({
  supabase: {
    from: vi.fn(),
  },
}));

vi.mock('../../students/services/studentService', () => ({
  studentService: {
    getStudents: vi.fn(),
    getGroups: vi.fn(),
  },
}));

const makeStudent = (id: string, fullName: string, groupId: string, groupName: string): Student => ({
  id,
  classId: 'class-6a6',
  fullName,
  gender: 'Nam',
  classRole: 'Thành viên',
  points: 0,
  stars: 0,
  groupId,
  groupName,
  groupColorClass: 'text-sky-600',
});

const groupsMock: Group[] = [
  { id: 'g1', classId: 'class-6a6', name: 'Tổ 1', orderIndex: 1, colorClass: 'text-sky-600' },
  { id: 'g2', classId: 'class-6a6', name: 'Tổ 2', orderIndex: 2, colorClass: 'text-emerald-600' },
];

const studentsMock: Student[] = [
  makeStudent('s1', 'Nguyễn Văn An', 'g1', 'Tổ 1'),
  makeStudent('s2', 'Trần Thị Bình', 'g1', 'Tổ 1'),
  makeStudent('s3', 'Lê Văn Cường', 'g2', 'Tổ 2'),
  makeStudent('s4', 'Phạm Thị Dung', 'g2', 'Tổ 2'),
];

describe('attendanceReportService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(studentService.getStudents).mockResolvedValue(studentsMock);
    vi.mocked(studentService.getGroups).mockResolvedValue(groupsMock);
  });

  describe('getMonthlyAttendanceReport', () => {
    it('tính chính xác tỷ lệ chuyên cần, xếp hạng tổ, học sinh cần lưu ý và top lý do vắng', async () => {
      const sessions = [
        { id: 'ses-1', session_date: '2026-10-01', session_type: 'morning' },
        { id: 'ses-2', session_date: '2026-10-02', session_type: 'morning' },
      ];
      const records = [
        { session_id: 'ses-1', student_id: 's1', status: 'present', note: null },
        { session_id: 'ses-1', student_id: 's2', status: 'unexcused_absence', note: 'Ngủ quên' },
        { session_id: 'ses-1', student_id: 's3', status: 'present', note: null },
        { session_id: 'ses-1', student_id: 's4', status: 'present', note: null },
        { session_id: 'ses-2', student_id: 's1', status: 'present', note: null },
        { session_id: 'ses-2', student_id: 's2', status: 'excused_absence', note: '🤒 Sốt cao' },
        { session_id: 'ses-2', student_id: 's3', status: 'late', note: 'Kẹt xe' },
        { session_id: 'ses-2', student_id: 's4', status: 'present', note: null },
      ];

      vi.mocked(supabase.from).mockImplementation((table: string) => {
        if (table === 'attendance_sessions') {
          return {
            select: () => ({
              eq: () => ({
                gte: () => ({
                  lte: () => ({
                    order: vi.fn().mockResolvedValue({ data: sessions, error: null }),
                  }),
                }),
              }),
            }),
          } as unknown as ReturnType<typeof supabase.from>;
        }
        return {
          select: () => ({
            in: vi.fn().mockResolvedValue({ data: records, error: null }),
          }),
        } as unknown as ReturnType<typeof supabase.from>;
      });

      const report = await getMonthlyAttendanceReport('class-6a6', 2026, 10);

      expect(report.totalSessions).toBe(2);
      expect(report.totalStudents).toBe(4);
      // 6/8 lượt có mặt hoặc đi muộn => 75%
      expect(report.overallRate).toBe(75);
      // Tổ 2 (100%) xếp hạng 1, Tổ 1 (50%) xếp hạng 2
      expect(report.groupStats[0].groupName).toBe('Tổ 2');
      expect(report.groupStats[0].rank).toBe(1);
      expect(report.groupStats[1].groupName).toBe('Tổ 1');
      expect(report.groupStats[1].attendanceRate).toBe(50);
      // s2 nghỉ không phép >= 1 => lọt danh sách cần lưu ý
      expect(report.atRiskStudents.map((s) => s.studentId)).toEqual(['s2']);
      expect(report.topAbsenceReasons.length).toBeGreaterThanOrEqual(2);
      expect(report.dailyTrends).toHaveLength(2);
    });
  });

  describe('checkEpidemicAlert', () => {
    const mockEpidemicQueries = (
      sessions: Array<{ id: string; session_date: string; session_type: string }>,
      records: Array<{
        id: string;
        session_id: string;
        student_id: string;
        status: string;
        note: string | null;
      }>
    ) => {
      vi.mocked(supabase.from).mockImplementation((table: string) => {
        if (table === 'attendance_sessions') {
          return {
            select: () => ({
              eq: () => ({
                gte: () => ({
                  lte: vi.fn().mockResolvedValue({ data: sessions, error: null }),
                }),
              }),
            }),
          } as unknown as ReturnType<typeof supabase.from>;
        }
        return {
          select: () => ({
            in: () => ({
              in: vi.fn().mockResolvedValue({ data: records, error: null }),
            }),
          }),
        } as unknown as ReturnType<typeof supabase.from>;
      });
    };

    it('phát hiện mức critical khi có >= 4 học sinh khác nhau nghỉ ốm và khử trùng lặp nhiều ngày cùng 1 em', async () => {
      mockEpidemicQueries(
        [
          { id: 'ses-1', session_date: '2026-10-08', session_type: 'morning' },
          { id: 'ses-2', session_date: '2026-10-09', session_type: 'morning' },
        ],
        [
          { id: 'r1', session_id: 'ses-1', student_id: 's1', status: 'excused_absence', note: 'Sốt cúm' },
          { id: 'r2', session_id: 'ses-2', student_id: 's1', status: 'excused_absence', note: 'Vẫn sốt cao' },
          { id: 'r3', session_id: 'ses-1', student_id: 's2', status: 'excused_absence', note: 'Đau mắt đỏ' },
          { id: 'r4', session_id: 'ses-2', student_id: 's3', status: 'excused_absence', note: 'Đi khám viện 🏥' },
          { id: 'r5', session_id: 'ses-2', student_id: 's4', status: 'excused_absence', note: 'Tiêu chảy nhẹ' },
        ]
      );

      const alert = await checkEpidemicAlert('class-6a6', '2026-10-10');

      expect(alert.level).toBe('critical');
      expect(alert.sickStudentCount).toBe(4);
      const s1Entry = alert.sickStudents.find((s) => s.studentId === 's1');
      expect(s1Entry?.dates).toEqual(['2026-10-08', '2026-10-09']);
      expect(alert.dominantSymptoms.map((d) => d.symptom)).toContain('Đau mắt đỏ');
      expect(alert.dominantSymptoms.map((d) => d.symptom)).toContain('Khám bệnh / Nằm viện');
    });

    it('phát hiện mức warning khi có đúng 3 học sinh ốm và bỏ qua lý do không phải bệnh dịch', async () => {
      mockEpidemicQueries(
        [{ id: 'ses-1', session_date: '2026-10-09', session_type: 'morning' }],
        [
          { id: 'r1', session_id: 'ses-1', student_id: 's1', status: 'excused_absence', note: 'Ốm sốt' },
          { id: 'r2', session_id: 'ses-1', student_id: 's2', status: 'excused_absence', note: 'Cảm cúm' },
          { id: 'r3', session_id: 'ses-1', student_id: 's3', status: 'excused_absence', note: 'Thủy đậu' },
          { id: 'r4', session_id: 'ses-1', student_id: 's4', status: 'excused_absence', note: 'Việc gia đình' },
        ]
      );

      const alert = await checkEpidemicAlert('class-6a6', '2026-10-10');
      expect(alert.level).toBe('warning');
      expect(alert.sickStudentCount).toBe(3);
    });

    it('trả về mức none an toàn khi không có phiên điểm danh trong 7 ngày', async () => {
      mockEpidemicQueries([], []);
      const alert = await checkEpidemicAlert('class-6a6', '2026-10-10');
      expect(alert.level).toBe('none');
      expect(alert.sickStudentCount).toBe(0);
    });
  });
});
