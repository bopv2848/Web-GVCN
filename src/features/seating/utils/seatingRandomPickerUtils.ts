import type { SeatAssignmentWithStudent } from '../../../types/seating';
import type { Student } from '../../../types/student';
import type { BattleMatch } from '../types/battleTypes';
import type { AisleDefinition } from './seatingLayoutHelpers';

export interface OccupiedSeatItem {
  key: string;
  student: Student;
  aisleName: string;
  deskNumber: number;
}

export interface OccupiedPairItem {
  deskKey: string;
  aisleName: string;
  deskNumber: number;
  leftSeatKey: string;
  rightSeatKey: string;
  leftStudent: Student;
  rightStudent: Student;
}

export interface OccupiedGroupItem {
  id: string;
  aisleName: string;
  deskStart: number;
  deskEnd: number;
  seatKeys: string[];
  students: Student[];
  label: string;
}

export interface PickerFilterCriteria {
  filterGroup: string;
  filterGender: string;
  excludeCalled: boolean;
  calledStudentIds: Set<string>;
}

export function buildOccupiedSeats(
  aisles: AisleDefinition[],
  totalRows: number,
  assignmentGrid: Map<string, SeatAssignmentWithStudent>
): OccupiedSeatItem[] {
  const seats: OccupiedSeatItem[] = [];
  aisles.forEach((aisle) => {
    for (let r = 0; r < totalRows; r++) {
      [aisle.cols[0], aisle.cols[1]].forEach((c) => {
        const assign = assignmentGrid.get(`${r}_${c}`);
        if (assign?.student) {
          seats.push({
            key: `${r}_${c}`,
            student: assign.student,
            aisleName: aisle.name,
            deskNumber: r + 1,
          });
        }
      });
    }
  });
  return seats;
}

export function buildOccupiedPairs(
  aisles: AisleDefinition[],
  totalRows: number,
  assignmentGrid: Map<string, SeatAssignmentWithStudent>
): OccupiedPairItem[] {
  const pairs: OccupiedPairItem[] = [];
  aisles.forEach((aisle) => {
    for (let r = 0; r < totalRows; r++) {
      const leftKey = `${r}_${aisle.cols[0]}`;
      const rightKey = `${r}_${aisle.cols[1]}`;
      const leftAssign = assignmentGrid.get(leftKey);
      const rightAssign = assignmentGrid.get(rightKey);

      if (leftAssign?.student && rightAssign?.student) {
        pairs.push({
          deskKey: `${leftKey}_${rightKey}`,
          aisleName: aisle.name,
          deskNumber: r + 1,
          leftSeatKey: leftKey,
          rightSeatKey: rightKey,
          leftStudent: leftAssign.student,
          rightStudent: rightAssign.student,
        });
      }
    }
  });
  return pairs;
}

export function buildOccupiedGroups(
  aisles: AisleDefinition[],
  totalRows: number,
  assignmentGrid: Map<string, SeatAssignmentWithStudent>
): OccupiedGroupItem[] {
  const groups: OccupiedGroupItem[] = [];
  aisles.forEach((aisle) => {
    for (let r = 0; r < totalRows; r += 2) {
      if (r + 1 < totalRows) {
        const seatKeys = [
          `${r}_${aisle.cols[0]}`,
          `${r}_${aisle.cols[1]}`,
          `${r + 1}_${aisle.cols[0]}`,
          `${r + 1}_${aisle.cols[1]}`,
        ];
        const students = seatKeys
          .map((k) => assignmentGrid.get(k)?.student)
          .filter((s): s is Student => Boolean(s));

        if (students.length >= 2) {
          groups.push({
            id: `grp_${aisle.name}_${r + 1}_${r + 2}`,
            aisleName: aisle.name,
            deskStart: r + 1,
            deskEnd: r + 2,
            seatKeys,
            students,
            label: `DÃY ${aisle.name} • BÀN ${r + 1} & ${r + 2}`,
          });
        }
      }
    }
  });
  return groups;
}

