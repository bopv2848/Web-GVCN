import { pointsService } from '../../points/services/pointsService';
import { playPointsChime } from '../../../utils/soundNotification';
import type { WinnerStudentInfo } from '../components/RandomStudentModal';
import type { SpinHistoryItem } from '../components/PresentationSidePanel';
import type { BattleMatch } from '../types/battleTypes';

export function appendPresentationNote(classId: string, line: string): void {
  try {
    const noteKey = `web_gvcn_presentation_notes_${classId}`;
    const currentNotes = localStorage.getItem(noteKey) || '';
    localStorage.setItem(noteKey, currentNotes ? `${currentNotes}\n${line}` : line);
  } catch (err) {
    console.error('Lỗi khi ghi nhật ký vào bảng dặn dò:', err);
  }
}

export function patchWinnerSpinHistory(
  prev: SpinHistoryItem[],
  winner: WinnerStudentInfo,
  patch: Partial<Pick<SpinHistoryItem, 'awardedPoints' | 'assignedTask'>>
): SpinHistoryItem[] {
  return prev.map((item, idx) => {
    if (winner.isGroup4 && winner.groupStudents) {
      const ids = new Set(winner.groupStudents.map((s) => s.id));
      if (ids.has(item.studentId) && idx < winner.groupStudents.length) {
        return { ...item, ...patch };
      }
    } else if (winner.isPair && winner.partnerStudent) {
      if (
        (idx === 0 || idx === 1) &&
        (item.studentId === winner.student.id || item.studentId === winner.partnerStudent.id)
      ) {
        return { ...item, ...patch };
      }
    } else if (idx === 0 && item.studentId === winner.student.id) {
      return { ...item, ...patch };
    }
    return item;
  });
}

export async function awardWinnerPointsToLedger(
  classId: string,
  winner: WinnerStudentInfo,
  points: number,
  reason: string
): Promise<void> {
  const stars = Math.max(1, Math.floor(points / 2));

  if (winner.isGroup4 && winner.groupStudents) {
    for (const st of winner.groupStudents) {
      await pointsService.createTransaction({
        classId,
        targetType: 'student',
        studentId: st.id,
        points,
        stars,
        reason,
        note: `Thưởng nhóm thảo luận từ Vòng quay may mắn (${st.fullName})`,
      });
    }
  } else {
    await pointsService.createTransaction({
      classId,
      targetType: 'student',
      studentId: winner.student.id,
      points,
      stars,
      reason,
      note: `Thưởng trực tiếp từ Vòng quay may mắn (${winner.student.fullName})`,
    });

    if (winner.isPair && winner.partnerStudent) {
      await pointsService.createTransaction({
        classId,
        targetType: 'student',
        studentId: winner.partnerStudent.id,
        points,
        stars,
        reason,
        note: `Thưởng trực tiếp từ Vòng quay may mắn đôi bạn (${winner.partnerStudent.fullName})`,
      });
    }
  }

  playPointsChime();
}

export function buildWinnerTaskNoteLine(winner: WinnerStudentInfo, taskText: string): string {
  let targetName = winner.student.fullName;
  if (winner.isGroup4 && winner.groupStudents) {
    targetName = `Nhóm ${winner.groupDeskLabel || ''} (${winner.groupStudents.map((s) => s.fullName).join(', ')})`;
  } else if (winner.isPair && winner.partnerStudent) {
    targetName = `Đôi bạn (${winner.student.fullName} & ${winner.partnerStudent.fullName})`;
  }
  return `📌 Phân công ${targetName}: ${taskText}`;
}

export async function awardBattlePointsToLedger(
  classId: string,
  battle: BattleMatch,
  team: 'teamA' | 'teamB' | 'both',
  points: number,
  reason: string
): Promise<void> {
  const studentsToAward =
    team === 'teamA'
      ? battle.teamA.students
      : team === 'teamB'
      ? battle.teamB.students
      : [...battle.teamA.students, ...battle.teamB.students];

  for (const st of studentsToAward) {
    await pointsService.createTransaction({
      classId,
      targetType: 'student',
      studentId: st.id,
      points,
      stars: Math.max(1, Math.floor(points / 2)),
      reason,
      note: `Thưởng thi đấu đối kháng (${st.fullName})`,
    });
  }

  playPointsChime();

  const winText =
    team === 'teamA'
      ? `${battle.teamA.name} THẮNG`
      : team === 'teamB'
      ? `${battle.teamB.name} THẮNG`
      : 'HÒA NHAU';
  appendPresentationNote(classId, `⚔️ Đối kháng: ${battle.label} ➔ ${winText} (+${points}đ)`);
}
