import React, { useMemo } from 'react';
import type { SeatAssignmentWithStudent, ClassroomElementsConfig } from '../../../types/seating';
import type { Student } from '../../../types/student';
import { getDeskSupplies } from '../utils/seatingSuppliesUtils';
import { ClassroomDoorArrowSVG } from './ClassroomDoor2D';
import { PrintSupplyIcon, PrintSeatCell } from './SeatingPrintVisualHelpers';
import { getAisleTheme } from '../utils/seatingPrintThemeUtils';
import { formatPhoneNumber, type PhoneDisplayFormat } from '../utils/seatingPhoneUtils';
import {
  resolveAisleTitle,
  type AisleHeaderFormat,
  type AisleNumberingMode,
} from '../utils/seatingAisleUtils';

export interface AisleInfo {
  name: string;
  pairIndex: number;
  cols: number[];
  subTitle: string;
}

export interface SeatingPrintCustomHeader {
  schoolName?: string;
  className?: string;
  title?: string;
  teacherName?: string;
  phoneNumber?: string;
  phoneFormat?: PhoneDisplayFormat;
  academicYear?: string;
  appliedDate?: string;
  modeNote?: string;
  colorMode?: 'color' | 'monochrome';
  fontSize?: 12 | 13 | 14;
  nameCase?: 'default' | 'uppercase';
  autoFitLongNames?: boolean;
  showClassSize?: boolean;
  classSizeText?: string;
  showDoorArrow?: boolean;
  teacherDeskPosition?: 'left' | 'center' | 'right';
  doorPosition?: 'left' | 'right';
  doorAngle?: number;
  showRoleBadges?: boolean;
  roleBadgePosition?: 'below_name' | 'top_right';
  showOfficerRoster?: boolean;
  reverseDeskNumbering?: boolean;
  aisleHeaderFormat?: AisleHeaderFormat;
  aisleNumberingMode?: AisleNumberingMode;
  customAisleNumbers?: Record<number, number | string>;
}

interface SeatingPrintLayoutProps {
  schoolName: string;
  className: string;
  logoUrl?: string;
  isRotationEnabled: boolean;
  activeWeekMode: 'odd' | 'even';
  schoolWeekInfo: { weekNumber: number; mode: 'odd' | 'even' };
  totalRows: number;
  aisles: AisleInfo[];
  assignmentGrid: Map<string, SeatAssignmentWithStudent>;
  elementsConfig?: ClassroomElementsConfig;
  customHeader?: SeatingPrintCustomHeader;
  totalStudentsCount?: number;
  femaleStudentsCount?: number;
}

