import React from 'react';
import type { Student } from '../../../types/student';
import { RoleBadge } from './RoleBadge';

interface StudentsTableViewProps {
  students: Student[];
  selectedStudentIds: Set<string>;
  onToggleSelectAll: () => void;
  onToggleSelectStudent: (id: string) => void;
  onEditStudent: (student: Student) => void;
  onDeleteStudent: (student: Student) => void;
  onShowInvite: (student: Student) => void;
  onShowTasks: (student: Student) => void;
}

export const StudentsTableView: React.FC<StudentsTableViewProps> = ({
  students,
  selectedStudentIds,
  onToggleSelectAll,
  onToggleSelectStudent,
  onEditStudent,
  onDeleteStudent,
  onShowInvite,
  onShowTasks,
}) => {
  return (
    <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
            <tr>
              <th className="p-3.5 w-10 text-center">
                <input
                  type="checkbox"
                  checked={students.length > 0 && selectedStudentIds.size === students.length}
                  onChange={onToggleSelectAll}
                  className="w-4 h-4 rounded border-slate-300 text-primary accent-primary cursor-pointer"
                  title="Chọn hoặc bỏ chọn tất cả học sinh đang hiển thị"
                />
              </th>
              <th className="p-3.5">STT</th>
              <th className="p-3.5">Họ và tên</th>
              <th className="p-3.5">Tổ</th>
              <th className="p-3.5">Chức vụ</th>
              <th className="p-3.5">Lưu trú</th>
              <th className="p-3.5">Điểm / Sao</th>
              <th className="p-3.5">Phụ huynh</th>
              <th className="p-3.5 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {students.map((student, idx) => (
              <tr
                key={student.id}
                className={`transition-colors ${
                  selectedStudentIds.has(student.id)
                    ? 'bg-indigo-50/60 hover:bg-indigo-50/80'
                    : 'hover:bg-slate-50'
                }`}
              >
                <td className="p-3.5 text-center">
                  <input
                    type="checkbox"
                    checked={selectedStudentIds.has(student.id)}
                    onChange={() => onToggleSelectStudent(student.id)}
                    className="w-4 h-4 rounded border-slate-300 text-primary accent-primary cursor-pointer"
                  />
                </td>
                <td className="p-3.5 text-slate-400 font-semibold">{idx + 1}</td>
                <td className="p-3.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-bold text-slate-850 block">{student.fullName}</span>
                    {Boolean(student.goals && (student.points >= 20 || student.stars >= 10)) && (
                      <span
                        className="text-[9.5px] font-black px-1.5 py-0.2 rounded bg-amber-100 text-amber-900 border border-amber-300"
                        title="Đã hoàn thành mục tiêu năm học"
                      >
                        🏆 Đạt MT
                      </span>
                    )}
                    {Boolean(student.points >= 22 || student.stars >= 12) && (
                      <span
                        className="text-[9.5px] font-black px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-900 border border-emerald-300"
                        title="Dũng sĩ tiến bộ vượt bậc"
                      >
                        🚀 Tiến bộ
                      </span>
                    )}
                    {Boolean(
                      student.talents && student.talents.trim().length > 0 && student.points >= 18
                    ) && (
                      <span
                        className="text-[9.5px] font-black px-1.5 py-0.2 rounded bg-rose-100 text-rose-900 border border-rose-300"
                        title="Chiến binh cống hiến phong trào"
                      >
                        🎨 Phong trào
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 block">
                    {student.gender} {student.birthDate ? `• ${student.birthDate}` : ''}
                  </span>
                  {(student.talents || student.goals) && (
                    <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-slate-500 truncate max-w-xs">
                      {student.talents && (
                        <span className="text-sky-700 bg-sky-50 px-1 rounded truncate">
                          🎨 {student.talents}
                        </span>
                      )}
                      {student.goals && (
                        <span className="text-amber-700 bg-amber-50 px-1 rounded truncate">
                          🎯 {student.goals}
                        </span>
                      )}
                    </div>
                  )}
                </td>
                <td className="p-3.5 font-bold text-slate-700">{student.groupName}</td>
                <td className="p-3.5">
                  <RoleBadge role={student.classRole} onClick={() => onShowTasks(student)} />
                </td>
                <td className="p-3.5 text-slate-600">{student.boardingType || 'Ngoại trú'}</td>
                <td className="p-3.5">
                  <span className="font-bold text-emerald-600">+{student.points}đ</span>
                  <span className="text-amber-500 font-bold ml-1.5">⭐{student.stars}</span>
                </td>
                <td className="p-3.5">
                  {student.guardianStatus === 'active' ? (
                    <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md font-bold text-[10px]">
                      ✓ Đã nối
                    </span>
                  ) : (
                    <button
                      onClick={() => onShowInvite(student)}
                      className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md font-bold text-[10px] hover:bg-amber-100"
                    >
                      🔗 Gửi mã
                    </button>
                  )}
                </td>
                <td className="p-3.5 text-right space-x-1 whitespace-nowrap">
                  <button
                    onClick={() => onEditStudent(student)}
                    className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"
                    title="Sửa"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => onDeleteStudent(student)}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                    title="Xóa"
                  >
                    🗑️
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
