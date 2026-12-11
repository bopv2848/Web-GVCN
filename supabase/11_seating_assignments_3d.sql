-- ============================================================================
-- WEB-GVCN 2.0: TẠO BẢNG ĐỒNG BỘ SƠ ĐỒ CHỖ NGỒI 3D (seating_assignments_3d)
-- Áp dụng cho: Đồng bộ sơ đồ lớp học 3D độc lập với sơ đồ 2D lên Supabase Cloud
-- Hướng dẫn: Thầy mở Supabase Cloud -> SQL Editor -> New Query -> Dán mã này và bấm RUN
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.seating_assignments_3d (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    layout_id UUID NOT NULL REFERENCES public.seat_layouts(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    row_index INT NOT NULL,
    col_index INT NOT NULL,
    is_hidden BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_layout_3d_position UNIQUE (layout_id, row_index, col_index),
    CONSTRAINT uq_layout_3d_student UNIQUE (layout_id, student_id)
);

-- Kích hoạt RLS (Row Level Security)
ALTER TABLE public.seating_assignments_3d ENABLE ROW LEVEL SECURITY;

-- Tạo trigger tự động cập nhật updated_at
DROP TRIGGER IF EXISTS set_seating_assignments_3d_updated_at ON public.seating_assignments_3d;
CREATE TRIGGER set_seating_assignments_3d_updated_at
BEFORE UPDATE ON public.seating_assignments_3d
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Xóa các chính sách cũ nếu có
DROP POLICY IF EXISTS "Seating assignments 3d select test" ON public.seating_assignments_3d;
DROP POLICY IF EXISTS "Seating assignments 3d mutate test" ON public.seating_assignments_3d;
DROP POLICY IF EXISTS "Seating assignments 3d select" ON public.seating_assignments_3d;
DROP POLICY IF EXISTS "Seating assignments 3d mutate" ON public.seating_assignments_3d;

-- Cho phép đọc phân công chỗ ngồi 3D
CREATE POLICY "Seating assignments 3d select" 
ON public.seating_assignments_3d 
FOR SELECT 
USING (true);

-- Cho phép thêm, sửa, xóa phân công chỗ ngồi 3D
CREATE POLICY "Seating assignments 3d mutate" 
ON public.seating_assignments_3d 
FOR ALL 
USING (true) 
WITH CHECK (true);

-- Tạo chỉ mục (Index) tăng tốc độ truy vấn
CREATE INDEX IF NOT EXISTS idx_seating_assignments_3d_layout ON public.seating_assignments_3d(layout_id);
CREATE INDEX IF NOT EXISTS idx_seating_assignments_3d_student ON public.seating_assignments_3d(student_id);
