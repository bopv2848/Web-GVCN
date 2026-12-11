import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  appendPresentationNote,
  patchWinnerSpinHistory,
  awardWinnerPointsToLedger,
  buildWinnerTaskNoteLine,
  awardBattlePointsToLedger,
} from './seatingPickerRewardUtils';
import { pointsService } from '../../points/services/pointsService';
import { playPointsChime } from '../../../utils/soundNotification';
import type { WinnerStudentInfo } from '../components/RandomStudentModal';
import type { SpinHistoryItem } from '../components/PresentationSidePanel';
import type { BattleMatch } from '../types/battleTypes';
import type { Student } from '../../../types/student';

vi.mock('../../points/services/pointsService', () => ({
  pointsService: {
    createTransaction: vi.fn().mockResolvedValue({ id: 'tx-1' }),
  },
}));

vi.mock('../../../utils/soundNotification', () => ({
  playPointsChime: vi.fn(),
}));

const makeStudent = (id: string, fullName: string, groupName = 'Tổ 1'): Student => ({
  id,
  classId: 'class-6a6',
  fullName,
  gender: 'Nam',
  classRole: 'Thành viên',
  points: 0,
  stars: 0,
  groupName,
  groupColorClass: 'text-sky-600',
});

const makeHistoryItem = (id: string, studentId: string, studentName: string): SpinHistoryItem => ({
  id,
  studentId,
  studentName,
  groupName: 'Tổ 1',
  aisleName: 'TỔ 1',
  deskNumber: 1,
  time: '08:00',
});

const makeWinner = (
  student: Student,
  extra: Partial<WinnerStudentInfo> = {}
): WinnerStudentInfo => ({
  student,
  seatKey: '0_0',
  aisleName: 'TỔ 1',
  deskNumber: 1,
  ...extra,
});

