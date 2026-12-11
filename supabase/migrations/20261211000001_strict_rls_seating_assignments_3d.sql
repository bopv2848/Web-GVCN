-- ============================================================================
-- MIGRATION: SIẾT CHẶT BẢO MẬT RLS ĐA LỚP (MULTI-TENANT) CHO BẢNG SEATING_ASSIGNMENTS_3D
-- Mục tiêu:
--   1. Gỡ bỏ chính sách mở rộng USING (true) / WITH CHECK (true) của bản khởi tạo 3D.
--   2. Đồng bộ chuẩn phân lập đa lớp & cách ly lớp thử nghiệm (is_demo_class) theo Migration 15.
--   3. Bổ sung Trigger kiểm tra ràng buộc chéo: Học sinh thuộc lớp nào chỉ được xếp vào sơ đồ 3D của lớp đó.
-- ============================================================================

ALTER TABLE public.seating_assignments_3d ENABLE ROW LEVEL SECURITY;

-- 1. Gỡ bỏ các chính sách cũ quá rộng (nếu tồn tại) và các chính sách trùng tên để đảm bảo idempotent
DROP POLICY IF EXISTS "Seating assignments 3d select" ON public.seating_assignments_3d;
DROP POLICY IF EXISTS "Seating assignments 3d mutate" ON public.seating_assignments_3d;
DROP POLICY IF EXISTS "Seating assignments 3d select multi_tenant" ON public.seating_assignments_3d;
DROP POLICY IF EXISTS "Seating assignments 3d mutate gvcn_only" ON public.seating_assignments_3d;

-- 2. Chính sách ĐỌC (SELECT): Chỉ cho phép xem sơ đồ 3D của lớp Demo, lớp 6A6 mặc định, hoặc lớp được phân quyền
CREATE POLICY "Seating assignments 3d select multi_tenant"
ON public.seating_assignments_3d
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.seat_layouts sl
    WHERE sl.id = layout_id AND (
      public.is_demo_class(sl.class_id)
      OR (auth.uid() IS NULL AND sl.class_id = '66666666-6666-6666-6666-666666666666'::uuid)
      OR sl.class_id IN (SELECT public.get_user_accessible_class_ids())
    )
  )
);

-- 3. Chính sách THÊM / SỬA / XÓA (ALL): Chỉ GVCN của đúng lớp đó, Admin, hoặc lớp Demo mới được thay đổi sơ đồ 3D
CREATE POLICY "Seating assignments 3d mutate gvcn_only"
ON public.seating_assignments_3d
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.seat_layouts sl
    WHERE sl.id = layout_id AND (
      public.is_demo_class(sl.class_id)
      OR (auth.uid() IS NOT NULL AND (public.is_class_gvcn(sl.class_id) OR public.is_admin()))
      OR (auth.uid() IS NULL AND sl.class_id = '66666666-6666-6666-6666-666666666666'::uuid)
    )
  )
) WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.seat_layouts sl
    WHERE sl.id = layout_id AND (
      public.is_demo_class(sl.class_id)
      OR (auth.uid() IS NOT NULL AND (public.is_class_gvcn(sl.class_id) OR public.is_admin()))
      OR (auth.uid() IS NULL AND sl.class_id = '66666666-6666-6666-6666-666666666666'::uuid)
    )
  )
);

-- 4. Trigger chống xếp nhầm học sinh của lớp khác vào sơ đồ 3D của lớp này
CREATE OR REPLACE FUNCTION public.check_seating_3d_student_class()
RETURNS TRIGGER AS $$
DECLARE
  v_layout_class_id UUID;
  v_student_class_id UUID;
BEGIN
  SELECT class_id INTO v_layout_class_id
  FROM public.seat_layouts
  WHERE id = NEW.layout_id;

  SELECT class_id INTO v_student_class_id
  FROM public.students
  WHERE id = NEW.student_id;

  IF v_layout_class_id IS NOT NULL
     AND v_student_class_id IS NOT NULL
     AND v_layout_class_id <> v_student_class_id THEN
    RAISE EXCEPTION 'BẢO MẬT DỮ LIỆU: Học sinh (ID: %) không thuộc lớp của sơ đồ 3D (Layout ID: %)!', NEW.student_id, NEW.layout_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_seating_3d_student_class ON public.seating_assignments_3d;
CREATE TRIGGER trg_seating_3d_student_class
BEFORE INSERT OR UPDATE ON public.seating_assignments_3d
FOR EACH ROW EXECUTE FUNCTION public.check_seating_3d_student_class();
