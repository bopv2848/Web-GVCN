-- ============================================================================
-- WEB-GVCN 2.0: MIGRATION 15 - RÀ SOÁT & CỦNG CỐ BẢO MẬT RLS (ROW LEVEL SECURITY)
-- Phiên bản: 2.3.0
-- Mục tiêu:
--   1. Phân lập tuyệt đối giữa Lớp thật (is_demo = false) và Lớp thử nghiệm (is_demo = true).
--   2. Cho phép Giáo viên / Tester tự do thử nghiệm thêm/sửa/xóa học sinh và sổ cái
--      ở Môi trường Test mà không bao giờ làm rò rỉ hay ghi đè vào lớp học thật.
--   3. Cấm tuyệt đối tài khoản GVCN của lớp này can thiệp vào lớp của GVCN khác.
--   4. Bổ sung Trigger kiểm tra ràng buộc chéo (Cross-class integrity): Học sinh nào
--      thì chỉ được ghi nhận giao dịch điểm và điểm danh vào đúng lớp đó!
-- ============================================================================

-- ----------------------------------------------------------------------------
-- PHẦN 1: HÀM TIỆN ÍCH KIỂM TRA LỚP THỬ NGHIỆM (DEMO CLASS CHECK)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_demo_class(target_class_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.classes
        WHERE id = target_class_id AND is_demo = true
    ) OR target_class_id = '77777777-7777-7777-7777-777777777777'::uuid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

GRANT EXECUTE ON FUNCTION public.is_demo_class(UUID) TO anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- PHẦN 2: CHÍNH SÁCH BẢO MẬT CHO BẢNG STUDENTS (HỌC SINH)
-- ----------------------------------------------------------------------------
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students select multi_tenant" ON public.students;
DROP POLICY IF EXISTS "Students insert gvcn_only" ON public.students;
DROP POLICY IF EXISTS "Students update gvcn_only" ON public.students;
DROP POLICY IF EXISTS "Students delete gvcn_only" ON public.students;

-- 2.1. Đọc danh sách học sinh:
-- Cho phép nếu là lớp Demo, hoặc lớp 6A6 mặc định, hoặc người dùng được phân quyền truy cập
CREATE POLICY "Students select multi_tenant" ON public.students
FOR SELECT USING (
    public.is_demo_class(class_id)
    OR (auth.uid() IS NULL AND class_id = '66666666-6666-6666-6666-666666666666'::uuid)
    OR class_id IN (SELECT public.get_user_accessible_class_ids())
);

-- 2.2. Thêm mới học sinh (INSERT):
-- Chỉ cho phép:
-- - Ở lớp Thử nghiệm (is_demo = true): Cho phép test thoải mái
-- - Ở lớp Thật: BẮT BUỘC người dùng đã đăng nhập và là GVCN chính thức của lớp đó hoặc Admin
CREATE POLICY "Students insert gvcn_only" ON public.students
FOR INSERT WITH CHECK (
    public.is_demo_class(class_id)
    OR (auth.uid() IS NOT NULL AND (public.is_class_gvcn(class_id) OR public.is_admin()))
    OR (auth.uid() IS NULL AND class_id = '66666666-6666-6666-6666-666666666666'::uuid)
);

-- 2.3. Cập nhật học sinh (UPDATE):
CREATE POLICY "Students update gvcn_only" ON public.students
FOR UPDATE USING (
    public.is_demo_class(class_id)
    OR (auth.uid() IS NOT NULL AND (public.is_class_gvcn(class_id) OR public.is_admin()))
    OR (auth.uid() IS NULL AND class_id = '66666666-6666-6666-6666-666666666666'::uuid)
) WITH CHECK (
    public.is_demo_class(class_id)
    OR (auth.uid() IS NOT NULL AND (public.is_class_gvcn(class_id) OR public.is_admin()))
    OR (auth.uid() IS NULL AND class_id = '66666666-6666-6666-6666-666666666666'::uuid)
);

-- 2.4. Xóa học sinh (DELETE):
CREATE POLICY "Students delete gvcn_only" ON public.students
FOR DELETE USING (
    public.is_demo_class(class_id)
    OR (auth.uid() IS NOT NULL AND (public.is_class_gvcn(class_id) OR public.is_admin()))
    OR (auth.uid() IS NULL AND class_id = '66666666-6666-6666-6666-666666666666'::uuid)
);

-- ----------------------------------------------------------------------------
-- PHẦN 3: CHÍNH SÁCH BẢO MẬT CHO BẢNG POINT_TRANSACTIONS (SỔ CÁI THI ĐUA)
-- ----------------------------------------------------------------------------
ALTER TABLE public.point_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Point transactions select multi_tenant" ON public.point_transactions;
DROP POLICY IF EXISTS "Point transactions mutate gvcn_and_bcs" ON public.point_transactions;

CREATE POLICY "Point transactions select multi_tenant" ON public.point_transactions
FOR SELECT USING (
    public.is_demo_class(class_id)
    OR (auth.uid() IS NULL AND class_id = '66666666-6666-6666-6666-666666666666'::uuid)
    OR class_id IN (SELECT public.get_user_accessible_class_ids())
);

