import React from 'react';
import { seatingDimensionUtils } from '../utils/seatingDimensionUtils';

interface RoomDimensionsControlSectionProps {
  isDimensionsLocked: boolean;
  onToggleLock: () => void;
  teacherDeskWidth: number;
  onChangeTeacherDeskWidth: (value: number) => void;
  teacherDeskScale: number;
  onChangeTeacherDeskScale: (value: number) => void;
  doorWidth: number;
  onChangeDoorWidth: (value: number) => void;
  doorScale: number;
  onChangeDoorScale: (value: number) => void;
  studentDeskScale: number;
  onChangeStudentDeskScale: (value: number) => void;
  onResetDefaults: () => void;
}

export const RoomDimensionsControlSection: React.FC<RoomDimensionsControlSectionProps> = ({
  isDimensionsLocked,
  onToggleLock,
  teacherDeskWidth,
  onChangeTeacherDeskWidth,
  teacherDeskScale,
  onChangeTeacherDeskScale,
  doorWidth,
  onChangeDoorWidth,
  doorScale,
  onChangeDoorScale,
  studentDeskScale,
  onChangeStudentDeskScale,
  onResetDefaults,
}) => {
  return (
    <div className="space-y-4 p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80">
      <div className="flex items-center justify-between border-b border-amber-200/60 pb-2">
        <div className="flex items-center gap-2">
          <span className="text-base">📏</span>
          <label className="text-xs font-black text-amber-950 uppercase tracking-wider block">
            5. Kích Thước Bàn & Cửa Ra Vào
          </label>
        </div>
        <button
          type="button"
          disabled={isDimensionsLocked}
          onClick={onResetDefaults}
          className={`text-[10px] font-bold ${
            isDimensionsLocked
              ? 'text-slate-400 cursor-not-allowed'
              : 'text-amber-800 hover:text-amber-950 hover:underline cursor-pointer'
          }`}
          title="Đặt lại kích thước chuẩn ban đầu"
        >
          ↺ Đặt lại chuẩn
        </button>
      </div>

      {/* Nút Gạt Khóa Kích Thước (Lock Dimensions Switch) */}
      <div className="flex items-center justify-between p-3 rounded-xl bg-white/90 border border-amber-200/80 shadow-2xs">
        <div className="space-y-0.5 pr-2">
          <div className="flex items-center gap-1.5 text-xs font-black text-slate-800">
            <span>{isDimensionsLocked ? '🔒' : '🔓'}</span>
            <span>Khóa Kích Thước (Lock Dimensions)</span>
          </div>
          <p className="text-[10px] text-slate-500 font-medium">
            {isDimensionsLocked
              ? 'Cố định kích thước bàn & cửa để tránh vô tình chạm kéo nhầm khi dùng trên điện thoại'
              : 'Đang mở khóa để tùy chỉnh kích thước bàn, cửa và độ to bàn học sinh'}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={isDimensionsLocked}
          onClick={onToggleLock}
          className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors duration-200 cursor-pointer shrink-0 ${
            isDimensionsLocked ? 'bg-rose-600 justify-end' : 'bg-slate-300 justify-start'
          }`}
          title={isDimensionsLocked ? 'Bấm để Mở Khóa' : 'Bấm để Khóa Cố Định'}
        >
          <div className="w-4 h-4 rounded-full bg-white shadow-md transform transition-transform" />
        </button>
      </div>

      {/* Banner cảnh báo khi đã khóa */}
      {isDimensionsLocked && (
        <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-800 flex items-center gap-1.5">
          <span>🔒</span>
          <span>Kích thước đang được khóa cố định. Gạt công tắc trên để mở khóa điều chỉnh!</span>
        </div>
      )}

      {/* Cụm A: BÀN GIÁO VIÊN */}
      <div
        className={`space-y-2.5 bg-white/80 p-3 rounded-xl border border-amber-200/60 transition-opacity ${
          isDimensionsLocked ? 'opacity-70' : ''
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
            <span>🪑</span> Bàn Giáo Viên:
          </span>
          <div className="flex items-center gap-2 text-[10px] font-bold">
            <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-200">
              Dài: {teacherDeskWidth}px
            </span>
            <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-200">
              Cỡ: {teacherDeskScale}%
            </span>
          </div>
        </div>

        {/* Thanh trượt Chiều dài (Dài - Ngắn) */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] font-bold text-slate-600 flex-wrap gap-1">
            <span>Chiều dài bàn (Dài ↔ Ngắn):</span>
            <span className="text-amber-900 font-black">
              {teacherDeskWidth}px{' '}
              <span className="text-[10px] font-semibold text-amber-700">
                ({seatingDimensionUtils.formatTeacherDesk(teacherDeskWidth, teacherDeskScale)})
              </span>
            </span>
          </div>
          <input
            type="range"
            min="240"
            max="560"
            step="10"
            value={teacherDeskWidth}
            disabled={isDimensionsLocked}
            onChange={(e) => onChangeTeacherDeskWidth(parseInt(e.target.value, 10))}
            className={`w-full h-1.5 bg-slate-200 rounded-lg appearance-none accent-amber-600 ${
              isDimensionsLocked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
            }`}
          />
          <div className="flex justify-between text-[9px] font-bold text-slate-400">
            <span>Ngắn (240px ≈ 1.0m)</span>
            <span>Chuẩn (384px ≈ 1.6m)</span>
            <span>Dài (560px ≈ 2.3m)</span>
          </div>
        </div>

        {/* Thanh trượt Kích thước (To - Nhỏ) */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] font-bold text-slate-600">
            <span>Tỷ lệ to/nhỏ bàn:</span>
            <span className="text-amber-900 font-black">{teacherDeskScale}%</span>
          </div>
          <input
            type="range"
            min="75"
            max="135"
            step="5"
            value={teacherDeskScale}
            disabled={isDimensionsLocked}
            onChange={(e) => onChangeTeacherDeskScale(parseInt(e.target.value, 10))}
            className={`w-full h-1.5 bg-slate-200 rounded-lg appearance-none accent-amber-600 ${
              isDimensionsLocked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
            }`}
          />
          <div className="flex justify-between text-[9px] font-bold text-slate-400">
            <span>Nhỏ (75%)</span>
            <span>Chuẩn (100%)</span>
            <span>To (135%)</span>
          </div>
        </div>
      </div>

      {/* Cụm B: CỬA RA VÀO */}
      <div
        className={`space-y-2.5 bg-white/80 p-3 rounded-xl border border-blue-200/60 transition-opacity ${
          isDimensionsLocked ? 'opacity-70' : ''
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
            <span>🚪</span> Cửa Ra Vào:
          </span>
          <div className="flex items-center gap-2 text-[10px] font-bold">
            <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-900 border border-blue-200">
              Dài: {doorWidth}px
            </span>
            <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-900 border border-blue-200">
              Cỡ: {doorScale}%
            </span>
          </div>
        </div>

        {/* Thanh trượt Chiều dài Cửa (Dài - Ngắn) */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] font-bold text-slate-600 flex-wrap gap-1">
            <span>Chiều dài cánh cửa (Dài ↔ Ngắn):</span>
            <span className="text-blue-900 font-black">
              {doorWidth}px{' '}
              <span className="text-[10px] font-semibold text-blue-700">
                ({seatingDimensionUtils.formatDoor(doorWidth, doorScale)})
              </span>
            </span>
          </div>
          <input
            type="range"
            min="120"
            max="320"
            step="10"
            value={doorWidth}
            disabled={isDimensionsLocked}
            onChange={(e) => onChangeDoorWidth(parseInt(e.target.value, 10))}
            className={`w-full h-1.5 bg-slate-200 rounded-lg appearance-none accent-blue-600 ${
              isDimensionsLocked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
            }`}
          />
          <div className="flex justify-between text-[9px] font-bold text-slate-400">
            <span>Gọn (120px ≈ 0.6m)</span>
            <span>Chuẩn (180px ≈ 0.9m)</span>
            <span>Rộng (320px ≈ 1.6m)</span>
          </div>
        </div>

        {/* Thanh trượt Kích thước Cửa (To - Nhỏ) */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] font-bold text-slate-600">
            <span>Tỷ lệ to/nhỏ cửa:</span>
            <span className="text-blue-900 font-black">{doorScale}%</span>
          </div>
          <input
            type="range"
            min="75"
            max="135"
            step="5"
            value={doorScale}
            disabled={isDimensionsLocked}
            onChange={(e) => onChangeDoorScale(parseInt(e.target.value, 10))}
            className={`w-full h-1.5 bg-slate-200 rounded-lg appearance-none accent-blue-600 ${
              isDimensionsLocked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
            }`}
          />
          <div className="flex justify-between text-[9px] font-bold text-slate-400">
            <span>Nhỏ (75%)</span>
            <span>Chuẩn (100%)</span>
            <span>To (135%)</span>
          </div>
        </div>
      </div>

      {/* Cụm C: BÀN HỌC SINH CẢ LỚP */}
      <div
        className={`space-y-2 bg-white/80 p-3 rounded-xl border border-slate-200 transition-opacity ${
          isDimensionsLocked ? 'opacity-70' : ''
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
            <span>🏫</span> Bàn Học Sinh:
          </span>
          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-900 border border-slate-200 text-[10px] font-bold">
            {studentDeskScale}%{' '}
            <span className="text-[10px] font-semibold text-slate-500">
              ({seatingDimensionUtils.formatStudentDesk(studentDeskScale)})
            </span>
          </span>
        </div>
        <div className="space-y-1">
          <input
            type="range"
            min="80"
            max="125"
            step="5"
            value={studentDeskScale}
            disabled={isDimensionsLocked}
            onChange={(e) => onChangeStudentDeskScale(parseInt(e.target.value, 10))}
            className={`w-full h-1.5 bg-slate-200 rounded-lg appearance-none accent-slate-700 ${
              isDimensionsLocked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
            }`}
          />
          <div className="flex justify-between text-[9px] font-bold text-slate-400">
            <span>Nhỏ gọn (80%)</span>
            <span>Chuẩn (100%)</span>
            <span>Phóng to (125%)</span>
          </div>
        </div>
      </div>
    </div>
  );
};
