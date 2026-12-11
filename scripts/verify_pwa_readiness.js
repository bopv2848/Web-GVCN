/**
 * Script Kiểm Định Chuẩn PWA 100/100 (Manifest, PNG Icons 192/512, Rich Screenshots, Service Worker & HTML Meta)
 * Bổ trợ cho Lighthouse v12+ (đã bỏ danh mục chấm điểm PWA cũ) để bảo vệ chuẩn cài đặt PWA trên mọi lần push.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, 'public');
const MANIFEST_PATH = path.join(PUBLIC_DIR, 'manifest.webmanifest');
const SW_PATH = path.join(PUBLIC_DIR, 'sw.js');
const INDEX_HTML_PATH = path.join(ROOT, 'index.html');

const errors = [];
const passed = [];

function check(condition, okMsg, errMsg) {
  if (condition) {
    passed.push(okMsg);
  } else {
    errors.push(errMsg);
  }
}

function readPngDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  const isPng =
    buf.length >= 24 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47;
  if (!isPng) return null;
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

function main() {
  console.log('📲 BẮT ĐẦU KIỂM ĐỊNH CHUẨN PWA 100/100 (MANIFEST, ICONS, SCREENSHOTS & SW)...');

  // 1. Kiểm tra manifest.webmanifest
  check(
    fs.existsSync(MANIFEST_PATH),
    'Tồn tại tệp public/manifest.webmanifest',
    'Thiếu tệp public/manifest.webmanifest'
  );

  if (fs.existsSync(MANIFEST_PATH)) {
    const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
    check(
      Boolean(manifest.name && manifest.short_name && manifest.start_url),
      `Manifest đủ định danh: "${manifest.short_name}" (${manifest.start_url})`,
      'Manifest thiếu name, short_name hoặc start_url'
    );
    check(
      manifest.display === 'standalone' || manifest.display === 'fullscreen',
      `Chế độ hiển thị ứng dụng chuẩn: display="${manifest.display}"`,
      `display="${manifest.display}" chưa đạt chuẩn cài đặt độc lập (standalone)`
    );
    check(
      Boolean(manifest.theme_color && manifest.background_color),
      `Đủ màu giao diện: theme=${manifest.theme_color}, bg=${manifest.background_color}`,
      'Manifest thiếu theme_color hoặc background_color'
    );

    // Kiểm tra biểu tượng PNG chuẩn 192x192 và 512x512
    const icons = Array.isArray(manifest.icons) ? manifest.icons : [];
    const has192 = icons.some((ic) => ic.sizes === '192x192' && ic.type === 'image/png');
    const has512 = icons.some((ic) => ic.sizes === '512x512' && ic.type === 'image/png');
    const hasMaskable = icons.some((ic) => String(ic.purpose || '').includes('maskable'));

    check(has192, 'Manifest có icon PNG 192x192', 'Manifest thiếu icon PNG 192x192');
    check(has512, 'Manifest có icon PNG 512x512', 'Manifest thiếu icon PNG 512x512');
    check(hasMaskable, 'Manifest hỗ trợ icon maskable cho Android', 'Manifest thiếu icon purpose maskable');

    for (const ic of icons) {
      const iconPath = path.join(PUBLIC_DIR, ic.src.replace(/^\//, ''));
      if (!fs.existsSync(iconPath)) {
        errors.push(`Không tìm thấy tệp icon: ${ic.src}`);
        continue;
      }
      if (ic.type === 'image/png' && ic.sizes) {
        const dims = readPngDimensions(iconPath);
        const [w, h] = ic.sizes.split('x').map(Number);
        check(
          Boolean(dims && dims.width === w && dims.height === h),
          `Icon ${ic.src} chuẩn PNG ${dims?.width}x${dims?.height}`,
          `Icon ${ic.src} sai kích thước PNG thực tế (khai báo ${ic.sizes}, thực tế ${dims ? `${dims.width}x${dims.height}` : 'không phải PNG'})`
        );
      }
    }

    // Kiểm tra Rich Install UI screenshots (wide + narrow)
    const screenshots = Array.isArray(manifest.screenshots) ? manifest.screenshots : [];
    const hasWide = screenshots.some((s) => s.form_factor === 'wide');
    const hasNarrow = screenshots.some((s) => s.form_factor === 'narrow');
    check(
      hasWide && hasNarrow,
      `Đủ bộ ảnh Rich Install UI (${screenshots.length} ảnh: wide + narrow)`,
      'Manifest thiếu ảnh screenshots form_factor wide hoặc narrow'
    );
    for (const sc of screenshots) {
      const scPath = path.join(PUBLIC_DIR, sc.src.replace(/^\//, ''));
      check(
        fs.existsSync(scPath),
        `Tồn tại ảnh xem trước cài đặt ${sc.src}`,
        `Không tìm thấy ảnh xem trước cài đặt ${sc.src}`
      );
    }
  }

  // 2. Kiểm tra Service Worker
  check(fs.existsSync(SW_PATH), 'Tồn tại public/sw.js', 'Thiếu Service Worker public/sw.js');
  if (fs.existsSync(SW_PATH)) {
    const swContent = fs.readFileSync(SW_PATH, 'utf8');
    check(
      swContent.includes("addEventListener('install'") &&
        swContent.includes("addEventListener('activate'") &&
        swContent.includes("addEventListener('fetch'"),
      'Service Worker đăng ký đủ 3 vòng đời: install, activate, fetch',
      'Service Worker thiếu một trong các sự kiện install/activate/fetch'
    );
  }

  // 3. Kiểm tra index.html
  check(fs.existsSync(INDEX_HTML_PATH), 'Tồn tại index.html', 'Thiếu index.html');
  if (fs.existsSync(INDEX_HTML_PATH)) {
    const html = fs.readFileSync(INDEX_HTML_PATH, 'utf8');
    check(
      html.includes('rel="manifest"'),
      'index.html đã gắn <link rel="manifest">',
      'index.html thiếu <link rel="manifest">'
    );
    check(
      html.includes('name="theme-color"'),
      'index.html đã gắn <meta name="theme-color">',
      'index.html thiếu <meta name="theme-color">'
    );
    check(
      html.includes('name="viewport"'),
      'index.html đã gắn <meta name="viewport">',
      'index.html thiếu <meta name="viewport">'
    );
  }

  passed.forEach((m) => console.log(`   ✅ ${m}`));

  if (errors.length > 0) {
    console.error(`\n❌ PHÁT HIỆN ${errors.length} LỖI CHUẨN PWA:`);
    errors.forEach((e) => console.error(`   - ${e}`));
    process.exit(1);
  }

  console.log(`\n🎉 ĐẠT CHUẨN PWA 100/100 (${passed.length}/${passed.length} tiêu chí hợp lệ)!`);
}

main();
