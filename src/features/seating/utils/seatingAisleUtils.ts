/**
 * Tiện ích chuẩn hóa và định dạng tiêu đề Dãy / Tổ trên bản in và sơ đồ lớp học 2D
 */

export type AisleHeaderFormat = 'day_to' | 'day_only' | 'to_only';
export type AisleNumberingMode = 'auto_door' | 'left_to_right' | 'right_to_left' | 'custom';

/**
 * Tính toán số thứ tự Dãy (1, 2, 3, 4...) cho một cột cụ thể
 * @param aisleIndex Chỉ số cột từ trái sang phải (0: cột ngoài cùng bên trái, totalAisles - 1: cột ngoài cùng bên phải)
 * @param totalAisles Tổng số dãy (thường là 4 hoặc 3)
 * @param numberingMode Quy luật đánh số:
 *   - 'auto_door': Tự động theo cửa (Cửa bên nào thì Dãy 1 bắt đầu từ bên đó)
 *   - 'left_to_right': Từ Trái sang Phải (1, 2, 3, 4)
 *   - 'right_to_left': Từ Phải sang Trái (4, 3, 2, 1)
 *   - 'custom': Tùy chọn thủ công theo customAisleNumbers
 * @param doorPosition Vị trí cửa ra vào ('left' hoặc 'right')
 * @param customAisleNumbers Bảng gán số thứ tự dãy thủ công cho từng cột
 */
export function resolveAisleNumber(
  aisleIndex: number,
  totalAisles: number = 4,
  numberingMode: AisleNumberingMode = 'auto_door',
  doorPosition: 'left' | 'right' = 'right',
  customAisleNumbers?: Record<number, number | string>
): number | string {
  if (numberingMode === 'custom' && customAisleNumbers && customAisleNumbers[aisleIndex] !== undefined) {
    return customAisleNumbers[aisleIndex];
  }

  if (numberingMode === 'left_to_right') {
    return aisleIndex + 1;
  }

  if (numberingMode === 'right_to_left') {
    return totalAisles - aisleIndex;
  }

  // numberingMode === 'auto_door' (Mặc định)
  // Cửa ở bên Trái (left) -> Dãy 1 bắt đầu bên Trái (1, 2, 3, 4)
  // Cửa ở bên Phải (right) -> Dãy 1 bắt đầu bên Phải (4, 3, 2, 1)
  if (doorPosition === 'left') {
    return aisleIndex + 1;
  } else {
    return totalAisles - aisleIndex;
  }
}

/**
 * Chuẩn hóa và định dạng tiêu đề Dãy / Tổ trên bản in sơ đồ lớp học 2D
 * @param aisleName Tên dãy ban đầu (ví dụ: 'TỔ 1', 'DÃY 1', '1', 'Tổ 2', 'Dãy Tổ 3'...)
 * @param format Định dạng hiển thị:
 *   - 'day_to': Kết hợp cả Dãy và Tổ (VD: DÃY TỔ 1)
 *   - 'day_only': Chỉ hiển thị Dãy, loại bỏ chữ "TỔ" (VD: DÃY 1)
 *   - 'to_only': Chỉ hiển thị Tổ, loại bỏ chữ "DÃY" (VD: TỔ 1)
 */
export function formatAisleTitle(
  aisleName: string,
  format: AisleHeaderFormat = 'day_to'
): string {
  if (!aisleName || !aisleName.trim()) return '';
  const clean = aisleName.trim();

  // Tìm số thứ tự hoặc định danh (ví dụ: '1', '2', '3', '4' từ 'TỔ 1', 'DÃY 1', '1'...)
  const numMatch = clean.match(/\d+/);
  const identifier = numMatch ? numMatch[0] : clean.replace(/^(dãy\s*tổ|dãy|tổ)\s*/i, '').trim();

  if (format === 'day_only') {
    return identifier ? `DÃY ${identifier}` : clean.toUpperCase();
  }

  if (format === 'to_only') {
    return identifier ? `TỔ ${identifier}` : clean.toUpperCase();
  }

  // format === 'day_to' (Mặc định)
  if (/^dãy\s+tổ/i.test(clean)) {
    return clean.toUpperCase();
  }
  if (/^tổ\s+/i.test(clean)) {
    return `DÃY ${clean.toUpperCase()}`;
  }
  if (/^dãy\s+/i.test(clean)) {
    return clean.toUpperCase();
  }
  return `DÃY ${clean.toUpperCase()}`;
}

export interface ResolveAisleTitleOptions {
  aisleIndex?: number;
  totalAisles?: number;
  format?: AisleHeaderFormat;
  numberingMode?: AisleNumberingMode;
  doorPosition?: 'left' | 'right';
  customAisleNumbers?: Record<number, number | string>;
}

/**
 * Định dạng tiêu đề Dãy / Tổ toàn diện, kết hợp định dạng hiển thị và quy luật đánh số
 */
export function resolveAisleTitle(
  originalAisleName: string,
  options?: ResolveAisleTitleOptions
): string {
  if (!options) {
    return formatAisleTitle(originalAisleName);
  }

  const {
    aisleIndex,
    totalAisles = 4,
    format = 'day_to',
    numberingMode = 'auto_door',
    doorPosition = 'right',
    customAisleNumbers,
  } = options;

  if (aisleIndex !== undefined) {
    const num = resolveAisleNumber(
      aisleIndex,
      totalAisles,
      numberingMode,
      doorPosition,
      customAisleNumbers
    );

    if (format === 'day_only') {
      return `DÃY ${num}`;
    }
    if (format === 'to_only') {
      return `TỔ ${num}`;
    }
    // format === 'day_to'
    return `DÃY TỔ ${num}`;
  }

  return formatAisleTitle(originalAisleName, format);
}
