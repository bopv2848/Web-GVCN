import React from 'react';

export interface OfficerOrgStats {
  totalStudents: number;
  classLevelTotalSlots: number;
  classOfficersAssignedCount: number;
  vacantClassSlots: number;
  groupTotalSlots: number;
  groupLeadersAssignedCount: number;
  vacantGroupSlots: number;
  totalOfficersAssigned: number;
  totalSlots: number;
  vacantSlots: number;
}

interface OfficerOrgStatsBannerProps {
  stats: OfficerOrgStats;
}

export const OfficerOrgStatsBanner: React.FC<OfficerOrgStatsBannerProps> = ({ stats }) => {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 bg-gradient-to-br from-slate-50 via-white to-slate-50 p-3.5 sm:p-4 rounded-3xl border border-slate-200/90 shadow-2xs">
      {/* Thẻ 1: Sĩ số toàn lớp */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
            Sĩ Số Toàn Lớp
          </span>
          <span className="text-base">👥</span>
        </div>
        <div className="mt-2">
          <div className="text-2xl font-black text-slate-850">
            {stats.totalStudents}{' '}
            <span className="text-xs font-bold text-slate-400">học sinh</span>
          </div>
          <p className="text-[11px] text-slate-500 font-medium mt-0.5">
            100% thành viên tham gia nề nếp
          </p>
        </div>
      </div>

      {/* Thẻ 2: Cán sự Cấp Lớp */}
      <div className="bg-amber-50/60 p-3.5 rounded-2xl border border-amber-200/80 shadow-2xs flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black uppercase tracking-wider text-amber-800">
            Cán Sự Cấp Lớp
          </span>
          <span className="text-base">👑</span>
        </div>
        <div className="mt-2">
          <div className="text-2xl font-black text-amber-900">
            {stats.classOfficersAssignedCount}
            <span className="text-xs font-bold text-amber-700/80">
              /{stats.classLevelTotalSlots} vị trí
            </span>
          </div>
          <p className="text-[11px] text-amber-800 font-medium mt-0.5">
            {stats.vacantClassSlots > 0
              ? `Còn khuyết ${stats.vacantClassSlots} vị trí (Thủ quỹ)`
              : 'Đã đủ định biên'}
          </p>
        </div>
      </div>

      {/* Thẻ 3: Ban Tự Quản 4 Tổ */}
      <div className="bg-blue-50/60 p-3.5 rounded-2xl border border-blue-200/80 shadow-2xs flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black uppercase tracking-wider text-blue-800">
            Ban Tự Quản 4 Tổ
          </span>
          <span className="text-base">🚩</span>
        </div>
        <div className="mt-2">
          <div className="text-2xl font-black text-blue-900">
            {stats.groupLeadersAssignedCount}
            <span className="text-xs font-bold text-blue-700/80">
              /{stats.groupTotalSlots} vị trí
            </span>
          </div>
          <p className="text-[11px] text-blue-800 font-medium mt-0.5">
            {stats.vacantGroupSlots === 0
              ? 'Đầy đủ 4 Tổ trưởng & 4 Tổ phó'
              : `Khuyết ${stats.vacantGroupSlots} vị trí`}
          </p>
        </div>
      </div>

      {/* Thẻ 4: Tổng Nhân Sự Tự Quản */}
      <div className="bg-emerald-50/60 p-3.5 rounded-2xl border border-emerald-200/80 shadow-2xs flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black uppercase tracking-wider text-emerald-800">
            Tổng Đã Phân Công
          </span>
          <span className="text-base">🎖️</span>
        </div>
        <div className="mt-2">
          <div className="text-2xl font-black text-emerald-900">
            {stats.totalOfficersAssigned}
            <span className="text-xs font-bold text-emerald-700/80">
              /{stats.totalSlots} cán bộ
            </span>
          </div>
          <p className="text-[11px] text-emerald-800 font-medium mt-0.5">
            Chiếm ~{Math.round((stats.totalOfficersAssigned / (stats.totalStudents || 1)) * 100)}% sĩ số tự quản
          </p>
        </div>
      </div>
    </div>
  );
};
