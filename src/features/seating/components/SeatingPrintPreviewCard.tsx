import React from 'react';
import type { SeatingPrintCustomHeader } from '../hooks/useSeatingPrintConfig';
import { getStudentPrintFontSize, splitStudentName } from '../utils/seatingPrintNameUtils';
import { formatPhoneNumber } from '../utils/seatingPhoneUtils';
import { resolveAisleTitle } from '../utils/seatingAisleUtils';
import type { ClassroomElementsConfig } from '../../../types/seating';
import { ClassroomDoorArrowSVG } from './ClassroomDoor2D';

interface SeatingPrintPreviewCardProps {
  headerConfig: SeatingPrintCustomHeader;
  logoUrl?: string;
  previewClassSize: string;
  elementsConfig?: ClassroomElementsConfig;
  doorPos: 'left' | 'right';
  doorAngle: number;
  isPointingLeft: boolean;
  teacherDeskPos: 'left' | 'center' | 'right';
}

export const SeatingPrintPreviewCard: React.FC<SeatingPrintPreviewCardProps> = ({
  headerConfig,
  logoUrl,
  previewClassSize,
  elementsConfig,
  doorPos,
  doorAngle,
  isPointingLeft,
  teacherDeskPos,
}) => {
  const isMono = headerConfig.colorMode === 'monochrome';
  const s1 = splitStudentName('Nguyễn Hoàng Anh Tuấn', headerConfig.nameCase);
  const s2 = splitStudentName('Công Tằng Tôn Nữ Bích Ngọc', headerConfig.nameCase);
  const isTopRight = headerConfig.roleBadgePosition === 'top_right';

  const formattedPhoneSuffix = (() => {
    const rawP = headerConfig.phoneNumber?.trim();
    if (!rawP) return '';
    const fmtP = formatPhoneNumber(rawP, headerConfig.phoneFormat || 'dots');
    return ` • ${fmtP.toLowerCase().startsWith('sđt') || fmtP.toLowerCase().startsWith('đt') ? fmtP : `SĐT: ${fmtP}`}`;
  })();

  return (
    <div className="space-y-1.5">
      <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 flex items-center justify-between">
        <span className="flex items-center gap-1">
          <span>👁️</span>
          <span>Xem trước bản in A4:</span>
        </span>
        <span
          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
            isMono ? 'bg-slate-900 text-white' : 'bg-blue-100 text-blue-800'
          }`}
        >
          {isMono ? 'Chế độ Laser Đen Trắng' : 'Chế độ In Màu Rực Rỡ'} •{' '}
          {headerConfig.fontSize || 14}pt
        </span>
      </span>

      <div
        style={{ fontFamily: "'Times New Roman', Times, Georgia, serif" }}
        className={`px-4 pb-4 pt-5.5 bg-white rounded-2xl shadow-xs text-slate-900 font-serif ${
          isMono ? 'border-2 border-slate-900' : 'border-2 border-slate-300'
        }`}
      >
        <div
          className={`flex items-center justify-between pb-2 border-b-2 ${
            isMono ? 'border-slate-900' : 'border-slate-800'
          }`}
        >
          <div className="flex items-center gap-3">
            <img
              src={logoUrl || '/logo-truong-thcs-Tan-Hai.jpg'}
              alt="Logo Trường"
              className={`w-12 h-12 object-contain rounded-full border shrink-0 ${
                isMono ? 'border-slate-800 grayscale contrast-125' : 'border-slate-300'
              }`}
            />
            <div>
              <h1 className="text-xs font-black uppercase text-slate-900 tracking-wider leading-tight">
                {headerConfig.schoolName || 'TRƯỜNG THCS TÂN HẢI'}
              </h1>
              <p
                className={`text-sm font-black uppercase tracking-wide leading-tight mt-0.5 ${
                  isMono ? 'text-black' : 'text-blue-900'
                }`}
              >
                {headerConfig.className || 'LỚP 6A6'}
              </p>
            </div>
          </div>

          <div className="text-center px-2">
            <div
              className={`font-black text-xs md:text-sm uppercase tracking-wider flex items-center justify-center gap-1.5 ${
                isMono ? 'text-black' : 'text-slate-850'
              }`}
            >
              <span>🗺️ PHÒNG HỌC {headerConfig.className || 'LỚP 6A6'}</span>
              {headerConfig.showClassSize !== false && (
                <span
                  className={`font-bold normal-case text-[11px] md:text-xs ${
                    isMono ? 'text-black font-bold' : 'text-slate-700'
                  }`}
                >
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
              {formattedPhoneSuffix}
            </p>
            <p
              className={`text-[10px] leading-tight mt-0.5 ${
                isMono ? 'text-slate-800 font-bold' : 'text-slate-600 font-bold'
              }`}
            >
              {headerConfig.academicYear?.trim().toLowerCase().startsWith('năm học')
                ? headerConfig.academicYear.trim()
                : `Năm học: ${headerConfig.academicYear || '2026 - 2027'}`}
            </p>
          </div>
        </div>

        {/* Mẫu thử nghiệm hiển thị tên học sinh */}
        <div className="mt-2.5 pt-2 border-t border-slate-200 grid grid-cols-2 gap-2 text-center">
          <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 flex flex-col items-center justify-center relative">
            <span className="text-[9px] text-slate-400 font-semibold mb-0.5">
              Mẫu tên tiêu chuẩn (4 từ):
            </span>
            <div
              style={{
                fontFamily: "'Times New Roman', Times, Georgia, serif",
                fontSize: `${headerConfig.fontSize || 14}px`,
              }}
              className="font-bold leading-tight flex flex-col items-center justify-center relative w-full"
            >
              {headerConfig.showRoleBadges !== false && isTopRight && (
                <span
                  className={`absolute top-0 right-0 px-1 py-0.5 rounded text-[8px] leading-none inline-flex items-center gap-0.5 font-bold ${
                    isMono
                      ? 'bg-slate-200 text-black shadow-[0_0_0_1px_rgba(15,23,42,0.9)]'
                      : 'bg-amber-100 text-amber-950 shadow-[0_0_0_1px_rgba(217,119,6,0.7)]'
                  }`}
                >
                  <span>👑</span>
                  <span>LT</span>
                </span>
              )}
              <span className="block leading-tight">{s1.firstLine}</span>
              <span className="block leading-tight">{s1.secondLine}</span>
              {headerConfig.showRoleBadges !== false && !isTopRight && (
                <span
                  className={`mt-1 px-1.5 py-0.5 rounded text-[8.5px] leading-none inline-flex items-center gap-0.5 font-bold ${
                    isMono
                      ? 'bg-slate-200 text-black shadow-[0_0_0_1px_rgba(15,23,42,0.9)]'
                      : 'bg-amber-100 text-amber-950 shadow-[0_0_0_1px_rgba(217,119,6,0.7)]'
                  }`}
                >
                  <span>👑</span>
                  <span>LT</span>
                </span>
              )}
            </div>
          </div>

          <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 flex flex-col items-center justify-center">
            <span className="text-[9px] text-slate-400 font-semibold mb-0.5">
              Mẫu tên dài (
              {headerConfig.autoFitLongNames !== false
                ? `tự co ${getStudentPrintFontSize('Công Tằng Tôn Nữ Bích Ngọc', headerConfig.fontSize || 14, true)}pt`
                : 'giữ nguyên'}
              ):
            </span>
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
          </div>
        </div>

        {/* Xem trước tiêu đề các Dãy bàn học */}
        <div className={`mt-2.5 pt-2 border-t ${isMono ? 'border-slate-900' : 'border-slate-200'}`}>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[9px] text-slate-400 font-semibold">
              Xem trước tiêu đề 4 Dãy / Tổ trên bản in:
            </span>
            <span className="text-[9px] text-blue-600 font-bold">
              {headerConfig.aisleHeaderFormat === 'day_only'
                ? 'Đang ẩn chữ "TỔ"'
                : headerConfig.aisleHeaderFormat === 'to_only'
                ? 'Đang ẩn chữ "DÃY"'
                : 'Đầy đủ Dãy & Tổ'}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1 text-center">
            {['TỔ 1', 'TỔ 2', 'TỔ 3', 'TỔ 4'].map((col, idx) => (
              <div
                key={col}
                className={`py-1 px-1 rounded text-[10px] font-black border leading-none ${
                  isMono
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

        {/* Xem trước Bục Giảng & Cửa Ra Vào */}
        <div
          className={`mt-2 pt-2 border-t flex flex-col gap-1 text-[10px] ${
            isMono ? 'border-slate-900' : 'border-slate-200'
          }`}
        >
          {headerConfig.showDoorArrow !== false && (
            <div
              className={`flex w-full ${doorPos === 'left' ? 'justify-start pl-0.5' : 'justify-end pr-0.5'}`}
            >
              <ClassroomDoorArrowSVG
                isPointingLeft={isPointingLeft}
                doorAngle={doorAngle}
                isMonochrome={isMono}
                className="w-20 h-4.5 shrink-0"
              />
            </div>
          )}

          <div
            className={`flex w-full ${
              teacherDeskPos === 'left'
                ? 'justify-start pl-4'
                : teacherDeskPos === 'right'
                ? 'justify-end pr-4'
                : 'justify-center'
            }`}
          >
            <span
              className={`h-5 px-3 rounded-lg font-bold text-[9px] inline-flex items-center justify-center gap-1.5 shrink-0 leading-none ${
                isMono
                  ? 'bg-white border border-black text-black font-black'
                  : 'bg-amber-50 border border-amber-300 text-amber-900'
              }`}
            >
              <span className="relative -top-[1px] leading-none text-[11px]">👩‍🏫</span>
              <span className="relative -top-[0.5px] leading-none tracking-wide">
                {elementsConfig?.teacherDeskLabel || 'Bàn Giáo Viên'}
              </span>
            </span>
          </div>

          <div className="w-full flex justify-center">
            <span
              className={`w-full max-w-md py-0.5 px-3 rounded text-white font-black text-[9px] uppercase tracking-wider text-center ${
                isMono ? 'bg-black' : 'bg-slate-800'
              }`}
            >
              🏫 BẢNG LỚP HỌC (TRUNG TÂM PHÒNG HỌC)
            </span>
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between text-[8px] text-slate-400">
          <span>
            Định dạng xuất: Khổ ngang A4 (
            {isMono ? 'Laser Đơn Sắc Siêu Nét' : 'Màu Sắc Rực Rỡ'}) • Phông Times New Roman{' '}
            {headerConfig.fontSize || 14}pt{' '}
            {headerConfig.nameCase === 'uppercase' ? '(Viết Hoa)' : ''}
          </span>
          <span>Ngày lập: {headerConfig.appliedDate}</span>
        </div>
      </div>
    </div>
  );
};
