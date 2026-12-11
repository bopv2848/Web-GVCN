import React, { useMemo } from 'react';
import type { SeatAssignmentWithStudent } from '../../../types/seating';
import type { ClassroomElementsConfig } from '../../../types/seating';
import type { Student } from '../../../types/student';
import { getDeskSupplies } from '../utils/seatingSuppliesUtils';
import { getPrintRoleBadge, getGroupColorDot } from '../utils/seatingRoleUtils';
import { ClassroomDoorArrowSVG } from './ClassroomDoor2D';

export interface AisleInfo {
  name: string;
  pairIndex: number;
  cols: number[];
  subTitle: string;
}

const getAisleTheme = (aisleName: string, subTitle: string, isMonochrome?: boolean) => {
  if (isMonochrome) {
    return {
      border: 'border-2 border-slate-900',
      bg: 'bg-white',
      headerBg: 'bg-slate-100 text-slate-950 border-2 border-slate-900 font-black',
      accentText: 'text-slate-900 font-black',
      svgFill: '#f1f5f9',
      svgStroke: '#0f172a',
      svgTextColor: '#020617',
      svgSubTextColor: '#0f172a',
    };
  }

  const text = `${aisleName} ${subTitle}`.toLowerCase();
  if (text.includes('1') || text.includes('hành lang')) {
    return {
      border: 'border-2 border-blue-400',
      bg: 'bg-blue-50/20',
      headerBg: 'bg-blue-100/90 text-blue-950 border-blue-400',
      accentText: 'text-blue-700',
      svgFill: '#dbeafe',
      svgStroke: '#60a5fa',
      svgTextColor: '#172554',
      svgSubTextColor: '#1d4ed8',
    };
  }
  if (text.includes('2') || text.includes('giữa phải')) {
    return {
      border: 'border-2 border-emerald-400',
      bg: 'bg-emerald-50/20',
      headerBg: 'bg-emerald-100/90 text-emerald-950 border-emerald-400',
      accentText: 'text-emerald-700',
      svgFill: '#d1fae5',
      svgStroke: '#34d399',
      svgTextColor: '#064e3b',
      svgSubTextColor: '#047857',
    };
  }
  if (text.includes('3') || text.includes('giữa trái')) {
    return {
      border: 'border-2 border-amber-400',
      bg: 'bg-amber-50/20',
      headerBg: 'bg-amber-100/90 text-amber-950 border-amber-400',
      accentText: 'text-amber-800',
      svgFill: '#fef3c7',
      svgStroke: '#fbbf24',
      svgTextColor: '#451a03',
      svgSubTextColor: '#92400e',
    };
  }
  if (text.includes('4') || text.includes('cửa sổ')) {
    return {
      border: 'border-2 border-rose-400',
      bg: 'bg-rose-50/20',
      headerBg: 'bg-rose-100/90 text-rose-950 border-rose-400',
      accentText: 'text-rose-700',
      svgFill: '#ffe4e6',
      svgStroke: '#fb7185',
      svgTextColor: '#4c0519',
      svgSubTextColor: '#be123c',
    };
  }
  return {
    border: 'border-2 border-slate-400',
    bg: 'bg-slate-50/40',
    headerBg: 'bg-slate-200/80 text-slate-900 border-slate-400',
    accentText: 'text-slate-600',
    svgFill: '#e2e8f0',
    svgStroke: '#94a3b8',
    svgTextColor: '#0f172a',
    svgSubTextColor: '#475569',
  };
};

/**
 * Hiển thị biểu tượng đồ dùng học tập dạng vector SVG sắc nét tuyệt đối,
 * chống vỡ hình, mờ nhòe hay bị cắt xén khi chuyển đổi sang PDF và in ấn.
 */
