-- ============================================================================
-- MIGRATION: CẬP NHẬT 5 NHÓM NỘI DUNG TIÊU CHÍ NỀ NẾP & THI ĐUA (THCS)
-- Nhóm gồm: Học tập, Nề nếp, Vệ sinh, Phong trào, Điểm thưởng
-- ============================================================================

-- 1. Nới lỏng / Cập nhật ràng buộc CHECK constraint cho cột category_group
ALTER TABLE public.point_categories 
  DROP CONSTRAINT IF EXISTS point_categories_category_group_check;

ALTER TABLE public.point_categories 
  ADD CONSTRAINT point_categories_category_group_check 
  CHECK (category_group IN ('Học tập', 'Nề nếp', 'Vệ sinh', 'Phong trào', 'Điểm thưởng', 'Đột xuất'));

-- 2. Đồng bộ các bản ghi cũ từ 'Đột xuất' sang 'Điểm thưởng' (nếu có)
UPDATE public.point_categories 
SET category_group = 'Điểm thưởng' 
WHERE category_group = 'Đột xuất';

-- 3. Bổ sung trọn bộ 39 tiêu chí chuẩn mực cho tất cả các lớp học
-- (Tự động kiểm tra nếu tiêu chí nào đã có rồi thì bỏ qua, không bị trùng lặp)
INSERT INTO public.point_categories (class_id, type, category_group, title, default_points, default_stars)
SELECT c.id, v.type, v.category_group, v.title, v.default_points, v.default_stars
FROM public.classes c
CROSS JOIN (
  VALUES
    -- 📚 1. HỌC TẬP (5 cộng, 5 trừ)
    ('add', 'Học tập', 'Đạt điểm 8, 9, 10 kiểm tra', 10, 2),
    ('add', 'Học tập', 'Hăng hái phát biểu xây dựng bài', 3, 1),
    ('add', 'Học tập', 'Soạn bài & làm bài tập đầy đủ', 5, 1),
    ('add', 'Học tập', 'Đôi bạn cùng tiến, giúp bạn hiểu bài', 5, 1),
    ('add', 'Học tập', 'Có tiến bộ rõ rệt trong học tập', 5, 1),
    ('subtract', 'Học tập', 'Không thuộc bài cũ', 5, 0),
    ('subtract', 'Học tập', 'Không làm bài tập về nhà', 5, 0),
    ('subtract', 'Học tập', 'Quên sách vở, đồ dùng học tập', 3, 0),
    ('subtract', 'Học tập', 'Làm việc riêng, không chú ý nghe giảng', 3, 0),
    ('subtract', 'Học tập', 'Gian lận trong kiểm tra', 10, 0),

    -- 🏫 2. NỀ NẾP (3 cộng, 6 trừ)
    ('add', 'Nề nếp', 'Đúng giờ, trang phục chuẩn mực cả tuần', 5, 1),
    ('add', 'Nề nếp', 'Xếp hàng ra vào lớp nghiêm túc', 3, 1),
    ('add', 'Nề nếp', 'Giữ trật tự tốt trong giờ tự quản', 5, 1),
    ('subtract', 'Nề nếp', 'Đi học muộn / trễ giờ', 5, 0),
    ('subtract', 'Nề nếp', 'Mất trật tự trong giờ học', 3, 0),
    ('subtract', 'Nề nếp', 'Không đeo khăn quàng / thiếu phù hiệu', 3, 0),
    ('subtract', 'Nề nếp', 'Sai đồng phục / mang dép lê', 3, 0),
    ('subtract', 'Nề nếp', 'Nói tục, chửi thề, gây gổ với bạn', 10, 0),
    ('subtract', 'Nề nếp', 'Sử dụng điện thoại không xin phép', 10, 0),

    -- 🧹 3. VỆ SINH (4 cộng, 4 trừ)
    ('add', 'Vệ sinh', 'Trực nhật lớp sạch sẽ, đổ rác đúng giờ', 10, 2),
    ('add', 'Vệ sinh', 'Tự giác nhặt rác trong và ngoài lớp', 5, 1),
    ('add', 'Vệ sinh', 'Kê bàn ghế ngay ngắn, lau bảng sạch', 3, 1),
    ('add', 'Vệ sinh', 'Chăm sóc bồn hoa, cây cảnh của lớp', 5, 1),
    ('subtract', 'Vệ sinh', 'Không trực nhật / trực nhật trễ, bẩn', 10, 0),
    ('subtract', 'Vệ sinh', 'Xả rác bừa bãi trong lớp / sân trường', 5, 0),
    ('subtract', 'Vệ sinh', 'Ăn quà vặt trong lớp học', 5, 0),
    ('subtract', 'Vệ sinh', 'Viết vẽ bậy lên bàn ghế, tường lớp', 10, 0),

    -- 🚩 4. PHONG TRÀO (4 cộng, 3 trừ)
    ('add', 'Phong trào', 'Tham gia văn nghệ / Hội thao nhà trường', 10, 3),
    ('add', 'Phong trào', 'Đóng góp phong trào Kế hoạch nhỏ xuất sắc', 10, 2),
    ('add', 'Phong trào', 'Tích cực tham gia hoạt động Đội / Sao đỏ', 5, 1),
    ('add', 'Phong trào', 'Đạt giải thi đua / cuộc thi cấp trường', 15, 5),
    ('subtract', 'Phong trào', 'Không tham gia hoạt động tập thể bắt buộc', 10, 0),
    ('subtract', 'Phong trào', 'Không nộp kế hoạch nhỏ / phong trào Đội', 5, 0),
    ('subtract', 'Phong trào', 'Thiếu tinh thần hợp tác tập thể', 5, 0),

    -- 🎁 5. ĐIỂM THƯỞNG (4 cộng, 1 trừ)
    ('add', 'Điểm thưởng', 'Nhặt được của rơi trả người đánh mất', 15, 5),
    ('add', 'Điểm thưởng', 'Giúp đỡ bạn học vượt khó, việc tốt', 10, 3),
    ('add', 'Điểm thưởng', 'Được Ban Giám Hiệu / Nhà trường biểu dương', 20, 5),
    ('add', 'Điểm thưởng', 'Đóng góp ý tưởng, sáng kiến hay cho lớp', 10, 2),
    ('subtract', 'Điểm thưởng', 'Vi phạm nghiêm trọng an toàn học đường', 20, 0)
) AS v(type, category_group, title, default_points, default_stars)
WHERE NOT EXISTS (
  SELECT 1 FROM public.point_categories pc
  WHERE pc.class_id = c.id
    AND pc.type = v.type
    AND LOWER(TRIM(pc.title)) = LOWER(TRIM(v.title))
);
