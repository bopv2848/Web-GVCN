import React from 'react';
import type { Student } from '../../../types/student';
import { getPrintRoleBadge, getGroupColorDot } from '../utils/seatingRoleUtils';
import { getStudentPrintFontSize, splitStudentName } from '../utils/seatingPrintNameUtils';

interface PrintSupplyIconProps {
  item: string;
  isMonochrome?: boolean;
}

/**
 * Hiển thị biểu tượng đồ dùng học tập dạng vector SVG sắc nét tuyệt đối cho bản in PDF/A4
 */
export const PrintSupplyIcon: React.FC<PrintSupplyIconProps> = ({ item, isMonochrome }) => {
  const strokeColor = isMonochrome ? '#000000' : undefined;

  switch (item) {
    case '📚':
    case '📖':
      return (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={strokeColor || '#2563eb'} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z" />
          <path d="M6 6h10" />
        </svg>
      );
    case '✏️':
    case '🖊️':
      return (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={strokeColor || '#d97706'} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
          <path d="m15 5 4 4" />
        </svg>
      );
    case '📐':
    case '📏':
      return (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={strokeColor || '#059669'} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
        </svg>
      );
    case '🥛':
    case '🥤':
      return (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={strokeColor || '#0284c7'} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
          <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
        </svg>
      );
    case '🧴':
      return (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={strokeColor || '#0d9488'} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <rect width="18" height="10" x="3" y="7" rx="2" />
          <path d="M7 7V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2" />
        </svg>
      );
    case '📝':
    case '🧮':
      return (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={strokeColor || '#4f46e5'} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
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

interface PrintSeatCellProps {
  student?: Student;
  isMonochrome: boolean;
  showRoleBadges: boolean;
  roleBadgePosition: 'below_name' | 'top_right';
  baseFontSize: 12 | 13 | 14;
  nameCase: 'default' | 'uppercase';
  autoFitLongNames: boolean;
}

export const PrintSeatCell: React.FC<PrintSeatCellProps> = ({
  student,
  isMonochrome,
  showRoleBadges,
  roleBadgePosition,
  baseFontSize,
  nameCase,
  autoFitLongNames,
}) => {
  const badge = student && showRoleBadges ? getPrintRoleBadge(student.classRole, isMonochrome) : null;
  const fontSize = student
    ? getStudentPrintFontSize(student.fullName, baseFontSize, autoFitLongNames)
    : baseFontSize;
  const nameSplit = student ? splitStudentName(student.fullName, nameCase) : null;
  const groupDot = student ? getGroupColorDot(student.groupName) : null;

  return (
    <div
      className={`border rounded px-1 py-0.5 text-center flex flex-col items-center justify-center overflow-hidden h-full relative ${
        student
          ? isMonochrome
            ? 'bg-white border-2 border-slate-900 text-black'
            : student.gender === 'Nam'
            ? 'bg-sky-50/50 border-sky-200'
            : 'bg-rose-50/50 border-rose-200'
          : isMonochrome
          ? 'bg-white border border-dashed border-slate-400 text-slate-400'
          : 'bg-slate-50/50 border-slate-200'
      }`}
    >
      {student ? (
        <div className="w-full h-full flex flex-col items-center justify-center min-h-0 relative">
          {badge && roleBadgePosition === 'top_right' && (
            <div data-role-badge="true" className="absolute top-0.5 right-0.5 z-10 leading-none select-none">
              <span
                className={`px-1.5 py-[1px] rounded text-[8px] leading-[10px] font-black inline-block shadow-2xs ${badge.className}`}
                style={{ fontFamily: 'Arial, sans-serif' }}
              >
                {badge.icon && <span className="mr-0.5 leading-none">{badge.icon}</span>}
                <span className="inline-block leading-none">{badge.label}</span>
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
              fontSize: `${fontSize}px`,
            }}
          >
            {nameSplit?.hasSplit ? (
              <>
                <div className="flex items-center justify-center gap-1 leading-none mb-0.5 max-w-full">
                  {groupDot && !isMonochrome && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${groupDot.bgClass} shrink-0 inline-block`}
                      title={student.groupName}
                    />
                  )}
                  <span className="font-bold whitespace-nowrap leading-[1.15] text-slate-800">
                    {nameSplit.firstLine}
                  </span>
                </div>
                <span className="block font-black leading-[1.15] whitespace-nowrap max-w-full text-slate-950">
                  {nameSplit.secondLine}
                </span>
              </>
            ) : (
              <div className="flex items-center justify-center gap-1 leading-none max-w-full">
                {groupDot && !isMonochrome && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${groupDot.bgClass} shrink-0 inline-block`}
                    title={student.groupName}
                  />
                )}
                <span className="font-black leading-tight whitespace-nowrap py-0.5 text-slate-950">
                  {nameSplit?.fullFormatted || ''}
                </span>
              </div>
            )}
          </div>

          {badge && roleBadgePosition !== 'top_right' && (
            <div data-role-badge="true" className="mt-0.5 leading-none select-none flex items-center justify-center">
              <span
                className={`px-1.5 py-[1px] rounded text-[8px] leading-[10px] font-black inline-block shadow-2xs ${badge.className}`}
                style={{ fontFamily: 'Arial, sans-serif' }}
              >
                {badge.icon && <span className="mr-0.5 leading-none">{badge.icon}</span>}
                <span className="inline-block leading-none">{badge.label}</span>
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
  );
};
