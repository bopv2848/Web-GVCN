import { useState, useMemo, useEffect, type MutableRefObject } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import type { SeatAssignmentWithStudent } from '../../../types/seating';
import type { Student } from '../../../types/student';
import type { BattleMatch } from '../types/battleTypes';
import type { SpinHistoryItem } from '../components/PresentationSidePanel';
import type { WinnerStudentInfo } from '../components/RandomStudentModal';
import type { AisleDefinition } from '../utils/seatingLayoutHelpers';
import {
  buildOccupiedSeats,
  buildOccupiedPairs,
  buildOccupiedGroups,
  buildOccupiedBattles,
  filterEligibleSeats,
  filterEligiblePairs,
  filterEligibleGroups,
  filterEligibleBattles,
} from '../utils/seatingRandomPickerUtils';
import { pointsService } from '../../points/services/pointsService';
import { seatingRemoteService } from '../services/seatingRemoteService';
import { playTickSound, playWinnerFanfare, playPointsChime } from '../../../utils/soundNotification';
import { confirmDialog, showToast } from '../../../services/feedbackService';

export type SeatingPickMode = 'single' | 'pair' | 'group4' | 'battle';

interface UseSeatingRandomPickerParams {
  classId: string;
  aisles: AisleDefinition[];
  totalRows: number;
  assignmentGrid: Map<string, SeatAssignmentWithStudent>;
  allClassStudents: Student[];
  remoteChannelRef: MutableRefObject<RealtimeChannel | null>;
}

