import { test, expect } from '@playwright/test';

test.describe('Web-GVCN Critical E2E Flows (Đăng nhập, Chấm điểm, Sơ đồ lớp)', () => {
  test('Luồng 1: Đăng nhập hệ thống (Form Giáo viên, 1-Click GVCN & Tab Phụ huynh)', async ({
    page,
  }) => {
    await page.goto('/login');

    // 1. Kiểm tra trang đăng nhập hiển thị chuẩn
    await expect(page.getByRole('heading', { name: /WEB GVCN/i })).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('button', { name: /ĐĂNG NHẬP HỆ THỐNG/i })).toBeVisible();

    // 2. Kiểm tra bật/tắt hiển thị mật khẩu
    const passwordInput = page.locator('input[placeholder="••••••••"]');
    await passwordInput.fill('TestPass123');
    await expect(passwordInput).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: /Hiện mật khẩu/i }).click();
    await expect(passwordInput).toHaveAttribute('type', 'text');

    // 3. Kiểm tra tab Phụ huynh Tra cứu và điều hướng bằng mã mời
    await page.getByRole('button', { name: /Phụ huynh Tra cứu/i }).click();
    const tokenInput = page.locator('input[placeholder*="Nhập mã"]');
    await expect(tokenInput).toBeVisible();
    await tokenInput.fill('demo-parent-token-6a6');
    await page.getByRole('button', { name: /TIẾP TỤC TRA CỨU CON/i }).click();
    await expect(page).toHaveURL(/\/invite\/demo-parent-token-6a6/);

    // 4. Quay lại trang đăng nhập và đăng nhập nhanh 1-Click với tài khoản GVCN Lớp 6A6
    await page.goto('/login');
    await page.getByRole('button', { name: /GVCN Lớp 6A6/i }).click();
    await expect(page).toHaveURL(/\/$/, { timeout: 15000 });
    await expect(page.locator('h1').first()).toContainText(/LỚP (6A6|12A1)/i, { timeout: 15000 });
  });

  test('Luồng 2: Chấm điểm nề nếp với lưới học sinh 2 cột và ghi nhận vào sổ cái', async ({
    page,
  }) => {
    await page.goto('/points?action=award');

    // 1. Modal Chấm điểm hiển thị đầy đủ
    await expect(page.getByRole('heading', { name: /Chấm Điểm Nề Nếp & Thi Đua/i })).toBeVisible({
      timeout: 15000,
    });

    // 2. Chọn học sinh đầu tiên trong danh sách lưới 2 cột
    const studentCheckboxes = page.locator('label:has(input[type="checkbox"])');
    await expect(studentCheckboxes.first()).toBeVisible({ timeout: 15000 });
    const checkbox = studentCheckboxes.first().locator('input[type="checkbox"]');
    if (!(await checkbox.isChecked())) {
      await studentCheckboxes.first().click();
    }

    // 3. Nhập lý do chấm điểm nề nếp & kiểm tra Live Preview Badge
    const reasonText = 'E2E - Chấp hành tốt nội quy giờ sinh hoạt';
    const reasonInput = page.locator('input[placeholder*="Giúp đỡ bạn"]').first();
    await expect(reasonInput).toBeVisible({ timeout: 10000 });
    await reasonInput.fill(reasonText);
    await expect(page.locator('[data-testid="live-preview-badge"]')).toBeVisible({ timeout: 10000 });

    // 4. Ghi nhận vào sổ cái & xác nhận xuất hiện ngay trên lịch sử điểm
    const submitBtn = page.getByRole('button', { name: /GHI NHẬN VÀO SỔ CÁI/i });
    await submitBtn.scrollIntoViewIfNeeded();
    await submitBtn.click();

    await expect(
      page.getByRole('heading', { name: /Chấm Điểm Nề Nếp & Thi Đua/i })
    ).not.toBeVisible({ timeout: 15000 });
    await expect(page.locator(`text=${reasonText}`).first()).toBeVisible({ timeout: 15000 });
  });

  test('Luồng 3: Xếp sơ đồ lớp (Hoán đổi chỗ ngồi & Mở hộp thoại In A4 lazy-load)', async ({
    page,
  }) => {
    await page.goto('/seating');

    // 1. Sơ đồ phòng học và thẻ bàn học sinh hiển thị
    await expect(page.getByRole('heading', { name: /Phòng Học Lớp/i })).toBeVisible({
      timeout: 15000,
    });
    const studentDesks = page.locator('[data-testid="student-desk-card"]');
    await expect(studentDesks.first()).toBeVisible({ timeout: 25000 });

    // 2. Chạm chọn học sinh A -> xuất hiện thanh hành động đổi chỗ -> chạm vị trí đích
    await studentDesks.first().click({ force: true });
    await expect(page.locator('text=Đang chọn:')).toBeVisible({ timeout: 10000 });

    const targetSlot =
      (await studentDesks.count()) > 1
        ? studentDesks.nth(1)
        : page.locator('[data-testid="empty-seat-slot"]').first();
    await targetSlot.click({ force: true });

    await expect(
      page.locator('text=Đã đổi chỗ').or(page.locator('text=Đã chuyển'))
    ).toBeVisible({ timeout: 10000 });

    // 3. Kiểm tra hộp thoại Tùy chỉnh In A4 (đã tách component & lazy-load) mở thành công
    const printBtn = page.getByRole('button', { name: /In Sơ Đồ|In A4/i }).first();
    if (await printBtn.isVisible()) {
      await printBtn.click();
      await expect(
        page.getByRole('heading', { name: /Tùy Chỉnh Tiêu Đề Văn Bản Hành Chính/i })
      ).toBeVisible({ timeout: 10000 });
    }
  });
});
