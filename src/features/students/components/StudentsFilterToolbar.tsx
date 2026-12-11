import React from 'react';
import type { Group } from '../../../types/student';

interface StudentsTalentStats {
  totalWithTalents: number;
  footballCount: number;
  drawingCount: number;
  mcCount: number;
  badmintonCount: number;
  chessCount: number;
  swimmingCount: number;
  musicCount: number;
}

interface StudentsFilterToolbarProps {
  totalStudents: number;
  filteredCount: number;
  groups: Group[];
  classOfficerCount: number;
  groupLeaderCount: number;
  totalAssignedOfficers: number;
  redFlagCount: number;
  dayCount: number;
  boardingCount: number;
  residentCount: number;
  talentStats: StudentsTalentStats;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedGroup: string;
  onSelectGroup: (value: string) => void;
  selectedRoleFilter: string;
  onSelectRoleFilter: (value: string) => void;
  selectedGender: string;
  onSelectGender: (value: string) => void;
  selectedBoardingFilter: string;
  onSelectBoardingFilter: (value: string) => void;
  selectedTalentFilter: string;
  onSelectTalentFilter: (value: string) => void;
  selectedCount: number;
  onToggleSelectAll: () => void;
  viewMode: 'grid' | 'table';
  onChangeViewMode: (mode: 'grid' | 'table') => void;
}