export const SeatingPrintLayout: React.FC<SeatingPrintLayoutProps> = ({
  schoolName,
  className,
  logoUrl,
  isRotationEnabled: _isRotationEnabled,
  activeWeekMode: _activeWeekMode,
  schoolWeekInfo: _schoolWeekInfo,
  totalRows,
  aisles,
  assignmentGrid,
  elementsConfig,
  customHeader,
  totalStudentsCount,
  femaleStudentsCount,
}) => {
  const cleanClassName = (className || '6A6').replace(/^lớp\s+/i, '').trim();
  const teacherDeskPos = customHeader?.teacherDeskPosition || 'center';
  const doorPos = customHeader?.doorPosition || elementsConfig?.doorPosition || 'right';
  const doorAngle = customHeader?.doorAngle ?? elementsConfig?.doorAngle ?? 180;
  const isPointingLeft = doorAngle >= 135 && doorAngle < 315;
  const showDoorArrow = customHeader?.showDoorArrow !== false;
  const showRoleBadges = customHeader?.showRoleBadges !== false;
  const roleBadgePosition = customHeader?.roleBadgePosition || 'below_name';
  const reverseDeskNumbering = customHeader?.reverseDeskNumbering !== false;
  const isMonochrome = customHeader?.colorMode === 'monochrome';

  const displaySchool = customHeader?.schoolName?.trim() || schoolName || 'TRƯỜNG THCS TÂN HẢI';
  const rawClass = customHeader?.className?.trim() || cleanClassName;
  const displayClass = rawClass.toUpperCase().startsWith('LỚP') ? rawClass.toUpperCase() : `LỚP ${rawClass.toUpperCase()}`;
  const displayTitle = customHeader?.title?.trim() || 'SƠ ĐỒ CHỖ NGỒI HỌC SINH';
  const displayTeacher = customHeader?.teacherName?.trim() || 'Thầy Phan Văn Bộ';
  const rawPhone = customHeader?.phoneNumber?.trim();
  const phoneFormat = customHeader?.phoneFormat || 'dots';
  const formattedPhone = rawPhone ? formatPhoneNumber(rawPhone, phoneFormat) : '';
  const displayPhone = formattedPhone
    ? (formattedPhone.toLowerCase().startsWith('sđt') || formattedPhone.toLowerCase().startsWith('đt')
        ? formattedPhone
        : `SĐT: ${formattedPhone}`)
    : '';
  const rawAcademicYear = customHeader?.academicYear?.trim() || '2026 - 2027';
  const displayAcademicYear = rawAcademicYear.toLowerCase().startsWith('năm học')
    ? rawAcademicYear
    : `Năm học: ${rawAcademicYear}`;
  const displayAppliedDate = customHeader?.appliedDate?.trim() || new Date().toLocaleDateString('vi-VN');
  const baseFontSize = customHeader?.fontSize || 14;
  const nameCase = customHeader?.nameCase || 'default';
  const autoFitLongNames = customHeader?.autoFitLongNames !== false;

  const seatedStudents = useMemo(() => {
    const unique = new Map<string, Student>();
    assignmentGrid.forEach((assignment) => {
      if (assignment.student) {
        unique.set(assignment.student.id, assignment.student);
      }
    });
    return Array.from(unique.values());
  }, [assignmentGrid]);

  const totalCount = (totalStudentsCount !== undefined && totalStudentsCount > 0)
    ? totalStudentsCount
    : seatedStudents.length;
  const femaleCount = (totalStudentsCount !== undefined && totalStudentsCount > 0 && femaleStudentsCount !== undefined)
    ? femaleStudentsCount
    : seatedStudents.filter((s) => s.gender === 'Nữ').length;

  const showClassSize = customHeader?.showClassSize !== false;
  const rawClassSize = customHeader?.classSizeText?.trim();
  const defaultClassSize = `(Sĩ số: ${totalCount}/Nữ: ${femaleCount})`;
  const displayClassSize = rawClassSize
    ? (rawClassSize.startsWith('(') ? rawClassSize : `(${rawClassSize})`)
    : defaultClassSize;

  return (
    <div
      id="seating-print-layout"
      style={{ fontFamily: "'Times New Roman', Times, Georgia, serif" }}
      className={`hidden print:flex flex-col justify-between w-full max-w-none m-0 ${
        isMonochrome ? 'bg-white text-black' : 'bg-white text-slate-900'
      } print-sheet font-serif select-none h-[198mm] max-h-[198mm] box-border overflow-hidden`}
    >
      {/* 1. Header bản in: Thông tin Trường, Lớp, Sơ đồ phòng học, Năm học, Giáo viên */}
      <div className={`flex items-center justify-between pb-1.5 border-b-2 mb-1.5 shrink-0 ${
        isMonochrome ? 'border-slate-900' : 'border-slate-800'
      }`}>
        {/* Khối bên trái: Logo & Trường học */}
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={logoUrl || '/logo-truong-thcs-Tan-Hai.jpg'}
            alt="Logo Trường"
            className={`w-12 h-12 object-contain rounded-full border shrink-0 ${
              isMonochrome ? 'border-slate-800 grayscale contrast-125' : 'border-slate-300'
            }`}
          />
          <div>
            <h1 className="text-xs font-black uppercase text-slate-900 tracking-wider leading-tight">
              {displaySchool}
            </h1>
            <p className={`text-sm font-black uppercase tracking-wide leading-tight ${
              isMonochrome ? 'text-black' : 'text-blue-900'
            }`}>
              {displayClass}
            </p>
          </div>
        </div>

        {/* Khối ở giữa: Icon và Phòng học lớp kèm Sĩ số (Canh giữa trang trọng, loại bỏ ô ngang cũ) */}
        <div className="text-center px-2">
          <div className={`font-black text-sm md:text-base uppercase tracking-wider flex items-center justify-center gap-1.5 ${
            isMonochrome ? 'text-black font-black' : 'text-slate-850'
          }`}>
            <span>🗺️ PHÒNG HỌC {displayClass}</span>
            {showClassSize && (
              <span className={`font-bold normal-case text-xs md:text-sm ${
                isMonochrome ? 'text-black font-bold' : 'text-slate-700'
              }`}>
                {displayClassSize}
              </span>
            )}
          </div>
        </div>

        {/* Khối bên phải: Tiêu đề sơ đồ, GVCN, SĐT, Năm học */}
        <div className="text-right">
          <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider">
            {displayTitle}
          </h2>
          <p className="text-[11px] font-bold text-slate-700 leading-tight mt-0.5">
            GVCN: {displayTeacher}{displayPhone ? ` • ${displayPhone}` : ''}
          </p>
          <p className={`text-[10px] leading-tight mt-0.5 ${
            isMonochrome ? 'text-slate-800 font-bold' : 'text-slate-600 font-bold'
          }`}>
            {displayAcademicYear}
          </p>
        </div>
      </div>

      {/* 3. Lưới các Dãy Bàn Học (Chiếm trọn không gian chiều dọc) */}
      <div
        className="grid gap-1.5 w-full flex-1 min-h-0"
        style={{
          gridTemplateColumns: `repeat(${aisles.length}, minmax(0, 1fr))`,
        }}
      >
        {aisles.map((aisle, aisleIdx) => {
          const theme = getAisleTheme(aisle.name, aisle.subTitle, isMonochrome);

          return (
            <div
              key={aisle.name}
              className={`border ${theme.border} rounded-lg p-1 ${theme.bg} flex flex-col h-full min-h-0`}
            >
              {/* Tiêu đề Dãy với đồ họa vector SVG sắc nét tuyệt đối, chống lệch baseline chữ khi in ấn/xuất PDF */}
              <div className="shrink-0 mb-0.5 leading-none w-full">
                <svg width="100%" height="21" className="rounded block" style={{ overflow: 'visible' }}>
                  <rect width="100%" height="21" rx="4" fill={theme.svgFill} stroke={theme.svgStroke} strokeWidth="1.5" />
                  <text
                    x="50%"
                    y="14.5"
                    textAnchor="middle"
                    fontFamily="'Times New Roman', Times, Georgia, serif"
                    fontSize="11"
                    fontWeight="900"
                    fill={theme.svgTextColor}
                  >
                    <tspan>
                      {resolveAisleTitle(aisle.name, {
                        aisleIndex: aisleIdx,
                        totalAisles: aisles.length,
                        format: customHeader?.aisleHeaderFormat,
                        numberingMode: customHeader?.aisleNumberingMode,
                        doorPosition: customHeader?.doorPosition || elementsConfig?.doorPosition || 'right',
                        customAisleNumbers: customHeader?.customAisleNumbers,
                      })}
                    </tspan>
                  </text>
                </svg>
              </div>

              {/* Các hàng bàn học (Từ Bàn 1 đến Bàn totalRows - giãn đều 100% chiều cao) */}
              <div className="flex-1 flex flex-col justify-between gap-1 min-h-0">
                {Array.from({ length: totalRows }).map((_, rIdx) => {
                  const displayDeskNumber = reverseDeskNumbering ? totalRows - rIdx : rIdx + 1;
                  const leftAssign = assignmentGrid.get(`${rIdx}_${aisle.cols[0]}`);
                  const rightAssign = assignmentGrid.get(`${rIdx}_${aisle.cols[1]}`);
                  const supplies = getDeskSupplies(rIdx, aisle.cols[0]);

                  const leftStudent = leftAssign?.student;
                  const rightStudent = rightAssign?.student;

                  return (
                    <div
                      key={rIdx}
                      className={`rounded-lg bg-white flex-1 min-h-0 flex flex-col overflow-hidden shadow-none ${
                        isMonochrome ? 'border-2 border-slate-900' : 'border-2 border-slate-400'
                      }`}
                    >
                      {/* Thanh nhãn: Số bàn & Cụm đồ dùng học tập */}
                      <div
                        className={`flex items-center justify-between px-1.5 py-0.5 shrink-0 leading-none border-b select-none ${
                          isMonochrome
                            ? 'bg-slate-100 border-slate-900 text-black'
                            : 'bg-slate-100/90 border-slate-300 text-slate-800'
                        }`}
                      >
                        <span
                          className={`font-black text-[10px] tracking-wider uppercase ${
                            isMonochrome ? 'text-black' : 'text-slate-900'
                          }`}
                          style={{ fontFamily: 'Arial, sans-serif' }}
                        >
                          BÀN {displayDeskNumber}
                        </span>

                        <div
                          className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full border shadow-2xs ${
                            isMonochrome
                              ? 'bg-white border-slate-900 text-black'
                              : 'bg-white border-slate-200 text-slate-800'
                          }`}
                          title={`Đồ dùng học tập Bàn ${displayDeskNumber}: ${supplies.label}`}
                        >
                          {supplies.items.map((item, idx) => (
                            <span key={idx} className="flex items-center justify-center">
                              <PrintSupplyIcon item={item} isMonochrome={isMonochrome} />
                            </span>
                          ))}
                        </div>

                        <span
                          className={`text-[8.5px] font-black uppercase ${
                            isMonochrome ? 'text-slate-800' : 'text-slate-500'
                          }`}
                          style={{ fontFamily: 'Arial, sans-serif' }}
                        >
                          H{displayDeskNumber}
                        </span>
                      </div>

                      {/* 2 Chỗ ngồi của bàn */}
                      <div className="grid grid-cols-2 gap-0.5 p-0.5 flex-1 min-h-0">
                        <PrintSeatCell
                          student={leftStudent}
                          isMonochrome={isMonochrome}
                          showRoleBadges={showRoleBadges}
                          roleBadgePosition={roleBadgePosition}
                          baseFontSize={baseFontSize}
                          nameCase={nameCase}
                          autoFitLongNames={autoFitLongNames}
                        />
                        <PrintSeatCell
                          student={rightStudent}
                          isMonochrome={isMonochrome}
                          showRoleBadges={showRoleBadges}
                          roleBadgePosition={roleBadgePosition}
                          baseFontSize={baseFontSize}
                          nameCase={nameCase}
                          autoFitLongNames={autoFitLongNames}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* 4. Phía trước phòng học: Cửa Ra Vào (trên cùng), Bàn Giáo Viên (ở giữa) & Bảng Lớp Học (dưới cùng) */}
      <div className={`mt-0.5 pt-0.5 border-t-2 flex flex-col gap-0.5 text-xs shrink-0 ${
        isMonochrome ? 'border-slate-900' : 'border-slate-800'
      }`}>
        {/* Hàng 1: Cửa Ra Vào (nằm phía trên so với bàn giáo viên, hơi chệch về phía mép ngoài hành lang) */}
        {showDoorArrow && (
          <div className={`flex w-full ${doorPos === 'left' ? 'justify-start pl-0.5' : 'justify-end pr-0.5'}`}>
            <ClassroomDoorArrowSVG
              isPointingLeft={isPointingLeft}
              doorAngle={doorAngle}
              isMonochrome={isMonochrome}
              className="w-22 sm:w-26 h-5 shrink-0"
            />
          </div>
        )}

        {/* Hàng 2: Bàn Giáo Viên (nằm phía trên so với Bảng, tùy biến vị trí Trái / Giữa / Phải) */}
        <div className={`flex w-full ${
          teacherDeskPos === 'left'
            ? 'justify-start pl-4 sm:pl-6'
            : teacherDeskPos === 'right'
            ? 'justify-end pr-4 sm:pr-6'
            : 'justify-center'
        }`}>
          <div className={`h-5 px-3 rounded-lg font-bold text-[9.5px] inline-flex items-center justify-center gap-1.5 shrink-0 leading-none ${
            isMonochrome ? 'bg-white border-2 border-slate-900 text-black font-black' : 'bg-amber-50 border border-amber-400 text-amber-900'
          }`}>
            <span className="relative -top-[1px] leading-none text-[11px]">👩‍🏫</span>
            <span className="relative -top-[0.5px] leading-none tracking-wide">{elementsConfig?.teacherDeskLabel || 'Bàn Giáo Viên'}</span>
          </div>
        </div>

        {/* Hàng 3: Bảng Lớp Học (ở phía dưới cùng, trung tâm phòng học) */}
        <div className="w-full flex justify-center">
          <div className={`w-full max-w-3xl py-1 px-4 rounded-lg text-white font-black text-[10px] uppercase text-center tracking-widest shadow-xs ${
            isMonochrome ? 'bg-black border-2 border-black' : 'bg-slate-800'
          }`}>
            🏫 BẢNG LỚP HỌC
          </div>
        </div>
      </div>

      {/* 5. Chân trang bản in */}
      <div className={`mt-1 pt-1 flex items-center justify-between text-[8.5px] shrink-0 ${
        isMonochrome ? 'border-t-2 border-slate-900 text-slate-800 font-bold' : 'border-t border-slate-200 text-slate-400 font-semibold'
      }`}>
        <span>Web-GVCN • Hệ thống Quản trị Lớp học Thông minh</span>
        <span>Ngày lập: {displayAppliedDate}</span>
      </div>
    </div>
  );
};
