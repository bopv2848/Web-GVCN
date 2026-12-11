import React from 'react';
import type { Student } from '../../../types/student';

interface RandomWinnerRewardAndTaskPanelProps {
  isGroup4: boolean;
  isPair: boolean;
  partnerStudent?: Student;
  groupStudents?: Student[];
  awardedPoints: number | null;
  isAwarding: boolean;
  hasAwardHandler: boolean;
  timerDuration: number | null;
  timerSecondsLeft: number | null;
  applySpeedBonus: boolean;
  onChangeApplySpeedBonus: (checked: boolean) => void;
  formatTimer: (sec: number) => string;
  onAward: (points: number, reason: string) => void;
  assignedTask: string | null;
  suggestedTasks: string[];
  onSelectTask: (taskText: string) => void;
  isCustomTaskOpen: boolean;
  onToggleCustomTaskOpen: () => void;
  customTaskInput: string;
  onChangeCustomTaskInput: (value: string) => void;
}

export const RandomWinnerRewardAndTaskPanel: React.FC<RandomWinnerRewardAndTaskPanelProps> = ({
  isGroup4,
  isPair,
  partnerStudent,
  groupStudents,
  awardedPoints,
  isAwarding,
  hasAwardHandler,
  timerDuration,
  timerSecondsLeft,
  applySpeedBonus,
  onChangeApplySpeedBonus,
  formatTimer,
  onAward,
  assignedTask,
  suggestedTasks,
  onSelectTask,
  isCustomTaskOpen,
  onToggleCustomTaskOpen,
  customTaskInput,
  onChangeCustomTaskInput,
}) => {
  const hasActiveSpeedBonus =
    applySpeedBonus && timerDuration !== null && timerSecondsLeft !== null && timerSecondsLeft > 0;
  const bonus = hasActiveSpeedBonus ? 1 : 0;

  return (
    <>
      {/* KHU VỰC 1: THƯỞNG ĐIỂM THI ĐUA TRỰC TIẾP */}
      <div className="pt-2 border-t border-slate-100 text-left space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1">
            <span>⭐ Thưởng Điểm Thi Đua:</span>
          </span>
          {awardedPoints !== null && (
            <span className="text-xs font-black text-emerald-600 animate-fade-in flex items-center gap-1">
              <span>
                ✓ Đã cộng +{awardedPoints} điểm
                {isGroup4
                  ? ` cho cả nhóm (${groupStudents?.length || 4} bạn)!`
                  : isPair && partnerStudent
                  ? ' cho cả 2 bạn!'
                  : '!'}
              </span>
            </span>
          )}
        </div>

        {timerDuration !== null &&
          timerSecondsLeft !== null &&
          timerSecondsLeft > 0 &&
          awardedPoints === null && (
            <div className="p-2 px-3 rounded-xl bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 border border-amber-300 flex items-center justify-between text-xs animate-fade-in shadow-2xs">
              <div className="flex items-center gap-1.5 text-amber-950 font-bold">
                <span className="text-amber-500 animate-pulse text-base">⚡</span>
                <span>
                  Trả lời nhanh trước giờ (còn <strong>{formatTimer(timerSecondsLeft)}</strong>)!
                </span>
              </div>
              <label className="flex items-center gap-1.5 font-black text-amber-950 cursor-pointer select-none bg-white/90 px-2 py-0.5 rounded-lg border border-amber-300 shadow-2xs">
                <input
                  type="checkbox"
                  checked={applySpeedBonus}
                  onChange={(e) => onChangeApplySpeedBonus(e.target.checked)}
                  className="rounded text-amber-600 focus:ring-amber-500 cursor-pointer"
                />
                <span>+1đ Thưởng tốc độ</span>
              </label>
            </div>
          )}

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={isAwarding || awardedPoints !== null || !hasAwardHandler}
            onClick={() => {
              const reason =
                bonus > 0
                  ? `Phát biểu xây dựng bài trong tiết sinh hoạt (+1đ Thưởng tốc độ phản xạ khi còn ${formatTimer(timerSecondsLeft!)})`
                  : 'Phát biểu xây dựng bài trong tiết sinh hoạt';
              onAward(2 + bonus, reason);
            }}
            className={`py-2 px-2 rounded-xl text-xs font-black border transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
              awardedPoints !== null && (awardedPoints === 2 || awardedPoints === 3)
                ? 'bg-emerald-500 text-white border-emerald-600 shadow-sm'
                : awardedPoints !== null
                ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60'
                : 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100 hover:border-amber-400'
            }`}
            title="Cộng 2 điểm phát biểu"
          >
            <span className="text-sm">⭐ +{2 + bonus} Điểm</span>
            <span className="text-[10px] font-normal opacity-80">
              {hasActiveSpeedBonus ? 'Phát biểu + Tốc độ' : 'Phát biểu'}
            </span>
          </button>

          <button
            type="button"
            disabled={isAwarding || awardedPoints !== null || !hasAwardHandler}
            onClick={() => {
              const reason =
                bonus > 0
                  ? `Trả lời xuất sắc trong tiết sinh hoạt (+1đ Thưởng tốc độ phản xạ khi còn ${formatTimer(timerSecondsLeft!)})`
                  : 'Trả lời xuất sắc trong tiết sinh hoạt';
              onAward(5 + bonus, reason);
            }}
            className={`py-2 px-2 rounded-xl text-xs font-black border transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
              awardedPoints !== null && (awardedPoints === 5 || awardedPoints === 6)
                ? 'bg-emerald-500 text-white border-emerald-600 shadow-sm'
                : awardedPoints !== null
                ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60'
                : 'bg-amber-100 text-amber-950 border-amber-400 hover:bg-amber-200 hover:border-amber-500 shadow-2xs'
            }`}
            title="Cộng 5 điểm phát biểu xuất sắc"
          >
            <span className="text-sm">🌟 +{5 + bonus} Điểm</span>
            <span className="text-[10px] font-semibold text-amber-900">
              {hasActiveSpeedBonus ? 'Xuất sắc + Tốc độ' : 'Xuất sắc'}
            </span>
          </button>

          <button
            type="button"
            disabled={isAwarding || awardedPoints !== null || !hasAwardHandler}
            onClick={() => {
              const reason =
                bonus > 0
                  ? `Tuyên dương tích cực tiết sinh hoạt (+1đ Thưởng tốc độ phản xạ khi còn ${formatTimer(timerSecondsLeft!)})`
                  : 'Tuyên dương tích cực tiết sinh hoạt';
              onAward(10 + bonus, reason);
            }}
            className={`py-2 px-2 rounded-xl text-xs font-black border transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
              awardedPoints !== null && (awardedPoints === 10 || awardedPoints === 11)
                ? 'bg-emerald-500 text-white border-emerald-600 shadow-sm'
                : awardedPoints !== null
                ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60'
                : 'bg-orange-50 text-orange-950 border-orange-300 hover:bg-orange-100 hover:border-orange-400'
            }`}
            title="Cộng 10 điểm tuyên dương gương mẫu"
          >
            <span className="text-sm">🏆 +{10 + bonus} Điểm</span>
            <span className="text-[10px] font-normal opacity-80">
              {hasActiveSpeedBonus ? 'Tuyên dương + Tốc độ' : 'Tuyên dương'}
            </span>
          </button>
        </div>
      </div>

      {/* KHU VỰC 2: GÁN NHIỆM VỤ NHANH TIẾT SINH HOẠT */}
      <div className="pt-2 border-t border-slate-100 text-left space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1">
            <span>📋 Gán Nhiệm Vụ Nhanh:</span>
          </span>
          {assignedTask && (
            <span className="text-xs font-black text-sky-600 animate-fade-in flex items-center gap-1">
              <span>✓ Đã gán: {assignedTask}</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {suggestedTasks.map((t) => {
            const isSelected = assignedTask === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => onSelectTask(t)}
                className={`px-2.5 py-1 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-sky-500 text-white border-sky-600 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-sky-50 hover:text-sky-900 hover:border-sky-300'
                }`}
              >
                {t}
              </button>
            );
          })}

          <button
            type="button"
            onClick={onToggleCustomTaskOpen}
            className={`px-2.5 py-1 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              isCustomTaskOpen
                ? 'bg-amber-400 text-slate-950 border-amber-400'
                : 'bg-slate-100 text-slate-600 border-dashed border-slate-300 hover:bg-slate-200'
            }`}
          >
            ✍️ Tự nhập...
          </button>
        </div>

        {isCustomTaskOpen && (
          <div className="flex items-center gap-2 pt-1 animate-fade-in">
            <input
              type="text"
              value={customTaskInput}
              onChange={(e) => onChangeCustomTaskInput(e.target.value)}
              placeholder="Nhập nhiệm vụ (ví dụ: Soạn bài văn số 2...)"
              className="flex-1 px-3 py-1.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-sky-500"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  onSelectTask(customTaskInput);
                }
              }}
            />
            <button
              type="button"
              disabled={!customTaskInput.trim()}
              onClick={() => onSelectTask(customTaskInput)}
              className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-black cursor-pointer"
            >
              Gán
            </button>
          </div>
        )}
      </div>
    </>
  );
};
