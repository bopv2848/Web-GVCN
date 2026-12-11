/**
 * Script Kiểm Tra Tự Động Nội Dung Commit Message Tiếng Việt (.husky/commit-msg)
 * Tuân thủ quy tắc .agent/rules/git-commit.md:
 * - Rõ ràng, có nghĩa (>= 15 ký tự, >= 4 từ)
 * - Không dùng thông điệp chung chung ("fix", "update", "wip") hoặc tiền tố tiếng Anh ("feat:", "fix:", "chore:")
 * - Viết bằng tiếng Việt có dấu để người không chuyên kỹ thuật cũng dễ hiểu
 */
import fs from 'node:fs';

const COMMIT_MSG_FILE = process.argv[2];

if (!COMMIT_MSG_FILE || !fs.existsSync(COMMIT_MSG_FILE)) {
  console.error('❌ Không tìm thấy tệp nội dung commit để kiểm tra.');
  process.exit(1);
}

const rawContent = fs.readFileSync(COMMIT_MSG_FILE, 'utf8');
const firstLine =
  rawContent
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.length > 0 && !line.startsWith('#')) || '';

// Bỏ qua các commit hệ thống tự sinh của Git
if (/^(Merge |Revert |fixup! |squash! )/i.test(firstLine)) {
  process.exit(0);
}

const errors = [];

// 1. Chặn tiền tố Conventional Commits tiếng Anh
if (/^(feat|fix|chore|docs|style|refactor|perf|test|build|ci)(\([^)]+\))?:/i.test(firstLine)) {
  errors.push(
    'Không dùng tiền tố tiếng Anh kiểu "feat:", "fix:", "chore:". Hãy mô tả trực tiếp bằng tiếng Việt.'
  );
}

// 2. Chặn thông điệp quá ngắn hoặc chung chung
const words = firstLine.split(/\s+/).filter(Boolean);
const genericBlacklist = new Set([
  'fix',
  'fix bug',
  'bugfix',
  'update',
  'wip',
  'test',
  'changes',
  'commit',
  'sua loi',
  'sửa lỗi',
  'cap nhat',
  'cập nhật',
]);

if (firstLine.length < 15 || words.length < 4 || genericBlacklist.has(firstLine.toLowerCase())) {
  errors.push(
    `Nội dung commit quá ngắn hoặc chung chung ("${firstLine}"). Cần tối thiểu 15 ký tự và 4 từ mô tả rõ thay đổi.`
  );
}

// 3. Kiểm tra có dấu tiếng Việt chuẩn
const hasVietnameseDiacritics =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(firstLine);

if (!hasVietnameseDiacritics) {
  errors.push('Commit message cần viết bằng tiếng Việt có dấu rõ ràng (theo quy chuẩn dự án).');
}

if (errors.length > 0) {
  console.error('\n❌ COMMIT MESSAGE CHƯA ĐẠT QUY CHUẨN TIẾNG VIỆT CỦA DỰ ÁN WEB-GVCN:');
  errors.forEach((err) => console.error(`   • ${err}`));
  console.error('\n💡 Ví dụ commit message chuẩn:');
  console.error('   ✅ "Thêm kiểm thử E2E luồng ngoại tuyến cho điểm danh và chấm điểm"');
  console.error('   ✅ "Sửa lỗi hiển thị nút cài đặt PWA trên màn hình điện thoại nhỏ"\n');
  process.exit(1);
}

console.log(`✅ Commit message tiếng Việt hợp lệ: "${firstLine}"`);
