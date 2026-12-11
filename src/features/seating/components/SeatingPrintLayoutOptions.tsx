import React from 'react';
import type { SeatingPrintCustomHeader } from '../hooks/useSeatingPrintConfig';
import type { ClassroomElementsConfig } from '../../../types/seating';

interface SeatingPrintLayoutOptionsProps {
  headerConfig: SeatingPrintCustomHeader;
  onUpdateHeaderConfig: (partial: Partial<SeatingPrintCustomHeader>) => void;
  elementsConfig?: ClassroomElementsConfig;
  doorPos: 'left' | 'right';
  doorAngle: number;
  teacherDeskPos: 'left' | 'center' | 'right';
}

export const SeatingPrintLayoutOptions: React.FC<SeatingPrintLayoutOptionsProps> = ({
  headerConfig,
  onUpdateHeaderConfig,
  elementsConfig,
  doorPos,
  doorAngle,
  teacherDeskPos,
}) => {
  const sceneDoorPos = elementsConfig?.doorPosition || 'right';
  const sceneDoorAngle = elementsConfig?.doorAngle ?? 180;
  const isDoorSynced = doorPos === sceneDoorPos && doorAngle === sceneDoorAngle;

  const sceneDeskPos = elementsConfig?.teacherDeskPosition || 'right';
  const sceneDeskPosText =
    sceneDeskPos === 'left' ? 'Bên Trái' : sceneDeskPos === 'center' ? 'Ở Giữa' : 'Bên Phải';
  const isSyncedWithScene = teacherDeskPos === sceneDeskPos;

  return (
    <>
      {/* Tùy chọn In Mũi tên Cửa Ra Vào */}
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
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.2 rounded border transition-colors ${
                    headerConfig.showDoorArrow !== false
                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                      : 'bg-slate-100 text-slate-500 border-slate-200'
                  }`}
                >
                  {headerConfig.showDoorArrow !== false ? 'BẬT' : 'TẮT'}
                </span>
                {headerConfig.showDoorArrow !== false && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateHeaderConfig({
                        doorPosition: sceneDoorPos,
                        doorAngle: sceneDoorAngle,
                      })
                    }
                    className={`text-[10.5px] font-bold flex items-center gap-1 cursor-pointer px-2 py-0.5 rounded-lg border transition-all ${
                      isDoorSynced
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300 shadow-2xs'
                        : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 hover:text-blue-800'
                    }`}
                    title={`Đồng bộ vị trí và góc mở Cửa theo sơ đồ 2D (hiện tại: ${sceneDoorPos === 'left' ? 'Cửa Trái' : 'Cửa Phải'} • ${sceneDoorAngle}°)`}
                  >
                    <span>{isDoorSynced ? '✓' : '🔄'}</span>
                    <span>
                      Lấy theo vị trí trên sơ đồ 2D (
                      {sceneDoorPos === 'left' ? 'Cửa Trái' : 'Cửa Phải'} • {sceneDoorAngle}°)
                    </span>
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Hiển thị dấu mũi tên &quot;Cửa ra vào&quot; trên sơ đồ A4/PDF để BGH và giáo viên
                nắm rõ hướng vào lớp
              </p>
            </div>
          </div>
        </div>

        {headerConfig.showDoorArrow !== false && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2 bg-slate-100/80 rounded-xl border border-slate-200/90 text-xs">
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

      {/* Tùy chọn Vị trí Bàn Giáo Viên */}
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
              Tùy biến vị trí linh hoạt theo thực tế phòng học (mặc định canh giữa phía trên Bảng
              lớp học)
            </p>
          </div>

          <div className="flex items-center gap-1 bg-slate-200/70 p-1 rounded-xl shrink-0 self-start sm:self-auto">
            {(
              [
                { key: 'left', icon: '👈', label: 'Trái' },
                { key: 'center', icon: '🎯', label: 'Giữa' },
                { key: 'right', icon: '👉', label: 'Phải' },
              ] as const
            ).map((pos) => (
              <button
                key={pos.key}
                type="button"
                onClick={() => onUpdateHeaderConfig({ teacherDeskPosition: pos.key })}
                className={`py-1 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                  teacherDeskPos === pos.key
                    ? 'bg-white text-primary shadow-xs ring-1 ring-slate-300'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{pos.icon}</span>
                <span>{pos.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tùy chọn Đánh số Bàn 1 từ Bảng lớp học */}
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
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.2 rounded border transition-colors ${
                    headerConfig.reverseDeskNumbering !== false
                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                      : 'bg-slate-100 text-slate-500 border-slate-200'
                  }`}
                >
                  {headerConfig.reverseDeskNumbering !== false ? 'BẬT' : 'TẮT'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {headerConfig.reverseDeskNumbering !== false
                  ? 'Bàn 1 (H1) là hàng đầu tiên trước mặt Bảng & Giáo viên (Bàn 1 ➔ Bàn 6 tính từ Bảng lên cuối lớp).'
                  : 'Đánh số theo thứ tự từ trên xuống dưới (Bàn 1 ở hàng trên cùng xa bảng nhất).'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Tùy chọn Tiêu đề Cột Dãy / Tổ */}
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
                headerConfig.aisleHeaderFormat === 'day_to' || !headerConfig.aisleHeaderFormat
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

      {/* Tùy chọn Thứ tự & Vị trí Dãy 1 */}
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
                : `Mặc định theo Cửa: Cửa đang ở ${doorPos === 'left' ? 'Bên Trái' : 'Bên Phải'} ➔ Cột ${doorPos === 'left' ? 'Trái (Cột 1)' : 'Phải (Cột 4)'} tự động là Dãy 1.`}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 bg-slate-200/70 p-1 rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => onUpdateHeaderConfig({ aisleNumberingMode: 'auto_door' })}
              className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                headerConfig.aisleNumberingMode === 'auto_door' || !headerConfig.aisleNumberingMode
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

        {headerConfig.aisleNumberingMode === 'custom' && (
          <div className="p-2.5 rounded-xl bg-slate-100/90 border border-slate-300 space-y-2 mt-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-700">
                Chọn số thứ tự cho từng cột bàn học:
              </span>
              <div className="flex items-center gap-1.5 text-[10px]">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateHeaderConfig({ customAisleNumbers: { 0: 1, 1: 2, 2: 3, 3: 4 } })
                  }
                  className="text-blue-600 hover:underline font-bold"
                >
                  1-2-3-4
                </button>
                <span>•</span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateHeaderConfig({ customAisleNumbers: { 0: 4, 1: 3, 2: 2, 3: 1 } })
                  }
                  className="text-blue-600 hover:underline font-bold"
                >
                  4-3-2-1
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {[0, 1, 2, 3].map((colIdx) => {
                const curVal = Number(headerConfig.customAisleNumbers?.[colIdx] ?? colIdx + 1);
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
    </>
  );
};
