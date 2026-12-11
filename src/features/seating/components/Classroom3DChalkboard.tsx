import React from 'react';

interface AbsentStudentInfo {
  id: string;
  name: string;
  reason?: string;
}

interface Classroom3DChalkboardProps {
  attendanceStats: {
    total: number;
    present: number;
    absent: number;
    sessionName?: string;
    absentStudents?: AbsentStudentInfo[];
  };
  lessonStatus: {
    state: 'active_period' | 'recess' | 'off' | string;
    period?: number | null;
    title?: string;
    timeSlot?: string;
    teacherName?: string;
    roomName?: string;
    nextLessonText?: string;
    countdown?: { formattedText?: string } | null;
  };
  currentRealTime: Date;
  dateInfo: {
    formalText: string;
    chalkboardText: string;
    standardText: string;
  };
  isSimulated: boolean;
  onOpenQuickAbsence: () => void;
  onResetToLive: () => void;
  onSetSimulationPeriod: (period: number) => void;
}

export const Classroom3DChalkboard: React.FC<Classroom3DChalkboardProps> = ({
  attendanceStats,
  lessonStatus,
  currentRealTime,
  dateInfo,
  isSimulated,
  onOpenQuickAbsence,
  onResetToLive,
  onSetSimulationPeriod,
}) => {
  return (
    <div
      id="classroom-3d-board"
      className="relative max-w-3xl mx-auto rounded-2xl bg-[#173827] border-4 border-slate-300 shadow-[inset_0_4px_12px_rgba(0,0,0,0.6),0_8px_16px_rgba(0,0,0,0.2)] p-4 text-center"
    >
      {/* KHUNG ĐIỂM DANH THỜI GIAN THỰC (SS, HD, V) */}
      <div
        className="absolute top-2 left-2.5 sm:left-3.5 z-10 px-2.5 py-1.5 rounded-lg bg-black/40 border border-emerald-400/40 shadow-[inset_0_1px_3px_rgba(0,0,0,0.6),0_2px_6px_rgba(0,0,0,0.3)] backdrop-blur-xs text-left cursor-pointer transition-all duration-200 hover:border-emerald-300 hover:bg-black/60 group/att"
        onClick={onOpenQuickAbsence}
        title={`Điểm danh: Sĩ số ${attendanceStats.total} • Hiện diện ${attendanceStats.present} • Vắng ${attendanceStats.absent} (${attendanceStats.sessionName || 'Sáng'}${lessonStatus.period ? ` - Tiết ${lessonStatus.period}` : ''})${
          attendanceStats.absentStudents && attendanceStats.absentStudents.length > 0
            ? `\nDanh sách vắng:\n${attendanceStats.absentStudents.map((s, idx) => `${idx + 1}. ${s.name} (${s.reason || 'Vắng'})`).join('\n')}`
            : ''
        }\n(Bấm để mở Ghi nhận vắng nhanh 1-chạm hoặc hoàn tác)`}
      >
        <div className="flex items-center gap-1.5 mb-1 pb-0.5 border-b border-emerald-400/20">
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400"></span>
          </span>
          <span className="text-[9px] font-black uppercase tracking-wider text-emerald-300/90 group-hover/att:text-emerald-200">
            Điểm danh • {attendanceStats.sessionName || 'Sáng'}
            {lessonStatus.period ? ` (T${lessonStatus.period})` : ''}
          </span>
        </div>

        <div className="font-mono text-[10px] sm:text-[11px] leading-[1.35] font-black">
          <div className="flex items-center justify-between gap-3 text-slate-100">
            <span className="text-emerald-300/80 font-bold">SS:</span>
            <span className="text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
              {attendanceStats.total}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 text-emerald-300">
            <span className="text-emerald-300/80 font-bold">HD:</span>
            <span className="text-emerald-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
              {attendanceStats.present}
            </span>
          </div>

          <div
            onClick={(e) => {
              e.stopPropagation();
              onOpenQuickAbsence();
            }}
            className={`flex items-center justify-between gap-3 px-1 py-0.5 rounded cursor-pointer transition-all hover:bg-white/10 ${
              attendanceStats.absent > 0
                ? 'text-amber-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]'
                : 'text-emerald-200/70'
            }`}
            title="Chạm trực tiếp vào ô số V để ghi nhận vắng nhanh hoặc cho học sinh quay lại lớp"
          >
            <span
              className={`flex items-center gap-1 ${
                attendanceStats.absent > 0
                  ? 'text-amber-300/90 font-bold'
                  : 'text-emerald-300/70 font-bold'
              }`}
            >
              <span>V:</span>
              <span
                className="text-[9px] px-1 py-0.2 rounded bg-amber-500/20 text-amber-200 border border-amber-400/30 hover:bg-amber-500 hover:text-white transition-colors"
                title="Ghi nhận vắng nhanh 1-chạm"
              >
                +
              </span>
            </span>
            <span
              className={
                attendanceStats.absent > 0 ? 'font-black text-amber-300' : 'text-emerald-200/90'
              }
            >
              {attendanceStats.absent}
            </span>
          </div>
        </div>

        {attendanceStats.absentStudents && attendanceStats.absentStudents.length > 0 && (
          <div className="hidden group-hover/att:block absolute left-0 top-full mt-1.5 z-50 p-2.5 rounded-xl bg-slate-900/95 border border-amber-500/40 text-slate-100 shadow-2xl backdrop-blur-md min-w-[210px] max-w-[280px] pointer-events-none text-left animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between gap-1 text-[10px] font-black text-amber-300 pb-1 mb-1 border-b border-white/10">
              <span>Học sinh vắng ({attendanceStats.sessionName || 'Sáng'})</span>
              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200 font-bold">
                {attendanceStats.absent} em
              </span>
            </div>
            <div className="space-y-1 max-h-36 overflow-y-auto text-[10px]">
              {attendanceStats.absentStudents.map((st, i) => (
                <div key={st.id || i} className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-slate-200 truncate">
                    {i + 1}. {st.name}
                  </span>
                  <span className="text-[9px] text-amber-300/90 whitespace-nowrap">
                    {st.reason}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-1.5 pt-1 border-t border-white/10 text-[9px] text-emerald-300 font-semibold text-center">
              💡 Bấm vào ô V để quản lý vắng nhanh
            </div>
          </div>
        )}
      </div>

      {/* THỨ, NGÀY THÁNG NĂM THEO THỜI GIAN THỰC */}
      <div
        className="absolute top-2 right-2.5 sm:right-3.5 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/30 border border-emerald-400/30 text-emerald-200/95 font-bold text-[10px] sm:text-xs shadow-[inset_0_1px_3px_rgba(0,0,0,0.5)] backdrop-blur-xs select-none"
        title={`Thời gian thực: ${currentRealTime.toLocaleTimeString('vi-VN')} — ${dateInfo.formalText}`}
      >
        <span className="relative flex h-1.5 w-1.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400"></span>
        </span>
        <span className="hidden sm:inline tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
          {dateInfo.chalkboardText}
        </span>
        <span className="sm:hidden tracking-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
          {dateInfo.standardText}
        </span>
      </div>

      {/* NỘI DUNG MÔN HỌC THEO THỜI KHÓA BIỂU THỰC TẾ */}
      <div className="py-2 px-16 sm:px-24 text-center min-h-[54px] flex flex-col items-center justify-center relative group/lesson">
        <div
          className="cursor-pointer transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
          onClick={() => {
            if (typeof window !== 'undefined') {
              window.location.href = '/timetable';
            }
          }}
          title="Đồng bộ theo Thời khóa biểu thực tế • Bấm để xem toàn bộ TKB tuần"
        >
          {lessonStatus.state === 'active_period' && (
            <div className="space-y-0.5">
              <div className="flex items-center justify-center gap-1.5 flex-wrap">
                <span className="text-amber-400 text-xs sm:text-sm animate-pulse">📖</span>
                <h3 className="text-amber-300 font-black text-xs sm:text-sm md:text-base tracking-wide uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                  {lessonStatus.title}
                </h3>
                {lessonStatus.countdown?.formattedText && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] sm:text-[11px] font-bold shadow-xs">
                    <span className="text-[10px]">⏳</span>
                    <span>{lessonStatus.countdown.formattedText}</span>
                  </span>
                )}
              </div>
              <p className="text-emerald-200 font-bold text-[10px] sm:text-xs drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] flex items-center justify-center gap-2">
                <span>⏰ {lessonStatus.timeSlot}</span>
                {lessonStatus.teacherName && <span>• GV: {lessonStatus.teacherName}</span>}
                {lessonStatus.roomName && (
                  <span className="hidden md:inline">• {lessonStatus.roomName}</span>
                )}
              </p>
            </div>
          )}

          {lessonStatus.state === 'recess' && (
            <div className="space-y-0.5">
              <div className="flex items-center justify-center gap-1.5 flex-wrap">
                <span className="text-yellow-300 text-xs sm:text-sm animate-bounce">🔔</span>
                <h3 className="text-yellow-300 font-black text-xs sm:text-sm md:text-base tracking-wider uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                  GIỜ RA CHƠI
                </h3>
                {lessonStatus.countdown?.formattedText && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-yellow-400/20 border border-yellow-300/40 text-yellow-200 text-[10px] sm:text-[11px] font-bold shadow-xs">
                    <span className="text-[10px]">⏱️</span>
                    <span>{lessonStatus.countdown.formattedText}</span>
                  </span>
                )}
                <span className="text-yellow-300 text-xs sm:text-sm">🎉</span>
              </div>
              <p className="text-emerald-200 font-bold text-[10px] sm:text-xs drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                {lessonStatus.timeSlot && `Thời gian: ${lessonStatus.timeSlot}`}
                {lessonStatus.nextLessonText && ` • ${lessonStatus.nextLessonText}`}
              </p>
            </div>
          )}

          {lessonStatus.state === 'off' && (
            <div className="space-y-0.5">
              <div className="flex items-center justify-center gap-1.5">
                <span className="text-slate-300 text-xs sm:text-sm">☕</span>
                <h3 className="text-slate-200 font-black text-xs sm:text-sm md:text-base tracking-wider uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                  NGHỈ
                </h3>
              </div>
              <p className="text-emerald-300/80 font-medium text-[10px] sm:text-xs drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                {lessonStatus.nextLessonText || 'Hiện tại không có tiết học'}
              </p>
            </div>
          )}
        </div>

        {/* Thanh điều khiển mô phỏng nhanh ngoài giờ học */}
        <div className="opacity-0 group-hover/lesson:opacity-100 transition-opacity duration-200 mt-1 flex items-center justify-center gap-1 text-[9px] font-bold">
          <span className="text-emerald-400/80 hidden sm:inline">Thử nghiệm:</span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onResetToLive();
            }}
            className={`px-1.5 py-0.5 rounded cursor-pointer transition-all ${
              !isSimulated
                ? 'bg-emerald-600 text-white shadow-xs font-black'
                : 'bg-black/40 text-emerald-300 hover:bg-black/60'
            }`}
            title="Chế độ thời gian thực theo giờ đồng hồ máy tính"
          >
            Live (Thực)
          </button>
          {[
            { p: 1, label: 'Tiết 1', title: 'Xem trước Tiết 1', cls: 'hover:bg-amber-600/80 text-amber-200' },
            { p: 999, label: 'Ra chơi', title: 'Xem trước Giờ ra chơi', cls: 'hover:bg-yellow-600/80 text-yellow-200' },
            { p: 3, label: 'Tiết 3', title: 'Xem trước Tiết 3', cls: 'hover:bg-amber-600/80 text-amber-200' },
            { p: 6, label: 'Tiết 6 (Chiều)', title: 'Xem trước Tiết 6 (Buổi chiều)', cls: 'hover:bg-amber-600/80 text-amber-200' },
            { p: 0, label: 'Nghỉ', title: 'Xem trước Nghỉ', cls: 'hover:bg-slate-600/80 text-slate-200' },
          ].map((btn) => (
            <button
              key={btn.p}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSetSimulationPeriod(btn.p);
              }}
              className={`px-1.5 py-0.5 rounded bg-black/40 cursor-pointer transition-all ${btn.cls}`}
              title={btn.title}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* KHAY ĐỂ PHẤN VÀ KHĂN LAU BẢNG 3D */}
      <div className="h-3.5 bg-gradient-to-r from-amber-700 via-amber-600 to-amber-800 rounded-b-lg border-t border-amber-900 flex items-center justify-between px-6 shadow-md mt-2">
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-1.5 bg-white rounded-xs shadow-2xs"></div>
          <div className="w-4 h-1.5 bg-white rounded-xs shadow-2xs"></div>
          <div className="w-4 h-1.5 bg-yellow-300 rounded-xs shadow-2xs"></div>
        </div>
        <div
          className="w-7 h-2 bg-slate-700 rounded-xs border border-slate-600 shadow-xs"
          title="Khăn lau bảng"
        ></div>
      </div>
    </div>
  );
};
