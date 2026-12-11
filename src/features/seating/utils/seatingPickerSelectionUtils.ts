import type { BattleMatch } from '../types/battleTypes';
import type { SpinHistoryItem } from '../components/PresentationSidePanel';
import type { WinnerStudentInfo } from '../components/RandomStudentModal';
import type { RemoteWinnerPayload } from '../services/seatingRemoteService';
import type {
  OccupiedSeatItem,
  OccupiedPairItem,
  OccupiedGroupItem,
} from './seatingRandomPickerUtils';

export interface PickedBattleResult {
  chosenBattle: BattleMatch;
  seatKeys: string;
  remotePayload: RemoteWinnerPayload;
  historyItems: SpinHistoryItem[];
}

export interface PickedWinnerResult {
  winnerInfo: WinnerStudentInfo;
  seatKeys: string;
  remotePayload: RemoteWinnerPayload;
  historyItems: SpinHistoryItem[];
}

export function pickWeightedBattle(
  eligibleBattles: BattleMatch[],
  calledStudentIds: Set<string>,
  timeStr: string,
  randomFn: () => number = Math.random
): PickedBattleResult {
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
  const chosenMeta = pool[Math.floor(randomFn() * pool.length)];
  const chosenBattle: BattleMatch = {
    ...chosenMeta.battle,
    uncalledCountTeamA: chosenMeta.uncalledA,
    uncalledCountTeamB: chosenMeta.uncalledB,
  };
  const seatKeys = `${chosenBattle.teamA.seatKeys.join(',')},${chosenBattle.teamB.seatKeys.join(',')}`;

  const firstStudent = chosenBattle.teamA.students[0];
  const remotePayload: RemoteWinnerPayload = {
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
  };

  const allStudents = [...chosenBattle.teamA.students, ...chosenBattle.teamB.students];
  const baseTs = Date.now();
  const historyItems: SpinHistoryItem[] = allStudents.map((st, i) => {
    const inTeamA = chosenBattle.teamA.students.some((s) => s.id === st.id);
    return {
      id: `spin_${baseTs + i}_${st.id}`,
      studentId: st.id,
      studentName: st.fullName,
      groupName: st.groupName,
      aisleName: inTeamA ? chosenBattle.teamA.aisleName : chosenBattle.teamB.aisleName,
      deskNumber: inTeamA ? 1 : 2,
      time: timeStr,
    };
  });

  return { chosenBattle, seatKeys, remotePayload, historyItems };
}

export function pickWeightedGroup4(
  eligibleGroups: OccupiedGroupItem[],
  calledStudentIds: Set<string>,
  timeStr: string,
  randomFn: () => number = Math.random
): PickedWinnerResult {
  const groupsWithUncalled = eligibleGroups.map((g) => ({
    group: g,
    uncalledCount: g.students.filter((s) => !calledStudentIds.has(s.id)).length,
  }));
  const maxUncalled = Math.max(0, ...groupsWithUncalled.map((x) => x.uncalledCount));
  const pool =
    maxUncalled > 0
      ? groupsWithUncalled.filter((x) => x.uncalledCount === maxUncalled).map((x) => x.group)
      : eligibleGroups;
  const chosenGroup = pool[Math.floor(randomFn() * pool.length)];
  const uncalledCount = chosenGroup.students.filter((s) => !calledStudentIds.has(s.id)).length;

  const leader = chosenGroup.students[0];
  const winnerInfo: WinnerStudentInfo = {
    student: leader,
    seatKey: chosenGroup.seatKeys[0],
    aisleName: chosenGroup.aisleName,
    deskNumber: chosenGroup.deskStart,
    isGroup4: true,
    groupStudents: chosenGroup.students,
    groupDeskLabel: chosenGroup.label,
    uncalledCount,
    totalMembers: chosenGroup.students.length,
  };

  const remotePayload: RemoteWinnerPayload = {
    student: {
      id: leader.id,
      fullName: leader.fullName,
      gender: leader.gender,
      groupName: leader.groupName,
      classRole: leader.classRole,
      avatarUrl: leader.avatarUrl || undefined,
    },
    isGroup4: true,
    groupStudents: chosenGroup.students.map((s) => ({
      id: s.id,
      fullName: s.fullName,
      groupName: s.groupName,
    })),
  };

  const baseTs = Date.now();
  const historyItems: SpinHistoryItem[] = chosenGroup.students.map((st, i) => ({
    id: `spin_${baseTs + i}_${st.id}`,
    studentId: st.id,
    studentName: st.fullName,
    groupName: st.groupName,
    aisleName: chosenGroup.aisleName,
    deskNumber: chosenGroup.deskStart,
    time: timeStr,
  }));

  return {
    winnerInfo,
    seatKeys: chosenGroup.seatKeys.join(','),
    remotePayload,
    historyItems,
  };
}