const renderPrintSupplyIcon = (item: string, isMonochrome?: boolean) => {
  const strokeColor = isMonochrome ? '#000000' : undefined;

  switch (item) {
    case '📚':
    case '📖':
      return (
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke={strokeColor || '#2563eb'}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z" />
          <path d="M6 6h10" />
        </svg>
      );
    case '✏️':
    case '🖊️':
      return (
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke={strokeColor || '#d97706'}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
          <path d="m15 5 4 4" />
        </svg>
      );
    case '📐':
    case '📏':
      return (
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke={strokeColor || '#059669'}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
        </svg>
      );
    case '🥛':
    case '🥤':
      return (
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke={strokeColor || '#0284c7'}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
          <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
        </svg>
      );
    case '🧴':
      return (
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke={strokeColor || '#0d9488'}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect width="18" height="10" x="3" y="7" rx="2" />
          <path d="M7 7V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2" />
        </svg>
      );
    case '📝':
    case '🧮':
      return (
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke={strokeColor || '#4f46e5'}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect width="16" height="20" x="4" y="2" rx="2" />
          <line x1="8" x2="16" y1="6" y2="6" />
          <line x1="8" x2="16" y1="10" y2="10" />
          <line x1="8" x2="12" y1="14" y2="14" />
        </svg>
      );
    default:
      return <span className="text-[11px] leading-none">{item}</span>;
  }
};

