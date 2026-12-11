import type {
  SeatAssignmentWithStudent,
  InfectionCluster,
  SeatingMedicalAnalysis,
} from '../../../types/seating';

/**
 * Tính tuần học hiện tại và chế độ Tuần Chẵn / Tuần Lẻ dựa trên ngày bắt đầu năm học tùy chỉnh
 */
export function getCurrentSchoolWeek(customStartDate?: string): {
  weekNumber: number;
  mode: 'odd' | 'even';
  startDate: string;
} {
  const defaultStart = '2026-09-01';
  const startStr =
    customStartDate && !isNaN(Date.parse(customStartDate)) ? customStartDate : defaultStart;

  const now = new Date();
  const startOfSchoolYear = new Date(startStr);

  const nowMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startMidnight = new Date(
    startOfSchoolYear.getFullYear(),
    startOfSchoolYear.getMonth(),
    startOfSchoolYear.getDate()
  );

  const diffTime = Math.max(0, nowMidnight.getTime() - startMidnight.getTime());
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  const weekNumber = Math.max(1, Math.floor(diffDays / 7) + 1);
  const mode = weekNumber % 2 === 1 ? 'odd' : 'even';
  return { weekNumber, mode, startDate: startStr };
}

/**
 * Hoán đổi cột dãy bàn theo quy ước Tuần Chẵn / Tuần Lẻ
 */
export function rotateColIndex(colIndex: number, totalCols: number = 8): number {
  if (totalCols === 6) {
    if (colIndex === 0 || colIndex === 1) return colIndex + 2;
    if (colIndex === 2 || colIndex === 3) return colIndex + 2;
    if (colIndex === 4 || colIndex === 5) return colIndex - 4;
    return colIndex;
  }
  if (colIndex === 0 || colIndex === 1) return colIndex + 2;
  if (colIndex === 2 || colIndex === 3) return colIndex - 2;
  if (colIndex === 4 || colIndex === 5) return colIndex + 2;
  if (colIndex === 6 || colIndex === 7) return colIndex - 2;
  return colIndex;
}

/**
 * Đảo vị trí toàn bộ phân công chỗ ngồi giữa Tuần Chẵn và Tuần Lẻ
 */
export function rotateAssignments(
  assignments: SeatAssignmentWithStudent[],
  totalCols: number = 8
): SeatAssignmentWithStudent[] {
  return assignments.map((a) => ({
    ...a,
    colIndex: rotateColIndex(a.colIndex, totalCols),
  }));
}

/**
 * Thuật toán Phân tích Cụm Lây Nhiễm & Học Sinh Nguy Cơ Liền Kề
 */
export function analyzeInfectionClusters(
  assignments: SeatAssignmentWithStudent[],
  sickStudentIds: Set<string>
): SeatingMedicalAnalysis {
  const gridMap = new Map<string, SeatAssignmentWithStudent>();
  assignments.forEach((a) => {
    gridMap.set(`${a.rowIndex}_${a.colIndex}`, a);
  });

  const clusters: InfectionCluster[] = [];
  const atRiskNeighborStudentIds = new Set<string>();
  const visitedDeskClusters = new Set<string>();

  const groupAisleNames: Record<number, string> = {
    0: 'Tổ 4',
    1: 'Tổ 3',
    2: 'Tổ 2',
    3: 'Tổ 1',
  };

  assignments.forEach((a) => {
    if (!sickStudentIds.has(a.studentId)) return;

    const r = a.rowIndex;
    const c = a.colIndex;
    const deskColPair = Math.floor(c / 2);
    const deskKey = `${r}_${deskColPair}`;

    // 1. Kiểm tra bạn cùng bàn
    const partnerCol = c % 2 === 0 ? c + 1 : c - 1;
    const partner = gridMap.get(`${r}_${partnerCol}`);

    if (partner) {
      if (sickStudentIds.has(partner.studentId)) {
        if (!visitedDeskClusters.has(deskKey)) {
          visitedDeskClusters.add(deskKey);
          const aisleName = groupAisleNames[deskColPair] || `Dãy ${deskColPair + 1}`;
          const sickNames = [
            a.student?.fullName || 'Học sinh',
            partner.student?.fullName || 'Học sinh',
          ];

          const neighbors: string[] = [];
          const neighborNames: string[] = [];

          [r - 1, r + 1].forEach((nr) => {
            [c, partnerCol].forEach((nc) => {
              const nb = gridMap.get(`${nr}_${nc}`);
              if (nb && !sickStudentIds.has(nb.studentId)) {
                neighbors.push(nb.studentId);
                if (nb.student?.fullName) neighborNames.push(nb.student.fullName);
                atRiskNeighborStudentIds.add(nb.studentId);
              }
            });
          });

          clusters.push({
            clusterId: `cluster-desk-${deskKey}`,
            groupName: aisleName,
            rowIndex: r,
            deskLabel: `${aisleName} - Bàn ${r + 1}`,
            sickStudentIds: [a.studentId, partner.studentId],
            sickStudentNames: sickNames,
            neighborAtRiskIds: neighbors,
            neighborAtRiskNames: neighborNames,
            riskLevel: 'high',
          });
        }
      } else {
        atRiskNeighborStudentIds.add(partner.studentId);
      }
    }

    // 2. Kiểm tra bạn ngồi ngay trước và ngay sau trong cùng cột
    [r - 1, r + 1].forEach((nr) => {
      const vert = gridMap.get(`${nr}_${c}`);
      if (!vert) return;

      if (sickStudentIds.has(vert.studentId)) {
        const vertClusterKey = `vert_${Math.min(r, nr)}_${Math.max(r, nr)}_${c}`;
        if (!visitedDeskClusters.has(vertClusterKey)) {
          visitedDeskClusters.add(vertClusterKey);
          const aisleName = groupAisleNames[deskColPair] || `Dãy ${deskColPair + 1}`;
          clusters.push({
            clusterId: `cluster-${vertClusterKey}`,
            groupName: aisleName,
            rowIndex: Math.min(r, nr),
            deskLabel: `${aisleName} - Cột ${c % 2 === 0 ? 'trái' : 'phải'} (Bàn ${r + 1} & ${nr + 1})`,
            sickStudentIds: [a.studentId, vert.studentId],
            sickStudentNames: [
              a.student?.fullName || 'Học sinh',
              vert.student?.fullName || 'Học sinh',
            ],
            neighborAtRiskIds: [],
            neighborAtRiskNames: [],
            riskLevel: 'medium',
          });
        }
      } else {
        atRiskNeighborStudentIds.add(vert.studentId);
      }
    });
  });

  const totalSickInSeats = assignments.filter((a) => sickStudentIds.has(a.studentId)).length;

  return {
    sickStudentIds,
    atRiskNeighborStudentIds,
    clusters,
    totalSickInSeats,
  };
}
