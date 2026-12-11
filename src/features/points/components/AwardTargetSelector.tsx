import React from 'react';
import type { Student, Group } from '../../../types/student';
import type { GroupPointsSummary } from '../services/pointsService';
import { AwardStudentBatchList } from './AwardStudentBatchList';

export interface AwardTargetSelectorProps {
  targetType: 'student' | 'students' | 'group' | 'class';
  setTargetType: (type: 'student' | 'students' | 'group' | 'class') => void;
  selectedStudentId: string;
  setSelectedStudentId: (id: string) => void;
  selectedStudentIds: string[];
  handleToggleStudent: (id: string) => void;
  handleSelectAllFiltered: (ids: string[]) => void;
  handleClearSelectedStudents: () => void;
  selectedGroupId: string;
  setSelectedGroupId: (id: string) => void;
  students: Student[];
  groups: Group[];
  groupSummaries?: GroupPointsSummary[];
  isTwoColumnMode?: boolean;
}

export const AwardTargetSelector: React.FC<AwardTargetSelectorProps> = ({
  selectedStudentIds,
  handleToggleStudent,
  handleSelectAllFiltered,
  handleClearSelectedStudents,
  students,
  groups,
  isTwoColumnMode = false,
}) => {
  return (
    <div className="space-y-2.5">
      <div>
        <label className="block text-xs sm:text-sm font-bold text-slate-850 uppercase tracking-wide">
          1. Chọn học sinh / Tổ / Cả Lớp cần chấm điểm:
        </label>
        <p className="text-[11px] text-slate-500 font-medium">
          Tích chọn 1 hoặc nhiều em • Hoặc chọn Tab Tổ / Tất cả rồi bấm &quot;Chọn tất cả&quot; để chấm cả Tổ / cả Lớp
        </p>
      </div>

      {/* Giao diện chọn học sinh linh hoạt (Khung ô van) */}
      <AwardStudentBatchList
        students={students}
        groups={groups}
        selectedStudentIds={selectedStudentIds}
        onToggleStudent={handleToggleStudent}
        onSelectAllFiltered={handleSelectAllFiltered}
        onClearSelectedStudents={handleClearSelectedStudents}
        isTwoColumnMode={isTwoColumnMode}
      />
    </div>
  );
};