export const StudentsFilterToolbar: React.FC<StudentsFilterToolbarProps> = ({
  totalStudents,
  filteredCount,
  groups,
  classOfficerCount,
  groupLeaderCount,
  totalAssignedOfficers,
  redFlagCount,
  dayCount,
  boardingCount,
  residentCount,
  talentStats,
  searchQuery,
  onSearchChange,
  selectedGroup,
  onSelectGroup,
  selectedRoleFilter,
  onSelectRoleFilter,
  selectedGender,
  onSelectGender,
  selectedBoardingFilter,
  onSelectBoardingFilter,
  selectedTalentFilter,
  onSelectTalentFilter,
  selectedCount,
  onToggleSelectAll,
  viewMode,
  onChangeViewMode,
}) => {
  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
      {/* Search */}
      <div className="relative flex-1">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="🔍 Tìm kiếm học sinh theo họ tên..."
          className="w-full pl-4 pr-10 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 focus:border-primary outline-none"
        />
        {searchQuery && (
          <button
            onClick={() => onSearchChange('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
          >
            ✕
          </button>
        )}
      </div>

      {/* Group Filter & Quick Role Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
        <button
          onClick={() => {
            onSelectGroup('all');
            onSelectRoleFilter('all');
          }}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
            selectedGroup === 'all' && selectedRoleFilter === 'all'
              ? 'bg-primary text-white shadow-xs'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          Tất cả ({totalStudents})
        </button>
        <button
          onClick={() => {
            onSelectGroup('all');
            onSelectRoleFilter(
              selectedRoleFilter === 'class_officers' ? 'all' : 'class_officers'
            );
          }}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
            selectedRoleFilter === 'class_officers'
              ? 'bg-amber-600 text-white shadow-xs'
              : 'bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200'
          }`}
          title="Lọc riêng Ban Cán Sự Lớp (Lớp trưởng, các Lớp phó, Thủ quỹ, Sao đỏ)"
        >
          <span>👑</span>
          <span>Cán sự Lớp ({classOfficerCount})</span>
        </button>
        <button
          onClick={() => {
            onSelectGroup('all');
            onSelectRoleFilter(selectedRoleFilter === 'group_leaders' ? 'all' : 'group_leaders');
          }}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
            selectedRoleFilter === 'group_leaders'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-blue-50 text-blue-900 hover:bg-blue-100 border border-blue-200'
          }`}
          title="Lọc riêng Ban Tự Quản 4 Tổ (Tổ trưởng, Tổ phó)"
        >
          <span>🚩</span>
          <span>Cán sự Tổ ({groupLeaderCount})</span>
        </button>
        <button
          onClick={() => {
            onSelectGroup('all');
            onSelectRoleFilter(selectedRoleFilter === 'co_do' ? 'all' : 'co_do');
          }}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
            selectedRoleFilter === 'co_do'
              ? 'bg-rose-600 text-white shadow-xs'
              : 'bg-rose-50 text-rose-900 hover:bg-rose-100 border border-rose-200'
          }`}
          title="Bấm 1 chạm lọc riêng nhóm Đội Cờ Đỏ"
        >
          <span>⭐</span>
          <span>Cờ đỏ ({redFlagCount})</span>
        </button>
        {groups.map((g) => (
          <button
            key={g.id}
            onClick={() => onSelectGroup(selectedGroup === g.name ? 'all' : g.name)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              selectedGroup === g.name
                ? 'bg-primary text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {g.name}
          </button>
        ))}
      </div>

      {/* Filters & View Mode */}
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={selectedRoleFilter}
          onChange={(e) => {
            onSelectRoleFilter(e.target.value);
            if (
              e.target.value === 'officers' ||
              e.target.value === 'class_officers' ||
              e.target.value === 'group_leaders' ||
              e.target.value === 'co_do'
            ) {
              onSelectGroup('all');
            }
          }}
          className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 bg-white outline-none focus:border-primary"
          title="Lọc nhanh danh sách học sinh theo chức vụ"
        >
          <option value="all">🎖️ Tất cả chức vụ ({totalStudents})</option>
          <option value="class_officers">👑 Cán Sự Cấp Lớp ({classOfficerCount})</option>
          <option value="group_leaders">🚩 Cán Sự Tổ (TT/TP) ({groupLeaderCount})</option>
          <option value="co_do">⭐ Đội Cờ Đỏ ({redFlagCount})</option>
          <option value="Thành viên">
            ⚪ Thành viên ({Math.max(0, totalStudents - totalAssignedOfficers)})
          </option>
          <option disabled>──────────</option>
          <option value="Lớp trưởng (LT)">👑 Lớp trưởng (LT)</option>
          <option value="Lớp phó học tập (PHT)">📘 Lớp phó học tập (PHT)</option>
          <option value="Lớp phó văn thể (PVT)">🎨 Lớp phó văn thể (PVT)</option>
          <option value="Lớp phó lao động (PLĐ)">🧹 Lớp phó lao động (PLĐ)</option>
          <option value="Tổ trưởng (TT)">🚩 Tổ trưởng (TT)</option>
          <option value="Tổ phó (TP)">🌱 Tổ phó (TP)</option>
          <option value="Cờ đỏ (CĐ)">⭐ Cờ đỏ (CĐ)</option>
        </select>

        <select
          value={selectedGender}
          onChange={(e) => onSelectGender(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 bg-white"
        >
          <option value="all">Tất cả giới tính</option>
          <option value="Nam">Nam</option>
          <option value="Nữ">Nữ</option>
        </select>

        <select
          value={selectedBoardingFilter}
          onChange={(e) => onSelectBoardingFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 bg-white outline-none focus:border-primary"
          title="Lọc nhanh danh sách học sinh theo hình thức lưu trú"
        >
          <option value="all">🏠 Tất cả lưu trú ({totalStudents})</option>
          <option value="Ngoại trú">🚶 Ngoại trú ({dayCount})</option>
          <option value="Bán trú">🍲 Bán trú ({boardingCount})</option>
          <option value="Nội trú">🛏️ Nội trú ({residentCount})</option>
        </select>

        <select
          value={selectedTalentFilter}
          onChange={(e) => onSelectTalentFilter(e.target.value)}
          className={`px-3 py-2 rounded-xl border text-xs font-bold outline-none transition-all ${
            selectedTalentFilter !== 'all'
              ? 'border-sky-500 bg-sky-50 text-sky-900 ring-1 ring-sky-400 font-black'
              : 'border-slate-300 text-slate-700 bg-white focus:border-primary'
          }`}
          title="Lọc nhanh học sinh theo năng khiếu cho các cuộc thi và Hội khỏe Phù Đổng"
        >
          <option value="all">🎨 Tất cả năng khiếu ({totalStudents})</option>
          <option value="has_talent">✨ Có năng khiếu ({talentStats.totalWithTalents})</option>
          <option disabled>──────────</option>
          <option value="bóng đá">⚽ Bóng đá ({talentStats.footballCount})</option>
          <option value="vẽ">🎨 Vẽ tranh / Mỹ thuật ({talentStats.drawingCount})</option>
          <option value="mc">🎤 MC / Dẫn chương trình ({talentStats.mcCount})</option>
          <option value="cầu lông">🏸 Cầu lông ({talentStats.badmintonCount})</option>
          <option value="cờ vua">♟️ Cờ vua ({talentStats.chessCount})</option>
          <option value="bơi">🏊 Bơi lội ({talentStats.swimmingCount})</option>
          <option value="nhạc">🎵 Âm nhạc / Ca hát ({talentStats.musicCount})</option>
        </select>

        <button
          type="button"
          onClick={onToggleSelectAll}
          className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 cursor-pointer ${
            selectedCount > 0
              ? 'bg-primary text-white border-primary shadow-xs'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
          }`}
          title="Chọn hoặc bỏ chọn tất cả học sinh đang hiển thị"
        >
          <span>{selectedCount > 0 ? '✓' : '☑'}</span>
          <span>{selectedCount > 0 ? `Đã chọn (${selectedCount})` : 'Chọn nhiều'}</span>
        </button>

        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            onClick={() => onChangeViewMode('grid')}
            className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
              viewMode === 'grid' ? 'bg-white shadow-xs text-primary' : 'text-slate-500'
            }`}
            title="Xem dạng thẻ"
          >
            📱 Thẻ
          </button>
          <button
            onClick={() => onChangeViewMode('table')}
            className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
              viewMode === 'table' ? 'bg-white shadow-xs text-primary' : 'text-slate-500'
            }`}
            title="Xem dạng bảng"
          >
            📄 Bảng
          </button>
        </div>
      </div>

      {selectedTalentFilter !== 'all' && (
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-sky-50 border border-sky-200 text-xs text-sky-900 font-bold animate-fade-in shadow-2xs">
          <span>🎨 Đang lọc năng khiếu:</span>
          <span className="px-2.5 py-0.5 rounded-lg bg-white border border-sky-300 text-sky-850 font-black">
            {selectedTalentFilter === 'has_talent'
              ? 'Tất cả học sinh có năng khiếu'
              : selectedTalentFilter.toUpperCase()}
          </span>
          <span className="text-slate-500 font-medium">(Tìm thấy {filteredCount} học sinh)</span>
          <button
            onClick={() => onSelectTalentFilter('all')}
            className="ml-auto text-sky-700 hover:text-rose-600 font-black text-xs cursor-pointer px-2 py-0.5 rounded-lg hover:bg-sky-100 transition-colors flex items-center gap-1"
            title="Xóa bộ lọc năng khiếu"
          >
            <span>✕</span>
            <span>Bỏ lọc năng khiếu</span>
          </button>
        </div>
      )}
    </div>
  );
};
