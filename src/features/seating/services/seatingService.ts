import { supabase } from '../../../services/supabaseClient';
import { studentService } from '../../students/services/studentService';
import { sandboxService } from '../../sandbox/services/sandboxService';
import {
  getCurrentSchoolWeek,
  rotateColIndex,
  rotateAssignments,
  analyzeInfectionClusters,
} from './seatingRotationAndMedicalService';
import {
  getClassSeatingConfig,
  updateClassSeatingConfig,
  syncToClassSettings,
  getClassroomElementsConfig,
  saveClassroomElementsConfig,
  subscribeToClassroomElements,
} from './seatingConfigService';
import type { Student } from '../../../types/student';
import type {
  SeatLayout,
  SeatAssignmentWithStudent,
  SeatingMedicalAnalysis,
  ClassroomElementsConfig,
} from '../../../types/seating';

interface RawSeatLayoutRow {
  id: string;
  class_id: string;
  layout_name: string;
  rows: number;
  cols: number;
  is_current: boolean;
  created_at: string;
}

interface RawSeatAssignmentRow {
  id?: string;
  layout_id: string;
  student_id: string;
  row_index: number;
  col_index: number;
  is_hidden?: boolean;
  created_at?: string;
}

const mapSeatLayout = (row: RawSeatLayoutRow): SeatLayout => ({
  id: row.id,
  classId: row.class_id,
  layoutName: row.layout_name,
  rows: row.rows,
  cols: row.cols,
  isCurrent: row.is_current,
  createdAt: row.created_at,
});

const buildLayoutName = (rows: number, cols: number): string =>
  cols === 6 ? `Sơ đồ Bàn học 3 Dãy (${rows} bàn)` : `Sơ đồ Bàn học 4 Dãy (${rows} bàn)`;

const readLocalLayoutDimensions = (classId: string): { rows: number; cols: number } => {
  const localDim = localStorage.getItem(`seating_layout_dimensions_${classId}`);
  let rows = 6;
  let cols = 8;
  if (localDim) {
    try {
      const parsed = JSON.parse(localDim);
      if (parsed.rows) rows = parsed.rows;
      if (parsed.cols) cols = parsed.cols;
    } catch {
      // Bỏ qua lỗi parse kích thước cục bộ
    }
  }
  return { rows, cols };
};

const mapAssignmentsWithStudentMap = (
  rows: RawSeatAssignmentRow[],
  studentMap: Map<string, Student>
): SeatAssignmentWithStudent[] =>
  rows
    .filter((a) => studentMap.has(a.student_id))
    .map((a, idx) => ({
      id: a.id || `temp-${idx}`,
      layoutId: a.layout_id,
      studentId: a.student_id,
      rowIndex: a.row_index,
      colIndex: a.col_index,
      isHidden: Boolean(a.is_hidden),
      createdAt: a.created_at,
      student: studentMap.get(a.student_id),
    }));

