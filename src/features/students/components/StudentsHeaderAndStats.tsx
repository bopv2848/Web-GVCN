import React from 'react';
import { Button } from '../../../components/common/Button';
import type { StudentKpiStats } from '../utils/studentsFilterUtils';

interface StudentsHeaderAndStatsProps {
  studentCount: number;
  canDeleteAll: boolean;
  stats: StudentKpiStats;
  onOpenDeleteAll: () => void;
  onOpenReorder: () => void;
  onOpenBatchAvatar: () => void;
  onOpenImport: () => void;
  onOpenAddStudent: () => void;
}

export const StudentsHeaderAndStats: React.FC<StudentsHeaderAndStatsProps> = ({
  studentCount,
  canDeleteAll,
  stats,
  onOpenDeleteAll,
  onOpenReorder,
  onOpenBatchAvatar,
  onOpenImport,
  onOpenAddStudent,
}) => {
  return (
    <>
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 md:p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <h2 className="text-xl md:text-2xl font-black text-slate-850 tracking-tight">
            Tổ Chức Lớp Học & Phân Tổ
          </h2>
          <p className="text-xs text-slate-500 font-semibold mt-1">
            Quản lý danh sách học sinh, cơ cấu ban cán sự, phân chia 4 tổ và liên kết phụ huynh
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canDeleteAll && studentCount > 0 && (
            <Button
              type="button"
              onClick={onOpenDeleteAll}
              variant="outline"
              size="md"
              className="flex-1 sm:flex-initial text-xs font-bold border-rose-200 text-rose-600 hover:bg-rose-50 hover:border-rose-300 transition-all"
              title="Xóa toàn bộ danh sách học sinh để nạp danh sách mới"
            >
              🗑️ Xóa tất cả ({studentCount})
            </Button>
          )}
          {canDeleteAll && studentCount > 0 && (
            <Button
              type="button"
              onClick={onOpenReorder}
              variant="outline"
              size="md"
              className="flex-1 sm:flex-initial text-xs font-bold border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300 transition-all"
              title="Đánh lại số thứ tự và cập nhật mã học sinh liên tục từ 1 đến N theo bảng chữ cái tiếng Việt"
            >
              🔢 Đánh lại STT ({studentCount})
            </Button>
          )}
          <Button
            onClick={onOpenBatchAvatar}
            variant="outline"
            size="md"
            className="flex-1 sm:flex-initial text-xs font-bold border-sky-200 text-sky-700 hover:bg-sky-50 hover:border-sky-300 transition-all"
            title="Kéo thả hàng loạt ảnh thẻ học sinh tự động ghép theo STT hoặc Tên"
          >
            📸 Ghép ảnh thẻ ({studentCount})
          </Button>
          <Button
            onClick={onOpenImport}
            variant="outline"
            size="md"
            className="flex-1 sm:flex-initial text-xs font-bold"
          >
            📊 Nhập / Xuất Excel
          </Button>
          <Button
            onClick={onOpenAddStudent}
            variant="primary"
            size="md"
            className="flex-1 sm:flex-initial text-xs font-black"
          >
            + THÊM HỌC SINH
          </Button>
        </div>
      </div>

      {/* KPI Stats Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Sĩ số lớp</span>
          <p className="text-2xl font-black text-primary mt-1">
            {stats.total} <span className="text-xs font-semibold text-slate-400">học sinh</span>
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Giới tính</span>
          <p className="text-2xl font-black text-slate-800 mt-1">
            <span className="text-blueAccent">{stats.maleCount}♂</span> /{' '}
            <span className="text-rose-500">{stats.femaleCount}♀</span>
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Lưu trú</span>
          <p className="text-xl md:text-2xl font-black text-slate-800 mt-1">
            <span className="text-emerald-600" title="Ngoại trú">
              {stats.dayCount} Ngoại
            </span>
            <span className="text-slate-300 mx-1">/</span>
            <span className="text-amber-600" title="Bán trú">
              {stats.boardingCount} Bán
            </span>
            {stats.residentCount > 0 && (
              <>
                <span className="text-slate-300 mx-1">/</span>
                <span className="text-indigo-600" title="Nội trú">
                  {stats.residentCount} Nội
                </span>
              </>
            )}
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase">
            Liên kết Phụ huynh
          </span>
          <p className="text-2xl font-black text-emerald-600 mt-1">
            {stats.guardianLinkedCount}/{stats.total}
          </p>
        </div>
      </div>
    </>
  );
};