export function pickWeightedPair(
  eligiblePairs: OccupiedPairItem[],
  calledStudentIds: Set<string>,
  timeStr: string,
  randomFn: () => number = Math.random
): PickedWinnerResult {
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
  const chosenPair = pool[Math.floor(randomFn() * pool.length)];
  const uncalledCount =
    (calledStudentIds.has(chosenPair.leftStudent.id) ? 0 : 1) +
    (calledStudentIds.has(chosenPair.rightStudent.id) ? 0 : 1);

  const winnerInfo: WinnerStudentInfo = {
    student: chosenPair.leftStudent,
    seatKey: chosenPair.leftSeatKey,
    aisleName: chosenPair.aisleName,
    deskNumber: chosenPair.deskNumber,
    partnerStudent: chosenPair.rightStudent,
    partnerSeatKey: chosenPair.rightSeatKey,
    isPair: true,
    uncalledCount,
    totalMembers: 2,
  };

  const remotePayload: RemoteWinnerPayload = {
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
  };

  const baseTs = Date.now();
  const historyItems: SpinHistoryItem[] = [
    {
      id: `spin_${baseTs}_${chosenPair.leftStudent.id}`,
      studentId: chosenPair.leftStudent.id,
      studentName: chosenPair.leftStudent.fullName,
      groupName: chosenPair.leftStudent.groupName,
      aisleName: chosenPair.aisleName,
      deskNumber: chosenPair.deskNumber,
      time: timeStr,
    },
    {
      id: `spin_${baseTs + 1}_${chosenPair.rightStudent.id}`,
      studentId: chosenPair.rightStudent.id,
      studentName: chosenPair.rightStudent.fullName,
      groupName: chosenPair.rightStudent.groupName,
      aisleName: chosenPair.aisleName,
      deskNumber: chosenPair.deskNumber,
      time: timeStr,
    },
  ];

  return {
    winnerInfo,
    seatKeys: `${chosenPair.leftSeatKey},${chosenPair.rightSeatKey}`,
    remotePayload,
    historyItems,
  };
}

export function pickRandomSingle(
  eligibleSeats: OccupiedSeatItem[],
  calledStudentIds: Set<string>,
  timeStr: string,
  randomFn: () => number = Math.random
): PickedWinnerResult {
  const chosen = eligibleSeats[Math.floor(randomFn() * eligibleSeats.length)];
  const winnerInfo: WinnerStudentInfo = {
    student: chosen.student,
    seatKey: chosen.key,
    aisleName: chosen.aisleName,
    deskNumber: chosen.deskNumber,
    isPair: false,
    uncalledCount: calledStudentIds.has(chosen.student.id) ? 0 : 1,
    totalMembers: 1,
  };

  const remotePayload: RemoteWinnerPayload = {
    student: {
      id: chosen.student.id,
      fullName: chosen.student.fullName,
      gender: chosen.student.gender,
      groupName: chosen.student.groupName,
      classRole: chosen.student.classRole,
      avatarUrl: chosen.student.avatarUrl || undefined,
    },
    isPair: false,
  };

  const historyItems: SpinHistoryItem[] = [
    {
      id: `spin_${Date.now()}_${chosen.student.id}`,
      studentId: chosen.student.id,
      studentName: chosen.student.fullName,
      groupName: chosen.student.groupName,
      aisleName: chosen.aisleName,
      deskNumber: chosen.deskNumber,
      time: timeStr,
    },
  ];

  return {
    winnerInfo,
    seatKeys: chosen.key,
    remotePayload,
    historyItems,
  };
}