import {
  getStudentPrintFontSize,
  splitStudentName,
} from '../utils/seatingPrintNameUtils';
import { formatPhoneNumber, type PhoneDisplayFormat } from '../utils/seatingPhoneUtils';
import {
  resolveAisleTitle,
  type AisleHeaderFormat,
  type AisleNumberingMode,
} from '../utils/seatingAisleUtils';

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

                  const leftBadge = (leftStudent && showRoleBadges) ? getPrintRoleBadge(leftStudent.classRole, isMonochrome) : null;
                  const rightBadge = (rightStudent && showRoleBadges) ? getPrintRoleBadge(rightStudent.classRole, isMonochrome) : null;

                  const leftFontSize = leftStudent ? getStudentPrintFontSize(leftStudent.fullName, baseFontSize, autoFitLongNames) : baseFontSize;
                  const leftSplit = leftStudent ? splitStudentName(leftStudent.fullName, nameCase) : null;

                  const rightFontSize = rightStudent ? getStudentPrintFontSize(rightStudent.fullName, baseFontSize, autoFitLongNames) : baseFontSize;
                  const rightSplit = rightStudent ? splitStudentName(rightStudent.fullName, nameCase) : null;

                  const leftGroupDot = leftStudent ? getGroupColorDot(leftStudent.groupName) : null;
                  const rightGroupDot = rightStudent ? getGroupColorDot(rightStudent.groupName) : null;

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
                        {/* Nhãn Số Bàn: Đậm, to rõ, dễ đọc */}
                        <span
                          className={`font-black text-[10px] tracking-wider uppercase ${
                            isMonochrome ? 'text-black' : 'text-slate-900'
                          }`}
                          style={{ fontFamily: "Arial, sans-serif" }}
                        >
                          BÀN {displayDeskNumber}
                        </span>

                        {/* Cụm đồ dùng học tập sinh động và sắc nét */}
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
                              {renderPrintSupplyIcon(item, isMonochrome)}
                            </span>
                          ))}
                        </div>

                        {/* Ký hiệu Hàng */}
                        <span
                          className={`text-[8.5px] font-black uppercase ${
                            isMonochrome ? 'text-slate-800' : 'text-slate-500'
                          }`}
                          style={{ fontFamily: "Arial, sans-serif" }}
                        >
                          H{displayDeskNumber}
                        </span>
                      </div>

                      {/* 2 Chỗ ngồi của bàn */}
                      <div className="grid grid-cols-2 gap-0.5 p-0.5 flex-1 min-h-0">
                        {/* Chỗ bên trái */}
                        <div
                          className={`border rounded px-1 py-0.5 text-center flex flex-col items-center justify-center overflow-hidden h-full relative ${
                            leftStudent
                              ? isMonochrome
                                ? 'bg-white border-2 border-slate-900 text-black'
                                : leftStudent.gender === 'Nam'
                                ? 'bg-sky-50/50 border-sky-200'
                                : 'bg-rose-50/50 border-rose-200'
                              : isMonochrome
                              ? 'bg-white border border-dashed border-slate-400 text-slate-400'
                              : 'bg-slate-50/50 border-slate-200'
                          }`}
                        >
                          {leftStudent ? (
                            <div className="w-full h-full flex flex-col items-center justify-center min-h-0 relative">
                              {/* Huy hiệu chức vụ ở góc trên bên phải nếu chọn vị trí top_right */}
                              {leftBadge && roleBadgePosition === 'top_right' && (
                                <div data-role-badge="true" className="absolute top-0.5 right-0.5 z-10 leading-none select-none">
                                  <span
                                    className={`px-1.5 py-[1px] rounded text-[8px] leading-[10px] font-black inline-block shadow-2xs ${leftBadge.className}`}
                                    style={{ fontFamily: "Arial, sans-serif" }}
                                  >
                                    {leftBadge.icon && <span className="mr-0.5 leading-none">{leftBadge.icon}</span>}
                                    <span className="inline-block leading-none">{leftBadge.label}</span>
                                  </span>
                                </div>
                              )}

                              <div
                                data-student-name-box="true"
                                className={`font-bold text-center w-full flex flex-col items-center justify-center ${
                                  isMonochrome ? 'text-black' : 'text-slate-900'
                                }`}
                                style={{
                                  fontFamily: "'Times New Roman', Times, Georgia, serif",
                                  fontSize: `${leftFontSize}px`,
                                }}
                              >
                                {leftSplit?.hasSplit ? (
                                  <>
                                    <div className="flex items-center justify-center gap-1 leading-none mb-0.5 max-w-full">
                                      {leftGroupDot && !isMonochrome && (
                                        <span
                                          className={`w-1.5 h-1.5 rounded-full ${leftGroupDot.bgClass} shrink-0 inline-block`}
                                          title={leftStudent.groupName}
                                        />
                                      )}
                                      <span className="font-bold whitespace-nowrap leading-[1.15] text-slate-800">
                                        {leftSplit.firstLine}
                                      </span>
                                    </div>
                                    <span className="block font-black leading-[1.15] whitespace-nowrap max-w-full text-slate-950">
                                      {leftSplit.secondLine}
                                    </span>
                                  </>
                                ) : (
                                  <div className="flex items-center justify-center gap-1 leading-none max-w-full">
                                    {leftGroupDot && !isMonochrome && (
                                      <span
                                        className={`w-1.5 h-1.5 rounded-full ${leftGroupDot.bgClass} shrink-0 inline-block`}
                                        title={leftStudent.groupName}
                                      />
                                    )}
                                    <span className="font-black leading-tight whitespace-nowrap py-0.5 text-slate-950">
                                      {leftSplit?.fullFormatted || ''}
                                    </span>
                                  </div>
                                )}
                              </div>

                              {/* Huy hiệu chức vụ ở dưới tên học sinh, nằm chính giữa, không bao giờ che tên (Khuyến nghị mặc định) */}
                              {leftBadge && roleBadgePosition !== 'top_right' && (
                                <div data-role-badge="true" className="mt-0.5 leading-none select-none flex items-center justify-center">
                                  <span
                                    className={`px-1.5 py-[1px] rounded text-[8px] leading-[10px] font-black inline-block shadow-2xs ${leftBadge.className}`}
                                    style={{ fontFamily: "Arial, sans-serif" }}
                                  >
                                    {leftBadge.icon && <span className="mr-0.5 leading-none">{leftBadge.icon}</span>}
                                    <span className="inline-block leading-none">{leftBadge.label}</span>
                                  </span>
                                </div>
                              )}
                            </div>
                          ) : (
                            <span
                              className="text-slate-400 italic text-[11px]"
                              style={{ fontFamily: "'Times New Roman', Times, Georgia, serif" }}
                            >
                              (Chỗ trống)
                            </span>
                          )}
                        </div>

                        {/* Chỗ bên phải */}
                        <div
                          className={`border rounded px-1 py-0.5 text-center flex flex-col items-center justify-center overflow-hidden h-full relative ${
                            rightStudent
                              ? isMonochrome
                                ? 'bg-white border-2 border-slate-900 text-black'
                                : rightStudent.gender === 'Nam'
                                ? 'bg-sky-50/50 border-sky-200'
                                : 'bg-rose-50/50 border-rose-200'
                              : isMonochrome
                              ? 'bg-white border border-dashed border-slate-400 text-slate-400'
                              : 'bg-slate-50/50 border-slate-200'
                          }`}
                        >
                          {rightStudent ? (
                            <div className="w-full h-full flex flex-col items-center justify-center min-h-0 relative">
                              {/* Huy hiệu chức vụ ở góc trên bên phải nếu chọn vị trí top_right */}
                              {rightBadge && roleBadgePosition === 'top_right' && (
                                <div data-role-badge="true" className="absolute top-0.5 right-0.5 z-10 leading-none select-none">
                                  <span
                                    className={`px-1.5 py-[1px] rounded text-[8px] leading-[10px] font-black inline-block shadow-2xs ${rightBadge.className}`}
                                    style={{ fontFamily: "Arial, sans-serif" }}
                                  >
                                    {rightBadge.icon && <span className="mr-0.5 leading-none">{rightBadge.icon}</span>}
                                    <span className="inline-block leading-none">{rightBadge.label}</span>
                                  </span>
                                </div>
                              )}

                              <div
                                data-student-name-box="true"
                                className={`font-bold text-center w-full flex flex-col items-center justify-center ${
                                  isMonochrome ? 'text-black' : 'text-slate-900'
                                }`}
                                style={{
                                  fontFamily: "'Times New Roman', Times, Georgia, serif",
                                  fontSize: `${rightFontSize}px`,
                                }}
                              >
                                {rightSplit?.hasSplit ? (
                                  <>
                                    <div className="flex items-center justify-center gap-1 leading-none mb-0.5 max-w-full">
                                      {rightGroupDot && !isMonochrome && (
                                        <span
                                          className={`w-1.5 h-1.5 rounded-full ${rightGroupDot.bgClass} shrink-0 inline-block`}
                                          title={rightStudent.groupName}
                                        />
                                      )}
                                      <span className="font-bold whitespace-nowrap leading-[1.15] text-slate-800">
                                        {rightSplit.firstLine}
                                      </span>
                                    </div>
                                    <span className="block font-black leading-[1.15] whitespace-nowrap max-w-full text-slate-950">
                                      {rightSplit.secondLine}
                                    </span>
                                  </>
                                ) : (
                                  <div className="flex items-center justify-center gap-1 leading-none max-w-full">
                                    {rightGroupDot && !isMonochrome && (
                                      <span
                                        className={`w-1.5 h-1.5 rounded-full ${rightGroupDot.bgClass} shrink-0 inline-block`}
                                        title={rightStudent.groupName}
                                      />
                                    )}
                                    <span className="font-black leading-tight whitespace-nowrap py-0.5 text-slate-950">
                                      {rightSplit?.fullFormatted || ''}
                                    </span>
                                  </div>
                                )}
                              </div>

                              {/* Huy hiệu chức vụ ở dưới tên học sinh, nằm chính giữa, không bao giờ che tên (Khuyến nghị mặc định) */}
                              {rightBadge && roleBadgePosition !== 'top_right' && (
                                <div data-role-badge="true" className="mt-0.5 leading-none select-none flex items-center justify-center">
                                  <span
                                    className={`px-1.5 py-[1px] rounded text-[8px] leading-[10px] font-black inline-block shadow-2xs ${rightBadge.className}`}
                                    style={{ fontFamily: "Arial, sans-serif" }}
                                  >
                                    {rightBadge.icon && <span className="mr-0.5 leading-none">{rightBadge.icon}</span>}
                                    <span className="inline-block leading-none">{rightBadge.label}</span>
                                  </span>
                                </div>
                              )}
                            </div>
                          ) : (
                            <span
                              className="text-slate-400 italic text-[11px]"
                              style={{ fontFamily: "'Times New Roman', Times, Georgia, serif" }}
                            >
                              (Chỗ trống)
                            </span>
                          )}
                        </div>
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
