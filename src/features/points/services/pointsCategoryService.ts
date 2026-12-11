import { supabase } from '../../../services/supabaseClient';
import type { CategoryGroup, PointCategory } from '../../../types/points';
import { sandboxService } from '../../sandbox/services/sandboxService';
import { MOCK_POINT_CATEGORIES } from '../../sandbox/constants/mockClassData';

export interface CreateCategoryParams {
  classId: string;
  type: 'add' | 'subtract';
  categoryGroup: CategoryGroup;
  title: string;
  defaultPoints: number;
  defaultStars?: number;
}

export interface UpdateCategoryParams {
  title?: string;
  categoryGroup?: CategoryGroup;
  defaultPoints?: number;
  defaultStars?: number;
}

interface PointCategoryRow {
  id: string;
  type: string;
  category_group: string;
  title: string;
  default_points: number;
  default_stars: number;
}

const mapRowToPointCategory = (row: PointCategoryRow): PointCategory => ({
  id: row.id,
  type: row.type as 'add' | 'subtract',
  categoryGroup: (row.category_group === 'Đột xuất'
    ? 'Điểm thưởng'
    : row.category_group) as CategoryGroup,
  title: row.title,
  defaultPoints: row.default_points,
  defaultStars: row.default_stars,
});

export const pointsCategoryService = {
  /**
   * Lấy danh sách tiêu chí điểm thi đua chuẩn (kèm khử trùng lặp & bổ sung nhóm còn thiếu)
   */
  async getCategories(classId: string): Promise<PointCategory[]> {
    if (sandboxService.isSandboxActive()) {
      return sandboxService.getCategories();
    }
    const { data, error } = await supabase
      .from('point_categories')
      .select('*')
      .eq('class_id', classId)
      .order('category_group', { ascending: true });

    if (error || !data || data.length === 0) {
      console.warn('Lỗi tải tiêu chí thi đua hoặc CSDL trống, sử dụng danh mục mẫu chuẩn:', error);
      return MOCK_POINT_CATEGORIES;
    }

    const seen = new Set<string>();
    const uniqueList: PointCategory[] = [];

    (data as PointCategoryRow[]).forEach((c) => {
      const key = `${c.type}-${c.title?.trim().toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        uniqueList.push(mapRowToPointCategory(c));
      }
    });

    // Bổ sung tất cả các tiêu chí chuẩn mực còn thiếu từ danh mục 5 nhóm
    MOCK_POINT_CATEGORIES.forEach((item) => {
      const key = `${item.type}-${item.title.trim().toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        uniqueList.push(item);
      }
    });

    return uniqueList;
  },

  /**
   * Bổ sung thêm tiêu chí nề nếp thi đua mới vào CSDL
   */
  async createCategory(params: CreateCategoryParams): Promise<PointCategory> {
    const defaultStars = params.defaultStars ?? (params.type === 'add' ? params.defaultPoints : 0);
    const { data, error } = await supabase
      .from('point_categories')
      .insert({
        class_id: params.classId,
        type: params.type,
        category_group: params.categoryGroup,
        title: params.title.trim(),
        default_points: params.defaultPoints,
        default_stars: defaultStars,
      })
      .select()
      .single();

    if (error || !data) {
      console.warn('Lỗi lưu tiêu chí vào CSDL Supabase, sử dụng bộ nhớ cục bộ:', error);
      return {
        id: crypto.randomUUID(),
        type: params.type,
        categoryGroup: params.categoryGroup,
        title: params.title.trim(),
        defaultPoints: params.defaultPoints,
        defaultStars,
      };
    }

    return mapRowToPointCategory(data as PointCategoryRow);
  },

  /**
   * Cập nhật thông tin, điểm số và số sao của tiêu chí thi đua
   */
  async updateCategory(
    categoryId: string,
    params: UpdateCategoryParams
  ): Promise<PointCategory | null> {
    const updatePayload: Record<string, unknown> = {};
    if (params.title !== undefined) updatePayload.title = params.title.trim();
    if (params.categoryGroup !== undefined) updatePayload.category_group = params.categoryGroup;
    if (params.defaultPoints !== undefined) updatePayload.default_points = params.defaultPoints;
    if (params.defaultStars !== undefined) updatePayload.default_stars = params.defaultStars;

    const { data, error } = await supabase
      .from('point_categories')
      .update(updatePayload)
      .eq('id', categoryId)
      .select()
      .single();

    if (error || !data) {
      console.warn('Lỗi cập nhật tiêu chí trong CSDL Supabase:', error);
      return null;
    }

    return mapRowToPointCategory(data as PointCategoryRow);
  },

  /**
   * Xóa tiêu chí thi đua khỏi CSDL
   */
  async deleteCategory(categoryId: string): Promise<boolean> {
    const { error } = await supabase.from('point_categories').delete().eq('id', categoryId);

    if (error) {
      console.warn('Lỗi xóa tiêu chí khỏi CSDL:', error);
      return false;
    }
    return true;
  },
};
