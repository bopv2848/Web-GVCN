export interface GroupPointsSummary {
  id: string;
  name: string;
  colorClass: string;
  totalPoints: number;
  totalStars: number;
  rank: number;
}

export interface GroupPointsSummaryFilter {
  period?: 'week' | 'all';
  weekNumber?: number;
}

export interface GroupSummarySeed {
  id: string;
  name: string;
  colorClass: string;
}

export interface GroupPointEntry {
  studentId: string;
  points: number;
  stars: number;
}

export function computeRankedGroupSummaries(
  groups: GroupSummarySeed[],
  studentToGroupMap: Map<string, string>,
  entries: GroupPointEntry[]
): GroupPointsSummary[] {
  const summaries: GroupPointsSummary[] = groups.map((g) => ({
    id: g.id,
    name: g.name,
    colorClass: g.colorClass,
    totalPoints: 0,
    totalStars: 0,
    rank: 1,
  }));

  const groupSummaryMap = new Map<string, GroupPointsSummary>();
  summaries.forEach((s) => groupSummaryMap.set(s.id, s));

  entries.forEach((entry) => {
    const gId = studentToGroupMap.get(entry.studentId);
    if (gId && groupSummaryMap.has(gId)) {
      const item = groupSummaryMap.get(gId)!;
      item.totalPoints += entry.points;
      item.totalStars += entry.stars || 0;
    }
  });

  summaries.sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) {
      return b.totalPoints - a.totalPoints;
    }
    return b.totalStars - a.totalStars;
  });

  summaries.forEach((item, index) => {
    item.rank = index + 1;
  });

  return summaries;
}