export const useSeatingRandomPicker = ({
  classId,
  aisles,
  totalRows,
  assignmentGrid,
  allClassStudents,
  remoteChannelRef,
}: UseSeatingRandomPickerParams) => {
  const [isSpinning, setIsSpinning] = useState(false);
  const [highlightedSeatKey, setHighlightedSeatKey] = useState<string | null>(null);
  const [winnerSeatKey, setWinnerSeatKey] = useState<string | null>(null);
  const [winnerStudent, setWinnerStudent] = useState<WinnerStudentInfo | null>(null);
  const [isWinnerModalOpen, setIsWinnerModalOpen] = useState(false);

  const [pickMode, setPickMode] = useState<SeatingPickMode>('single');
  const [currentBattle, setCurrentBattle] = useState<BattleMatch | null>(null);
  const [isBattleModalOpen, setIsBattleModalOpen] = useState(false);
  const [isCalledDrawerOpen, setIsCalledDrawerOpen] = useState(false);

  const [autoResetOnModeChange, setAutoResetOnModeChange] = useState<boolean>(() => {
    try {
      return localStorage.getItem('web_gvcn_auto_reset_on_mode_change') === 'true';
    } catch {
      return false;
    }
  });

  const [filterGroup, setFilterGroup] = useState<string>('all');
  const [filterGender, setFilterGender] = useState<string>('all');
  const [excludeCalled, setExcludeCalled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('web_gvcn_exclude_called') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('web_gvcn_exclude_called', String(excludeCalled));
    } catch {
      // ignore
    }
  }, [excludeCalled]);

  const [spinHistory, setSpinHistory] = useState<SpinHistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(`web_gvcn_spin_history_${classId}`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(`web_gvcn_spin_history_${classId}`, JSON.stringify(spinHistory));
    } catch {
      // ignore
    }
  }, [spinHistory, classId]);

  const handleToggleAutoResetOnModeChange = () => {
    setAutoResetOnModeChange((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('web_gvcn_auto_reset_on_mode_change', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handlePickModeChange = (newMode: SeatingPickMode) => {
    setPickMode(newMode);
    if (autoResetOnModeChange) {
      setSpinHistory([]);
    }
  };

  const handleClearSpinHistory = async () => {
    if (spinHistory.length === 0) return;
    const confirmed = await confirmDialog(
      'Thầy có muốn làm mới danh sách học sinh đã gọi để bốc thăm lại từ đầu không?'
    );
    if (confirmed) {
      setSpinHistory([]);
    }
  };

  const handleRemoveFromSpinHistory = (historyId: string) => {
    setSpinHistory((prev) => prev.filter((item) => item.id !== historyId));
  };

  const handleAwardCalledStudentPoints = async (
    studentId: string,
    studentName: string,
    points: number,
    reason: string
  ) => {
    try {
      await pointsService.createTransaction({
        classId,
        targetType: 'student',
        studentId,
        points,
        stars: points > 0 ? Math.max(1, Math.floor(points / 2)) : 0,
        reason,
        note: `Cộng/trừ từ Bảng danh sách bốc thăm (${studentName})`,
      });

      if (points > 0) {
        playPointsChime();
      }

      setSpinHistory((prev) =>
        prev.map((item) =>
          item.studentId === studentId
            ? { ...item, awardedPoints: (item.awardedPoints || 0) + points }
            : item
        )
      );

      const sign = points > 0 ? `+${points}` : `${points}`;
      showToast(
        `⭐ Đã ${points > 0 ? 'cộng' : 'trừ'} ${sign} điểm cho ${studentName}! (${reason})`,
        points > 0 ? 'success' : 'warning',
        { durationMs: 3000 }
      );
    } catch (err) {
      console.error('Lỗi khi cập nhật điểm cho học sinh từ Bảng bốc thăm:', err);
    }
  };

  const groupsList = useMemo(() => {
    const set = new Set<string>();
    allClassStudents.forEach((s) => {
      if (s.groupName) set.add(s.groupName);
    });
    const list = Array.from(set).sort();
    return list.length > 0 ? list : ['Tổ 1', 'Tổ 2', 'Tổ 3', 'Tổ 4'];
  }, [allClassStudents]);

  const occupiedSeats = useMemo(
    () => buildOccupiedSeats(aisles, totalRows, assignmentGrid),
    [aisles, totalRows, assignmentGrid]
  );

  const occupiedPairs = useMemo(
    () => buildOccupiedPairs(aisles, totalRows, assignmentGrid),
    [aisles, totalRows, assignmentGrid]
  );

  const occupiedGroups = useMemo(
    () => buildOccupiedGroups(aisles, totalRows, assignmentGrid),
    [aisles, totalRows, assignmentGrid]
  );

  const calledStudentIds = useMemo(
    () => new Set(spinHistory.map((item) => item.studentId)),
    [spinHistory]
  );

  const filterCriteria = useMemo(
    () => ({ filterGroup, filterGender, excludeCalled, calledStudentIds }),
    [filterGroup, filterGender, excludeCalled, calledStudentIds]
  );

  const eligibleSeats = useMemo(
    () => filterEligibleSeats(occupiedSeats, filterCriteria),
    [occupiedSeats, filterCriteria]
  );

  const eligiblePairs = useMemo(
    () => filterEligiblePairs(occupiedPairs, filterCriteria),
    [occupiedPairs, filterCriteria]
  );

  const eligibleGroups = useMemo(
    () => filterEligibleGroups(occupiedGroups, filterCriteria),
    [occupiedGroups, filterCriteria]
  );

  const occupiedBattles = useMemo(() => buildOccupiedBattles(occupiedPairs), [occupiedPairs]);

  const eligibleBattles = useMemo(
    () => filterEligibleBattles(occupiedBattles, filterCriteria),
    [occupiedBattles, filterCriteria]
  );

  const runSpinAnimation = (
    pickRandomHighlightKey: () => string,
    finalKey: string,
    onFinish: () => void
  ) => {
    const totalSteps = 16;
    let step = 0;

    const runStep = () => {
      if (step < totalSteps) {
        setHighlightedSeatKey(pickRandomHighlightKey());
        playTickSound();
        step++;
        const delay = step > 11 ? 220 : step > 6 ? 130 : 70;
        setTimeout(runStep, delay);
      } else {
        setHighlightedSeatKey(finalKey);
        setWinnerSeatKey(finalKey);
        setIsSpinning(false);
        playWinnerFanfare();
        onFinish();
      }
    };

    runStep();
  };

  const handleStartRandomPick = async (overrideMode?: SeatingPickMode) => {
    if (isSpinning) return;
    const activePickMode = overrideMode || pickMode;
    if (overrideMode && overrideMode !== pickMode) {
      setPickMode(overrideMode);
    }

    if (remoteChannelRef.current) {
      seatingRemoteService.broadcastSpinStarted(remoteChannelRef.current, activePickMode);
    }

    const timeStr = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

    if (activePickMode === 'battle') {
      if (occupiedBattles.length === 0) {
        showToast('Chưa có đủ bàn học sinh ở 2 dãy khác nhau để tạo cặp đấu đối kháng!', 'warning');
        return;
      }
      if (eligibleBattles.length === 0) {
        showToast(
          '⚠️ Không có cặp đấu đối kháng nào phù hợp với bộ lọc hiện tại! Thầy vui lòng chọn lại bộ lọc hoặc bấm "Làm mới vòng".',
          'warning'
        );
        return;
      }

      setIsSpinning(true);
      setWinnerSeatKey(null);
      setWinnerStudent(null);
      setCurrentBattle(null);
      setIsWinnerModalOpen(false);
      setIsBattleModalOpen(false);

      const battlesWithUncalled = eligibleBattles.map((b) => {
        const uncalledA = b.teamA.students.filter((s) => !calledStudentIds.has(s.id)).length;
        const uncalledB = b.teamB.students.filter((s) => !calledStudentIds.has(s.id)).length;
        return { battle: b, uncalledCount: uncalledA + uncalledB, uncalledA, uncalledB };
      });
      const maxUncalled = Math.max(0, ...battlesWithUncalled.map((x) => x.uncalledCount));
      const pool =
        maxUncalled > 0
          ? battlesWithUncalled.filter((x) => x.uncalledCount === maxUncalled)
          : battlesWithUncalled;
      const chosenMeta = pool[Math.floor(Math.random() * pool.length)];
      const chosenBattle: BattleMatch = {
        ...chosenMeta.battle,
        uncalledCountTeamA: chosenMeta.uncalledA,
        uncalledCountTeamB: chosenMeta.uncalledB,
      };
      const allSeatKeys = `${chosenBattle.teamA.seatKeys.join(',')},${chosenBattle.teamB.seatKeys.join(',')}`;

      runSpinAnimation(
        () => {
          const rand = occupiedBattles[Math.floor(Math.random() * occupiedBattles.length)];
          return `${rand.teamA.seatKeys.join(',')},${rand.teamB.seatKeys.join(',')}`;
        },
        allSeatKeys,
        () => {
          setCurrentBattle(chosenBattle);
          if (remoteChannelRef.current) {
            const firstStudent = chosenBattle.teamA.students[0];
            seatingRemoteService.broadcastSpinResult(remoteChannelRef.current, {
              student: {
                id: firstStudent.id,
                fullName: firstStudent.fullName,
                gender: firstStudent.gender,
                groupName: firstStudent.groupName,
              },
              isBattle: true,
              battleInfo: {
                label: chosenBattle.label,
                teamAName: `${chosenBattle.teamA.aisleName} (${chosenBattle.teamA.students.map((s) => s.fullName).join(', ')})`,
                teamBName: `${chosenBattle.teamB.aisleName} (${chosenBattle.teamB.students.map((s) => s.fullName).join(', ')})`,
              },
            });
          }

          const allStudents = [...chosenBattle.teamA.students, ...chosenBattle.teamB.students];
          const historyItems: SpinHistoryItem[] = allStudents.map((st, i) => ({
            id: `spin_${Date.now() + i}_${st.id}`,
            studentId: st.id,
            studentName: st.fullName,
            groupName: st.groupName,
            aisleName: chosenBattle.teamA.students.some((s) => s.id === st.id)
              ? chosenBattle.teamA.aisleName
              : chosenBattle.teamB.aisleName,
            deskNumber: chosenBattle.teamA.students.some((s) => s.id === st.id) ? 1 : 2,
            time: timeStr,
          }));
          setSpinHistory((prev) => [...historyItems, ...prev]);
          setTimeout(() => setIsBattleModalOpen(true), 350);
        }
      );
      return;
    }

    if (activePickMode === 'group4') {
      if (occupiedGroups.length === 0) {
        showToast(
          'Chưa có nhóm nào (tối thiểu 2 học sinh ngồi ở 2 bàn ghép trên - dưới) để bốc thăm nhóm 4!',
          'warning'
        );
        return;
      }
      if (eligibleGroups.length === 0) {
        showToast(
          '⚠️ Không có nhóm nào phù hợp với bộ lọc hiện tại! Thầy vui lòng chọn lại bộ lọc hoặc bấm "Làm mới vòng".',
          'warning'
        );
        return;
      }

      setIsSpinning(true);
      setWinnerSeatKey(null);
      setWinnerStudent(null);
      setIsWinnerModalOpen(false);

      const groupsWithUncalled = eligibleGroups.map((g) => ({
        group: g,
        uncalledCount: g.students.filter((s) => !calledStudentIds.has(s.id)).length,
      }));
      const maxUncalled = Math.max(0, ...groupsWithUncalled.map((x) => x.uncalledCount));
      const pool =
        maxUncalled > 0
          ? groupsWithUncalled.filter((x) => x.uncalledCount === maxUncalled).map((x) => x.group)
          : eligibleGroups;
      const chosenGroup = pool[Math.floor(Math.random() * pool.length)];
      const uncalledCount = chosenGroup.students.filter((s) => !calledStudentIds.has(s.id)).length;

      runSpinAnimation(
        () => occupiedGroups[Math.floor(Math.random() * occupiedGroups.length)].seatKeys.join(','),
        chosenGroup.seatKeys.join(','),
        () => {
          setWinnerStudent({
            student: chosenGroup.students[0],
            seatKey: chosenGroup.seatKeys[0],
            aisleName: chosenGroup.aisleName,
            deskNumber: chosenGroup.deskStart,
            isGroup4: true,
            groupStudents: chosenGroup.students,
            groupDeskLabel: chosenGroup.label,
            uncalledCount,
            totalMembers: chosenGroup.students.length,
          });
          if (remoteChannelRef.current) {
            seatingRemoteService.broadcastSpinResult(remoteChannelRef.current, {
              student: {
                id: chosenGroup.students[0].id,
                fullName: chosenGroup.students[0].fullName,
                gender: chosenGroup.students[0].gender,
                groupName: chosenGroup.students[0].groupName,
                classRole: chosenGroup.students[0].classRole,
                avatarUrl: chosenGroup.students[0].avatarUrl || undefined,
              },
              isGroup4: true,
              groupStudents: chosenGroup.students.map((s) => ({
                id: s.id,
                fullName: s.fullName,
                groupName: s.groupName,
              })),
            });
          }
          const groupHistoryItems: SpinHistoryItem[] = chosenGroup.students.map((st, i) => ({
            id: `spin_${Date.now() + i}_${st.id}`,
            studentId: st.id,
            studentName: st.fullName,
            groupName: st.groupName,
            aisleName: chosenGroup.aisleName,
            deskNumber: chosenGroup.deskStart,
            time: timeStr,
          }));
          setSpinHistory((prev) => [...groupHistoryItems, ...prev]);
          setTimeout(() => setIsWinnerModalOpen(true), 350);
        }
      );
      return;
    }

    if (activePickMode === 'pair') {
      if (occupiedPairs.length === 0) {
        showToast(
          'Chưa có bàn nào có đủ 2 học sinh ngồi cạnh nhau trên sơ đồ để bốc thăm đôi bạn!',
          'warning'
        );
        return;
      }
      if (eligiblePairs.length === 0) {
        showToast(
          '⚠️ Không có bàn đôi nào phù hợp với bộ lọc hiện tại! Thầy vui lòng chọn lại bộ lọc hoặc bấm "Làm mới vòng".',
          'warning'
        );
        return;
      }

      setIsSpinning(true);
      setWinnerSeatKey(null);
      setWinnerStudent(null);
      setIsWinnerModalOpen(false);

      const pairsWithUncalled = eligiblePairs.map((p) => ({
        pair: p,
        uncalledCount:
          (calledStudentIds.has(p.leftStudent.id) ? 0 : 1) +
          (calledStudentIds.has(p.rightStudent.id) ? 0 : 1),
      }));
      const maxUncalled = Math.max(0, ...pairsWithUncalled.map((x) => x.uncalledCount));
      const pool =
        maxUncalled > 0
          ? pairsWithUncalled.filter((x) => x.uncalledCount === maxUncalled).map((x) => x.pair)
          : eligiblePairs;
      const chosenPair = pool[Math.floor(Math.random() * pool.length)];
      const uncalledCount =
        (calledStudentIds.has(chosenPair.leftStudent.id) ? 0 : 1) +
        (calledStudentIds.has(chosenPair.rightStudent.id) ? 0 : 1);

      runSpinAnimation(
        () => {
          const rand = occupiedPairs[Math.floor(Math.random() * occupiedPairs.length)];
          return `${rand.leftSeatKey},${rand.rightSeatKey}`;
        },
        `${chosenPair.leftSeatKey},${chosenPair.rightSeatKey}`,
        () => {
          setWinnerStudent({
            student: chosenPair.leftStudent,
            seatKey: chosenPair.leftSeatKey,
            aisleName: chosenPair.aisleName,
            deskNumber: chosenPair.deskNumber,
            partnerStudent: chosenPair.rightStudent,
            partnerSeatKey: chosenPair.rightSeatKey,
            isPair: true,
            uncalledCount,
            totalMembers: 2,
          });
          if (remoteChannelRef.current) {
            seatingRemoteService.broadcastSpinResult(remoteChannelRef.current, {
              student: {
                id: chosenPair.leftStudent.id,
                fullName: chosenPair.leftStudent.fullName,
                gender: chosenPair.leftStudent.gender,
                groupName: chosenPair.leftStudent.groupName,
                classRole: chosenPair.leftStudent.classRole,
                avatarUrl: chosenPair.leftStudent.avatarUrl || undefined,
              },
              isPair: true,
              partnerStudent: {
                id: chosenPair.rightStudent.id,
                fullName: chosenPair.rightStudent.fullName,
                gender: chosenPair.rightStudent.gender,
                groupName: chosenPair.rightStudent.groupName,
                classRole: chosenPair.rightStudent.classRole,
                avatarUrl: chosenPair.rightStudent.avatarUrl || undefined,
              },
            });
          }
          setSpinHistory((prev) => [
            {
              id: `spin_${Date.now()}_${chosenPair.leftStudent.id}`,
              studentId: chosenPair.leftStudent.id,
              studentName: chosenPair.leftStudent.fullName,
              groupName: chosenPair.leftStudent.groupName,
              aisleName: chosenPair.aisleName,
              deskNumber: chosenPair.deskNumber,
              time: timeStr,
            },
            {
              id: `spin_${Date.now() + 1}_${chosenPair.rightStudent.id}`,
              studentId: chosenPair.rightStudent.id,
              studentName: chosenPair.rightStudent.fullName,
              groupName: chosenPair.rightStudent.groupName,
              aisleName: chosenPair.aisleName,
              deskNumber: chosenPair.deskNumber,
              time: timeStr,
            },
            ...prev,
          ]);
          setTimeout(() => setIsWinnerModalOpen(true), 350);
        }
      );
      return;
    }

    // Chế độ Cá nhân (Single)
    if (occupiedSeats.length === 0) {
      showToast('Chưa có học sinh nào trên sơ đồ để bốc thăm!', 'warning');
      return;
    }

    if (eligibleSeats.length === 0) {
      if (excludeCalled && calledStudentIds.size > 0) {
        const confirmed = await confirmDialog({
          title: 'Đã gọi hết cả lớp',
          message:
            'Tất cả học sinh trong lớp đã được gọi phát biểu!\nThầy có muốn tự động làm mới danh sách đã gọi để bắt đầu vòng bốc thăm mới ngay không?',
          confirmLabel: 'Làm mới vòng quay',
          variant: 'default',
        });
        if (confirmed) {
          setSpinHistory([]);
          return;
        }
      }
      showToast(
        'Không có học sinh nào phù hợp với bộ lọc hiện tại! Thầy vui lòng chọn lại bộ lọc hoặc bấm nút làm mới danh sách đã gọi.',
        'warning'
      );
      return;
    }

    setIsSpinning(true);
    setWinnerSeatKey(null);
    setWinnerStudent(null);
    setIsWinnerModalOpen(false);

    const chosen = eligibleSeats[Math.floor(Math.random() * eligibleSeats.length)];
    runSpinAnimation(
      () => occupiedSeats[Math.floor(Math.random() * occupiedSeats.length)].key,
      chosen.key,
      () => {
        setWinnerStudent({
          student: chosen.student,
          seatKey: chosen.key,
          aisleName: chosen.aisleName,
          deskNumber: chosen.deskNumber,
          isPair: false,
          uncalledCount: calledStudentIds.has(chosen.student.id) ? 0 : 1,
          totalMembers: 1,
        });
        if (remoteChannelRef.current) {
          seatingRemoteService.broadcastSpinResult(remoteChannelRef.current, {
            student: {
              id: chosen.student.id,
              fullName: chosen.student.fullName,
              gender: chosen.student.gender,
              groupName: chosen.student.groupName,
              classRole: chosen.student.classRole,
              avatarUrl: chosen.student.avatarUrl || undefined,
            },
            isPair: false,
          });
        }
        setSpinHistory((prev) => [
          {
            id: `spin_${Date.now()}_${chosen.student.id}`,
            studentId: chosen.student.id,
            studentName: chosen.student.fullName,
            groupName: chosen.student.groupName,
            aisleName: chosen.aisleName,
            deskNumber: chosen.deskNumber,
            time: timeStr,
          },
          ...prev,
        ]);
        setTimeout(() => setIsWinnerModalOpen(true), 350);
      }
    );
  };

  const handleAwardPoints = async (points: number, reason: string) => {
    if (!winnerStudent) return;
    try {
      if (winnerStudent.isGroup4 && winnerStudent.groupStudents) {
        for (const st of winnerStudent.groupStudents) {
          await pointsService.createTransaction({
            classId,
            targetType: 'student',
            studentId: st.id,
            points,
            stars: Math.max(1, Math.floor(points / 2)),
            reason,
            note: `Thưởng nhóm thảo luận từ Vòng quay may mắn (${st.fullName})`,
          });
        }
      } else {
        await pointsService.createTransaction({
          classId,
          targetType: 'student',
          studentId: winnerStudent.student.id,
          points,
          stars: Math.max(1, Math.floor(points / 2)),
          reason,
          note: `Thưởng trực tiếp từ Vòng quay may mắn (${winnerStudent.student.fullName})`,
        });

        if (winnerStudent.isPair && winnerStudent.partnerStudent) {
          await pointsService.createTransaction({
            classId,
            targetType: 'student',
            studentId: winnerStudent.partnerStudent.id,
            points,
            stars: Math.max(1, Math.floor(points / 2)),
            reason,
            note: `Thưởng trực tiếp từ Vòng quay may mắn đôi bạn (${winnerStudent.partnerStudent.fullName})`,
          });
        }
      }

      playPointsChime();
      setSpinHistory((prev) =>
        prev.map((item, idx) => {
          if (winnerStudent.isGroup4 && winnerStudent.groupStudents) {
            const ids = new Set(winnerStudent.groupStudents.map((s) => s.id));
            if (ids.has(item.studentId) && idx < winnerStudent.groupStudents.length) {
              return { ...item, awardedPoints: points };
            }
          } else if (winnerStudent.isPair && winnerStudent.partnerStudent) {
            if (
              (idx === 0 || idx === 1) &&
              (item.studentId === winnerStudent.student.id ||
                item.studentId === winnerStudent.partnerStudent.id)
            ) {
              return { ...item, awardedPoints: points };
            }
          } else if (idx === 0 && item.studentId === winnerStudent.student.id) {
            return { ...item, awardedPoints: points };
          }
          return item;
        })
      );
    } catch (err) {
      console.error('Lỗi khi cộng điểm thi đua:', err);
    }
  };

  const handleAssignTask = (taskText: string) => {
    if (!winnerStudent) return;

    setSpinHistory((prev) =>
      prev.map((item, idx) => {
        if (winnerStudent.isGroup4 && winnerStudent.groupStudents) {
          const ids = new Set(winnerStudent.groupStudents.map((s) => s.id));
          if (ids.has(item.studentId) && idx < winnerStudent.groupStudents.length) {
            return { ...item, assignedTask: taskText };
          }
        } else if (winnerStudent.isPair && winnerStudent.partnerStudent) {
          if (
            (idx === 0 || idx === 1) &&
            (item.studentId === winnerStudent.student.id ||
              item.studentId === winnerStudent.partnerStudent.id)
          ) {
            return { ...item, assignedTask: taskText };
          }
        } else if (idx === 0 && item.studentId === winnerStudent.student.id) {
          return { ...item, assignedTask: taskText };
        }
        return item;
      })
    );

    try {
      const storageKey = `web_gvcn_presentation_notes_${classId}`;
      const currentNotes = localStorage.getItem(storageKey) || '';
      let targetName = winnerStudent.student.fullName;
      if (winnerStudent.isGroup4 && winnerStudent.groupStudents) {
        targetName = `Nhóm ${winnerStudent.groupDeskLabel || ''} (${winnerStudent.groupStudents.map((s) => s.fullName).join(', ')})`;
      } else if (winnerStudent.isPair && winnerStudent.partnerStudent) {
        targetName = `Đôi bạn (${winnerStudent.student.fullName} & ${winnerStudent.partnerStudent.fullName})`;
      }
      const taskLine = `\n📌 Phân công ${targetName}: ${taskText}`;
      localStorage.setItem(storageKey, currentNotes ? `${currentNotes}${taskLine}` : taskLine.trim());
    } catch (e) {
      console.error('Lỗi khi lưu phân công nhiệm vụ vào bảng dặn dò:', e);
    }
  };

  const handleAwardBattlePoints = async (
    team: 'teamA' | 'teamB' | 'both',
    points: number,
    reason: string
  ) => {
    if (!currentBattle) return;
    try {
      const studentsToAward =
        team === 'teamA'
          ? currentBattle.teamA.students
          : team === 'teamB'
          ? currentBattle.teamB.students
          : [...currentBattle.teamA.students, ...currentBattle.teamB.students];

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
      try {
        const noteKey = `web_gvcn_presentation_notes_${classId}`;
        const currentNotes = localStorage.getItem(noteKey) || '';
        const winText =
          team === 'teamA'
            ? `${currentBattle.teamA.name} THẮNG`
            : team === 'teamB'
            ? `${currentBattle.teamB.name} THẮNG`
            : 'HÒA NHAU';
        const appendText = `\n⚔️ Đối kháng: ${currentBattle.label} ➔ ${winText} (+${points}đ)`;
        localStorage.setItem(noteKey, currentNotes ? `${currentNotes}${appendText}` : appendText.trim());
      } catch (e) {
        console.error('Lỗi ghi nhật ký đối kháng:', e);
      }
    } catch (err) {
      console.error('Lỗi cộng điểm đối kháng:', err);
    }
  };

  const handleAssignBattleTask = (taskText: string) => {
    if (!currentBattle) return;
    try {
      const noteKey = `web_gvcn_presentation_notes_${classId}`;
      const currentNotes = localStorage.getItem(noteKey) || '';
      const appendText = `\n⚔️ Thử thách đối kháng [${currentBattle.label}]: ${taskText}`;
      localStorage.setItem(noteKey, currentNotes ? `${currentNotes}${appendText}` : appendText.trim());
    } catch (e) {
      console.error('Lỗi lưu thử thách đối kháng:', e);
    }
  };

  return {
    isSpinning,
    highlightedSeatKey,
    setHighlightedSeatKey,
    winnerSeatKey,
    setWinnerSeatKey,
    winnerStudent,
    isWinnerModalOpen,
    setIsWinnerModalOpen,
    pickMode,
    handlePickModeChange,
    currentBattle,
    isBattleModalOpen,
    setIsBattleModalOpen,
    isCalledDrawerOpen,
    setIsCalledDrawerOpen,
    autoResetOnModeChange,
    handleToggleAutoResetOnModeChange,
    filterGroup,
    setFilterGroup,
    filterGender,
    setFilterGender,
    excludeCalled,
    setExcludeCalled,
    spinHistory,
    setSpinHistory,
    groupsList,
    calledStudentIds,
    eligibleSeats,
    eligiblePairs,
    eligibleGroups,
    eligibleBattles,
    handleStartRandomPick,
    handleClearSpinHistory,
    handleRemoveFromSpinHistory,
    handleAwardCalledStudentPoints,
    handleAwardPoints,
    handleAssignTask,
    handleAwardBattlePoints,
    handleAssignBattleTask,
  };
};