export function buildOccupiedBattles(occupiedPairs: OccupiedPairItem[]): BattleMatch[] {
  const battles: BattleMatch[] = [];
  const pairsByAisle = new Map<string, OccupiedPairItem[]>();
  occupiedPairs.forEach((p) => {
    const list = pairsByAisle.get(p.aisleName) || [];
    list.push(p);
    pairsByAisle.set(p.aisleName, list);
  });

  const aisleNames = Array.from(pairsByAisle.keys());
  for (let i = 0; i < aisleNames.length; i++) {
    for (let j = i + 1; j < aisleNames.length; j++) {
      const aisleA = aisleNames[i];
      const aisleB = aisleNames[j];
      const pairsA = pairsByAisle.get(aisleA) || [];
      const pairsB = pairsByAisle.get(aisleB) || [];

      pairsA.forEach((pA) => {
        pairsB.forEach((pB) => {
          battles.push({
            id: `battle_${pA.deskKey}_vs_${pB.deskKey}`,
            label: `DÃY ${aisleA} (BÀN ${pA.deskNumber}) vs DÃY ${aisleB} (BÀN ${pB.deskNumber})`,
            teamA: {
              name: `ĐỘI DÃY ${aisleA}`,
              aisleName: aisleA,
              deskLabel: `Bàn ${pA.deskNumber}`,
              seatKeys: [pA.leftSeatKey, pA.rightSeatKey],
              students: [pA.leftStudent, pA.rightStudent],
              color: 'sky',
            },
            teamB: {
              name: `ĐỘI DÃY ${aisleB}`,
              aisleName: aisleB,
              deskLabel: `Bàn ${pB.deskNumber}`,
              seatKeys: [pB.leftSeatKey, pB.rightSeatKey],
              students: [pB.leftStudent, pB.rightStudent],
              color: 'amber',
            },
          });
        });
      });
    }
  }
  return battles;
}

export function filterEligibleSeats(
  occupiedSeats: OccupiedSeatItem[],
  { filterGroup, filterGender, excludeCalled, calledStudentIds }: PickerFilterCriteria
): OccupiedSeatItem[] {
  return occupiedSeats.filter((seat) => {
    if (filterGroup !== 'all' && seat.student.groupName !== filterGroup) return false;
    if (filterGender !== 'all' && seat.student.gender !== filterGender) return false;
    if (excludeCalled && calledStudentIds.has(seat.student.id)) return false;
    return true;
  });
}

export function filterEligiblePairs(
  occupiedPairs: OccupiedPairItem[],
  { filterGroup, filterGender, excludeCalled, calledStudentIds }: PickerFilterCriteria
): OccupiedPairItem[] {
  return occupiedPairs.filter((pair) => {
    if (
      filterGroup !== 'all' &&
      pair.leftStudent.groupName !== filterGroup &&
      pair.rightStudent.groupName !== filterGroup
    ) {
      return false;
    }
    if (
      filterGender !== 'all' &&
      pair.leftStudent.gender !== filterGender &&
      pair.rightStudent.gender !== filterGender
    ) {
      return false;
    }
    if (
      excludeCalled &&
      calledStudentIds.has(pair.leftStudent.id) &&
      calledStudentIds.has(pair.rightStudent.id)
    ) {
      return false;
    }
    return true;
  });
}

export function filterEligibleGroups(
  occupiedGroups: OccupiedGroupItem[],
  { filterGroup, filterGender, excludeCalled, calledStudentIds }: PickerFilterCriteria
): OccupiedGroupItem[] {
  return occupiedGroups.filter((grp) => {
    if (filterGroup !== 'all' && !grp.students.some((s) => s.groupName === filterGroup)) {
      return false;
    }
    if (filterGender !== 'all' && !grp.students.some((s) => s.gender === filterGender)) {
      return false;
    }
    if (excludeCalled && grp.students.every((s) => calledStudentIds.has(s.id))) {
      return false;
    }
    return true;
  });
}

export function filterEligibleBattles(
  occupiedBattles: BattleMatch[],
  { filterGroup, filterGender, excludeCalled, calledStudentIds }: PickerFilterCriteria
): BattleMatch[] {
  return occupiedBattles.filter((b) => {
    if (filterGroup !== 'all') {
      const matchA = b.teamA.students.some((s) => s.groupName === filterGroup);
      const matchB = b.teamB.students.some((s) => s.groupName === filterGroup);
      if (!matchA && !matchB) return false;
    }
    if (filterGender !== 'all') {
      const matchA = b.teamA.students.some((s) => s.gender === filterGender);
      const matchB = b.teamB.students.some((s) => s.gender === filterGender);
      if (!matchA && !matchB) return false;
    }
    if (excludeCalled) {
      const allCalledA = b.teamA.students.every((s) => calledStudentIds.has(s.id));
      const allCalledB = b.teamB.students.every((s) => calledStudentIds.has(s.id));
      if (allCalledA && allCalledB) return false;
    }
    return true;
  });
}
