import React from 'react';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import type { SeatingPrintCustomHeader } from '../hooks/useSeatingPrintConfig';
import { getStudentPrintFontSize, splitStudentName } from '../utils/seatingPrintNameUtils';
import { formatPhoneNumber, type PhoneDisplayFormat } from '../utils/seatingPhoneUtils';
import { resolveAisleTitle } from '../utils/seatingAisleUtils';
import type { ClassroomElementsConfig } from '../../../types/seating';
import { ClassroomDoorArrowSVG } from './ClassroomDoor2D';

interface SeatingPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  headerConfig: SeatingPrintCustomHeader;
  onUpdateHeaderConfig: (partial: Partial<SeatingPrintCustomHeader>) => void;
  onResetHeaderConfig: () => void;
  logoUrl?: string;
  onExportPdf: () => Promise<void>;
  isExportingPdf: boolean;
  totalStudents?: number;
  femaleStudents?: number;
  elementsConfig?: ClassroomElementsConfig;
  userPhone?: string;
}

export const SeatingPrintModal: React.FC<SeatingPrintModalProps> = ({
  isOpen,
  onClose,
  headerConfig,
  onUpdateHeaderConfig,
  onResetHeaderConfig,
  logoUrl,
  onExportPdf,
  isExportingPdf,
  totalStudents,
  femaleStudents,
  elementsConfig,
  userPhone,
}) => {
  const doorPos = headerConfig.doorPosition || elementsConfig?.doorPosition || 'right';
  const doorAngle = headerConfig.doorAngle ?? elementsConfig?.doorAngle ?? 180;
  const isPointingLeft = doorAngle >= 135 && doorAngle < 315;
  const sceneDoorPos = elementsConfig?.doorPosition || 'right';
  const sceneDoorAngle = elementsConfig?.doorAngle ?? 180;
  const isDoorSynced = doorPos === sceneDoorPos && doorAngle === sceneDoorAngle;

  const teacherDeskPos = headerConfig.teacherDeskPosition || 'center';
  const sceneDeskPos = elementsConfig?.teacherDeskPosition || 'right';
  const sceneDeskPosText = sceneDeskPos === 'left' ? 'Bên Trái' : sceneDeskPos === 'center' ? 'Ở Giữa' : 'Bên Phải';
  const isSyncedWithScene = teacherDeskPos === sceneDeskPos;

  const handlePrint = () => {
    // Đóng modal để nhường toàn bộ khung nhìn cho trang in A4 sơ đồ, sau đó mở hộp thoại in
    onClose();
    const originalTitle = document.title;
    // Tạm xóa tiêu đề trang để trình duyệt không chèn header mặc định lên đầu trang in
    document.title = '';
    setTimeout(() => {
      window.print();
      setTimeout(() => {
        document.title = originalTitle;
      }, 1000);
    }, 150);
  };

  const defaultClassSizeText = `(Sĩ số: ${totalStudents ?? 0}/Nữ: ${femaleStudents ?? 0})`;
  const rawCustom = headerConfig.classSizeText?.trim();
  const previewClassSize = rawCustom
    ? (rawCustom.startsWith('(') ? rawCustom : `(${rawCustom})`)
    : defaultClassSizeText;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Tùy Chỉnh Tiêu Đề Văn Bản Hành Chính & In Sơ Đồ A4"
      size="2xl"
      hideOnPrint={true}
    >
      <div className="space-y-5">
        {/* Hướng dẫn nhanh */}
        <div className="bg-blue-50/80 border border-blue-200 p-3.5 rounded-2xl flex items-start gap-3 text-xs text-blue-900">
          <span className="text-xl shrink-0">🏛️</span>
          <div>
            <p className="font-black text-blue-950">
              Tùy biến trực tiếp tiêu đề hành chính trước khi Xuất PDF hoặc In A4
            </p>
            <p className="text-[11px] text-blue-800 mt-0.5 leading-relaxed">
              Thầy có thể sửa nhanh tên trường, tên GVCN, năm học và ngày lập sơ đồ. Thông tin sẽ tự động lưu nhớ cho các lần in sau mà không làm thay đổi cấu hình cơ sở dữ liệu.
            </p>
          </div>
        </div>

        {/* Form nhập liệu thông tin hành chính */}
        <div className="bg-slate-50/80 p-4 rounded-2xl border border-slate-200/90 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <span>✍️</span>
              <span>Thông Tin Văn Bản Hành Chính</span>
            </span>
            <button
              type="button"
              onClick={onResetHeaderConfig}
              className="text-[11px] font-bold text-amber-700 hover:text-amber-800 hover:underline flex items-center gap-1 cursor-pointer"
              title="Khôi phục lại tên trường, lớp, giáo viên mặc định của hệ thống"
            >
              <span>↺</span>
              <span>Đặt lại mặc định</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {/* Tên trường */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Tên Trường / Cơ quan:
              </label>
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
              <label className="block font-bold text-slate-700 mb-1">
                Tên Lớp:
              </label>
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
              <label className="block font-bold text-slate-700 mb-1">
                Giáo viên chủ nhiệm:
              </label>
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
                <label className="block font-bold text-slate-700">
                  SĐT:
                </label>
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
              {/* Tùy chọn định dạng hiển thị SĐT (Dấu chấm, Khoảng cách, Viết liền) */}
              <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                <span className="text-[11px] text-slate-500 font-semibold">Định dạng SĐT:</span>
                <button
                  type="button"
                  onClick={() => {
                    const nextFmt: PhoneDisplayFormat = 'dots';
                    const newPhone = formatPhoneNumber(headerConfig.phoneNumber, nextFmt);
                    onUpdateHeaderConfig({ phoneFormat: nextFmt, phoneNumber: newPhone });
                  }}
                  className={`px-2 py-0.5 rounded-lg text-[10.5px] font-bold border transition-all cursor-pointer ${
                    (headerConfig.phoneFormat === 'dots' || !headerConfig.phoneFormat)
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border-slate-300'
                  }`}
                  title="Định dạng dấu chấm cách 3 số (0866.732.848)"
                >
                  0866.732.848 (Chấm)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextFmt: PhoneDisplayFormat = 'spaces';
                    const newPhone = formatPhoneNumber(headerConfig.phoneNumber, nextFmt);
                    onUpdateHeaderConfig({ phoneFormat: nextFmt, phoneNumber: newPhone });
                  }}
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
                  onClick={() => {
                    const nextFmt: PhoneDisplayFormat = 'raw';
                    const newPhone = formatPhoneNumber(headerConfig.phoneNumber, nextFmt);
                    onUpdateHeaderConfig({ phoneFormat: nextFmt, phoneNumber: newPhone });
                  }}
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
              <label className="block font-bold text-slate-700 mb-1">
                Tiêu đề sơ đồ:
              </label>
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
              <label className="block font-bold text-slate-700 mb-1">
                Ngày lập / Ngày in:
              </label>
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
              <label className="block font-bold text-slate-700 mb-1">
                Năm học:
              </label>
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
                      <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border transition-colors ${
                        headerConfig.showClassSize !== false
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}>
                        {headerConfig.showClassSize !== false ? 'BẬT' : 'TẮT'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Mặc định: <strong className="text-slate-700">{defaultClassSizeText}</strong> (Tự động cập nhật theo danh sách lớp)
                    </p>
                  </div>
                </div>

                {headerConfig.showClassSize !== false && (
                  <div className="flex items-center gap-1.5 w-full sm:w-auto">
                    <span className="text-[11px] font-bold text-slate-600 shrink-0">Nội dung tùy chỉnh:</span>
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

            {/* Tùy chọn In kèm Chức vụ Ban cán sự học sinh (LT, TT, TP...) trên bản in A4 / PDF */}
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
                      <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border transition-colors ${
                        headerConfig.showRoleBadges !== false
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}>
                        {headerConfig.showRoleBadges !== false ? 'BẬT' : 'TẮT'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Hiển thị huy hiệu ban cán sự lớp (LT, TT, TP...). Bỏ chọn nếu Thầy muốn bản in tinh giản, tên học sinh to và thoáng hơn.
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

            {/* Tùy chọn In Mũi tên Cửa Ra Vào trên bản in A4 / PDF (Vị trí & Hướng mở cửa) */}
            <div className="md:col-span-2 pt-2.5 border-t border-slate-200/80 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5">
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      aria-label="In kèm Mũi tên Cửa Ra Vào"
                      checked={headerConfig.showDoorArrow !== false}
                      onChange={(e) => onUpdateHeaderConfig({ showDoorArrow: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600 cursor-pointer shrink-0" />
                  </label>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <span>🚪</span>
                        <span>In kèm Mũi tên Cửa Ra Vào</span>
                      </span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border transition-colors ${
                        headerConfig.showDoorArrow !== false
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}>
                        {headerConfig.showDoorArrow !== false ? 'BẬT' : 'TẮT'}
                      </span>
                      {headerConfig.showDoorArrow !== false && (
                        <button
                          type="button"
                          onClick={() => onUpdateHeaderConfig({ doorPosition: sceneDoorPos, doorAngle: sceneDoorAngle })}
                          className={`text-[10.5px] font-bold flex items-center gap-1 cursor-pointer px-2 py-0.5 rounded-lg border transition-all ${
                            isDoorSynced
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300 shadow-2xs'
                              : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 hover:text-blue-800'
                          }`}
                          title={`Đồng bộ vị trí và góc mở Cửa theo sơ đồ 2D (hiện tại: ${sceneDoorPos === 'left' ? 'Cửa Trái' : 'Cửa Phải'} • ${sceneDoorAngle}°)`}
                        >
                          <span>{isDoorSynced ? '✓' : '🔄'}</span>
                          <span>Lấy theo vị trí trên sơ đồ 2D ({sceneDoorPos === 'left' ? 'Cửa Trái' : 'Cửa Phải'} • {sceneDoorAngle}°)</span>
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Hiển thị dấu mũi tên &quot;Cửa ra vào&quot; trên sơ đồ A4/PDF để BGH và giáo viên nắm rõ hướng vào lớp
                    </p>
                  </div>
                </div>
              </div>

              {headerConfig.showDoorArrow !== false && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2 bg-slate-100/80 rounded-xl border border-slate-200/90 text-xs">
                  {/* Chọn vị trí cửa */}
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-600 shrink-0">Vị trí:</span>
                    <div className="flex items-center gap-1 bg-slate-200/70 p-0.5 rounded-lg">
                      <button
                        type="button"
                        onClick={() => onUpdateHeaderConfig({ doorPosition: 'left' })}
                        className={`py-1 px-2.5 rounded-md text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                          doorPos === 'left'
                            ? 'bg-white text-primary shadow-xs ring-1 ring-slate-300'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <span>👈</span>
                        <span>Bên Trái</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateHeaderConfig({ doorPosition: 'right' })}
                        className={`py-1 px-2.5 rounded-md text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                          doorPos === 'right'
                            ? 'bg-white text-primary shadow-xs ring-1 ring-slate-300'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <span>👉</span>
                        <span>Bên Phải</span>
                      </button>
                    </div>
                  </div>

                  {/* Chọn hướng mũi tên / góc mở cửa */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-bold text-slate-600 shrink-0">Hướng mũi tên:</span>
                    <div className="flex items-center gap-1 bg-slate-200/70 p-0.5 rounded-lg">
                      {[
                        { label: '⇦ Vào Trái', a: 180 },
                        { label: '⇨ Vào Phải', a: 90 },
                        { label: '⬇ Xuống', a: 270 },
                        { label: '⬆ Lên', a: 0 },
                      ].map((item) => (
                        <button
                          key={item.a}
                          type="button"
                          onClick={() => onUpdateHeaderConfig({ doorAngle: item.a })}
                          className={`py-1 px-2 rounded-md text-[10.5px] font-bold transition-all cursor-pointer ${
                            doorAngle === item.a
                              ? 'bg-white text-primary shadow-xs ring-1 ring-slate-300'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                          title={`Xoay mũi tên cửa sang ${item.label} (${item.a}°)`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                    <span className="text-[10px] font-black text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded">
                      {doorAngle}°
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Tùy chọn Vị trí Bàn Giáo Viên trên bản in A4 / PDF (Trái - Giữa - Phải & Nút Lấy theo sơ đồ 2D) */}
            <div className="md:col-span-2 pt-2.5 border-t border-slate-200/80 space-y-1.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <span>👩‍🏫</span>
                      <span>Vị trí Bàn Giáo Viên trên bản in A4</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateHeaderConfig({ teacherDeskPosition: sceneDeskPos })}
                      className={`text-[10.5px] font-bold flex items-center gap-1 cursor-pointer px-2 py-0.5 rounded-lg border transition-all ${
                        isSyncedWithScene
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300 shadow-2xs'
                          : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 hover:text-blue-800'
                      }`}
                      title={`Lấy theo vị trí trên sơ đồ 2D/3D (hiện tại: ${sceneDeskPosText})`}
                    >
                      <span>{isSyncedWithScene ? '✓' : '🔄'}</span>
                      <span>Lấy theo vị trí trên sơ đồ 2D ({sceneDeskPosText})</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Tùy biến vị trí linh hoạt theo thực tế phòng học (mặc định canh giữa phía trên Bảng lớp học)
                  </p>
                </div>

                <div className="flex items-center gap-1 bg-slate-200/70 p-1 rounded-xl shrink-0 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => onUpdateHeaderConfig({ teacherDeskPosition: 'left' })}
                    className={`py-1 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                      teacherDeskPos === 'left'
                        ? 'bg-white text-primary shadow-xs ring-1 ring-slate-300'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>👈</span>
                    <span>Trái</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateHeaderConfig({ teacherDeskPosition: 'center' })}
                    className={`py-1 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                      teacherDeskPos === 'center'
                        ? 'bg-white text-primary shadow-xs ring-1 ring-slate-300'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>🎯</span>
                    <span>Giữa</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateHeaderConfig({ teacherDeskPosition: 'right' })}
                    className={`py-1 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                      teacherDeskPos === 'right'
                        ? 'bg-white text-primary shadow-xs ring-1 ring-slate-300'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>👉</span>
                    <span>Phải</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Tùy chọn Đánh số Bàn 1 từ Bảng lớp học (Quy chuẩn sơ đồ lớp học Việt Nam) */}
            <div className="md:col-span-2 pt-2.5 border-t border-slate-200/80 space-y-1.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5">
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      aria-label="Đánh số Bàn 1 từ Bảng lớp học"
                      checked={headerConfig.reverseDeskNumbering !== false}
                      onChange={(e) => onUpdateHeaderConfig({ reverseDeskNumbering: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600 cursor-pointer shrink-0" />
                  </label>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <span>🔢</span>
                        <span>Đánh số Bàn 1 từ Bảng lớp học</span>
                      </span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border transition-colors ${
                        headerConfig.reverseDeskNumbering !== false
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}>
                        {headerConfig.reverseDeskNumbering !== false ? 'BẬT' : 'TẮT'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {headerConfig.reverseDeskNumbering !== false
                        ? 'Bàn 1 (H1) là hàng đầu tiên trước mặt Bảng & Giáo viên (Bàn 1 ➔ Bàn 6 tính từ Bảng lên cuối lớp).'
                        : 'Đánh số theo thứ tự từ trên xuống dưới (Bàn 1 ở hàng trên cùng xa bảng nhất).'
                      }
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Tùy chọn Tiêu đề Cột Dãy / Tổ trên bản in (DÃY TỔ 1 vs DÃY 1 vs TỔ 1) */}
            <div className="md:col-span-2 pt-2.5 border-t border-slate-200/80 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <span>🏷️</span>
                      <span>Tiêu đề Dãy / Tổ bàn học</span>
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.2 rounded border bg-blue-50 text-blue-700 border-blue-200">
                      {headerConfig.aisleHeaderFormat === 'day_only'
                        ? 'DÃY 1, 2, 3, 4 (Ẩn chữ Tổ)'
                        : headerConfig.aisleHeaderFormat === 'to_only'
                        ? 'TỔ 1, 2, 3, 4 (Ẩn chữ Dãy)'
                        : 'DÃY TỔ 1, 2, 3, 4 (Kết hợp)'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Linh hoạt hiển thị hoặc ẩn chữ &quot;TỔ&quot; theo thói quen gọi của từng trường học.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-1 bg-slate-200/70 p-1 rounded-xl shrink-0">
                  <button
                    type="button"
                    onClick={() => onUpdateHeaderConfig({ aisleHeaderFormat: 'day_to' })}
                    className={`py-1.5 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                      (headerConfig.aisleHeaderFormat === 'day_to' || !headerConfig.aisleHeaderFormat)
                        ? 'bg-white text-blue-700 shadow-xs ring-1 ring-slate-300'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title="Hiển thị kết hợp cả Dãy và Tổ (VD: DÃY TỔ 1)"
                  >
                    <span>DÃY TỔ</span>
                    <span className="text-[9px] font-semibold opacity-70">DÃY TỔ 1</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdateHeaderConfig({ aisleHeaderFormat: 'day_only' })}
                    className={`py-1.5 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                      headerConfig.aisleHeaderFormat === 'day_only'
                        ? 'bg-white text-blue-700 shadow-xs ring-1 ring-slate-300'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title="Chỉ hiển thị Dãy, ẩn chữ Tổ (VD: DÃY 1, DÃY 2...)"
                  >
                    <span>CHỈ DÃY</span>
                    <span className="text-[9px] font-semibold opacity-70">DÃY 1</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdateHeaderConfig({ aisleHeaderFormat: 'to_only' })}
                    className={`py-1.5 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                      headerConfig.aisleHeaderFormat === 'to_only'
                        ? 'bg-white text-blue-700 shadow-xs ring-1 ring-slate-300'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title="Chỉ hiển thị Tổ, ẩn chữ Dãy (VD: TỔ 1, TỔ 2...)"
                  >
                    <span>CHỈ TỔ</span>
                    <span className="text-[9px] font-semibold opacity-70">TỔ 1</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Tùy chọn Thứ tự & Vị trí Dãy 1 (Theo Cửa, Trái sang Phải, Phải sang Trái, Tự chọn) */}
            <div className="md:col-span-2 pt-2.5 border-t border-slate-200/80 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <span>🔢</span>
                      <span>Thứ tự & Vị trí Dãy 1</span>
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.2 rounded border bg-blue-50 text-blue-700 border-blue-200">
                      {headerConfig.aisleNumberingMode === 'left_to_right'
                        ? 'Trái ➔ Phải (1 ➔ 4)'
                        : headerConfig.aisleNumberingMode === 'right_to_left'
                        ? 'Phải ➔ Trái (4 ➔ 1)'
                        : headerConfig.aisleNumberingMode === 'custom'
                        ? 'Tùy chọn từng dãy'
                        : `Theo Cửa (${doorPos === 'left' ? 'Dãy 1 bên Trái' : 'Dãy 1 bên Phải'})`}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {headerConfig.aisleNumberingMode === 'custom'
                      ? 'Chọn số thứ tự cho từng cột bàn học bên dưới:'
                      : headerConfig.aisleNumberingMode === 'left_to_right'
                      ? 'Cột 1 là Dãy 1 (bên Trái) ➔ Cột 4 là Dãy 4 (bên Phải).'
                      : headerConfig.aisleNumberingMode === 'right_to_left'
                      ? 'Cột 4 là Dãy 1 (bên Phải) ➔ Cột 1 là Dãy 4 (bên Trái).'
                      : `Mặc định theo Cửa: Cửa đang ở ${doorPos === 'left' ? 'Bên Trái' : 'Bên Phải'} ➔ Cột ${doorPos === 'left' ? 'Trái (Cột 1)' : 'Phải (Cột 4)'} tự động là Dãy 1.`
                    }
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 bg-slate-200/70 p-1 rounded-xl shrink-0">
                  <button
                    type="button"
                    onClick={() => onUpdateHeaderConfig({ aisleNumberingMode: 'auto_door' })}
                    className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                      (headerConfig.aisleNumberingMode === 'auto_door' || !headerConfig.aisleNumberingMode)
                        ? 'bg-white text-blue-700 shadow-xs ring-1 ring-slate-300'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title="Dãy 1 luôn nằm ngay cửa ra vào (Cửa bên nào thì Dãy 1 bên đó)"
                  >
                    <span>🚪 Theo Cửa</span>
                    <span className="text-[9px] font-semibold opacity-70">
                      {doorPos === 'left' ? '1 ➔ 4' : '4 ➔ 1'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdateHeaderConfig({ aisleNumberingMode: 'left_to_right' })}
                    className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                      headerConfig.aisleNumberingMode === 'left_to_right'
                        ? 'bg-white text-blue-700 shadow-xs ring-1 ring-slate-300'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title="Cột ngoài cùng bên Trái là Dãy 1, sang Phải là Dãy 2, 3, 4"
                  >
                    <span>⬅️ Trái ➔ Phải</span>
                    <span className="text-[9px] font-semibold opacity-70">1 ➔ 4</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdateHeaderConfig({ aisleNumberingMode: 'right_to_left' })}
                    className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                      headerConfig.aisleNumberingMode === 'right_to_left'
                        ? 'bg-white text-blue-700 shadow-xs ring-1 ring-slate-300'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title="Cột ngoài cùng bên Phải là Dãy 1, sang Trái là Dãy 2, 3, 4"
                  >
                    <span>➡️ Phải ➔ Trái</span>
                    <span className="text-[9px] font-semibold opacity-70">4 ➔ 1</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const currentCustom = headerConfig.customAisleNumbers || {
                        0: doorPos === 'left' ? 1 : 4,
                        1: doorPos === 'left' ? 2 : 3,
                        2: doorPos === 'left' ? 3 : 2,
                        3: doorPos === 'left' ? 4 : 1,
                      };
                      onUpdateHeaderConfig({
                        aisleNumberingMode: 'custom',
                        customAisleNumbers: currentCustom,
                      });
                    }}
                    className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                      headerConfig.aisleNumberingMode === 'custom'
                        ? 'bg-white text-blue-700 shadow-xs ring-1 ring-slate-300'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title="Tùy chọn tự do từng dãy theo ý giáo viên"
                  >
                    <span>✏️ Tùy chọn</span>
                    <span className="text-[9px] font-semibold opacity-70">Tự gán số</span>
                  </button>
                </div>
              </div>

              {/* Bảng chọn số thủ công khi chọn chế độ 'custom' */}
              {headerConfig.aisleNumberingMode === 'custom' && (
                <div className="p-2.5 rounded-xl bg-slate-100/90 border border-slate-300 space-y-2 mt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-700">
                      Chọn số thứ tự cho từng cột bàn học:
                    </span>
                    <div className="flex items-center gap-1.5 text-[10px]">
                      <button
                        type="button"
                        onClick={() => onUpdateHeaderConfig({ customAisleNumbers: { 0: 1, 1: 2, 2: 3, 3: 4 } })}
                        className="text-blue-600 hover:underline font-bold"
                      >
                        1-2-3-4
                      </button>
                      <span>•</span>
                      <button
                        type="button"
                        onClick={() => onUpdateHeaderConfig({ customAisleNumbers: { 0: 4, 1: 3, 2: 2, 3: 1 } })}
                        className="text-blue-600 hover:underline font-bold"
                      >
                        4-3-2-1
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    {[0, 1, 2, 3].map((colIdx) => {
                      const curVal = Number(headerConfig.customAisleNumbers?.[colIdx] ?? (colIdx + 1));
                      return (
                        <div
                          key={colIdx}
                          className="bg-white p-2 rounded-lg border border-slate-200 flex flex-col items-center gap-1 text-center"
                        >
                          <span className="text-[10px] font-bold text-slate-500">
                            Cột {colIdx + 1} {colIdx === 0 ? '(Trái)' : colIdx === 3 ? '(Phải)' : ''}
                          </span>
                          <select
                            aria-label={`Chọn số dãy cho Cột ${colIdx + 1}`}
                            value={curVal}
                            onChange={(e) => {
                              const nextVal = parseInt(e.target.value, 10);
                              const updated = {
                                ...(headerConfig.customAisleNumbers || { 0: 1, 1: 2, 2: 3, 3: 4 }),
                                [colIdx]: nextVal,
                              };
                              onUpdateHeaderConfig({ customAisleNumbers: updated });
                            }}
                            className="w-full text-xs font-black py-1 px-1 rounded border border-slate-300 bg-slate-50 text-center font-serif cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
                          >
                            {[1, 2, 3, 4].map((num) => (
                              <option key={num} value={num}>
                                Dãy {num}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bộ chuyển đổi chế độ in: Màu rực rỡ vs Đen trắng tương phản cao */}
        <div className="space-y-2">
          <label className="block text-xs font-black uppercase tracking-wider text-slate-700 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <span>🎨</span>
              <span>Chế Độ Màu Bản In (Tối ưu theo máy in):</span>
            </span>
            <span className="text-[10.5px] font-semibold text-slate-500 normal-case">
              {headerConfig.colorMode === 'monochrome' ? 'Đang chọn: Laser Đen Trắng' : 'Đang chọn: Phun Màu'}
            </span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-1.5 bg-slate-100/90 rounded-2xl border border-slate-200">
            {/* Lựa chọn 1: In Màu rực rỡ */}
            <button
              type="button"
              onClick={() => onUpdateHeaderConfig({ colorMode: 'color' })}
              className={`p-3 rounded-xl text-left transition-all flex items-start gap-2.5 cursor-pointer ${
                headerConfig.colorMode !== 'monochrome'
                  ? 'bg-white text-slate-900 border-2 border-blue-500 shadow-xs'
                  : 'bg-transparent text-slate-600 hover:bg-slate-200/60 border-2 border-transparent'
              }`}
            >
              <span className="text-2xl shrink-0">🌈</span>
              <div className="space-y-0.5">
                <div className="font-black text-xs flex items-center gap-1.5">
                  <span>In Màu Rực Rỡ</span>
                  {headerConfig.colorMode !== 'monochrome' && (
                    <span className="px-1.5 py-0.2 rounded-full bg-blue-100 text-blue-800 text-[10px] font-black">
                      Mặc định
                    </span>
                  )}
                </div>
                <p className="text-[10.5px] text-slate-500 leading-snug">
                  Dành cho máy in màu <strong>Epson / HP Ink Tank</strong>: phân tổ xanh - lục - cam - hồng, huy hiệu ban cán sự đa sắc rực rỡ.
                </p>
              </div>
            </button>

            {/* Lựa chọn 2: In Đen Trắng siêu tương phản */}
            <button
              type="button"
              onClick={() => onUpdateHeaderConfig({ colorMode: 'monochrome' })}
              className={`p-3 rounded-xl text-left transition-all flex items-start gap-2.5 cursor-pointer ${
                headerConfig.colorMode === 'monochrome'
                  ? 'bg-slate-950 text-white border-2 border-slate-950 shadow-xs'
                  : 'bg-transparent text-slate-600 hover:bg-slate-200/60 border-2 border-transparent'
              }`}
            >
              <span className="text-2xl shrink-0">🖨️</span>
              <div className="space-y-0.5">
                <div className="font-black text-xs flex items-center gap-1.5">
                  <span>In Đen Trắng Nét Đậm</span>
                  {headerConfig.colorMode === 'monochrome' && (
                    <span className="px-1.5 py-0.2 rounded-full bg-emerald-500 text-white text-[10px] font-black">
                      Đang bật
                    </span>
                  )}
                </div>
                <p className={`text-[10.5px] leading-snug ${
                  headerConfig.colorMode === 'monochrome' ? 'text-slate-300' : 'text-slate-500'
                }`}>
                  Dành cho máy in laser <strong>Canon LBP2900 / LaserJet</strong>: nền trắng tinh khiết, viền đen nét đậm đôi, không lem xám bẩn giấy.
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Tùy chỉnh Phông chữ & Kiểu hiển thị tên học sinh */}
        <div className="bg-slate-50/90 p-4 rounded-2xl border border-slate-200/90 space-y-3">
          <span className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
            <span>🖋️</span>
            <span>Cỡ Chữ & Kiểu Hiển Thị Tên Học Sinh (Times New Roman)</span>
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* 1. Chọn Cỡ chữ in: 12pt, 13pt, 14pt */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                Cỡ chữ tên học sinh:
              </label>
              <div className="grid grid-cols-3 gap-1.5 bg-slate-200/70 p-1 rounded-xl">
                {([12, 13, 14] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => onUpdateHeaderConfig({ fontSize: sz })}
                    className={`py-1.5 px-2 rounded-lg text-xs font-black transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                      (headerConfig.fontSize || 14) === sz
                        ? 'bg-white text-primary shadow-xs ring-1 ring-slate-300'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>{sz}pt</span>
                    <span className="text-[9px] font-semibold opacity-70">
                      {sz === 14 ? 'Chuẩn rõ' : sz === 13 ? 'Vừa vặn' : 'Lớp đông'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Chọn Định dạng Viết hoa / Thường */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                Kiểu chữ họ tên:
              </label>
              <div className="grid grid-cols-2 gap-1.5 bg-slate-200/70 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => onUpdateHeaderConfig({ nameCase: 'default' })}
                  className={`py-1.5 px-2 rounded-lg text-xs font-black transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                    (headerConfig.nameCase || 'default') === 'default'
                      ? 'bg-white text-primary shadow-xs ring-1 ring-slate-300'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>Chữ Thường</span>
                  <span className="text-[9px] font-semibold opacity-70">Nguyễn Văn An</span>
                </button>

                <button
                  type="button"
                  onClick={() => onUpdateHeaderConfig({ nameCase: 'uppercase' })}
                  className={`py-1.5 px-2 rounded-lg text-xs font-black transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                    headerConfig.nameCase === 'uppercase'
                      ? 'bg-white text-primary shadow-xs ring-1 ring-slate-300'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>VIẾT HOA</span>
                  <span className="text-[9px] font-semibold opacity-70">NGUYỄN VĂN AN</span>
                </button>
              </div>
            </div>
          </div>

          {/* 3. Tùy chọn Tự động co nhỏ 1 cỡ cho tên dài quá 4 từ */}
          <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between gap-3">
            <div className="flex items-start gap-2">
              <span className="text-base shrink-0 mt-0.5">📐</span>
              <div>
                <p className="text-xs font-bold text-slate-850">
                  Tự động co nhỏ 1 cỡ (Auto Font-Fit) nếu tên dài hơn 4 từ
                </p>
                <p className="text-[11px] text-slate-500 leading-snug">
                  Học sinh có tên dài (5-6 từ) sẽ tự động giảm từ {(headerConfig.fontSize || 14)}pt xuống {(headerConfig.fontSize || 14) - 1}pt để giữ ô bàn học luôn cân đối, không chiếm quá 2 dòng.
                </p>
              </div>
            </div>

            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                aria-label="Tự động co nhỏ 1 cỡ cho tên dài"
                checked={headerConfig.autoFitLongNames !== false}
                onChange={(e) => onUpdateHeaderConfig({ autoFitLongNames: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary" />
            </label>
          </div>
        </div>

        {/* Khung Xem Trước Trực Quan Tiêu Đề (Live Preview) */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <span>👁️</span>
              <span>Xem trước bản in A4:</span>
            </span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              headerConfig.colorMode === 'monochrome'
                ? 'bg-slate-900 text-white'
                : 'bg-blue-100 text-blue-800'
            }`}>
              {headerConfig.colorMode === 'monochrome' ? 'Chế độ Laser Đen Trắng' : 'Chế độ In Màu Rực Rỡ'} • {headerConfig.fontSize || 14}pt
            </span>
          </span>
          <div
            style={{ fontFamily: "'Times New Roman', Times, Georgia, serif" }}
            className={`px-4 pb-4 pt-5.5 bg-white rounded-2xl shadow-xs text-slate-900 font-serif ${
              headerConfig.colorMode === 'monochrome' ? 'border-2 border-slate-900' : 'border-2 border-slate-300'
            }`}
          >
            <div className={`flex items-center justify-between pb-2 border-b-2 ${
              headerConfig.colorMode === 'monochrome' ? 'border-slate-900' : 'border-slate-800'
            }`}>
              <div className="flex items-center gap-3">
                <img
                  src={logoUrl || '/logo-truong-thcs-Tan-Hai.jpg'}
                  alt="Logo Trường"
                  className={`w-12 h-12 object-contain rounded-full border shrink-0 ${
                    headerConfig.colorMode === 'monochrome'
                      ? 'border-slate-800 grayscale contrast-125'
                      : 'border-slate-300'
                  }`}
                />
                <div>
                  <h1 className="text-xs font-black uppercase text-slate-900 tracking-wider leading-tight">
                    {headerConfig.schoolName || 'TRƯỜNG THCS TÂN HẢI'}
                  </h1>
                  <p className={`text-sm font-black uppercase tracking-wide leading-tight mt-0.5 ${
                    headerConfig.colorMode === 'monochrome' ? 'text-black' : 'text-blue-900'
                  }`}>
                    {headerConfig.className || 'LỚP 6A6'}
                  </p>
                </div>
              </div>

              {/* Khối ở giữa: Icon và Phòng học lớp canh giữa kèm Sĩ số */}
              <div className="text-center px-2">
                <div className={`font-black text-xs md:text-sm uppercase tracking-wider flex items-center justify-center gap-1.5 ${
                  headerConfig.colorMode === 'monochrome' ? 'text-black' : 'text-slate-850'
                }`}>
                  <span>🗺️ PHÒNG HỌC {headerConfig.className || 'LỚP 6A6'}</span>
                  {headerConfig.showClassSize !== false && (
                    <span className={`font-bold normal-case text-[11px] md:text-xs ${
                      headerConfig.colorMode === 'monochrome' ? 'text-black font-bold' : 'text-slate-700'
                    }`}>
                      {previewClassSize}
                    </span>
                  )}
                </div>
              </div>

              <div className="text-right">
                <h2 className="text-xs md:text-sm font-black text-slate-900 uppercase tracking-wider">
                  {headerConfig.title || 'SƠ ĐỒ CHỖ NGỒI HỌC SINH'}
                </h2>
                <p className="text-[11px] font-bold text-slate-700 leading-tight mt-0.5">
                  GVCN: {headerConfig.teacherName}
                  {(() => {
                    const rawP = headerConfig.phoneNumber?.trim();
                    if (!rawP) return '';
                    const fmtP = formatPhoneNumber(rawP, headerConfig.phoneFormat || 'dots');
                    return ` • ${fmtP.toLowerCase().startsWith('sđt') || fmtP.toLowerCase().startsWith('đt') ? fmtP : `SĐT: ${fmtP}`}`;
                  })()}
                </p>
                <p className={`text-[10px] leading-tight mt-0.5 ${
                  headerConfig.colorMode === 'monochrome' ? 'text-slate-800 font-bold' : 'text-slate-600 font-bold'
                }`}>
                  {headerConfig.academicYear?.trim().toLowerCase().startsWith('năm học')
                    ? headerConfig.academicYear.trim()
                    : `Năm học: ${headerConfig.academicYear || '2026 - 2027'}`}
                </p>
              </div>
            </div>

            {/* Mẫu thử nghiệm hiển thị tên học sinh (đồng bộ 2 dòng: chữ lót + tên ở hàng 2) */}
            <div className="mt-2.5 pt-2 border-t border-slate-200 grid grid-cols-2 gap-2 text-center">
              <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 flex flex-col items-center justify-center relative">
                <span className="text-[9px] text-slate-400 font-semibold mb-0.5">Mẫu tên tiêu chuẩn (4 từ):</span>
                {(() => {
                  const s1 = splitStudentName('Nguyễn Hoàng Anh Tuấn', headerConfig.nameCase);
                  const isTopRight = headerConfig.roleBadgePosition === 'top_right';
                  return (
                    <div
                      style={{
                        fontFamily: "'Times New Roman', Times, Georgia, serif",
                        fontSize: `${headerConfig.fontSize || 14}px`,
                      }}
                      className="font-bold leading-tight flex flex-col items-center justify-center relative w-full"
                    >
                      {headerConfig.showRoleBadges !== false && isTopRight && (
                        <span className={`absolute top-0 right-0 px-1 py-0.5 rounded text-[8px] leading-none inline-flex items-center gap-0.5 font-bold ${
                          headerConfig.colorMode === 'monochrome'
                            ? 'bg-slate-200 text-black shadow-[0_0_0_1px_rgba(15,23,42,0.9)]'
                            : 'bg-amber-100 text-amber-950 shadow-[0_0_0_1px_rgba(217,119,6,0.7)]'
                        }`}>
                          <span>👑</span>
                          <span>LT</span>
                        </span>
                      )}
                      <span className="block leading-tight">{s1.firstLine}</span>
                      <span className="block leading-tight">{s1.secondLine}</span>
                      {headerConfig.showRoleBadges !== false && !isTopRight && (
                        <span className={`mt-1 px-1.5 py-0.5 rounded text-[8.5px] leading-none inline-flex items-center gap-0.5 font-bold ${
                          headerConfig.colorMode === 'monochrome'
                            ? 'bg-slate-200 text-black shadow-[0_0_0_1px_rgba(15,23,42,0.9)]'
                            : 'bg-amber-100 text-amber-950 shadow-[0_0_0_1px_rgba(217,119,6,0.7)]'
                        }`}>
                          <span>👑</span>
                          <span>LT</span>
                        </span>
                      )}
                    </div>
                  );
                })()}
              </div>
              <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 flex flex-col items-center justify-center">
                <span className="text-[9px] text-slate-400 font-semibold mb-0.5">
                  Mẫu tên dài ({headerConfig.autoFitLongNames !== false ? `tự co ${getStudentPrintFontSize('Công Tằng Tôn Nữ Bích Ngọc', headerConfig.fontSize || 14, true)}pt` : 'giữ nguyên'}):
                </span>
                {(() => {
                  const s2 = splitStudentName('Công Tằng Tôn Nữ Bích Ngọc', headerConfig.nameCase);
                  return (
                    <div
                      style={{
                        fontFamily: "'Times New Roman', Times, Georgia, serif",
                        fontSize: `${getStudentPrintFontSize('Công Tằng Tôn Nữ Bích Ngọc', headerConfig.fontSize || 14, headerConfig.autoFitLongNames !== false)}px`,
                      }}
                      className="font-bold leading-tight flex flex-col items-center justify-center"
                    >
                      <span className="block leading-tight">{s2.firstLine}</span>
                      <span className="block leading-tight">{s2.secondLine}</span>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Xem trước tiêu đề các Dãy bàn học */}
            <div className={`mt-2.5 pt-2 border-t ${
              headerConfig.colorMode === 'monochrome' ? 'border-slate-900' : 'border-slate-200'
            }`}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[9px] text-slate-400 font-semibold">Xem trước tiêu đề 4 Dãy / Tổ trên bản in:</span>
                <span className="text-[9px] text-blue-600 font-bold">
                  {headerConfig.aisleHeaderFormat === 'day_only' ? 'Đang ẩn chữ "TỔ"' : headerConfig.aisleHeaderFormat === 'to_only' ? 'Đang ẩn chữ "DÃY"' : 'Đầy đủ Dãy & Tổ'}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1 text-center">
                {['TỔ 1', 'TỔ 2', 'TỔ 3', 'TỔ 4'].map((col, idx) => (
                  <div
                    key={col}
                    className={`py-1 px-1 rounded text-[10px] font-black border leading-none ${
                      headerConfig.colorMode === 'monochrome'
                        ? 'bg-slate-100 border-slate-900 text-black'
                        : idx === 0
                        ? 'bg-blue-100/90 border-blue-400 text-blue-950'
                        : idx === 1
                        ? 'bg-emerald-100/90 border-emerald-400 text-emerald-950'
                        : idx === 2
                        ? 'bg-amber-100/90 border-amber-400 text-amber-950'
                        : 'bg-rose-100/90 border-rose-400 text-rose-950'
                    }`}
                  >
                    {resolveAisleTitle(col, {
                      aisleIndex: idx,
                      totalAisles: 4,
                      format: headerConfig.aisleHeaderFormat,
                      numberingMode: headerConfig.aisleNumberingMode,
                      doorPosition: doorPos,
                      customAisleNumbers: headerConfig.customAisleNumbers,
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* Xem trước Bục Giảng & Cửa Ra Vào trên bản in (3 tầng xếp dọc: Cửa -> Bàn -> Bảng) */}
            <div className={`mt-2 pt-2 border-t flex flex-col gap-1 text-[10px] ${
              headerConfig.colorMode === 'monochrome' ? 'border-slate-900' : 'border-slate-200'
            }`}>
              {/* Tầng 1: Cửa Ra Vào (phía trên cùng, sát mép hành lang) */}
              {headerConfig.showDoorArrow !== false && (
                <div className={`flex w-full ${doorPos === 'left' ? 'justify-start pl-0.5' : 'justify-end pr-0.5'}`}>
                  <ClassroomDoorArrowSVG
                    isPointingLeft={isPointingLeft}
                    doorAngle={doorAngle}
                    isMonochrome={headerConfig.colorMode === 'monochrome'}
                    className="w-20 h-4.5 shrink-0"
                  />
                </div>
              )}

              {/* Tầng 2: Bàn Giáo Viên (phía trên Bảng, tùy biến vị trí Trái / Giữa / Phải) */}
              <div className={`flex w-full ${
                teacherDeskPos === 'left'
                  ? 'justify-start pl-4'
                  : teacherDeskPos === 'right'
                  ? 'justify-end pr-4'
                  : 'justify-center'
              }`}>
                <span className={`h-5 px-3 rounded-lg font-bold text-[9px] inline-flex items-center justify-center gap-1.5 shrink-0 leading-none ${
                  headerConfig.colorMode === 'monochrome' ? 'bg-white border border-black text-black font-black' : 'bg-amber-50 border border-amber-300 text-amber-900'
                }`}>
                  <span className="relative -top-[1px] leading-none text-[11px]">👩‍🏫</span>
                  <span className="relative -top-[0.5px] leading-none tracking-wide">{elementsConfig?.teacherDeskLabel || 'Bàn Giáo Viên'}</span>
                </span>
              </div>

              {/* Tầng 3: Bảng Lớp Học (ở phía dưới cùng, trung tâm phòng học) */}
              <div className="w-full flex justify-center">
                <span className={`w-full max-w-md py-0.5 px-3 rounded text-white font-black text-[9px] uppercase tracking-wider text-center ${
                  headerConfig.colorMode === 'monochrome' ? 'bg-black' : 'bg-slate-800'
                }`}>
                  🏫 BẢNG LỚP HỌC (TRUNG TÂM PHÒNG HỌC)
                </span>
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between text-[8px] text-slate-400">
              <span>Định dạng xuất: Khổ ngang A4 ({headerConfig.colorMode === 'monochrome' ? 'Laser Đơn Sắc Siêu Nét' : 'Màu Sắc Rực Rỡ'}) • Phông Times New Roman {headerConfig.fontSize || 14}pt {headerConfig.nameCase === 'uppercase' ? '(Viết Hoa)' : ''}</span>
              <span>Ngày lập: {headerConfig.appliedDate}</span>
            </div>
          </div>
        </div>

        {/* Nút hành động */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-200">
          <div className="text-[11px] text-slate-500 font-medium">
            {headerConfig.colorMode === 'monochrome' ? (
              <>💡 Mẹo máy in Canon 2900: Đã cấu hình phông chữ <strong className="text-slate-800">Times New Roman cỡ {headerConfig.fontSize || 14}pt {headerConfig.nameCase === 'uppercase' ? '(Viết Hoa)' : ''}</strong>, tự động xuống dòng hiển thị trọn vẹn 100% họ tên học sinh. Thầy có thể in trực tiếp hoặc lưu file PDF để gửi Zalo.</>
            ) : (
              <>💡 Mẹo in ấn: Phông chữ <strong className="text-slate-800">Times New Roman cỡ {headerConfig.fontSize || 14}pt {headerConfig.nameCase === 'uppercase' ? '(Viết Hoa)' : ''}</strong> chuẩn thể thức hành chính. Thầy có thể in trực tiếp hoặc lưu file PDF để gửi Zalo.</>
            )}
          </div>
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={onClose}
              disabled={isExportingPdf}
            >
              Đóng
            </Button>

            {/* Tùy chọn phụ: Tải tệp PDF trực tiếp về máy không cần qua hộp thoại in */}
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={onExportPdf}
              isLoading={isExportingPdf}
              className="text-xs font-black border-slate-300 text-slate-800 hover:bg-emerald-50 hover:text-emerald-800 hover:border-emerald-300 shadow-2xs flex items-center gap-1.5"
              title="Tải trực tiếp tệp PDF A4 sắc nét về máy (tiện gửi Zalo cho phụ huynh và Ban Giám Hiệu)"
            >
              <span>📥</span>
              <span>Tải tệp PDF A4</span>
            </Button>

            {/* Nút hành động chính: In ngay A4 */}
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={handlePrint}
              disabled={isExportingPdf}
              className="text-xs font-black shadow-md shadow-primary/20 flex items-center gap-1.5"
              title="Mở hộp thoại in của trình duyệt hoặc Lưu dạng PDF"
            >
              <span>🖨️</span>
              <span>IN NGAY (CTRL+P)</span>
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
