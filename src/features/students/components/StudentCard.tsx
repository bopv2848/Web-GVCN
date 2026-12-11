import React from 'react';
import type { Student } from '../../../types/student';
import { RoleBadge } from './RoleBadge';

interface StudentCardProps {
  student: Student;
  onEdit: (student: Student) => void;
  onDelete: (student: Student) => void;
  onShowInvite: (student: Student) => void;
  onShowTasks?: (student: Student) => void;
  isSelected?: boolean;
  onToggleSelect?: (studentId: string) => void;
}

export const StudentCard: React.FC<StudentCardProps> = ({
  student,
  onEdit,
  onDelete,
  onShowInvite,
  onShowTasks,
  isSelected = false,
  onToggleSelect,
}) => {
  const isFemale = student.gender === 'Nữ';
  const isGoalAccomplished = Boolean(
    student.goals &&
      student.goals.trim().length > 0 &&
      (student.points >= 20 || student.stars >= 10)
  );
  const isProgressHero = Boolean(
    student.points >= 22 || student.stars >= 12
  );
  const isMovementHero = Boolean(
    student.talents &&
      student.talents.trim().length > 0 &&
      student.points >= 18
  );

  return (
    <div
      className={`bg-white rounded-3xl p-5 border shadow-xs hover:shadow-md transition-all flex flex-col justify-between group relative overflow-hidden ${
        isSelected
          ? 'border-primary ring-2 ring-primary/30 bg-primary/2'
          : 'border-slate-200/80'
      }`}
    >
      {/* Top Banner Accent */}
      <div
        className={`absolute top-0 left-0 right-0 h-1.5 ${
          student.groupName.includes('1')
            ? 'bg-rose-500'
            : student.groupName.includes('2')
              ? 'bg-emerald-500'
              : student.groupName.includes('3')
                ? 'bg-amber-500'
                : 'bg-blueAccent'
        }`}
      />

      {/* Header Info */}
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          {/* Avatar & Basic Info */}
          <div className="flex items-center gap-2.5">
            {onToggleSelect && (
              <input
                type="checkbox"
                checked={isSelected}
                onChange={() => onToggleSelect(student.id)}
                className="w-4 h-4 rounded border-slate-300 text-primary accent-primary cursor-pointer shrink-0"
                title={`Chọn em ${student.fullName}`}
              />
            )}
            <div className="relative">
              {student.avatarUrl ? (
                <img
                  src={student.avatarUrl}
                  alt={student.fullName}
                  className="w-12 h-12 rounded-2xl object-cover border border-slate-200 shadow-xs"
                />
              ) : (
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-base shadow-xs ${
                    isFemale ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-800'
                  }`}
                >
                  {student.fullName.charAt(0)}
                </div>
              )}
              {student.classRole?.includes('Lớp trưởng') && (
                <span
                  className="absolute -top-1.5 -right-1 text-xs bg-amber-400 text-white rounded-full w-5 h-5 flex items-center justify-center border border-white shadow-xs"
                  title="Lớp trưởng"
                >
                  👑
                </span>
              )}
              <span
                className={`absolute -bottom-1 -right-1 text-xs px-1 rounded-full ${
                  isFemale ? 'bg-rose-50 text-rose-600' : 'bg-blue-50 text-blue-600'
                } border border-white shadow-2xs`}
                title={student.gender}
              >
                {isFemale ? '♀' : '♂'}
              </span>
            </div>

            <div>
              <h3 className="text-sm font-black text-slate-850 group-hover:text-primary transition-colors leading-tight">
                {student.fullName}
              </h3>
              <p className="text-[11px] font-semibold text-slate-400 mt-0.5">
                {student.birthDate ? `🎂 ${student.birthDate}` : 'Chưa có ngày sinh'}
              </p>
            </div>
          </div>

          {/* Group Tag */}
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-xl bg-slate-100 text-slate-700 border border-slate-200/60 whitespace-nowrap">
            {student.groupName}
          </span>
        </div>

        {/* Roles & Attributes */}
        <div className="flex flex-wrap items-center gap-1.5 mb-4">
          <RoleBadge
            role={student.classRole}
            onClick={onShowTasks ? () => onShowTasks(student) : undefined}
          />
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-slate-50 text-slate-600 border border-slate-200/50">
            {student.boardingType || 'Ngoại trú'}
          </span>
          {isGoalAccomplished && (
            <span
              className="text-[10px] font-black px-2 py-0.5 rounded-lg bg-gradient-to-r from-amber-100 to-yellow-100 text-amber-900 border border-amber-300 flex items-center gap-1 shadow-2xs"
              title="Đã xuất sắc hoàn thành mục tiêu năm học!"
            >
              <span>🏆</span>
              <span>Đạt mục tiêu</span>
            </span>
          )}
          {isProgressHero && (
            <span
              className="text-[10px] font-black px-2 py-0.5 rounded-lg bg-gradient-to-r from-emerald-100 to-teal-100 text-emerald-900 border border-emerald-300 flex items-center gap-1 shadow-2xs"
              title="Dũng sĩ tiến bộ vượt bậc trong rèn luyện!"
            >
              <span>🚀</span>
              <span>Tiến bộ</span>
            </span>
          )}
          {isMovementHero && (
            <span
              className="text-[10px] font-black px-2 py-0.5 rounded-lg bg-gradient-to-r from-rose-100 to-orange-100 text-rose-900 border border-rose-300 flex items-center gap-1 shadow-2xs"
              title="Chiến binh cống hiến phong trào văn thể mỹ!"
            >
              <span>🎨</span>
              <span>Phong trào</span>
            </span>
          )}
          {student.guardianStatus === 'active' ? (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
              <span>✓</span>
              <span>Đã kết nối PH</span>
            </span>
          ) : (
            <button
              onClick={() => onShowInvite(student)}
              className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-colors flex items-center gap-1"
            >
              <span>🔗</span>
              <span>Mời Phụ huynh</span>
            </button>
          )}
        </div>

        {/* Goals & Talents Preview */}
        {(student.goals || student.talents) && (
          <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-100 text-[11px] text-slate-600 space-y-1 mb-4">
            {student.goals && (
              <div className="flex items-center justify-between gap-1">
                <p className="truncate flex-1">
                  🎯 <strong>Mục tiêu:</strong> {student.goals}
                </p>
                {isGoalAccomplished && (
                  <span className="shrink-0 text-[9px] font-black text-amber-800 bg-amber-200/70 px-1.5 py-0.2 rounded border border-amber-300">
                    ✓ Hoàn thành
                  </span>
                )}
              </div>
            )}
            {student.talents && (
              <p className="truncate">
                🎨 <strong>Năng khiếu:</strong> {student.talents}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Points & Action Buttons */}
      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-black text-emerald-700 bg-emerald-50 px-2 py-1 rounded-xl border border-emerald-100">
            +{student.points}đ
          </span>
          <span className="text-xs font-black text-amber-600 bg-amber-50 px-2 py-1 rounded-xl border border-amber-100">
            ⭐ {student.stars}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => onShowInvite(student)}
            className="p-2 rounded-xl text-slate-500 hover:text-blueAccent hover:bg-blue-50 transition-colors"
            title="Lấy mã liên kết phụ huynh"
            aria-label="Liên kết phụ huynh"
          >
            🔗
          </button>
          <button
            onClick={() => onEdit(student)}
            className="p-2 rounded-xl text-slate-500 hover:text-blue-700 hover:bg-blue-50 transition-colors"
            title="Sửa thông tin học sinh"
            aria-label="Sửa thông tin"
          >
            ✏️
          </button>
          <button
            onClick={() => onDelete(student)}
            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
            title="Xóa học sinh"
            aria-label="Xóa học sinh"
          >
            🗑️
          </button>
        </div>
      </div>
    </div>
  );
};
