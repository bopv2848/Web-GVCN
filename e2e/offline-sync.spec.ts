import { test, expect } from '@playwright/test';

test.describe('Web-GVCN Offline Mode & Background Sync E2E (Desktop & Mobile)', () => {
  test('Luồng Ngoại tuyến Chấm điểm: Ngắt mạng, lưu hàng đợi cục bộ và tự động đồng bộ khi có mạng lại', async ({
    page,
    context,
  }) => {
    let isOfflineMode = false;
    let syncedPostCount = 0;

    // Khi đang offline thật sự: ngắt toàn bộ request ghi điểm; khi online lại: nhận đồng bộ thành công
    await page.route('**/rest/v1/point_transactions*', async (route) => {
      const method = route.request().method();
      if (isOfflineMode) {
        await route.abort('internetdisconnected');
        return;
      }
      if (method === 'POST') {
        syncedPostCount += 1;
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify([{ id: `synced-tx-${syncedPostCount}` }]),
        });
        return;
      }
      await route.continue();
    });

    // 1. Nạp sẵn trang Chấm điểm khi đang có mạng để tải đầy đủ mã JS & danh sách học sinh
    await page.goto('/points?action=award');
    await expect(
      page.getByRole('heading', { name: /Chấm Điểm Nề Nếp & Thi Đua/i })
    ).toBeVisible({ timeout: 15000 });

    const studentCheckboxes = page.locator('label:has(input[type="checkbox"])');
    await expect(studentCheckboxes.first()).toBeVisible({ timeout: 15000 });

    // Làm sạch hàng đợi cũ trước khi bắt đầu kịch bản ngoại tuyến
    await page.evaluate(() => {
      localStorage.removeItem('gvcn_offline_points_queue');
      localStorage.removeItem('gvcn_offline_attendance_queue');
    });

    // 2. Ngắt kết nối mạng (Giả lập điện thoại/máy tính mất Wi-Fi trong lớp học)
    isOfflineMode = true;
    await context.setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));

    // 3. Thao tác chấm điểm khi đang hoàn toàn ngoại tuyến
    const firstCheckbox = studentCheckboxes.first().locator('input[type="checkbox"]');
    if (!(await firstCheckbox.isChecked())) {
      await studentCheckboxes.first().click();
    }

    const offlineReason = 'E2E Offline - Chấm điểm khi mất mạng Wi-Fi';
    const reasonInput = page.locator('input[placeholder*="Giúp đỡ bạn"]').first();
    await reasonInput.fill(offlineReason);

    const submitBtn = page.getByRole('button', { name: /GHI NHẬN VÀO SỔ CÁI/i });
    await submitBtn.scrollIntoViewIfNeeded();
    await submitBtn.click();

    // 4. Xác nhận modal đóng lại, dữ liệu không mất và đã vào hàng đợi ngoại tuyến + hiện nút Chờ đồng bộ
    await expect(
      page.getByRole('heading', { name: /Chấm Điểm Nề Nếp & Thi Đua/i })
    ).not.toBeVisible({ timeout: 15000 });

    await expect
      .poll(async () => {
        return page.evaluate(() => {
          const raw = localStorage.getItem('gvcn_offline_points_queue');
          const list = raw ? JSON.parse(raw) : [];
          return Array.isArray(list) ? list.length : 0;
        });
      })
      .toBeGreaterThanOrEqual(1);

    await expect(page.locator('text=Chờ đồng bộ').first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator(`text=${offlineReason}`).first()).toBeVisible({ timeout: 10000 });

    // 5. Bật lại kết nối Internet -> Xác nhận offlineSyncService tự động đẩy lên Supabase & dọn sạch hàng đợi
    isOfflineMode = false;
    await context.setOffline(false);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));

    await expect
      .poll(() => syncedPostCount, { timeout: 15000 })
      .toBeGreaterThanOrEqual(1);

    await expect
      .poll(
        async () =>
          page.evaluate(() => {
            const raw = localStorage.getItem('gvcn_offline_points_queue');
            const list = raw ? JSON.parse(raw) : [];
            return Array.isArray(list) ? list.length : 0;
          }),
        { timeout: 15000 }
      )
      .toBe(0);
  });

  test('Luồng Ngoại tuyến Điểm danh: Chấm trạng thái khi mất mạng vẫn bảo toàn dữ liệu và đồng bộ lại an toàn', async ({
    page,
    context,
  }) => {
    let isOfflineMode = false;

    await page.route('**/rest/v1/attendance_records*', async (route) => {
      if (isOfflineMode) {
        await route.abort('internetdisconnected');
        return;
      }
      if (route.request().method() === 'PATCH') {
        await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
        return;
      }
      await route.continue();
    });

    // 1. Nạp trang Điểm danh khi có mạng
    await page.goto('/attendance');
    await expect(page.getByRole('heading', { name: /Quản Lý Điểm Danh/i })).toBeVisible({
      timeout: 15000,
    });

    // Chờ bảng điểm danh hiển thị nút Đi muộn (⏰ trên Mobile hoặc ⏰ Muộn trên Desktop)
    const lateBtn = page
      .locator('tbody tr')
      .first()
      .getByRole('button', { name: /⏰|Muộn/i })
      .first();
    await expect(lateBtn).toBeVisible({ timeout: 15000 });

    await page.evaluate(() => {
      localStorage.removeItem('gvcn_offline_attendance_queue');
    });

    // 2. Ngắt kết nối mạng và chấm trạng thái Đi muộn cho học sinh đầu tiên
    isOfflineMode = true;
    await context.setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));

    await lateBtn.scrollIntoViewIfNeeded();
    await lateBtn.click();

    // 3. Xác nhận bản ghi điểm danh đã được đưa vào hàng đợi ngoại tuyến không mất dữ liệu
    await expect
      .poll(
        async () =>
          page.evaluate(() => {
            const raw = localStorage.getItem('gvcn_offline_attendance_queue');
            const list = raw ? JSON.parse(raw) : [];
            return Array.isArray(list) ? list.length : 0;
          }),
        { timeout: 10000 }
      )
      .toBeGreaterThanOrEqual(1);

    await expect(page.locator('text=Chờ đồng bộ').first()).toBeVisible({ timeout: 10000 });

    // 4. Khôi phục mạng -> kích hoạt sự kiện online và xác nhận hàng đợi điểm danh được dọn sạch
    isOfflineMode = false;
    await context.setOffline(false);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));

    await expect
      .poll(
        async () =>
          page.evaluate(() => {
            const raw = localStorage.getItem('gvcn_offline_attendance_queue');
            const list = raw ? JSON.parse(raw) : [];
            return Array.isArray(list) ? list.length : 0;
          }),
        { timeout: 15000 }
      )
      .toBe(0);
  });
});
