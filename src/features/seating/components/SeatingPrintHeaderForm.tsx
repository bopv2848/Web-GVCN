import React from 'react';
import type { SeatingPrintCustomHeader } from '../hooks/useSeatingPrintConfig';
import { formatPhoneNumber, type PhoneDisplayFormat } from '../utils/seatingPhoneUtils';

interface SeatingPrintHeaderFormProps {
  headerConfig: SeatingPrintCustomHeader;
  onUpdateHeaderConfig: (partial: Partial<SeatingPrintCustomHeader>) => void;
  defaultClassSizeText: string;
  userPhone?: string;
}

export const SeatingPrintHeaderForm: React.FC<SeatingPrintHeaderFormProps> = ({
  headerConfig,
  onUpdateHeaderConfig,
  defaultClassSizeText,
  userPhone,
}) => {
  const applyPhoneFormat = (nextFmt: PhoneDisplayFormat) => {
    const newPhone = formatPhoneNumber(headerConfig.phoneNumber, nextFmt);
    onUpdateHeaderConfig({ phoneFormat: nextFmt, phoneNumber: newPhone });
  };

  return (
    <>
      {/* Tên trường */}
      <div>
        <label className="block font-bold text-slate-700 mb-1">Tên Trường / Cơ quan:</label>
        <input
          type="text"
          value={headerConfig.schoolName}
          onChange={(e) => onUpdateHeaderConfig({ schoolName: e.target.value })}
          placeholder="Ví dụ: TRƯỜNG THCS TÂN HẢI - NĂM HỌC 2025-2026"
          className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/30 font-medium text-slate-900 bg-white"
        />
      </div>

      {/* Tên lớp */}
      <div>
        <label className="block font-bold text-slate-700 mb-1">Tên Lớp:</label>
        <input
          type="text"
          value={headerConfig.className}
          onChange={(e) => onUpdateHeaderConfig({ className: e.target.value })}
          placeholder="Ví dụ: LỚP 6A6"
          className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/30 font-medium text-slate-900 bg-white"
        />
      </div>

      {/* Giáo viên chủ nhiệm */}
      <div>
        <label className="block font-bold text-slate-700 mb-1">Giáo viên chủ nhiệm:</label>
        <input
          type="text"
          value={headerConfig.teacherName}
          onChange={(e) => onUpdateHeaderConfig({ teacherName: e.target.value })}
          placeholder="Ví dụ: Thầy Phan Văn Bộ"
          className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/30 font-medium text-slate-900 bg-white"
        />
      </div>

      {/* SĐT */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="block font-bold text-slate-700">SĐT:</label>
          {userPhone && (
            <button
              type="button"
              onClick={() => {
                const fmt = headerConfig.phoneFormat || 'dots';
                onUpdateHeaderConfig({ phoneNumber: formatPhoneNumber(userPhone, fmt) });
              }}
              className="text-[11px] text-blue-600 hover:text-blue-800 font-semibold hover:underline flex items-center gap-1 cursor-pointer"
              title={`Điền SĐT từ Hồ sơ cá nhân (${userPhone})`}
            >
              <span>👤</span> Lấy từ Hồ sơ ({formatPhoneNumber(userPhone, 'dots')})
            </button>
          )}
        </div>
        <input
          type="text"
          value={headerConfig.phoneNumber ?? ''}
          onChange={(e) => onUpdateHeaderConfig({ phoneNumber: e.target.value })}
          placeholder="Ví dụ: 0866.732.848 hoặc 0866 732 848"
          className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/30 font-medium text-slate-900 bg-white"
        />
        <div className="flex items-center gap-1.5 mt-2 flex-wrap">
          <span className="text-[11px] text-slate-500 font-semibold">Định dạng SĐT:</span>
          <button
            type="button"
            onClick={() => applyPhoneFormat('dots')}
            className={`px-2 py-0.5 rounded-lg text-[10.5px] font-bold border transition-all cursor-pointer ${
              headerConfig.phoneFormat === 'dots' || !headerConfig.phoneFormat
                ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border-slate-300'
            }`}
            title="Định dạng dấu chấm cách 3 số (0866.732.848)"
          >
            0866.732.848 (Chấm)
          </button>
          <button
            type="button"
            onClick={() => applyPhoneFormat('spaces')}
            className={`px-2 py-0.5 rounded-lg text-[10.5px] font-bold border transition-all cursor-pointer ${
              headerConfig.phoneFormat === 'spaces'
                ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border-slate-300'
            }`}
            title="Định dạng khoảng cách cách 3 số (0866 732 848)"
          >
            0866 732 848 (Khoảng cách)
          </button>
          <button
            type="button"
            onClick={() => applyPhoneFormat('raw')}
            className={`px-2 py-0.5 rounded-lg text-[10.5px] font-bold border transition-all cursor-pointer ${
              headerConfig.phoneFormat === 'raw'
                ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border-slate-300'
            }`}
            title="Định dạng viết liền (0866732848)"
          >
            0866732848 (Liền)
          </button>
        </div>
      </div>

      {/* Tiêu đề bản in */}
      <div>
        <label className="block font-bold text-slate-700 mb-1">Tiêu đề sơ đồ:</label>
        <input
          type="text"
          value={headerConfig.title}
          onChange={(e) => onUpdateHeaderConfig({ title: e.target.value })}
          placeholder="Ví dụ: SƠ ĐỒ CHỖ NGỒI HỌC SINH"
          className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/30 font-medium text-slate-900 bg-white"
        />
      </div>

      {/* Ngày lập sơ đồ */}
      <div>
        <label className="block font-bold text-slate-700 mb-1">Ngày lập / Ngày in:</label>
        <input
          type="text"
          value={headerConfig.appliedDate}
          onChange={(e) => onUpdateHeaderConfig({ appliedDate: e.target.value })}
          placeholder="Ví dụ: 18/09/2026 hoặc Ngày 18 tháng 9 năm 2026"
          className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/30 font-medium text-slate-900 bg-white"
        />
      </div>

      {/* Năm học */}
      <div className="md:col-span-2">
        <label className="block font-bold text-slate-700 mb-1">Năm học:</label>
        <input
          type="text"
          value={headerConfig.academicYear}
          onChange={(e) => onUpdateHeaderConfig({ academicYear: e.target.value })}
          placeholder="Ví dụ: 2026 - 2027"
          className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/30 font-medium text-slate-900 bg-white"
        />
      </div>

      {/* Tùy chọn In Sĩ số lớp cạnh tên phòng học */}
      <div className="md:col-span-2 pt-2 border-t border-slate-200/80">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                aria-label="In kèm Sĩ số lớp"
                checked={headerConfig.showClassSize !== false}
                onChange={(e) => onUpdateHeaderConfig({ showClassSize: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600 cursor-pointer shrink-0" />
            </label>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <span>👥</span>
                  <span>In kèm Sĩ số lớp cạnh tên phòng học</span>
                </span>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.2 rounded border transition-colors ${
                    headerConfig.showClassSize !== false
                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                      : 'bg-slate-100 text-slate-500 border-slate-200'
                  }`}
                >
                  {headerConfig.showClassSize !== false ? 'BẬT' : 'TẮT'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Mặc định: <strong className="text-slate-700">{defaultClassSizeText}</strong> (Tự
                động cập nhật theo danh sách lớp)
              </p>
            </div>
          </div>

          {headerConfig.showClassSize !== false && (
            <div className="flex items-center gap-1.5 w-full sm:w-auto">
              <span className="text-[11px] font-bold text-slate-600 shrink-0">
                Nội dung tùy chỉnh:
              </span>
              <input
                type="text"
                value={headerConfig.classSizeText ?? ''}
                onChange={(e) => onUpdateHeaderConfig({ classSizeText: e.target.value })}
                placeholder={defaultClassSizeText}
                className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/30 font-medium text-slate-900 bg-white w-full sm:w-56"
              />
            </div>
          )}
        </div>
      </div>

      {/* Tùy chọn In kèm Chức vụ Ban cán sự học sinh */}
      <div className="md:col-span-2 pt-2.5 border-t border-slate-200/80 space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                aria-label="In kèm chức vụ học sinh"
                checked={headerConfig.showRoleBadges !== false}
                onChange={(e) => onUpdateHeaderConfig({ showRoleBadges: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600 cursor-pointer shrink-0" />
            </label>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <span>👑</span>
                  <span>In kèm chức vụ học sinh (LT, TT, TP...)</span>
                </span>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.2 rounded border transition-colors ${
                    headerConfig.showRoleBadges !== false
                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                      : 'bg-slate-100 text-slate-500 border-slate-200'
                  }`}
                >
                  {headerConfig.showRoleBadges !== false ? 'BẬT' : 'TẮT'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Hiển thị huy hiệu ban cán sự lớp (LT, TT, TP...). Bỏ chọn nếu Thầy muốn bản in
                tinh giản, tên học sinh to và thoáng hơn.
              </p>
            </div>
          </div>
        </div>

        {headerConfig.showRoleBadges !== false && (
          <div className="mt-1 pl-13 sm:pl-14 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-slate-700">Vị trí chức vụ:</span>
            <div className="inline-flex rounded-lg border border-slate-300 p-0.5 bg-slate-100 text-xs">
              <button
                type="button"
                onClick={() => onUpdateHeaderConfig({ roleBadgePosition: 'below_name' })}
                className={`px-2.5 py-1 rounded-md font-bold text-[11px] transition-all cursor-pointer ${
                  headerConfig.roleBadgePosition !== 'top_right'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                👇 Dưới tên học sinh (Chính giữa)
              </button>
              <button
                type="button"
                onClick={() => onUpdateHeaderConfig({ roleBadgePosition: 'top_right' })}
                className={`px-2.5 py-1 rounded-md font-bold text-[11px] transition-all cursor-pointer ${
                  headerConfig.roleBadgePosition === 'top_right'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ↗️ Góc trên bên phải
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};