export const seatingService = {
  /**
   * Lấy hoặc tạo mới Sơ đồ Chỗ ngồi chính cho lớp (mặc định 6 Hàng x 8 Cột)
   */
  async getOrCreateClassLayout(classId: string): Promise<SeatLayout> {
    if (sandboxService.isSandboxActive()) {
      const { layout } = sandboxService.getSeating();
      if (layout) return layout;
    }
    try {
      const { data: existing, error } = await supabase
        .from('seat_layouts')
        .select('*')
        .eq('class_id', classId)
        .eq('is_current', true)
        .maybeSingle();

      if (existing && !error) {
        localStorage.setItem(
          `seating_layout_dimensions_${classId}`,
          JSON.stringify({ rows: existing.rows, cols: existing.cols })
        );
        return mapSeatLayout(existing as RawSeatLayoutRow);
      }

      const { rows: initRows, cols: initCols } = readLocalLayoutDimensions(classId);
      const { data: created, error: createError } = await supabase
        .from('seat_layouts')
        .insert({
          class_id: classId,
          layout_name: buildLayoutName(initRows, initCols),
          rows: initRows,
          cols: initCols,
          is_current: true,
        })
        .select()
        .single();

      if (createError) throw createError;
      return mapSeatLayout(created as RawSeatLayoutRow);
    } catch (err) {
      console.warn('Không thể nạp/tạo layout từ Supabase, dùng layout dự phòng:', err);
      const { rows: fallbackRows, cols: fallbackCols } = readLocalLayoutDimensions(classId);
      return {
        id: '6a600000-0000-0000-0003-000000000001',
        classId,
        layoutName: buildLayoutName(fallbackRows, fallbackCols),
        rows: fallbackRows,
        cols: fallbackCols,
        isCurrent: true,
        createdAt: new Date().toISOString(),
      };
    }
  },

  /**
   * Cập nhật kích thước phòng học (Số hàng/bàn và Số cột/dãy)
   */
  async updateClassLayout(
    layoutId: string,
    classId: string,
    rows: number,
    cols: number
  ): Promise<SeatLayout> {
    const layoutName = buildLayoutName(rows, cols);
    localStorage.setItem(`seating_layout_dimensions_${classId}`, JSON.stringify({ rows, cols }));

    if (sandboxService.isSandboxActive()) {
      const { layout } = sandboxService.getSeating();
      if (layout) {
        layout.rows = rows;
        layout.cols = cols;
        layout.layoutName = layoutName;
        return layout;
      }
    }

    try {
      const { data, error } = await supabase
        .from('seat_layouts')
        .update({ rows, cols, layout_name: layoutName })
        .eq('id', layoutId)
        .select()
        .single();

      if (error) {
        console.warn('Lỗi cập nhật seat_layouts trên Supabase:', error.message);
      }

      await this.syncToClassSettings(classId, { rows, cols });
      if (data) return mapSeatLayout(data as RawSeatLayoutRow);
    } catch (err) {
      console.warn('Không thể cập nhật seat_layouts trên Supabase:', err);
    }

    return {
      id: layoutId,
      classId,
      layoutName,
      rows,
      cols,
      isCurrent: true,
      createdAt: new Date().toISOString(),
    };
  },

  /**
   * Lấy danh sách phân công chỗ ngồi 2D kèm hồ sơ học sinh
   */
  async getSeatAssignmentsWithStudents(
    layoutId: string,
    classId: string
  ): Promise<SeatAssignmentWithStudent[]> {
    if (sandboxService.isSandboxActive()) {
      const { assignments } = sandboxService.getSeating();
      const students = sandboxService.getStudents();
      if (students.length === 0) return [];
      const studentMap = new Map<string, Student>(students.map((s) => [s.id, s]));

      return (assignments || [])
        .filter((a) => studentMap.has(a.studentId))
        .map((a) => ({
          id: a.id,
          layoutId: a.layoutId,
          studentId: a.studentId,
          rowIndex: a.rowIndex,
          colIndex: a.colIndex,
          isHidden: a.isHidden,
          createdAt: a.createdAt,
          student: studentMap.get(a.studentId),
        }));
    }

    try {
      const students = await studentService.getStudents(classId);
      if (students.length === 0) return [];
      const studentMap = new Map<string, Student>(students.map((s) => [s.id, s]));

      const { data: assignments, error: assignError } = await supabase
        .from('seat_assignments')
        .select('*')
        .eq('layout_id', layoutId);

      if (assignError) {
        console.warn('Lỗi truy vấn seat_assignments từ Supabase:', assignError.message);
      }

      return mapAssignmentsWithStudentMap(
        (assignments as RawSeatAssignmentRow[]) || [],
        studentMap
      );
    } catch (err) {
      console.warn('Lỗi trong getSeatAssignmentsWithStudents:', err);
      return [];
    }
  },

  /**
   * Lấy danh sách phân công chỗ ngồi độc lập của Sơ đồ 3D từ Supabase Cloud
   */
  async getSeatAssignments3DWithStudents(
    layoutId: string,
    classId: string
  ): Promise<SeatAssignmentWithStudent[]> {
    if (sandboxService.isSandboxActive()) return [];
    try {
      const students = await studentService.getStudents(classId);
      if (students.length === 0) return [];
      const studentMap = new Map<string, Student>(students.map((s) => [s.id, s]));

      const { data: assignments, error: assignError } = await supabase
        .from('seating_assignments_3d')
        .select('*')
        .eq('layout_id', layoutId);

      if (assignError) {
        console.warn(
          'Truy vấn seating_assignments_3d từ Supabase (fallback về local nếu bảng chưa tạo):',
          assignError.message
        );
        return [];
      }

      if (!assignments || assignments.length === 0) return [];
      return mapAssignmentsWithStudentMap(assignments as RawSeatAssignmentRow[], studentMap);
    } catch (err) {
      console.warn('Lỗi trong getSeatAssignments3DWithStudents:', err);
      return [];
    }
  },

  /**
   * Tự động khởi tạo xếp chỗ ngồi cho học sinh theo 4 Tổ
   */
  async seedDefaultAssignments(
    layoutId: string,
    students: Student[]
  ): Promise<SeatAssignmentWithStudent[]> {
    const groupColMap: Record<string, [number, number]> = {
      'Tổ 4': [0, 1],
      'Tổ 3': [2, 3],
      'Tổ 2': [4, 5],
      'Tổ 1': [6, 7],
    };
    const groupRowsCounter: Record<string, number> = {
      'Tổ 4': 0,
      'Tổ 3': 0,
      'Tổ 2': 0,
      'Tổ 1': 0,
    };

    const newRows: RawSeatAssignmentRow[] = students.map((s) => {
      const gName = s.groupName || 'Tổ 1';
      const cols = groupColMap[gName] || [6, 7];
      const count = groupRowsCounter[gName] || 0;
      const rowIndex = Math.floor(count / 2);
      const colIndex = count % 2 === 0 ? cols[0] : cols[1];
      groupRowsCounter[gName] = count + 1;

      return {
        layout_id: layoutId,
        student_id: s.id,
        row_index: Math.min(rowIndex, 5),
        col_index: colIndex,
        is_hidden: false,
      };
    });

    const studentMap = new Map<string, Student>(students.map((s) => [s.id, s]));
    try {
      const { data: inserted, error } = await supabase
        .from('seat_assignments')
        .upsert(newRows, { onConflict: 'layout_id,row_index,col_index' })
        .select();

      if (error) {
        console.warn('Lưu phân công chỗ ngồi mặc định:', error);
      }

      const sourceList =
        inserted && inserted.length > 0 ? (inserted as RawSeatAssignmentRow[]) : newRows;
      return mapAssignmentsWithStudentMap(sourceList, studentMap);
    } catch (err) {
      console.warn('Lỗi upsert seat_assignments, dùng danh sách tính toán:', err);
      return mapAssignmentsWithStudentMap(newRows, studentMap);
    }
  },

  /**
   * Hoán đổi vị trí giữa 2 học sinh hoặc di chuyển học sinh vào ghế trống (kỹ thuật 3 bước Pivot)
   */
  async swapOrMoveSeats(
    _layoutId: string,
    sourceAssignment: SeatAssignmentWithStudent,
    targetRow: number,
    targetCol: number,
    targetAssignment?: SeatAssignmentWithStudent
  ): Promise<void> {
    if (sandboxService.isSandboxActive()) {
      const { assignments } = sandboxService.getSeating();
      const next = assignments.map((a) => {
        if (a.id === sourceAssignment.id) {
          return { ...a, rowIndex: targetRow, colIndex: targetCol };
        }
        if (targetAssignment && a.id === targetAssignment.id) {
          return {
            ...a,
            rowIndex: sourceAssignment.rowIndex,
            colIndex: sourceAssignment.colIndex,
          };
        }
        return a;
      });
      sandboxService.saveSeatingAssignments(next);
      return;
    }

    if (targetAssignment && targetAssignment.studentId) {
      const { error: err1 } = await supabase
        .from('seat_assignments')
        .update({ row_index: -1, col_index: -1 })
        .eq('id', sourceAssignment.id);
      if (err1) throw err1;

      const { error: err2 } = await supabase
        .from('seat_assignments')
        .update({
          row_index: sourceAssignment.rowIndex,
          col_index: sourceAssignment.colIndex,
        })
        .eq('id', targetAssignment.id);

      if (err2) {
        await supabase
          .from('seat_assignments')
          .update({
            row_index: sourceAssignment.rowIndex,
            col_index: sourceAssignment.colIndex,
          })
          .eq('id', sourceAssignment.id);
        throw err2;
      }

      const { error: err3 } = await supabase
        .from('seat_assignments')
        .update({ row_index: targetRow, col_index: targetCol })
        .eq('id', sourceAssignment.id);
      if (err3) throw err3;
    } else {
      const { error } = await supabase
        .from('seat_assignments')
        .update({ row_index: targetRow, col_index: targetCol })
        .eq('id', sourceAssignment.id);
      if (error) throw error;
    }
  },

  /**
   * Lưu toàn bộ danh sách chỗ ngồi 2D mới lên Supabase
   */
  async saveAllAssignments(
    layoutId: string,
    assignments: SeatAssignmentWithStudent[]
  ): Promise<void> {
    if (sandboxService.isSandboxActive()) {
      sandboxService.saveSeatingAssignments(
        assignments.map((a) => ({
          id: a.id,
          layoutId: a.layoutId,
          studentId: a.studentId,
          rowIndex: a.rowIndex,
          colIndex: a.colIndex,
          isHidden: a.isHidden || false,
          createdAt: a.createdAt,
        }))
      );
      return;
    }

    const { error: delError } = await supabase
      .from('seat_assignments')
      .delete()
      .eq('layout_id', layoutId);
    if (delError) throw delError;

    if (assignments.length === 0) return;

    const rowsToInsert = assignments.map((a) => ({
      layout_id: layoutId,
      student_id: a.studentId,
      row_index: a.rowIndex,
      col_index: a.colIndex,
      is_hidden: a.isHidden || false,
    }));

    const { error: insError } = await supabase.from('seat_assignments').insert(rowsToInsert);
    if (insError) throw insError;
  },

  /**
   * Lưu toàn bộ danh sách phân công chỗ ngồi 3D lên Supabase Cloud
   */
  async saveAllAssignments3D(
    layoutId: string,
    assignments: SeatAssignmentWithStudent[]
  ): Promise<void> {
    if (sandboxService.isSandboxActive()) return;

    try {
      const { error: delError } = await supabase
        .from('seating_assignments_3d')
        .delete()
        .eq('layout_id', layoutId);

      if (delError) {
        console.warn(
          'Lỗi dọn dẹp phân công 3D cũ (có thể chưa chạy SQL tạo bảng):',
          delError.message
        );
        return;
      }

      if (assignments.length === 0) return;

      const rowsToInsert = assignments.map((a) => ({
        layout_id: layoutId,
        student_id: a.studentId,
        row_index: a.rowIndex,
        col_index: a.colIndex,
        is_hidden: a.isHidden || false,
      }));

      const { error: insError } = await supabase
        .from('seating_assignments_3d')
        .insert(rowsToInsert);
      if (insError) {
        console.warn('Lỗi chèn phân công 3D lên Supabase:', insError.message);
      }
    } catch (err) {
      console.warn('Lỗi lưu sơ đồ 3D lên Supabase Cloud:', err);
    }
  },

  /**
   * Xóa sạch toàn bộ phân công chỗ ngồi của lớp (cả 2D và 3D)
   */
  async clearClassAssignments(classId: string, layoutId?: string): Promise<void> {
    try {
      localStorage.removeItem(`seating_assignments_${classId}`);
      localStorage.removeItem(`seating_assignments_3d_${classId}`);
    } catch {
      // ignore
    }

    if (sandboxService.isSandboxActive()) {
      sandboxService.saveSeatingAssignments([]);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('gvcn:seating-reset', { detail: { classId } }));
      }
      return;
    }

    try {
      if (layoutId) {
        const { error } = await supabase
          .from('seat_assignments')
          .delete()
          .eq('layout_id', layoutId);
        if (error) console.warn('Lỗi xóa seat_assignments theo layoutId:', error.message);

        const { error: error3d } = await supabase
          .from('seating_assignments_3d')
          .delete()
          .eq('layout_id', layoutId);
        if (error3d) console.warn('Lỗi xóa seating_assignments_3d theo layoutId:', error3d.message);
      } else {
        const { data: layouts, error: layoutError } = await supabase
          .from('seat_layouts')
          .select('id')
          .eq('class_id', classId);

        if (!layoutError && layouts && layouts.length > 0) {
          const layoutIds = layouts.map((l) => l.id);
          const { error } = await supabase
            .from('seat_assignments')
            .delete()
            .in('layout_id', layoutIds);
          if (error) console.warn('Lỗi xóa seat_assignments theo classId:', error.message);

          const { error: error3d } = await supabase
            .from('seating_assignments_3d')
            .delete()
            .in('layout_id', layoutIds);
          if (error3d) {
            console.warn('Lỗi xóa seating_assignments_3d theo classId:', error3d.message);
          }
        }
      }
    } catch (err) {
      console.warn('Lỗi trong clearClassAssignments:', err);
    } finally {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('gvcn:seating-reset', { detail: { classId } }));
      }
    }
  },

  getCurrentSchoolWeek,
  rotateColIndex,

  rotateAssignments(
    assignments: SeatAssignmentWithStudent[],
    totalCols: number = 8
  ): SeatAssignmentWithStudent[] {
    return rotateAssignments(assignments, totalCols);
  },

  analyzeInfectionClusters(
    assignments: SeatAssignmentWithStudent[],
    sickStudentIds: Set<string>
  ): SeatingMedicalAnalysis {
    return analyzeInfectionClusters(assignments, sickStudentIds);
  },

  getClassSeatingConfig,
  syncToClassSettings,

  async updateClassSeatingConfig(
    classId: string,
    updates: { rotationEnabled?: boolean; schoolYearStartDate?: string }
  ): Promise<void> {
    await updateClassSeatingConfig(classId, updates, (id, u) => this.syncToClassSettings(id, u));
  },

  async getSeatingRotationConfig(classId: string): Promise<boolean> {
    const config = await this.getClassSeatingConfig(classId);
    return config.rotationEnabled;
  },

  async updateSeatingRotationConfig(classId: string, enabled: boolean): Promise<void> {
    await this.updateClassSeatingConfig(classId, { rotationEnabled: enabled });
  },

  getClassroomElementsConfig(classId: string): Promise<ClassroomElementsConfig | null> {
    return getClassroomElementsConfig(classId);
  },

  saveClassroomElementsConfig(
    classId: string,
    config: ClassroomElementsConfig
  ): Promise<boolean> {
    return saveClassroomElementsConfig(classId, config);
  },

  subscribeToClassroomElements,
};
