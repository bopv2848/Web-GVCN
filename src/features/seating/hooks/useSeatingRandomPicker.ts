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
import {
  appendPresentationNote,
  patchWinnerSpinHistory,
  awardWinnerPointsToLedger,
  buildWinnerTaskNoteLine,
  awardBattlePointsToLedger,
} from '../utils/seatingPickerRewardUtils';
import {
  pickWeightedBattle,
  pickWeightedGroup4,
  pickWeightedPair,
  pickRandomSingle,
} from '../utils/seatingPickerSelectionUtils';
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

      const picked = pickWeightedBattle(eligibleBattles, calledStudentIds, timeStr);
      runSpinAnimation(
        () => {
          const rand = occupiedBattles[Math.floor(Math.random() * occupiedBattles.length)];
          return `${rand.teamA.seatKeys.join(',')},${rand.teamB.seatKeys.join(',')}`;
        },
        picked.seatKeys,
        () => {
          setCurrentBattle(picked.chosenBattle);
          if (remoteChannelRef.current) {
            seatingRemoteService.broadcastSpinResult(remoteChannelRef.current, picked.remotePayload);
          }
          setSpinHistory((prev) => [...picked.historyItems, ...prev]);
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

      const picked = pickWeightedGroup4(eligibleGroups, calledStudentIds, timeStr);
      runSpinAnimation(
        () => occupiedGroups[Math.floor(Math.random() * occupiedGroups.length)].seatKeys.join(','),
        picked.seatKeys,
        () => {
          setWinnerStudent(picked.winnerInfo);
          if (remoteChannelRef.current) {
            seatingRemoteService.broadcastSpinResult(remoteChannelRef.current, picked.remotePayload);
          }
          setSpinHistory((prev) => [...picked.historyItems, ...prev]);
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

      const picked = pickWeightedPair(eligiblePairs, calledStudentIds, timeStr);
      runSpinAnimation(
        () => {
          const rand = occupiedPairs[Math.floor(Math.random() * occupiedPairs.length)];
          return `${rand.leftSeatKey},${rand.rightSeatKey}`;
        },
        picked.seatKeys,
        () => {
          setWinnerStudent(picked.winnerInfo);
          if (remoteChannelRef.current) {
            seatingRemoteService.broadcastSpinResult(remoteChannelRef.current, picked.remotePayload);
          }
          setSpinHistory((prev) => [...picked.historyItems, ...prev]);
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

    const picked = pickRandomSingle(eligibleSeats, calledStudentIds, timeStr);
    runSpinAnimation(
      () => occupiedSeats[Math.floor(Math.random() * occupiedSeats.length)].key,
      picked.seatKeys,
      () => {
        setWinnerStudent(picked.winnerInfo);
        if (remoteChannelRef.current) {
          seatingRemoteService.broadcastSpinResult(remoteChannelRef.current, picked.remotePayload);
        }
        setSpinHistory((prev) => [...picked.historyItems, ...prev]);
        setTimeout(() => setIsWinnerModalOpen(true), 350);
      }
    );
  };

  const handleAwardPoints = async (points: number, reason: string) => {
    if (!winnerStudent) return;
    try {
      await awardWinnerPointsToLedger(classId, winnerStudent, points, reason);
      setSpinHistory((prev) =>
        patchWinnerSpinHistory(prev, winnerStudent, { awardedPoints: points })
      );
    } catch (err) {
      console.error('Lỗi khi cộng điểm thi đua:', err);
    }
  };

  const handleAssignTask = (taskText: string) => {
    if (!winnerStudent) return;
    setSpinHistory((prev) => patchWinnerSpinHistory(prev, winnerStudent, { assignedTask: taskText }));
    appendPresentationNote(classId, buildWinnerTaskNoteLine(winnerStudent, taskText));
  };

  const handleAwardBattlePoints = async (
    team: 'teamA' | 'teamB' | 'both',
    points: number,
    reason: string
  ) => {
    if (!currentBattle) return;
    try {
      await awardBattlePointsToLedger(classId, currentBattle, team, points, reason);
    } catch (err) {
      console.error('Lỗi cộng điểm đối kháng:', err);
    }
  };

  const handleAssignBattleTask = (taskText: string) => {
    if (!currentBattle) return;
    appendPresentationNote(classId, `⚔️ Thử thách đối kháng [${currentBattle.label}]: ${taskText}`);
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
