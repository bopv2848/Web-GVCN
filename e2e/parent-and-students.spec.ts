import { test, expect } from '@playwright/test';

const MOCK_STUDENT_ID = '6a600000-0000-0000-0002-000000000001';

const MOCK_STUDENT_ROW = {
  id: MOCK_STUDENT_ID,
  code: '6A601',
  full_name: 'Lê Ngọc Anh',
  gender: 'Nữ',
  birth_date: '2014-05-15',
  avatar_url: null,
  class_role: 'Tổ trưởng (TT)',
  goals: 'Đạt học sinh xuất sắc',
  talents: 'Vẽ tranh, MC',
  class_id: '66666666-6666-6666-6666-666666666666',
  student_guardians: [{ invite_token: 'tok-6a601-1234' }],
  classes: {
    id: '66666666-6666-6666-6666-666666666666',
    name: 'LỚP 6A6',
    schools: { name: 'TRƯỜNG THCS TÂN HẢI' },
  },
  groups: { name: 'Tổ 1' },
};

test.describe('Web-GVCN Parent Portal & Students E2E (Desktop & Mobile)', () => {
  test('Cổng Phụ huynh (/tra-cuu): Tra cứu Mã HS + PIN, xem Bảng Vinh Danh, Huy Hiệu Tuần & kiểm tra không tràn màn hình', async ({
    page,
  }) => {
    // Giả lập REST API Supabase để kiểm thử tra cứu phụ huynh ổn định 100% trên cả Local & CI
    await page.route('**/rest/v1/student_guardians*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: 'null',
      });
    });

    await page.route('**/rest/v1/students*', async (route) => {
      const url = route.request().url();
      const accept = route.request().headers()['accept'] || '';
      const isSingleObject = accept.includes('vnd.pgrst.object+json');

      // Token khởi tạo check-lookup trả về rỗng để luôn mở Form Tra Cứu Mã HS + PIN
      if (url.includes('check-lookup')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: isSingleObject ? 'null' : '[]',
        });
        return;
      }

      if (url.includes('code=eq.6A601') || url.includes(`id=eq.${MOCK_STUDENT_ID}`)) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(isSingleObject ? MOCK_STUDENT_ROW : [MOCK_STUDENT_ROW]),
        });
        return;
      }

      if (isSingleObject) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(MOCK_STUDENT_ROW),
        });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          MOCK_STUDENT_ROW,
          {
            ...MOCK_STUDENT_ROW,
            id: 'st-2',
            code: '6A602',
            full_name: 'Đỗ Bảo An',
            groups: { name: 'Tổ 2' },
          },
        ]),
      });
    });

    await page.route('**/rest/v1/point_transactions*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'tx-1',
            student_id: MOCK_STUDENT_ID,
            points: 10,
            stars: 5,
            reason: 'Phát biểu xây dựng bài xuất sắc',
            note: 'Tiết Toán',
            occurred_at: new Date().toISOString(),
          },
        ]),
      });
    });

    await page.route('**/rest/v1/attendance_records*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'att-1',
            status: 'present',
            note: null,
            attendance_sessions: { session_date: '2026-12-11', session_type: 'morning' },
          },
        ]),
      });
    });

    await page.route('**/rest/v1/timetable_entries*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            day_of_week: 2,
            period: 1,
            subject_name: 'Toán học',
            teacher_name: 'Thầy Phan Văn Bộ',
            lesson_topic: 'Ôn tập chương 1',
          },
        ]),
      });
    });

    // 1. Truy cập /tra-cuu/check-lookup để mở Form Tra Cứu Mã HS + PIN độc lập với chế độ GVCN xem trước
    await page.goto('/tra-cuu/check-lookup');
    await page.evaluate(() => {
      localStorage.removeItem('parent_portal_token');
      localStorage.removeItem('parent_lookup_attempts');
      localStorage.removeItem('parent_lookup_lock_until');
    });

    // 2. Nhập Mã HS (6A601) + PIN (1234) và bấm xem kết quả
    await expect(
      page.getByRole('heading', { name: /Cổng Tra Cứu Phụ Huynh/i })
    ).toBeVisible({ timeout: 15000 });
    await page.locator('input[placeholder*="6A601"]').fill('6A601');
    await page.locator('input[placeholder*="PIN"]').fill('1234');
    await page.getByRole('button', { name: /XEM KẾT QUẢ CỦA CON/i }).click();

    // 3. Xác nhận hồ sơ học sinh, Bảng Vinh Danh & Huy Hiệu Tuần hiển thị rõ ràng
    await expect(page.getByRole('heading', { name: /Lê Ngọc Anh/i })).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByRole('button', { name: /Tổng quan/i })).toBeVisible({ timeout: 10000 });
    await expect(
      page.locator('text=Vinh Danh').or(page.locator('text=Huy Hiệu')).or(page.locator('text=Ngôi Sao')).first()
    ).toBeVisible({ timeout: 15000 });

    // 4. Chuyển mượt giữa các tab Điểm thi đua, Chuyên cần, Thời khóa biểu
    await page.getByRole('button', { name: /Điểm thi đua/i }).click();
    await expect(page.locator('text=Phát biểu xây dựng bài xuất sắc').first()).toBeVisible({
      timeout: 10000,
    });

    await page.getByRole('button', { name: /Chuyên cần/i }).click();
    await expect(page.locator('text=100%').first()).toBeVisible({ timeout: 10000 });

    await page.getByRole('button', { name: /Thời khóa biểu/i }).click();
    await expect(page.locator('text=Toán học').first()).toBeVisible({ timeout: 10000 });

    // 5. Đảm bảo không bị tràn ngang màn hình (đặc biệt trên điện thoại nhỏ Pixel 7)
    const overflowPx = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflowPx).toBeLessThanOrEqual(4);
  });

  test('Đường dẫn lời mời Phụ huynh (/invite/:token) hiển thị gọn gàng không lỗi trên Desktop & Mobile', async ({
    page,
  }) => {
    await page.goto('/invite/demo-token-6a6');
    await expect(page.locator('body')).toBeVisible({ timeout: 10000 });
    const overflowPx = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflowPx).toBeLessThanOrEqual(4);
  });

  test('Trang Quản lý Học sinh (/students): Tìm kiếm, chuyển chế độ Bảng (lazy-load), Tab Ban Cán Sự & Mở Modal Thêm HS', async ({
    page,
  }) => {
    await page.goto('/students');

    // 1. Tiêu đề và danh sách học sinh hiển thị
    await expect(
      page.getByRole('heading', { name: /Tổ Chức Lớp Học & Phân Tổ/i })
    ).toBeVisible({ timeout: 15000 });
    await expect(page.locator('text=Sĩ số lớp').first()).toBeVisible({ timeout: 10000 });

    // 2. Chuyển sang chế độ xem Bảng (kiểm chứng lazy-load StudentsTableView)
    const tableViewBtn = page.getByRole('button', { name: /Bảng/i });
    await tableViewBtn.scrollIntoViewIfNeeded();
    await tableViewBtn.click();
    await expect(page.locator('table')).toBeVisible({ timeout: 15000 });

    // 3. Tìm kiếm nhanh học sinh trong bảng
    const searchInput = page.locator('input[placeholder*="Tìm kiếm học sinh"]');
    await searchInput.fill('Anh');
    await expect(page.locator('tbody tr').first()).toBeVisible({ timeout: 10000 });
    await searchInput.fill('');

    // 4. Chuyển sang Tab Cơ Cấu Ban Cán Sự (kiểm chứng lazy-load ClassOfficerOrgChart)
    await page.getByRole('button', { name: /Cơ Cấu Ban Cán Sự/i }).click();
    await expect(
      page.locator('text=Lớp trưởng').or(page.locator('text=Ban Cán Sự')).first()
    ).toBeVisible({ timeout: 15000 });

    // 5. Mở modal Thêm Học Sinh (kiểm chứng lazy-load StudentFormModal)
    await page.getByRole('button', { name: /\+ THÊM HỌC SINH/i }).click();
    await expect(page.getByRole('heading', { name: /Thêm Học Sinh/i })).toBeVisible({
      timeout: 15000,
    });

    // 6. Kiểm tra không tràn màn hình ngang
    const overflowPx = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflowPx).toBeLessThanOrEqual(4);
  });
});
