import { useState, useCallback } from 'react';
import { seatingPresetService } from '../services/seatingPresetService';
import { persistModeAssignments } from '../utils/seatingLayoutHelpers';
import type {
  SeatLayout,
  SeatAssignmentWithStudent,
  SeatingPreset,
  ClassroomElementsConfig,
} from '../../../types/seating';
import type { Student } from '../../../types/student';

interface UseSeatingPresetsParams {
  classId: string;
  viewMode: '2d' | '3d';
  layout: SeatLayout | null;
  assignments: SeatAssignmentWithStudent[];
  assignments2D: SeatAssignmentWithStudent[];
  assignments3D: SeatAssignmentWithStudent[];
  allClassStudents: Student[];
  setAssignments2D: (val: SeatAssignmentWithStudent[]) => void;
  setAssignments3D: (val: SeatAssignmentWithStudent[]) => void;
  setActiveWeekMode: (mode: 'odd' | 'even') => void;
  setIsLoading: (loading: boolean) => void;
  pushUndoSnapshot: (snapshot: SeatAssignmentWithStudent[], description: string) => void;
  notifyToast: (msg: string, duration?: number, withUndo?: boolean) => void;
}

export const useSeatingPresets = ({
  classId,
  viewMode,
  layout,
  assignments,
  assignments2D,
  assignments3D,
  allClassStudents,
  setAssignments2D,
  setAssignments3D,
  setActiveWeekMode,
  setIsLoading,
  pushUndoSnapshot,
  notifyToast,
}: UseSeatingPresetsParams) => {
  const [presets, setPresets] = useState<SeatingPreset[]>(() =>
    seatingPresetService.getPresets(classId)
  );
  const [isPresetsModalOpen, setIsPresetsModalOpen] = useState(false);

  const syncPresetsFromCloud = useCallback(() => {
    setPresets(seatingPresetService.getPresets(classId));
    seatingPresetService
      .fetchPresets(classId)
      .then((cloudPresets) => {
        setPresets(cloudPresets);
      })
      .catch((err) => {
        console.warn('Lỗi đồng bộ bản mẫu sơ đồ từ Supabase Cloud:', err);
      });
  }, [classId]);

  const handleSaveCurrentAsPreset = async (
    name: string,
    description: string,
    elementsConfig?: Partial<ClassroomElementsConfig>
  ) => {
    try {
      const newPreset = await seatingPresetService.savePreset(
        classId,
        name,
        description,
        assignments,
        elementsConfig
      );
      setPresets((prev) => [newPreset, ...prev.filter((p) => p.id !== newPreset.id)]);
      const dimsBadge = newPreset.elementsConfig ? ' (kèm kích thước bàn & cửa)' : '';
      notifyToast(
        `☁️ Đã lưu bản mẫu "${newPreset.name}"${dimsBadge} lên Supabase Cloud thành công!`
      );
    } catch (err) {
      console.error('Lỗi khi lưu bản mẫu sơ đồ:', err);
      notifyToast('❌ Lỗi khi lưu bản mẫu sơ đồ. Vui lòng thử lại!');
    }
  };

  const handleApplyPreset = async (preset: SeatingPreset) => {
    if (!layout) return;
    setIsLoading(true);

    const currentAssigns = viewMode === '3d' ? assignments3D : assignments2D;
    pushUndoSnapshot(
      [...currentAssigns],
      `[${viewMode.toUpperCase()}] áp dụng bản mẫu "${preset.name}"`
    );

    try {
      const newAssignments = seatingPresetService.convertPresetToAssignments(
        preset,
        allClassStudents,
        layout.id
      );

      if (viewMode === '3d') {
        const assigns3D = newAssignments.map((a) => ({
          ...a,
          id: a.id.includes('_3d') ? a.id : `${a.id}_3d`,
        }));
        setAssignments3D(assigns3D);
        await persistModeAssignments({
          classId,
          layoutId: layout.id,
          viewMode: '3d',
          assignments: assigns3D,
          contextLabel: 'áp dụng bản mẫu',
        });
      } else {
        setAssignments2D(newAssignments);
        await persistModeAssignments({
          classId,
          layoutId: layout.id,
          viewMode: '2d',
          assignments: newAssignments,
          contextLabel: 'áp dụng bản mẫu',
        });
      }

      setActiveWeekMode('odd');
      notifyToast(
        `✅ [Sơ đồ ${viewMode.toUpperCase()}] Đã áp dụng bản mẫu "${preset.name}" (${newAssignments.length} chỗ)!`,
        4500,
        true
      );
    } catch (err) {
      console.error('Lỗi khi áp dụng bản mẫu:', err);
      notifyToast('❌ Không thể áp dụng bản mẫu. Vui lòng thử lại!');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeletePreset = async (presetId: string) => {
    try {
      await seatingPresetService.deletePreset(classId, presetId);
      setPresets((prev) => prev.filter((p) => p.id !== presetId));
      notifyToast('🗑️ Đã xóa bản mẫu sơ đồ khỏi Cloud.');
    } catch (err) {
      console.error('Lỗi khi xóa bản mẫu sơ đồ:', err);
      notifyToast('❌ Lỗi khi xóa bản mẫu sơ đồ!');
    }
  };

  const handleUpdatePreset = async (presetId: string, name: string, description: string) => {
    try {
      const updated = await seatingPresetService.updatePreset(classId, presetId, name, description);
      if (updated) {
        setPresets((prev) => prev.map((p) => (p.id === presetId ? updated : p)));
        notifyToast(`✏️ Đã cập nhật bản mẫu "${updated.name}"!`);
      }
    } catch (err) {
      console.error('Lỗi khi cập nhật bản mẫu:', err);
      notifyToast('❌ Không thể cập nhật bản mẫu. Vui lòng thử lại!');
    }
  };

  return {
    presets,
    isPresetsModalOpen,
    setIsPresetsModalOpen,
    syncPresetsFromCloud,
    handleSaveCurrentAsPreset,
    handleApplyPreset,
    handleDeletePreset,
    handleUpdatePreset,
  };
};
