import { supabase } from '../../../services/supabaseClient';
import type { PointTransaction } from '../../../types/points';
import { sandboxService } from '../../sandbox/services/sandboxService';
import { getAcademicWeekInfo, getMondayForWeek } from '../../../utils/academicWeekUtils';
import { offlineSyncService } from '../../../services/offlineSyncService';
import {
  pointsCategoryService,
  type CreateCategoryParams,
  type UpdateCategoryParams,
} from './pointsCategoryService';
import {
  computeRankedGroupSummaries,
  type GroupPointsSummary,
  type GroupPointsSummaryFilter,
} from '../utils/pointsAggregationUtils';

export type {
  GroupPointsSummary,
  GroupPointsSummaryFilter,
  CreateCategoryParams,
  UpdateCategoryParams,
};

export interface CreateTransactionParams {
  classId: string;
  studentId?: string;
  studentIds?: string[];
  groupId?: string;
  targetType: 'student' | 'students' | 'group' | 'class';
  categoryId?: string;
  points: number;
  stars: number;
  reason: string;
  note?: string;
  occurredAt?: string;
}

const getLocalTransactions = (classId: string): PointTransaction[] => {
  try {
    const raw = localStorage.getItem(`gvcn_points_tx_${classId}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const saveLocalTransaction = (classId: string, tx: PointTransaction) => {
  try {
    const current = getLocalTransactions(classId);
    const next = [tx, ...current];
    localStorage.setItem(`gvcn_points_tx_${classId}`, JSON.stringify(next));
  } catch (e) {
    console.warn('Lỗi ghi cache sổ cái cục bộ:', e);
  }
};

export const pointsService = {
  getCategories: pointsCategoryService.getCategories,
  createCategory: pointsCategoryService.createCategory,
  updateCategory: pointsCategoryService.updateCategory,
  deleteCategory: pointsCategoryService.deleteCategory,

  /**
   * Lấy lịch sử các giao dịch cộng/trừ điểm thi đua gần nhất
   */
  async getRecentTransactions(classId: string, limit = 50): Promise<PointTransaction[]> {
    if (sandboxService.isSandboxActive()) {
      return sandboxService.getTransactions().slice(0, limit);
    }
    const localTxs = getLocalTransactions(classId);
    try {
      const { data, error } = await supabase
        .from('point_transactions')
        .select(`
          id,
          student_id,
          points,
          stars,
          reason,
          note,
          occurred_at,
          created_by,
          reversal_of_id,
          student:student_id (
            full_name,
            group:group_id (
              name
            )
          )
        `)
        .eq('class_id', classId)
        .order('occurred_at', { ascending: false })
        .limit(limit);

      if (!error && data) {
        const creatorMap: Record<string, string> = {
          '601dce7f-13e4-4680-b2f9-f86ed1a17079': 'Thầy Phan Văn Bộ (GVCN)',
          'dd877932-f537-412d-baf5-018ba482a1e3': 'Lê Ngọc Anh (Ban cán sự)',
        };

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const remoteTxs: PointTransaction[] = data.map((tx: any) => ({
          id: tx.id,
          studentId: tx.student_id,
          studentName: tx.student?.full_name || 'Học sinh',
          groupName: tx.student?.group?.name || undefined,
          points: tx.points,
          stars: tx.stars,
          reason: tx.reason,
          note: tx.note,
          occurredAt: tx.occurred_at,
          createdBy: creatorMap[tx.created_by] || tx.created_by || 'Thầy Phan Văn Bộ (GVCN)',
          reversalOfId: tx.reversal_of_id,
        }));

        const remoteIds = new Set(remoteTxs.map((t) => t.id));
        const merged = [...localTxs.filter((t) => !remoteIds.has(t.id)), ...remoteTxs];
        merged.sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime());
        return merged.slice(0, limit);
      }
    } catch {
      // Supabase offline
    }

    return localTxs.slice(0, limit);
  },

  /**
   * Tính tổng điểm và xếp hạng thi đua cho 4 Tổ trong lớp (hỗ trợ lọc theo Tuần hoặc Cả học kỳ)
   */
  async getGroupPointsSummary(
    classId: string,
    filter?: GroupPointsSummaryFilter
  ): Promise<GroupPointsSummary[]> {
    const targetWeek =
      filter?.period === 'week'
        ? filter.weekNumber || getAcademicWeekInfo(new Date()).weekNumber
        : null;

    if (sandboxService.isSandboxActive()) {
      const groups = sandboxService.getGroups();
      const students = sandboxService.getStudents();
      let txs = sandboxService.getTransactions();

      if (targetWeek !== null) {
        txs = txs.filter((tx) => {
          const w = getAcademicWeekInfo(new Date(tx.occurredAt)).weekNumber;
          return w === targetWeek;
        });
      }

      const studentToGroupMap = new Map<string, string>();
      students.forEach((s) => {
        if (s.groupId) studentToGroupMap.set(s.id, s.groupId);
      });

      return computeRankedGroupSummaries(
        groups.map((g) => ({ id: g.id, name: g.name, colorClass: g.colorClass })),
        studentToGroupMap,
        txs.map((tx) => ({ studentId: tx.studentId, points: tx.points, stars: tx.stars || 0 }))
      );
    }

    // 1. Lấy danh sách tổ
    const { data: groups, error: groupErr } = await supabase
      .from('groups')
      .select('id, name, color_class, order_index')
      .eq('class_id', classId)
      .order('order_index', { ascending: true });

    if (groupErr || !groups) {
      console.warn('Lỗi lấy danh sách tổ:', groupErr);
      return [];
    }

    // 2. Lấy học sinh để ánh xạ group_id
    const { data: students } = await supabase
      .from('students')
      .select('id, group_id')
      .eq('class_id', classId)
      .is('deleted_at', null);

    const studentToGroupMap = new Map<string, string>();
    students?.forEach((s) => {
      if (s.group_id) studentToGroupMap.set(s.id, s.group_id);
    });

    // 3. Lấy tất cả giao dịch điểm (kết hợp cả local transactions)
    let txQuery = supabase
      .from('point_transactions')
      .select('student_id, points, stars, occurred_at')
      .eq('class_id', classId);

    if (targetWeek !== null) {
      const monday = getMondayForWeek(targetWeek);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      sunday.setHours(23, 59, 59, 999);
      txQuery = txQuery
        .gte('occurred_at', monday.toISOString())
        .lte('occurred_at', sunday.toISOString());
    }

    const { data: txs } = await txQuery;

    let localTxs = getLocalTransactions(classId);
    if (targetWeek !== null) {
      localTxs = localTxs.filter((t) => {
        const w = getAcademicWeekInfo(new Date(t.occurredAt)).weekNumber;
        return w === targetWeek;
      });
    }

    // 4. Tổng hợp và xếp hạng các tổ
    const allTxs = [
      ...(txs || []).map((t) => ({ studentId: t.student_id, points: t.points, stars: t.stars })),
      ...localTxs.map((t) => ({ studentId: t.studentId, points: t.points, stars: t.stars })),
    ];

    return computeRankedGroupSummaries(
      groups.map((g) => ({ id: g.id, name: g.name, colorClass: g.color_class })),
      studentToGroupMap,
      allTxs
    );
  },

  /**
   * Ghi nhận giao dịch điểm mới (Append-only) cho Cá nhân, Tổ hoặc Cả lớp
   */
  async createTransaction(params: CreateTransactionParams) {
    if (sandboxService.isSandboxActive()) {
      const mockStudents = sandboxService.getStudents();
      let targetStudentIds: string[] = [];

      if (params.targetType === 'student' || params.targetType === 'students') {
        if (params.studentIds && params.studentIds.length > 0) {
          targetStudentIds = params.studentIds;
        } else if (params.studentId) {
          targetStudentIds = [params.studentId];
        }
      } else if (params.targetType === 'group') {
        targetStudentIds = mockStudents.filter((s) => s.groupId === params.groupId).map((s) => s.id);
      } else if (params.targetType === 'class') {
        targetStudentIds = mockStudents.map((s) => s.id);
      }

      const results = targetStudentIds.map((sid) => {
        const student = mockStudents.find((s) => s.id === sid);
        const tx: PointTransaction = {
          id: `tx-mock-${Date.now()}-${sid}`,
          studentId: sid,
          studentName: student?.fullName || 'Học sinh',
          groupName: student?.groupName,
          points: params.points,
          stars: params.stars || 0,
          reason: params.reason,
          note: params.note,
          occurredAt: params.occurredAt || new Date().toISOString(),
          createdBy: 'Thầy Phan Văn Bộ (GVCN)',
        };
        sandboxService.addTransaction(tx);
        return tx;
      });

      return results;
    }

    let userId: string | undefined = undefined;
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.id) userId = user.id;
    } catch {
      // Môi trường dev hoặc offline
    }

    let targetStudentIds: string[] = [];

    if (params.targetType === 'student' || params.targetType === 'students') {
      if (params.studentIds && params.studentIds.length > 0) {
        targetStudentIds = params.studentIds;
      } else if (params.studentId) {
        targetStudentIds = [params.studentId];
      } else {
        throw new Error('Chưa chọn học sinh nào');
      }
    } else if (params.targetType === 'group') {
      if (!params.groupId) throw new Error('Chưa chọn tổ');
      try {
        const { data: stds } = await supabase
          .from('students')
          .select('id')
          .eq('group_id', params.groupId)
          .is('deleted_at', null);
        targetStudentIds = stds?.map((s) => s.id) || [];
      } catch {
        targetStudentIds = [];
      }
    } else if (params.targetType === 'class') {
      try {
        const { data: stds } = await supabase
          .from('students')
          .select('id')
          .eq('class_id', params.classId)
          .is('deleted_at', null);
        targetStudentIds = stds?.map((s) => s.id) || [];
      } catch {
        targetStudentIds = [];
      }
    }

    if (targetStudentIds.length === 0) {
      throw new Error('Không tìm thấy học sinh nào để áp dụng điểm');
    }

    const occurredAt = params.occurredAt || new Date().toISOString();

    const rowsToInsert = targetStudentIds.map((sid) => ({
      class_id: params.classId,
      student_id: sid,
      category_id: params.categoryId || null,
      points: params.points,
      stars: params.stars,
      reason: params.reason,
      note: params.note || null,
      occurred_at: occurredAt,
      ...(userId ? { created_by: userId } : {}),
    }));

    try {
      const { data, error } = await supabase
        .from('point_transactions')
        .insert(rowsToInsert)
        .select();

      if (!error && data) {
        return data;
      }
    } catch (err) {
      console.warn('Lỗi ghi nhận điểm lên Supabase, chuyển sang lưu cục bộ:', err);
    }

    // Dự phòng lưu cục bộ khi chưa đăng nhập hoặc offline, đồng thời đưa vào hàng đợi Background Sync
    offlineSyncService.enqueuePointTransactions(
      rowsToInsert.map((r) => ({
        classId: r.class_id,
        studentId: r.student_id,
        categoryId: r.category_id,
        points: r.points,
        stars: r.stars,
        reason: r.reason,
        note: r.note,
        occurredAt: r.occurred_at,
      }))
    );

    const fallbackResults = rowsToInsert.map((r, idx) => {
      const tx: PointTransaction = {
        id: `local-tx-${Date.now()}-${idx}`,
        studentId: r.student_id,
        points: r.points,
        stars: r.stars,
        reason: r.reason,
        note: r.note || undefined,
        occurredAt: occurredAt,
        createdBy: userId || 'Thầy Phan Văn Bộ (GVCN)',
      };
      saveLocalTransaction(params.classId, tx);
      return tx;
    });

    return fallbackResults;
  },

  /**
   * Hoàn tác giao dịch điểm thi đua (Tạo bản ghi đảo ngược Reversal)
   */
  async reverseTransaction(transactionId: string, reason: string) {
    if (sandboxService.isSandboxActive()) {
      sandboxService.deleteTransaction(transactionId);
      return { id: `rev-${transactionId}`, success: true };
    }
    let userId: string | undefined = undefined;
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.id) userId = user.id;
    } catch {
      // Offline / dev
    }

    // 1. Cố gắng hoàn tác trên Supabase
    try {
      const { data: orig, error: fetchErr } = await supabase
        .from('point_transactions')
        .select('*')
        .eq('id', transactionId)
        .single();

      if (!fetchErr && orig) {
        const { data, error } = await supabase
          .from('point_transactions')
          .insert({
            class_id: orig.class_id,
            student_id: orig.student_id,
            category_id: orig.category_id,
            points: -orig.points,
            stars: -orig.stars,
            reason: `[HOÀN TÁC] ${reason} (Giao dịch gốc: ${orig.reason})`,
            note: reason,
            ...(userId ? { created_by: userId } : {}),
            reversal_of_id: orig.id,
          })
          .select()
          .single();

        if (!error && data) return data;
      }
    } catch (err) {
      console.warn('Lỗi hoàn tác trên Supabase:', err);
    }

    // 2. Dự phòng hoàn tác trong bộ nhớ cục bộ
    return null;
  },

  /**
   * Lấy danh mục tên người dùng (GVCN, Ban cán sự) để hiển thị tên thay vì mã UUID
   */
  async getProfilesMap(): Promise<Record<string, string>> {
    const defaultMap: Record<string, string> = {
      '601dce7f-13e4-4680-b2f9-f86ed1a17079': 'Thầy Phan Văn Bộ (GVCN)',
      'dd877932-f537-412d-baf5-018ba482a1e3': 'Lê Ngọc Anh (Lớp trưởng)',
    };
    try {
      const { data, error } = await supabase.from('profiles').select('id, full_name, system_role');
      if (!error && data) {
        data.forEach((p) => {
          defaultMap[p.id] = p.full_name;
        });
      }
    } catch {
      // Offline fallback
    }
    return defaultMap;
  },

  /**
   * Lắng nghe biến động điểm thi đua Realtime WebSockets 2 chiều (INSERT, UPDATE, DELETE)
   */
  subscribeToPoints(
    classId: string,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onTransactionChange: (payload: any) => void,
    onStatusChange?: (status: string) => void
  ) {
    const channelName = `realtime-points-${classId}-${Date.now()}`;

    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'point_transactions',
          filter: `class_id=eq.${classId}`,
        },
        (payload) => {
          onTransactionChange(payload);
        }
      )
      .subscribe((status) => {
        onStatusChange?.(status);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  },
};
