export type PhoneDisplayFormat = 'raw' | 'dots' | 'spaces';

/**
 * Định dạng số điện thoại hiển thị trên sơ đồ lớp học và bản in A4
 * Hỗ trợ các chuẩn thông dụng tại Việt Nam (10 số di động và 11 số cố định)
 * Ví dụ:
 * - dots: 0866.732.848
 * - spaces: 0866 732 848
 * - raw: 0866732848
 */
export function formatPhoneNumber(
  phone?: string,
  format: PhoneDisplayFormat = 'dots'
): string {
  if (!phone) return '';
  const trimmed = phone.trim();
  if (!trimmed) return '';

  // Tách tiền tố nếu có sẵn (ví dụ: "SĐT: ", "ĐT: ")
  const prefixMatch = trimmed.match(/^(sđt|đt|tel|phone|hotline)[:\s-]*/i);
  const prefix = prefixMatch ? prefixMatch[0] : '';
  const rawNumber = trimmed.slice(prefix.length).trim();

  // Lấy các ký tự chữ số
  const digits = rawNumber.replace(/\D/g, '');

  if (digits.length === 10) {
    // 10 chữ số: chuẩn 4 - 3 - 3 (VD: 0866.732.848 hoặc 0866 732 848)
    const part1 = digits.slice(0, 4);
    const part2 = digits.slice(4, 7);
    const part3 = digits.slice(7, 10);

    let formatted = rawNumber;
    if (format === 'dots') {
      formatted = `${part1}.${part2}.${part3}`;
    } else if (format === 'spaces') {
      formatted = `${part1} ${part2} ${part3}`;
    } else {
      formatted = digits;
    }
    return prefix ? `${prefix}${formatted}` : formatted;
  }

  if (digits.length === 11) {
    // 11 chữ số: chuẩn 4 - 3 - 4
    const part1 = digits.slice(0, 4);
    const part2 = digits.slice(4, 7);
    const part3 = digits.slice(7, 11);

    let formatted = rawNumber;
    if (format === 'dots') {
      formatted = `${part1}.${part2}.${part3}`;
    } else if (format === 'spaces') {
      formatted = `${part1} ${part2} ${part3}`;
    } else {
      formatted = digits;
    }
    return prefix ? `${prefix}${formatted}` : formatted;
  }

  // Nếu không đủ 10 hoặc 11 chữ số thì giữ nguyên nội dung gốc
  return trimmed;
}