describe('seatingPickerRewardUtils', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  describe('appendPresentationNote', () => {
    it('ghi dòng đầu tiên và nối thêm dòng tiếp theo bằng ký tự xuống dòng', () => {
      appendPresentationNote('class-6a6', '📌 Dòng 1');
      appendPresentationNote('class-6a6', '📌 Dòng 2');

      expect(localStorage.getItem('web_gvcn_presentation_notes_class-6a6')).toBe(
        '📌 Dòng 1\n📌 Dòng 2'
      );
    });
  });

  describe('patchWinnerSpinHistory', () => {
    it('chỉ cập nhật phần tử đầu tiên khớp học sinh khi chọn đơn', () => {
      const s1 = makeStudent('st-1', 'Nguyễn Văn An');
      const winner = makeWinner(s1);
      const prev = [
        makeHistoryItem('h1', 'st-1', 'Nguyễn Văn An'),
        makeHistoryItem('h2', 'st-1', 'Nguyễn Văn An'),
      ];

      const next = patchWinnerSpinHistory(prev, winner, { awardedPoints: 5 });
      expect(next[0].awardedPoints).toBe(5);
      expect(next[1].awardedPoints).toBeUndefined();
    });

    it('cập nhật cả 2 phần tử đầu khi chọn đôi bạn', () => {
      const s1 = makeStudent('st-1', 'Nguyễn Văn An');
      const s2 = makeStudent('st-2', 'Trần Minh Bình');
      const winner = makeWinner(s1, { partnerStudent: s2, isPair: true });
      const prev = [
        makeHistoryItem('h1', 'st-1', s1.fullName),
        makeHistoryItem('h2', 'st-2', s2.fullName),
        makeHistoryItem('h3', 'st-1', s1.fullName),
      ];

      const next = patchWinnerSpinHistory(prev, winner, { assignedTask: 'Giải bài tập 1' });
      expect(next[0].assignedTask).toBe('Giải bài tập 1');
      expect(next[1].assignedTask).toBe('Giải bài tập 1');
      expect(next[2].assignedTask).toBeUndefined();
    });

    it('cập nhật đúng các thành viên đầu danh sách khi chọn nhóm 4', () => {
      const members = [
        makeStudent('st-1', 'Em 1'),
        makeStudent('st-2', 'Em 2'),
        makeStudent('st-3', 'Em 3'),
        makeStudent('st-4', 'Em 4'),
      ];
      const winner = makeWinner(members[0], {
        isGroup4: true,
        groupStudents: members,
        groupDeskLabel: 'Bàn 1+2',
      });
      const prev = [
        makeHistoryItem('h1', 'st-1', 'Em 1'),
        makeHistoryItem('h2', 'st-2', 'Em 2'),
        makeHistoryItem('h3', 'st-3', 'Em 3'),
        makeHistoryItem('h4', 'st-4', 'Em 4'),
        makeHistoryItem('h5', 'st-1', 'Em 1 (lượt trước)'),
      ];

      const next = patchWinnerSpinHistory(prev, winner, { awardedPoints: 10 });
      expect(next.slice(0, 4).every((item) => item.awardedPoints === 10)).toBe(true);
      expect(next[4].awardedPoints).toBeUndefined();
    });
  });

  describe('awardWinnerPointsToLedger', () => {
    it('ghi 1 giao dịch sổ cái cho học sinh đơn và đảm bảo tối thiểu 1 sao', async () => {
      const s1 = makeStudent('st-1', 'Lê Ngọc Anh');
      await awardWinnerPointsToLedger('class-6a6', makeWinner(s1), 1, 'Phát biểu hay');

      expect(pointsService.createTransaction).toHaveBeenCalledTimes(1);
      expect(pointsService.createTransaction).toHaveBeenCalledWith({
        classId: 'class-6a6',
        targetType: 'student',
        studentId: 'st-1',
        points: 1,
        stars: 1,
        reason: 'Phát biểu hay',
        note: 'Thưởng trực tiếp từ Vòng quay may mắn (Lê Ngọc Anh)',
      });
      expect(playPointsChime).toHaveBeenCalledTimes(1);
    });

    it('ghi 2 giao dịch cho chế độ đôi bạn với số sao bằng floor(points / 2)', async () => {
      const s1 = makeStudent('st-1', 'An');
      const s2 = makeStudent('st-2', 'Bình');
      await awardWinnerPointsToLedger(
        'class-6a6',
        makeWinner(s1, { partnerStudent: s2, isPair: true }),
        6,
        'Thảo luận cặp tốt'
      );

      expect(pointsService.createTransaction).toHaveBeenCalledTimes(2);
      expect(pointsService.createTransaction).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ studentId: 'st-1', points: 6, stars: 3 })
      );
      expect(pointsService.createTransaction).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          studentId: 'st-2',
          points: 6,
          stars: 3,
          note: 'Thưởng trực tiếp từ Vòng quay may mắn đôi bạn (Bình)',
        })
      );
    });

    it('ghi đầy đủ giao dịch cho tất cả thành viên nhóm 4', async () => {
      const members = [
        makeStudent('st-1', 'A'),
        makeStudent('st-2', 'B'),
        makeStudent('st-3', 'C'),
        makeStudent('st-4', 'D'),
      ];
      await awardWinnerPointsToLedger(
        'class-6a6',
        makeWinner(members[0], { isGroup4: true, groupStudents: members }),
        10,
        'Nhóm xuất sắc'
      );

      expect(pointsService.createTransaction).toHaveBeenCalledTimes(4);
      expect(pointsService.createTransaction).toHaveBeenLastCalledWith(
        expect.objectContaining({
          studentId: 'st-4',
          points: 10,
          stars: 5,
          note: 'Thưởng nhóm thảo luận từ Vòng quay may mắn (D)',
        })
      );
    });
  });

  describe('buildWinnerTaskNoteLine', () => {
    it('định dạng đúng dòng ghi chú phân công cho cá nhân, đôi bạn và nhóm 4', () => {
      const s1 = makeStudent('st-1', 'An');
      const s2 = makeStudent('st-2', 'Bình');
      const s3 = makeStudent('st-3', 'Chi');

      expect(buildWinnerTaskNoteLine(makeWinner(s1), 'Đọc bài')).toBe('📌 Phân công An: Đọc bài');

      expect(
        buildWinnerTaskNoteLine(
          makeWinner(s1, { partnerStudent: s2, isPair: true }),
          'Làm bảng phụ'
        )
      ).toBe('📌 Phân công Đôi bạn (An & Bình): Làm bảng phụ');

      expect(
        buildWinnerTaskNoteLine(
          makeWinner(s1, {
            isGroup4: true,
            groupDeskLabel: 'Bàn 1-2',
            groupStudents: [s1, s2, s3],
          }),
          'Thuyết trình'
        )
      ).toBe('📌 Phân công Nhóm Bàn 1-2 (An, Bình, Chi): Thuyết trình');
    });
  });

  describe('awardBattlePointsToLedger', () => {
    const battle: BattleMatch = {
      id: 'b-1',
      label: 'Tổ 1 vs Tổ 2',
      teamA: {
        name: 'Tổ 1',
        aisleName: 'TỔ 1',
        deskLabel: 'Bàn 1',
        seatKeys: ['0_0', '0_1'],
        color: 'sky',
        students: [makeStudent('a1', 'An'), makeStudent('a2', 'Bình')],
      },
      teamB: {
        name: 'Tổ 2',
        aisleName: 'TỔ 2',
        deskLabel: 'Bàn 1',
        seatKeys: ['0_2'],
        color: 'amber',
        students: [makeStudent('b1', 'Cường')],
      },
    };

    it('chỉ cộng điểm cho đội thắng (teamA) và ghi nhật ký đối kháng', async () => {
      await awardBattlePointsToLedger('class-6a6', battle, 'teamA', 5, 'Thắng đối kháng');

      expect(pointsService.createTransaction).toHaveBeenCalledTimes(2);
      expect(pointsService.createTransaction).toHaveBeenCalledWith(
        expect.objectContaining({ studentId: 'a1', points: 5, stars: 2 })
      );
      expect(playPointsChime).toHaveBeenCalledTimes(1);
      expect(localStorage.getItem('web_gvcn_presentation_notes_class-6a6')).toContain(
        '⚔️ Đối kháng: Tổ 1 vs Tổ 2 ➔ Tổ 1 THẮNG (+5đ)'
      );
    });

    it('cộng điểm cho cả 2 đội khi chọn kết quả hòa (both)', async () => {
      await awardBattlePointsToLedger('class-6a6', battle, 'both', 4, 'Hòa kịch tính');

      expect(pointsService.createTransaction).toHaveBeenCalledTimes(3);
      expect(localStorage.getItem('web_gvcn_presentation_notes_class-6a6')).toContain(
        '⚔️ Đối kháng: Tổ 1 vs Tổ 2 ➔ HÒA NHAU (+4đ)'
      );
    });
  });
});
