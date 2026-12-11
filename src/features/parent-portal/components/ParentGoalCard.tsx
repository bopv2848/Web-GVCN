import React from 'react';
import type { ParentStudentProfile, ParentPointTransaction } from '../types';
import { evaluateAnnualHonors, type AnnualHonorBadge } from '../utils/goalUtils';

interface ParentGoalCardProps {
  student: ParentStudentProfile;
  totalPoints: number;
  totalStars: number;
  attendanceRate: number;
  pointTransactions?: ParentPointTransaction[];
}

export const ParentGoalCard: React.FC<ParentGoalCardProps> = ({
  student,
  totalPoints,
  totalStars,
  attendanceRate,
  pointTransactions = [],
}) => {
  const honorsSummary = evaluateAnnualHonors(
    student,
    totalPoints,
    totalStars,
    attendanceRate,
    pointTransactions
  );

  const getThemeClasses = (theme: AnnualHonorBadge['colorTheme'], isAchieved: boolean) => {
    if (theme === 'amber') {
      return {
        cardBorder: isAchieved
          ? 'border-amber-400 bg-gradient-to-br from-amber-50/95 via-yellow-50/50 to-white ring-1 ring-amber-300 shadow-sm'
          : 'border-slate-200/90 bg-white opacity-85',
        badgePill: isAchieved
          ? 'bg-amber-100 text-amber-900 border-amber-300'
          : 'bg-slate-100 text-slate-600 border-slate-200',
        iconBg: isAchieved
          ? 'bg-gradient-to-br from-amber-400 to-yellow-500 text-white shadow-sm'
          : 'bg-slate-100 text-slate-500',
        titleColor: isAchieved ? 'text-amber-950' : 'text-slate-700',
        taglineColor: isAchieved ? 'text-amber-800' : 'text-slate-500',
        progressBar: 'bg-gradient-to-r from-amber-400 to-amber-500',
      };
    }
    if (theme === 'emerald') {
      return {
        cardBorder: isAchieved
          ? 'border-emerald-400 bg-gradient-to-br from-emerald-50/95 via-teal-50/50 to-white ring-1 ring-emerald-300 shadow-sm'
          : 'border-slate-200/90 bg-white opacity-85',
        badgePill: isAchieved
          ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
          : 'bg-slate-100 text-slate-600 border-slate-200',
        iconBg: isAchieved
          ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm'
          : 'bg-slate-100 text-slate-500',
        titleColor: isAchieved ? 'text-emerald-950' : 'text-slate-700',
        taglineColor: isAchieved ? 'text-emerald-800' : 'text-slate-500',
        progressBar: 'bg-gradient-to-r from-emerald-400 to-teal-500',
      };
    }
    // rose
    return {
      cardBorder: isAchieved
        ? 'border-rose-400 bg-gradient-to-br from-rose-50/95 via-orange-50/50 to-white ring-1 ring-rose-300 shadow-sm'
        : 'border-slate-200/90 bg-white opacity-85',
      badgePill: isAchieved
        ? 'bg-rose-100 text-rose-900 border-rose-300'
        : 'bg-slate-100 text-slate-600 border-slate-200',
      iconBg: isAchieved
        ? 'bg-gradient-to-br from-rose-500 to-orange-500 text-white shadow-sm'
        : 'bg-slate-100 text-slate-500',
      titleColor: isAchieved ? 'text-rose-950' : 'text-slate-700',
      taglineColor: isAchieved ? 'text-rose-800' : 'text-slate-500',
      progressBar: 'bg-gradient-to-r from-rose-400 to-orange-500',
    };
  };

  return (
    <div className="space-y-4">
      {/* 1. KHUNG VINH DANH HỆ SINH THÁI ĐA HUY HIỆU DANH DỰ CUỐI NĂM */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-5 md:p-6 space-y-4">
        {/* Tiêu đề & Tổng kết số huy hiệu đạt được */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl">🎖️</span>
              <h3 className="text-base sm:text-lg font-black text-slate-850 tracking-tight">
                Hệ Sinh Thái Huy Hiệu Danh Dự Cuối Năm
              </h3>
            </div>
            <p className="text-xs text-slate-500 font-semibold mt-0.5">
              Hệ thống tự động ghi nhận nỗ lực toàn diện về Mục tiêu, Tiến bộ vượt bậc và Cống hiến phong trào
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-black self-start sm:self-auto shadow-2xs">
            <span>⭐</span>
            <span>Đã đạt {honorsSummary.achievedCount}/3 Huy hiệu</span>
          </div>
        </div>

        {/* Danh sách 3 Thẻ Huy Hiệu Song Hành */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {honorsSummary.badges.map((badge) => {
            const styles = getThemeClasses(badge.colorTheme, badge.isAchieved);

            return (
              <div
                key={badge.id}
                className={`p-4 rounded-2xl border transition-all duration-300 flex flex-col justify-between ${styles.cardBorder}`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0 ${styles.iconBg}`}
                      >
                        {badge.icon}
                      </div>
                      <div>
                        <h4 className={`text-xs font-black tracking-tight ${styles.titleColor}`}>
                          {badge.title}
                        </h4>
                        <span className="text-[10px] font-semibold text-slate-400 block">
                          {badge.tagline}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Trạng thái / Nhãn đạt chuẩn */}
                  <div className="pt-0.5">
                    {badge.isAchieved ? (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-black border ${styles.badgePill}`}
                      >
                        <span>✓</span>
                        <span>Đã Vinh Danh</span>
                      </span>
                    ) : (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                          <span>Đang phấn đấu</span>
                          <span>{badge.progressPercent}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${styles.progressBar}`}
                            style={{ width: `${badge.progressPercent}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Lời chúc / Mô tả */}
                  <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                    {badge.isAchieved ? badge.celebrationMessage : badge.description}
                  </p>
                </div>

                {/* Tiêu chí xét chuẩn dưới chân thẻ */}
                <div className="mt-3 pt-2 border-t border-slate-100/80 text-[10px] text-slate-400 font-semibold flex items-center justify-between">
                  <span>Tiêu chuẩn:</span>
                  <span className="text-right truncate max-w-[170px]" title={badge.criteriaLabel}>
                    {badge.criteriaLabel}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. KHÁT VỌNG & NĂNG KHIẾU SỞ THÍCH */}
      {(student.goals || student.talents) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {student.goals && (
            <div className="p-4 rounded-3xl bg-amber-50/70 border border-amber-200/70 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-black text-amber-900 uppercase tracking-wider">
                <span className="flex items-center gap-2">
                  <span>🎯</span> Mục tiêu đã đăng ký năm học
                </span>
                {honorsSummary.goalResult.isAccomplished && (
                  <span className="text-[10px] text-amber-800 font-bold bg-amber-200/70 px-2 py-0.5 rounded-lg border border-amber-300">
                    Đã hoàn thành
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-700 leading-relaxed italic">
                "{student.goals}"
              </p>
            </div>
          )}

          {student.talents && (
            <div
              className={`p-4 rounded-3xl bg-sky-50/70 border border-sky-200/70 space-y-1.5 ${
                !student.goals ? 'md:col-span-2' : ''
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-black text-sky-900 uppercase tracking-wider">
                <span>🎨</span> Năng khiếu & Sở thích nổi bật
              </div>
              <p className="text-xs text-slate-700 leading-relaxed italic">
                "{student.talents}"
              </p>
              <p className="text-[10.5px] text-sky-700/80 font-medium pt-1">
                Nhà trường và GVCN luôn khuyến khích em phát huy sở trường trong các hoạt động phong trào và Hội khỏe Phù Đổng.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
