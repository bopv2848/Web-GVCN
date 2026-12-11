import type { Student } from '../../../types/student';
import {
  isSameOfficerRole,
  isRedFlagRole,
  isClassLevelOfficerRole,
  isGroupLevelOfficerRole,
  isAnyOfficerRole,
  normalizeRoleToOption,
} from './roleUtils';

export interface StudentFilterCriteria {
  searchQuery: string;
  selectedGroup: string;
  selectedRoleFilter: string;
  selectedGender: string;
  selectedBoardingFilter: string;
  selectedTalentFilter: string;
}

export interface StudentTalentStats {
  totalWithTalents: number;
  footballCount: number;
  drawingCount: number;
  mcCount: number;
  badmintonCount: number;
  chessCount: number;
  swimmingCount: number;
  musicCount: number;
}

export interface StudentKpiStats {
  total: number;
  maleCount: number;
  femaleCount: number;
  dayCount: number;
  boardingCount: number;
  residentCount: number;
  guardianLinkedCount: number;
}

export interface OfficerRoleCounts {
  classOfficerCount: number;
  groupLeaderCount: number;
  totalAssignedOfficers: number;
  redFlagCount: number;
}

export function computeOfficerRoleCounts(students: Student[]): OfficerRoleCounts {
  return {
    classOfficerCount: students.filter((s) => isClassLevelOfficerRole(s.classRole)).length,
    groupLeaderCount: students.filter((s) => isGroupLevelOfficerRole(s.classRole)).length,
    totalAssignedOfficers: students.filter((s) => isAnyOfficerRole(s.classRole)).length,
    redFlagCount: students.filter((s) => isRedFlagRole(s.classRole)).length,
  };
}

export function filterStudents(students: Student[], criteria: StudentFilterCriteria): Student[] {
  const {
    searchQuery,
    selectedGroup,
    selectedRoleFilter,
    selectedGender,
    selectedBoardingFilter,
    selectedTalentFilter,
  } = criteria;
  const q = searchQuery.toLowerCase().trim();

  return students.filter((s) => {
    const matchSearch =
      !q ||
      s.fullName.toLowerCase().includes(q) ||
      s.code?.toLowerCase().includes(q) ||
      s.talents?.toLowerCase().includes(q) ||
      s.goals?.toLowerCase().includes(q);

    const isClassOfficer = isClassLevelOfficerRole(s.classRole);
    const isGroupLeader = isGroupLevelOfficerRole(s.classRole);
    const isOfficer = isAnyOfficerRole(s.classRole);
    const isRedFlag = isRedFlagRole(s.classRole);

    let matchGroup = true;
    if (selectedGroup === 'officers') matchGroup = isOfficer;
    else if (selectedGroup === 'class_officers') matchGroup = isClassOfficer;
    else if (selectedGroup === 'group_leaders') matchGroup = isGroupLeader;
    else if (selectedGroup === 'co_do') matchGroup = isRedFlag;
    else if (selectedGroup !== 'all') matchGroup = s.groupName === selectedGroup;

    let matchRole = true;
    if (selectedRoleFilter === 'officers') matchRole = isOfficer;
    else if (selectedRoleFilter === 'class_officers') matchRole = isClassOfficer;
    else if (selectedRoleFilter === 'group_leaders') matchRole = isGroupLeader;
    else if (selectedRoleFilter === 'co_do') matchRole = isRedFlag;
    else if (selectedRoleFilter === 'Thành viên') {
      matchRole = !s.classRole || normalizeRoleToOption(s.classRole) === 'Thành viên';
    } else if (selectedRoleFilter !== 'all') {
      matchRole = isSameOfficerRole(s.classRole, selectedRoleFilter);
    }

    const matchGender = selectedGender === 'all' || s.gender === selectedGender;
    const studentBoarding = s.boardingType || 'Ngoại trú';
    const matchBoarding =
      selectedBoardingFilter === 'all' || studentBoarding === selectedBoardingFilter;

    let matchTalent = true;
    if (selectedTalentFilter === 'has_talent') {
      matchTalent = Boolean(s.talents && s.talents.trim().length > 0);
    } else if (selectedTalentFilter !== 'all') {
      matchTalent = Boolean(
        s.talents && s.talents.toLowerCase().includes(selectedTalentFilter.toLowerCase().trim())
      );
    }

    return matchSearch && matchGroup && matchRole && matchGender && matchBoarding && matchTalent;
  });
}

export function computeStudentTalentStats(students: Student[]): StudentTalentStats {
  const totalWithTalents = students.filter((s) => s.talents && s.talents.trim().length > 0).length;
  const footballCount = students.filter((s) => s.talents?.toLowerCase().includes('bóng đá')).length;
  const drawingCount = students.filter((s) => s.talents?.toLowerCase().includes('vẽ')).length;
  const mcCount = students.filter(
    (s) =>
      s.talents?.toLowerCase().includes('mc') ||
      s.talents?.toLowerCase().includes('thuyết trình') ||
      s.talents?.toLowerCase().includes('dẫn chương trình')
  ).length;
  const badmintonCount = students.filter((s) => s.talents?.toLowerCase().includes('cầu lông')).length;
  const chessCount = students.filter((s) => s.talents?.toLowerCase().includes('cờ vua')).length;
  const swimmingCount = students.filter((s) => s.talents?.toLowerCase().includes('bơi')).length;
  const musicCount = students.filter(
    (s) =>
      s.talents?.toLowerCase().includes('hát') ||
      s.talents?.toLowerCase().includes('nhạc') ||
      s.talents?.toLowerCase().includes('đàn')
  ).length;
  return {
    totalWithTalents,
    footballCount,
    drawingCount,
    mcCount,
    badmintonCount,
    chessCount,
    swimmingCount,
    musicCount,
  };
}

export function computeStudentKpiStats(students: Student[]): StudentKpiStats {
  const total = students.length;
  const maleCount = students.filter((s) => s.gender === 'Nam').length;
  const femaleCount = students.filter((s) => s.gender === 'Nữ').length;
  const dayCount = students.filter((s) => (s.boardingType || 'Ngoại trú') === 'Ngoại trú').length;
  const boardingCount = students.filter((s) => s.boardingType === 'Bán trú').length;
  const residentCount = students.filter((s) => s.boardingType === 'Nội trú').length;
  const guardianLinkedCount = students.filter((s) => s.guardianStatus === 'active').length;
  return { total, maleCount, femaleCount, dayCount, boardingCount, residentCount, guardianLinkedCount };
}
