/**
 * Script Kiểm Định Tự Động Kích Thước Tệp Mã Nguồn (File-Size Guard)
 * Tuân thủ Nguyên tắc Kiến trúc #4:
 * - < 500 dòng : Tốt
 * - 500 - 700  : Cảnh báo sớm (🟡 Warning) để lên kế hoạch tách
 * - > 700 dòng : Chặn CI (🔴 Error) trừ 6 tệp di sản đã chốt trần không cho phình thêm (Ratchet)
 */
import fs from 'node:fs';
import path from 'node:path';

const SRC_DIR = path.resolve(process.cwd(), 'src');
const WARN_LIMIT = 500;
const HARD_LIMIT = 700;

// Danh sách chốt trần (Ratchet Ceiling) cho các tệp di sản chưa tách ở đợt này:
// Không được phép tăng thêm dù chỉ 1 dòng; khi đã tách xong dưới 700 dòng sẽ báo nhắc gỡ khỏi danh sách.
const LEGACY_FILE_CEILINGS = {
  'src/features/parent-portal/services/parentPortalService.ts': 910,
  'src/features/students/services/studentService.ts': 766,
  'src/features/seating/components/SeatingPrintLayout.tsx': 766,
  'src/features/seating/components/RandomStudentModal.tsx': 747,
  'src/features/seating/components/Classroom3DScene.tsx': 724,
  'src/features/seating/components/PresentationHud.tsx': 720,
};

function collectSourceFiles(dir, result = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === 'node_modules') continue;
      collectSourceFiles(fullPath, result);
    } else if (
      /\.(ts|tsx)$/.test(entry.name) &&
      !/\.(test|spec|d)\.(ts|tsx)$/.test(entry.name)
    ) {
      result.push(fullPath);
    }
  }
  return result;
}

function countLines(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  if (!content) return 0;
  return content.replace(/\r?\n$/, '').split(/\r?\n/).length;
}

function main() {
  console.log('📏 BẮT ĐẦU KIỂM ĐỊNH KÍCH THƯỚC TỆP MÃ NGUỒN (FILE-SIZE GUARD)...');

  const files = collectSourceFiles(SRC_DIR);
  const violations = [];
  const warnings = [];
  const legacyTracked = [];
  const legacyCleaned = [];

  for (const filePath of files) {
    const relPath = path.relative(process.cwd(), filePath).replace(/\\/g, '/');
    const lines = countLines(filePath);
    const legacyCeiling = LEGACY_FILE_CEILINGS[relPath];

    if (legacyCeiling !== undefined) {
      if (lines > legacyCeiling) {
        violations.push({
          relPath,
          lines,
          limit: legacyCeiling,
          reason: `Tệp di sản phình vượt trần chốt (${lines} > ${legacyCeiling} dòng)`,
        });
      } else if (lines <= HARD_LIMIT) {
        legacyCleaned.push({ relPath, lines });
      } else {
        legacyTracked.push({ relPath, lines, limit: legacyCeiling });
      }
      continue;
    }

    if (lines > HARD_LIMIT) {
      violations.push({
        relPath,
        lines,
        limit: HARD_LIMIT,
        reason: `Vượt ngưỡng trần ${HARD_LIMIT} dòng (${lines} dòng) — hãy tách nhỏ module`,
      });
    } else if (lines > WARN_LIMIT) {
      warnings.push({ relPath, lines });
    }
  }

  console.log(`📂 Đã quét ${files.length} tệp mã nguồn trong src/ (không tính file test/d.ts).`);

  if (warnings.length > 0) {
    console.log(`\n🟡 Cảnh báo sớm (${warnings.length} tệp trong khoảng ${WARN_LIMIT + 1}–${HARD_LIMIT} dòng):`);
    warnings
      .sort((a, b) => b.lines - a.lines)
      .forEach((w) => console.log(`   - ${String(w.lines).padStart(4)} dòng | ${w.relPath}`));
  }

  if (legacyTracked.length > 0) {
    console.log(`\n📌 Tệp di sản đang chốt trần (${legacyTracked.length} tệp — cấm tăng thêm dòng):`);
    legacyTracked
      .sort((a, b) => b.lines - a.lines)
      .forEach((l) =>
        console.log(`   - ${String(l.lines).padStart(4)} / ${l.limit} dòng | ${l.relPath}`)
      );
  }

  if (legacyCleaned.length > 0) {
    console.log('\n✨ Tệp di sản đã giảm xuống <= 700 dòng (có thể gỡ khỏi LEGACY_FILE_CEILINGS):');
    legacyCleaned.forEach((c) => console.log(`   - ${c.lines} dòng | ${c.relPath}`));
  }

  if (violations.length > 0) {
    console.error(`\n❌ PHÁT HIỆN ${violations.length} VI PHẠM NGƯỠNG KÍCH THƯỚC TỆP:`);
    violations.forEach((v) => console.error(`   - ${v.relPath}: ${v.reason}`));
    process.exit(1);
  }

  console.log(
    `\n✅ ĐẠT CHUẨN FILE-SIZE GUARD: Không có tệp mới nào vượt quá ${HARD_LIMIT} dòng và không tệp di sản nào phình to thêm!`
  );
}

main();
