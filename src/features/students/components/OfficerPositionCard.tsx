import React from 'react';
import type { Student } from '../../../types/student';
import { getUserInitial } from '../../../utils/userUtils';

interface OfficerPositionCardProps {
  student: Student | undefined;
  roleTitle: string;
  icon: string;
  borderColor?: string;
  bgColor?: string;
  customRoleId?: string;
  onSelectOfficer: (student: Student) => void;
  onOpenAssign: (
    roleTitle: string,
    roleIcon: string,
    currentStudent?: Student | null,
    customRoleId?: string
  ) => void;
  onDeleteCustomRole: (roleId: string, roleTitle: string) => void;
}

export const OfficerPositionCard: React.FC<OfficerPositionCardProps> = ({
  student,
  roleTitle,
  icon,
  borderColor = 'border-slate-200',
  bgColor = 'bg-white',
  customRoleId,
  onSelectOfficer,
  onOpenAssign,
  onDeleteCustomRole,
}) => {
  if (!student) {
    return (
      <div
        onClick={() => onOpenAssign(roleTitle, icon, undefined, customRoleId)}
        className={`group p-4 rounded-2xl border-2 border-dashed ${borderColor} ${bgColor} hover:border-primary hover:bg-primary/5 transition-all duration-200 cursor-pointer flex flex-col items-center justify-center text-center min-h-[140px] relative shadow-2xs`}
      >
        <span className="text-3xl mb-1 group-hover:scale-110 transition-transform opacity-70">
          {icon}
        </span>
        <span className="text-xs font-black text-slate-700 uppercase tracking-wide">
          {roleTitle}
        </span>
        <span className="text-[11px] text-amber-700 font-bold mt-0.5 italic">
          Chưa phân công
        </span>
        <button
          type="button"
          className="mt-2 px-3 py-1 bg-primary text-white rounded-xl text-[11px] font-black shadow-2xs group-hover:bg-primary-hover active:scale-95 transition-all cursor-pointer flex items-center gap-1"
        >
          <span>+</span> Phân công em này
        </button>
      </div>
    );
  }

  return (
    <div
      onClick={() => onSelectOfficer(student)}
      className={`group p-4 rounded-2xl border ${borderColor} ${bgColor} shadow-xs hover:shadow-md hover:border-primary/50 transition-all duration-200 cursor-pointer flex flex-col justify-between`}
    >
      <div className="flex items-start gap-3">
        <div className="relative flex-shrink-0">
          <div className="w-11 h-11 rounded-2xl bg-primary text-white font-black text-sm flex items-center justify-center shadow-xs overflow-hidden border border-slate-200">
            {student.avatarUrl ? (
              <img
                src={student.avatarUrl}
                alt={student.fullName}
                className="w-full h-full object-cover"
              />
            ) : (
              getUserInitial(student.fullName)
            )}
          </div>
          <span className="absolute -bottom-1 -right-1 text-sm">{icon}</span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-black uppercase tracking-wider text-primary">
              {student.classRole || roleTitle}
            </span>
            <span className="text-[10px] font-semibold text-slate-400">
              • {student.groupName || 'Tổ'}
            </span>
          </div>
          <h4 className="text-sm font-black text-slate-850 truncate group-hover:text-primary transition-colors">
            {student.fullName}
          </h4>
          <p className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
            {student.gender} • {student.code || 'HS'}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenAssign(roleTitle, icon, student, customRoleId);
            }}
            className="p-1.5 rounded-xl bg-slate-100 hover:bg-primary hover:text-white text-slate-600 transition-all text-xs cursor-pointer shadow-2xs"
            title={`Đổi học sinh khác cho vị trí ${roleTitle}`}
          >
            🔄
          </button>
          {customRoleId && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteCustomRole(customRoleId, roleTitle);
              }}
              className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition-all text-xs cursor-pointer shadow-2xs"
              title="Xóa nhiệm vụ tùy chỉnh này"
            >
              🗑️
            </button>
          )}
        </div>
      </div>

      <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
        <span className="text-slate-400 font-medium group-hover:text-primary flex items-center gap-1">
          📖 Nhiệm vụ tự quản
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenAssign(roleTitle, icon, student, customRoleId);
          }}
          className="text-primary font-black hover:underline cursor-pointer"
        >
          Đổi em khác →
        </button>
      </div>
    </div>
  );
};