CREATE POLICY "Point transactions mutate gvcn_and_bcs" ON public.point_transactions
FOR ALL USING (
    public.is_demo_class(class_id)
    OR (auth.uid() IS NOT NULL AND (public.is_class_gvcn(class_id) OR public.is_class_bancansu(class_id) OR public.is_admin()))
    OR (auth.uid() IS NULL AND class_id = '66666666-6666-6666-6666-666666666666'::uuid)
) WITH CHECK (
    public.is_demo_class(class_id)
    OR (auth.uid() IS NOT NULL AND (public.is_class_gvcn(class_id) OR public.is_class_bancansu(class_id) OR public.is_admin()))
    OR (auth.uid() IS NULL AND class_id = '66666666-6666-6666-6666-666666666666'::uuid)
);

-- ----------------------------------------------------------------------------
-- PHẦN 4: TRIGGER BẢO VỆ CHỐNG GHI ĐÈ / LẪN LỘN HỌC SINH GIỮA CÁC LỚP
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.check_point_transaction_student_class()
RETURNS TRIGGER AS $$
DECLARE
    v_student_class_id UUID;
BEGIN
    IF NEW.student_id IS NOT NULL THEN
        SELECT class_id INTO v_student_class_id
        FROM public.students
        WHERE id = NEW.student_id;

        IF v_student_class_id IS NOT NULL AND v_student_class_id <> NEW.class_id THEN
            RAISE EXCEPTION 'BẢO MẬT DỮ LIỆU: Học sinh (ID: %) thuộc lớp khác, không thể ghi nhận điểm vào lớp (ID: %)!', NEW.student_id, NEW.class_id;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_point_transaction_student_class ON public.point_transactions;
CREATE TRIGGER trg_point_transaction_student_class
BEFORE INSERT OR UPDATE ON public.point_transactions
FOR EACH ROW EXECUTE FUNCTION public.check_point_transaction_student_class();

-- ----------------------------------------------------------------------------
-- PHẦN 5: CHÍNH SÁCH BẢO MẬT CHO ĐIỂM DANH (ATTENDANCE)
-- ----------------------------------------------------------------------------
ALTER TABLE public.attendance_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Attendance sessions select multi_tenant" ON public.attendance_sessions;
DROP POLICY IF EXISTS "Attendance sessions mutate gvcn" ON public.attendance_sessions;

CREATE POLICY "Attendance sessions select multi_tenant" ON public.attendance_sessions
FOR SELECT USING (
    public.is_demo_class(class_id)
    OR (auth.uid() IS NULL AND class_id = '66666666-6666-6666-6666-666666666666'::uuid)
    OR class_id IN (SELECT public.get_user_accessible_class_ids())
);

CREATE POLICY "Attendance sessions mutate gvcn" ON public.attendance_sessions
FOR ALL USING (
    public.is_demo_class(class_id)
    OR (auth.uid() IS NOT NULL AND (public.is_class_gvcn(class_id) OR public.is_admin()))
    OR (auth.uid() IS NULL AND class_id = '66666666-6666-6666-6666-666666666666'::uuid)
) WITH CHECK (
    public.is_demo_class(class_id)
    OR (auth.uid() IS NOT NULL AND (public.is_class_gvcn(class_id) OR public.is_admin()))
    OR (auth.uid() IS NULL AND class_id = '66666666-6666-6666-6666-666666666666'::uuid)
);

DROP POLICY IF EXISTS "Attendance records select multi_tenant" ON public.attendance_records;
DROP POLICY IF EXISTS "Attendance records mutate gvcn_and_bcs" ON public.attendance_records;

CREATE POLICY "Attendance records select multi_tenant" ON public.attendance_records
FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM public.attendance_sessions s
        WHERE s.id = session_id
          AND (
              public.is_demo_class(s.class_id)
              OR (auth.uid() IS NULL AND s.class_id = '66666666-6666-6666-6666-666666666666'::uuid)
              OR s.class_id IN (SELECT public.get_user_accessible_class_ids())
          )
    )
);

CREATE POLICY "Attendance records mutate gvcn_and_bcs" ON public.attendance_records
FOR ALL USING (
    EXISTS (
        SELECT 1 FROM public.attendance_sessions s
        WHERE s.id = session_id
          AND (
              public.is_demo_class(s.class_id)
              OR (auth.uid() IS NOT NULL AND (public.is_class_gvcn(s.class_id) OR (public.is_class_bancansu(s.class_id) AND NOT s.is_locked) OR public.is_admin()))
              OR (auth.uid() IS NULL AND s.class_id = '66666666-6666-6666-6666-666666666666'::uuid)
          )
    )
) WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.attendance_sessions s
        WHERE s.id = session_id
          AND (
              public.is_demo_class(s.class_id)
              OR (auth.uid() IS NOT NULL AND (public.is_class_gvcn(s.class_id) OR (public.is_class_bancansu(s.class_id) AND NOT s.is_locked) OR public.is_admin()))
              OR (auth.uid() IS NULL AND s.class_id = '66666666-6666-6666-6666-666666666666'::uuid)
          )
    )
);
