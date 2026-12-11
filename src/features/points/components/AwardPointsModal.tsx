import React, { useState } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import type { PointCategory } from '../../../types/points';
import type { Student, Group } from '../../../types/student';
import type { GroupPointsSummary } from '../services/pointsService';
import { useAwardPointsForm } from '../hooks/useAwardPointsForm';
import { AwardTargetSelector } from './AwardTargetSelector';
import { AwardCriteriaGrid } from './AwardCriteriaGrid';
import { EditCriteriaForm } from './EditCriteriaForm';
import { AwardLivePreviewBadge } from './AwardLivePreviewBadge';
import { cn } from '../../../utils/cn';

interface AwardPointsModalProps {
  isOpen: boolean;
  onClose: () => void;
  classId: string;
  onSuccess: () => void;
  students: Student[];
  groups: Group[];
  categories: PointCategory[];
  groupSummaries?: GroupPointsSummary[];
  onCategoryAdded?: (newCategory: PointCategory) => void;
  onCategoryUpdated?: (updatedCategory: PointCategory) => void;
}

export const AwardPointsModal: React.FC<AwardPointsModalProps> = ({
  isOpen,
  onClose,
  classId,
  onSuccess,
  students,
  groups,
  categories,
  groupSummaries,
  onCategoryAdded,
  onCategoryUpdated,
}) => {
  const {
    targetType,
    setTargetType,
    selectedStudentId,
    setSelectedStudentId,
    selectedStudentIds,
    handleToggleStudent,
    handleSelectAllFiltered,
    handleClearSelectedStudents,
    selectedGroupId,
    setSelectedGroupId,
    activeCategories,
    selectedAddCategoryIds,
    selectedSubCategoryIds,
    isCustomAdd,
    isCustomSub,
    editingCategory,
    setEditingCategory,
    categorySuccessMessage,
    pointType,
    points,
    setPoints,
    stars,
    setStars,
    reason,
    setReason,
    note,
    setNote,
    isLoading,
    errorMessage,
    reasonInputRef,
    handleToggleCategory,
    handleCategoryCreated,
    handleCategoryUpdated,
    handleDeleteCategory,
    handleSelectCustomCategory,
    handleClearCategories,
    handleSwitchPointType,
    handleSubmit,
    localCategories,
    selectedWeek,
    setSelectedWeek,
    selectedDay,
    setSelectedDay,
    handleResetToToday,
    schoolWeekDays,
    computedOccurredDate,
    currentAcademicWeek,
  } = useAwardPointsForm({
    classId,
    isOpen,
    onClose,
    onSuccess,
    students,
    groups,
    categories,
    onCategoryAdded,
    onCategoryUpdated,
  });

  // Chế độ 2 cột chia đôi màn hình (mặc định bật trên máy tính / desktop)
  const [isTwoColumnMode, setIsTwoColumnMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const saved = localStorage.getItem('gvcn_points_split_view');
    if (saved !== null) return saved === 'true';
    return window.innerWidth >= 1024;
  });

  const handleToggleColumnMode = (mode: boolean) => {
    setIsTwoColumnMode(mode);
    if (typeof window !== 'undefined') {
      localStorage.setItem('gvcn_points_split_view', String(mode));
    }
  };

  const isRealTimeSelection =
    selectedWeek === currentAcademicWeek.weekNumber &&
    selectedDay ===
      (new Date().getDay() >= 1 && new Date().getDay() <= 5 ? new Date().getDay() + 1 : 6);

  // Khung chọn thời gian (Tuần học & Thứ 2 đến Thứ 6)
  const renderTimePicker = () => (
    <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-blue-50/70 via-indigo-50/40 to-slate-50 border border-blue-200/80 shadow-2xs space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-blue-100 pb-2.5">
        <div className="flex items-center gap-2">
          <span className="flex items-center justify-center w-7 h-7 rounded-xl bg-blue-600 text-white text-xs shadow-xs">
            📅
          </span>
          <div>
            <h4 className="text-xs sm:text-sm font-black text-slate-850 uppercase tracking-wide">
              Thời Gian Chấm Điểm (Tuần & Thứ)
            </h4>
            <p className="text-[11px] text-slate-500 font-medium">
              Tự động đồng bộ theo giờ thực tế • Bấm chọn thứ khác để chấm bù
            </p>
          </div>
        </div>

        {/* Bộ chọn Tuần học */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="text-xs font-bold text-slate-600 shrink-0">Tuần học:</span>
          <select
            value={selectedWeek}
            onChange={(e) => setSelectedWeek(Number(e.target.value))}
            className="px-3 py-1.5 rounded-xl border border-blue-200 text-xs font-black text-blue-900 bg-white shadow-2xs focus:border-blue-500 outline-none cursor-pointer"
          >
            {Array.from({ length: 35 }, (_, idx) => idx + 1).map((w) => (
              <option key={w} value={w}>
                Tuần {w} {w === currentAcademicWeek.weekNumber ? '(Hiện tại)' : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Danh sách 5 ngày học trong tuần: Thứ 2 đến Thứ 6 */}
      <div>
        <div className="text-[11px] font-bold text-slate-500 mb-1.5 flex items-center justify-between">
          <span>Chọn Thứ ghi nhận điểm:</span>
          <div className="flex items-center gap-2">
            {!isRealTimeSelection && (
              <button
                type="button"
                onClick={handleResetToToday}
                className="px-2.5 py-1 rounded-lg text-xs font-black bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 transition-all cursor-pointer flex items-center gap-1 shadow-2xs active:scale-95 animate-pulse"
                title="Khôi phục nhanh về Thứ và Tuần thực tế hôm nay"
              >
                <span>⚡ Hôm nay</span>
              </button>
            )}
            <span className={cn('text-xs font-bold', isRealTimeSelection ? 'text-emerald-700' : 'text-blue-700')}>
              {isRealTimeSelection ? '⚡ Đang chọn đúng ngày thực tế' : '✍️ Chế độ chấm bù'}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
          {schoolWeekDays.map((item) => {
            const isSelected = selectedDay === item.day;
            return (
              <button
                key={item.day}
                type="button"
                onClick={() => setSelectedDay(item.day)}
                className={cn(
                  'py-2 px-1 sm:px-2 rounded-xl text-center transition-all cursor-pointer border flex flex-col items-center justify-center gap-0.5',
                  isSelected
                    ? 'bg-blue-600 text-white border-blue-700 shadow-sm shadow-blue-500/20 scale-[1.02]'
                    : 'bg-white text-slate-700 border-slate-200/90 hover:bg-blue-50/60 hover:border-blue-300'
                )}
              >
                <div className="flex items-center gap-1">
                  <span className="text-xs sm:text-sm font-black">{item.name}</span>
                  {item.isToday && (
                    <span
                      className={cn(
                        'w-2 h-2 rounded-full',
                        isSelected ? 'bg-amber-300' : 'bg-emerald-500'
                      )}
                      title="Hôm nay"
                    />
                  )}
                </div>
                <span
                  className={cn(
                    'text-[10px] font-bold',
                    isSelected ? 'text-blue-100' : 'text-slate-400'
                  )}
                >
                  {item.dateStr}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dòng xác nhận thời gian chi tiết */}
      <div className="pt-1 flex items-center justify-between text-[11px] text-slate-600">
        <span className="flex items-center gap-1.5 font-medium">
          <span>⏱️</span>
          <span>
            Sẽ ghi vào sổ cái: <strong className="text-blue-900 font-bold">
              {schoolWeekDays.find((d) => d.day === selectedDay)?.name || `Thứ ${selectedDay}`}, ngày {schoolWeekDays.find((d) => d.day === selectedDay)?.fullDateStr} (Tuần {selectedWeek})
            </strong>
          </span>
        </span>
        <span className="text-slate-400 hidden sm:inline">
          {computedOccurredDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </div>
  );

  // Khung tùy chỉnh Điểm, Sao, Lý do & Ghi chú
  const renderPointDetails = () => (
    <div className="space-y-3.5">
      {/* Hình thức Thưởng / Phạt & Điểm số */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-1">Hình thức:</label>
          <select
            value={pointType}
            onChange={(e) => handleSwitchPointType(e.target.value as 'add' | 'subtract')}
            className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-black outline-none transition-colors ${
              pointType === 'add'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-rose-300 bg-rose-50 text-rose-800'
            }`}
          >
            <option value="add">➕ Cộng thưởng</option>
            <option value="subtract">➖ Trừ vi phạm</option>
          </select>
        </div>

        <div>
          <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-1">Điểm thi đua:</label>
          <input
            type="number"
            min={1}
            max={100}
            value={points}
            onChange={(e) => setPoints(Number(e.target.value))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-bold text-slate-800 outline-none focus:border-primary"
          />
        </div>

        <div>
          <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-1">Sao ⭐:</label>
          <input
            type="number"
            min={0}
            max={50}
            value={stars}
            onChange={(e) => setStars(Number(e.target.value))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-bold text-slate-800 outline-none focus:border-primary"
          />
        </div>
      </div>

      {/* Nội dung lý do */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="text-xs sm:text-sm font-bold text-slate-700">
            Lý do ghi nhận:
          </label>
          {(isCustomAdd || isCustomSub) && (
            <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-md border border-amber-200">
              ✍️ Chế độ nhập tự do (Tiêu chí khác)
            </span>
          )}
        </div>
        <input
          ref={reasonInputRef}
          type="text"
          required
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={
            pointType === 'add'
              ? 'VD: Giúp đỡ bạn học tiến bộ, Nhặt được của rơi, Phát biểu bài...'
              : 'VD: Đi học trễ, Không làm bài tập, Nói chuyện riêng...'
          }
          className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-bold text-slate-800 focus:border-primary outline-none"
        />
      </div>

      {/* Ghi chú thêm */}
      <div>
        <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-1">
          Ghi chú chi tiết (Tùy chọn):
        </label>
        <textarea
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Thêm thông tin hoặc người làm chứng..."
          className="w-full px-4 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-700 outline-none resize-none"
        />
      </div>
    </div>
  );

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Chấm Điểm Nề Nếp & Thi Đua"
        size="full"
        allowFullscreen={true}
        defaultFullscreen={true}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMessage && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-bold rounded-xl">
              ⚠️ {errorMessage}
            </div>
          )}

          {/* THANH ĐIỀU KHIỂN CHẾ ĐỘ XEM TRÊN MÀN HÌNH MÁY TÍNH */}
          <div className="flex items-center justify-between gap-2 p-2 sm:p-2.5 rounded-2xl bg-slate-50 border border-slate-200/90 shadow-2xs">
            <div className="flex items-center gap-2">
              <span className="text-sm">🗂️</span>
              <div>
                <span className="text-xs font-black text-slate-800">
                  Bố cục chấm điểm:
                </span>
                <span className="hidden sm:inline text-[11px] text-slate-500 font-medium ml-1.5">
                  {isTwoColumnMode
                    ? 'Nửa trái: Chọn học sinh theo Tổ • Nửa phải: Lưới 39 tiêu chí 5 nhóm'
                    : 'Hiển thị cuộn dọc 1 cột truyền thống'}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                data-testid="toggle-view-1col"
                onClick={() => handleToggleColumnMode(false)}
                className={cn(
                  'px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1',
                  !isTwoColumnMode
                    ? 'bg-slate-800 text-white shadow-2xs font-black'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                )}
                title="Xem theo 1 cột cuộn dọc truyền thống"
              >
                <span>📄</span>
                <span>1 Cột</span>
              </button>
              <button
                type="button"
                data-testid="toggle-view-2col"
                onClick={() => handleToggleColumnMode(true)}
                className={cn(
                  'px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1',
                  isTwoColumnMode
                    ? 'bg-blue-600 text-white shadow-2xs font-black'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                )}
                title="Chia đôi màn hình: Nửa trái chọn học sinh theo Tổ, Nửa phải lưới 39 tiêu chí"
              >
                <span>◫</span>
                <span>2 Cột chia đôi</span>
              </button>
            </div>
          </div>

          {/* NỘI DUNG CHÍNH (TÙY CHỌN 2 CỘT HOẶC 1 CỘT) */}
          {isTwoColumnMode ? (
            /* ===== CHẾ ĐỘ 2 CỘT CHIA ĐÔI MÀN HÌNH ===== */
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              {/* NỬA BÊN TRÁI (XL: 5 CỘT): DANH SÁCH HỌC SINH THEO TỔ & TỔNG KẾT ĐIỂM */}
              <div className="xl:col-span-5 space-y-4">
                <AwardTargetSelector
                  targetType={targetType}
                  setTargetType={setTargetType}
                  selectedStudentId={selectedStudentId}
                  setSelectedStudentId={setSelectedStudentId}
                  selectedStudentIds={selectedStudentIds}
                  handleToggleStudent={handleToggleStudent}
                  handleSelectAllFiltered={handleSelectAllFiltered}
                  handleClearSelectedStudents={handleClearSelectedStudents}
                  selectedGroupId={selectedGroupId}
                  setSelectedGroupId={setSelectedGroupId}
                  students={students}
                  groups={groups}
                  groupSummaries={groupSummaries}
                  isTwoColumnMode={true}
                />

                {/* Huy hiệu xem trước điểm số trực tiếp */}
                <AwardLivePreviewBadge
                  targetType={targetType}
                  selectedStudentId={selectedStudentId}
                  selectedStudentIds={selectedStudentIds}
                  selectedGroupId={selectedGroupId}
                  students={students}
                  groups={groups}
                  groupSummaries={groupSummaries}
                  localCategories={localCategories}
                  selectedAddCategoryIds={selectedAddCategoryIds}
                  selectedSubCategoryIds={selectedSubCategoryIds}
                  points={points}
                  stars={stars}
                  pointType={pointType}
                />
              </div>

              {/* NỬA BÊN PHẢI (XL: 7 CỘT): THỜI GIAN, LƯỚI 39 TIÊU CHÍ, ĐIỂM SỐ & GHI NHẬN */}
              <div className="xl:col-span-7 space-y-4">
                {/* 1. Khung Thời gian */}
                {renderTimePicker()}

                {/* 2. Lưới Tiêu chí thi đua 5 nhóm */}
                <AwardCriteriaGrid
                  classId={classId}
                  pointType={pointType}
                  onSwitchPointType={handleSwitchPointType}
                  activeCategories={activeCategories}
                  selectedAddCategoryIds={selectedAddCategoryIds}
                  selectedSubCategoryIds={selectedSubCategoryIds}
                  isCustomAdd={isCustomAdd}
                  isCustomSub={isCustomSub}
                  onToggleCategory={handleToggleCategory}
                  onSelectCustomCategory={handleSelectCustomCategory}
                  onClearCategories={handleClearCategories}
                  onEditCategory={(cat) => setEditingCategory(cat)}
                  onDeleteCategory={handleDeleteCategory}
                  onCategoryCreated={handleCategoryCreated}
                  categorySuccessMessage={categorySuccessMessage}
                  isTwoColumnMode={true}
                />

                {/* 3. Tùy chỉnh Điểm số, Sao & Lý do */}
                {renderPointDetails()}

                {/* Nút Ghi nhận vào sổ cái */}
                <div className="flex gap-2.5 pt-2 border-t border-slate-100 justify-end">
                  <Button type="button" variant="outline" size="md" onClick={onClose} className="px-5 py-2.5 text-xs sm:text-sm font-bold">
                    Hủy
                  </Button>
                  <Button type="submit" variant="primary" size="md" isLoading={isLoading} className="px-6 py-2.5 text-xs sm:text-sm font-black shadow-xs">
                    GHI NHẬN VÀO SỔ CÁI
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            /* ===== CHẾ ĐỘ 1 CỘT CUỘN DỌC TIÊU CHUẨN ===== */
            <div className="space-y-4 sm:space-y-5">
              {/* 1. Khung thời gian */}
              {renderTimePicker()}

              {/* 2. Chọn đối tượng & Học sinh theo Tổ */}
              <AwardTargetSelector
                targetType={targetType}
                setTargetType={setTargetType}
                selectedStudentId={selectedStudentId}
                setSelectedStudentId={setSelectedStudentId}
                selectedStudentIds={selectedStudentIds}
                handleToggleStudent={handleToggleStudent}
                handleSelectAllFiltered={handleSelectAllFiltered}
                handleClearSelectedStudents={handleClearSelectedStudents}
                selectedGroupId={selectedGroupId}
                setSelectedGroupId={setSelectedGroupId}
                students={students}
                groups={groups}
                groupSummaries={groupSummaries}
                isTwoColumnMode={false}
              />

              {/* 3. Lưới Tiêu chí thi đua 5 nhóm */}
              <AwardCriteriaGrid
                classId={classId}
                pointType={pointType}
                onSwitchPointType={handleSwitchPointType}
                activeCategories={activeCategories}
                selectedAddCategoryIds={selectedAddCategoryIds}
                selectedSubCategoryIds={selectedSubCategoryIds}
                isCustomAdd={isCustomAdd}
                isCustomSub={isCustomSub}
                onToggleCategory={handleToggleCategory}
                onSelectCustomCategory={handleSelectCustomCategory}
                onClearCategories={handleClearCategories}
                onEditCategory={(cat) => setEditingCategory(cat)}
                onDeleteCategory={handleDeleteCategory}
                onCategoryCreated={handleCategoryCreated}
                categorySuccessMessage={categorySuccessMessage}
                isTwoColumnMode={false}
              />

              {/* 4. Tùy chỉnh Điểm số, Sao & Lý do */}
              {renderPointDetails()}

              {/* 5. Khung Xem Trước Điểm Tổng Kết Trực Tiếp */}
              <AwardLivePreviewBadge
                targetType={targetType}
                selectedStudentId={selectedStudentId}
                selectedStudentIds={selectedStudentIds}
                selectedGroupId={selectedGroupId}
                students={students}
                groups={groups}
                groupSummaries={groupSummaries}
                localCategories={localCategories}
                selectedAddCategoryIds={selectedAddCategoryIds}
                selectedSubCategoryIds={selectedSubCategoryIds}
                points={points}
                stars={stars}
                pointType={pointType}
              />

              {/* 6. Footer Actions */}
              <div className="flex gap-2.5 pt-2 border-t border-slate-100 justify-end">
                <Button type="button" variant="outline" size="md" onClick={onClose} className="px-5 py-2.5 text-xs sm:text-sm font-bold">
                  Hủy
                </Button>
                <Button type="submit" variant="primary" size="md" isLoading={isLoading} className="px-6 py-2.5 text-xs sm:text-sm font-black shadow-xs">
                  GHI NHẬN VÀO SỔ CÁI
                </Button>
              </div>
            </div>
          )}
        </form>
      </Modal>

      {/* Modal Điều chỉnh điểm cộng, điểm trừ, số sao của tiêu chí - Component con EditCriteriaForm */}
      <EditCriteriaForm
        isOpen={Boolean(editingCategory)}
        onClose={() => setEditingCategory(null)}
        category={editingCategory}
        onCategoryUpdated={handleCategoryUpdated}
      />
    </>
  );
};