import { seatingService } from '../services/seatingService';
import { studentService } from '../../students/services/studentService';
import { confirmDialog } from '../../../services/feedbackService';
import {
  writeCachedAssignments,
  persistModeAssignments,
} from '../utils/seatingLayoutHelpers';
import type { SeatLayout, SeatAssignmentWithStudent } from '../../../types/seating';

interface UseSeatingLayoutActionsParams {
  classId: string;
  viewMode: '2d' | '3d';
  layout: SeatLayout | null;
  setLayout: (layout: SeatLayout | null) => void;
  assignments2D: SeatAssignmentWithStudent[];
  assignments3D: SeatAssignmentWithStudent[];
  displayedAssignments: SeatAssignmentWithStudent[];
  setAssignments2D: (val: SeatAssignmentWithStudent[]) => void;
  setAssignments3D: (val: SeatAssignmentWithStudent[]) => void;
  setActiveWeekMode: (mode: 'odd' | 'even') => void;
  setIsLoading: (loading: boolean) => void;
  setIsSavingWeek: (saving: boolean) => void;
  pushUndoSnapshot: (snapshot: SeatAssignmentWithStudent[], description: string) => void;
  notifyToast: (msg: string, duration?: number, withUndo?: boolean) => void;
}

export const useSeatingLayoutActions = ({
  classId,
  viewMode,
  layout,
  setLayout,
  assignments2D,
  assignments3D,
  displayedAssignments,
  setAssignments2D,
  setAssignments3D,
  setActiveWeekMode,
  setIsLoading,
  setIsSavingWeek,
  pushUndoSnapshot,
  notifyToast,
}: UseSeatingLayoutActionsParams) => {
  const handleResetLayout = async () => {
    if (!layout) return;
    const students = await studentService.getStudents(classId);
    const confirmMsg =
      students.length === 0
        ? `Lớp hiện chưa có học sinh. Thầy có chắc chắn muốn làm mới toàn bộ lưới sơ đồ bàn học trống [Sơ đồ ${viewMode.toUpperCase()}]?`
        : `Thầy có chắc chắn muốn sắp xếp lại chỗ ngồi ${students.length} học sinh theo 4 Tổ cho [Sơ đồ ${viewMode.toUpperCase()}]?`;
    if (!(await confirmDialog(confirmMsg))) return;

    setIsLoading(true);
    try {
      const currentAssigns = viewMode === '3d' ? assignments3D : assignments2D;
      if (currentAssigns.length > 0) {
        pushUndoSnapshot([...currentAssigns], `[${viewMode.toUpperCase()}] sắp xếp lại 4 Tổ`);
      }

      if (students.length === 0) {
        if (viewMode === '3d') {
          setAssignments3D([]);
          await persistModeAssignments({
            classId,
            layoutId: layout.id,
            viewMode: '3d',
            assignments: [],
            contextLabel: 'làm trống 3D',
          });
        } else {
          await seatingService.clearClassAssignments(classId, layout.id);
          setAssignments2D([]);
          localStorage.removeItem(`seating_assignments_${classId}`);
        }
        setActiveWeekMode('odd');
        notifyToast(`✅ [Sơ đồ ${viewMode.toUpperCase()}] Đã làm mới lưới sơ đồ bàn học trống!`);
        return;
      }

      const defaultAssigns = await seatingService.seedDefaultAssignments(layout.id, students);
      if (viewMode === '3d') {
        const assigns3D = defaultAssigns.map((a) => ({
          ...a,
          id: a.id.includes('_3d') ? a.id : `${a.id}_3d`,
        }));
        setAssignments3D(assigns3D);
        await persistModeAssignments({
          classId,
          layoutId: layout.id,
          viewMode: '3d',
          assignments: assigns3D,
          contextLabel: 'đặt lại sơ đồ 3D',
        });
      } else {
        setAssignments2D(defaultAssigns);
        writeCachedAssignments(`seating_assignments_${classId}`, defaultAssigns);
      }

      setActiveWeekMode('odd');
      const otherTag = viewMode === '3d' ? '2D' : '3D';
      notifyToast(
        `✅ [Sơ đồ ${viewMode.toUpperCase()}] Đã sắp xếp lại ${students.length} học sinh theo 4 Tổ! (Sơ đồ ${otherTag} được giữ nguyên)`,
        4500,
        true
      );
    } catch (err) {
      console.error('Lỗi sắp xếp lại chỗ ngồi:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearLayout = async () => {
    if (!layout) return;
    const currentAssigns = viewMode === '3d' ? assignments3D : assignments2D;
    if (currentAssigns.length === 0) {
      notifyToast(`ℹ️ Sơ đồ bàn học [${viewMode.toUpperCase()}] hiện đã ở trạng thái trống!`);
      return;
    }

    const confirmed = await confirmDialog(
      `Thầy có chắc chắn muốn làm trống toàn bộ Sơ đồ ${viewMode.toUpperCase()}? Tất cả các bàn sẽ trở thành ghế trống (Sơ đồ ${viewMode === '3d' ? '2D' : '3D'} và danh sách học sinh vẫn được bảo toàn nguyên vẹn).`
    );
    if (!confirmed) return;

    setIsLoading(true);
    try {
      pushUndoSnapshot([...currentAssigns], `[${viewMode.toUpperCase()}] làm trống sơ đồ`);
      if (viewMode === '3d') {
        setAssignments3D([]);
        await persistModeAssignments({
          classId,
          layoutId: layout.id,
          viewMode: '3d',
          assignments: [],
          contextLabel: 'làm trống 3D',
        });
      } else {
        await seatingService.clearClassAssignments(classId, layout.id);
        setAssignments2D([]);
        localStorage.removeItem(`seating_assignments_${classId}`);
      }
      setActiveWeekMode('odd');
      notifyToast(`🧹 Đã làm trống sơ đồ [${viewMode.toUpperCase()}]!`, 4500, true);
    } catch (err) {
      console.error('Lỗi khi làm trống sơ đồ:', err);
      notifyToast('❌ Không thể làm trống sơ đồ. Vui lòng thử lại!');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveCurrentWeekAsBase = async () => {
    if (!layout) return;
    const confirmed = await confirmDialog({
      title: 'Lưu sơ đồ chính thức',
      message: `Thầy có chắc chắn muốn lưu sơ đồ dãy bàn Tuần Chẵn làm vị trí chính thức cho [Sơ đồ ${viewMode.toUpperCase()}]?`,
      confirmLabel: 'Lưu làm chính thức',
      variant: 'default',
    });
    if (!confirmed) return;

    setIsSavingWeek(true);
    try {
      if (viewMode === '3d') setAssignments3D(displayedAssignments);
      else setAssignments2D(displayedAssignments);

      await persistModeAssignments({
        classId,
        layoutId: layout.id,
        viewMode,
        assignments: displayedAssignments,
        contextLabel: 'lưu sơ đồ tuần mới',
      });

      setActiveWeekMode('odd');
      notifyToast(
        `✅ Đã lưu sơ đồ Tuần Chẵn làm vị trí chính thức cho [Sơ đồ ${viewMode.toUpperCase()}]!`
      );
    } catch (err) {
      console.error('Lỗi lưu sơ đồ tuần mới:', err);
      notifyToast('❌ Không thể lưu sơ đồ. Vui lòng thử lại!');
    } finally {
      setIsSavingWeek(false);
    }
  };

  const handleUpdateLayoutDimensions = async (newRows: number, newCols: number) => {
    if (!layout) return;
    setIsLoading(true);
    try {
      const updated = await seatingService.updateClassLayout(layout.id, classId, newRows, newCols);
      setLayout(updated);

      const currentAssigns = viewMode === '3d' ? assignments3D : assignments2D;
      pushUndoSnapshot([...currentAssigns], `cấu hình phòng học ${newCols / 2} Dãy • ${newRows} Bàn`);

      const validAssigns2D = assignments2D.filter((a) => a.rowIndex < newRows && a.colIndex < newCols);
      const validAssigns3D = assignments3D.filter((a) => a.rowIndex < newRows && a.colIndex < newCols);
      setAssignments2D(validAssigns2D);
      setAssignments3D(validAssigns3D);

      await Promise.all([
        persistModeAssignments({
          classId,
          layoutId: updated.id,
          viewMode: '2d',
          assignments: validAssigns2D,
          contextLabel: 'cập nhật kích thước 2D',
        }),
        persistModeAssignments({
          classId,
          layoutId: updated.id,
          viewMode: '3d',
          assignments: validAssigns3D,
          contextLabel: 'cập nhật kích thước 3D',
        }),
      ]);

      notifyToast(
        `✅ Đã lưu cấu hình phòng học: ${newCols / 2} Dãy • ${newRows} Bàn (${newCols * newRows} chỗ ngồi)!`
      );
    } catch (err) {
      console.error('Lỗi khi cập nhật kích thước phòng học:', err);
      notifyToast('❌ Không thể cập nhật phòng học. Vui lòng thử lại!');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSync3DFrom2D = async () => {
    if (!layout) return;
    const copy = assignments2D.map((a) => ({
      ...a,
      id: a.id.includes('_3d') ? a.id : `${a.id}_3d`,
    }));
    pushUndoSnapshot([...assignments3D], 'đồng bộ 3D từ 2D');
    setAssignments3D(copy);
    await persistModeAssignments({
      classId,
      layoutId: layout.id,
      viewMode: '3d',
      assignments: copy,
      contextLabel: 'đồng bộ 3D từ 2D',
    });
    notifyToast(
      '📋 Đã sao chép vị trí học sinh từ Sơ đồ 2D sang Sơ đồ 3D (Đã đồng bộ lên Cloud)!',
      4000,
      true
    );
  };

  const handleSync2DFrom3D = async () => {
    if (!layout) return;
    const copy = assignments3D.map((a) => ({
      ...a,
      id: a.id.replace('_3d', ''),
    }));
    pushUndoSnapshot([...assignments2D], 'đồng bộ 2D từ 3D');
    setAssignments2D(copy);
    await persistModeAssignments({
      classId,
      layoutId: layout.id,
      viewMode: '2d',
      assignments: copy,
      contextLabel: 'đồng bộ 2D từ 3D',
    });
    notifyToast('📋 Đã sao chép vị trí học sinh từ Sơ đồ 3D sang Sơ đồ 2D!', 4000, true);
  };

  return {
    handleResetLayout,
    handleClearLayout,
    handleSaveCurrentWeekAsBase,
    handleUpdateLayoutDimensions,
    handleSync3DFrom2D,
    handleSync2DFrom3D,
  };
};
