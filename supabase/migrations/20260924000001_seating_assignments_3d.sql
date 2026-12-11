-- ============================================================================
-- Migration: Tạo bảng seating_assignments_3d và chính sách bảo mật RLS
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

ALTER TABLE public.seating_assignments_3d ENABLE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS set_seating_assignments_3d_updated_at ON public.seating_assignments_3d;
CREATE TRIGGER set_seating_assignments_3d_updated_at
BEFORE UPDATE ON public.seating_assignments_3d
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP POLICY IF EXISTS "Seating assignments 3d select" ON public.seating_assignments_3d;
DROP POLICY IF EXISTS "Seating assignments 3d mutate" ON public.seating_assignments_3d;

CREATE POLICY "Seating assignments 3d select" 
ON public.seating_assignments_3d 
FOR SELECT 
USING (true);

CREATE POLICY "Seating assignments 3d mutate" 
ON public.seating_assignments_3d 
FOR ALL 
USING (true) 
WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_seating_assignments_3d_layout ON public.seating_assignments_3d(layout_id);
CREATE INDEX IF NOT EXISTS idx_seating_assignments_3d_student ON public.seating_assignments_3d(student_id);
