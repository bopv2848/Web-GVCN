import { describe, it, expect } from 'vitest';
import {
  formatAisleTitle,
  resolveAisleNumber,
  resolveAisleTitle,
} from './seatingAisleUtils';

describe('seatingAisleUtils - formatAisleTitle', () => {
  describe('Định dạng mặc định hoặc day_to (Kết hợp Dãy & Tổ)', () => {
    it('định dạng chuẩn khi tên là TỔ 1, TỔ 2...', () => {
      expect(formatAisleTitle('TỔ 1')).toBe('DÃY TỔ 1');
      expect(formatAisleTitle('Tổ 2', 'day_to')).toBe('DÃY TỔ 2');
      expect(formatAisleTitle('tổ 3', 'day_to')).toBe('DÃY TỔ 3');
      expect(formatAisleTitle('TỔ 4', 'day_to')).toBe('DÃY TỔ 4');
    });

    it('giữ nguyên nếu đã có DÃY TỔ', () => {
      expect(formatAisleTitle('DÃY TỔ 1', 'day_to')).toBe('DÃY TỔ 1');
      expect(formatAisleTitle('dãy tổ 2', 'day_to')).toBe('DÃY TỔ 2');
    });

    it('hoạt động chuẩn khi tên chỉ là số 1, 2, 3...', () => {
      expect(formatAisleTitle('1', 'day_to')).toBe('DÃY 1');
      expect(formatAisleTitle('2', 'day_to')).toBe('DÃY 2');
      expect(formatAisleTitle('3', 'day_to')).toBe('DÃY 3');
      expect(formatAisleTitle('4', 'day_to')).toBe('DÃY 4');
    });

    it('hoạt động chuẩn khi tên là DÃY 1, DÃY 2...', () => {
      expect(formatAisleTitle('DÃY 1', 'day_to')).toBe('DÃY 1');
      expect(formatAisleTitle('Dãy 2', 'day_to')).toBe('DÃY 2');
    });
  });

  describe('Định dạng day_only (Ẩn chữ "TỔ", chỉ giữ chữ "DÃY")', () => {
    it('tự động loại bỏ chữ TỔ từ TỔ 1, TỔ 2...', () => {
      expect(formatAisleTitle('TỔ 1', 'day_only')).toBe('DÃY 1');
      expect(formatAisleTitle('Tổ 2', 'day_only')).toBe('DÃY 2');
      expect(formatAisleTitle('tổ 3', 'day_only')).toBe('DÃY 3');
      expect(formatAisleTitle('TỔ 4', 'day_only')).toBe('DÃY 4');
    });

    it('loại bỏ chữ TỔ từ DÃY TỔ 1...', () => {
      expect(formatAisleTitle('DÃY TỔ 1', 'day_only')).toBe('DÃY 1');
      expect(formatAisleTitle('Dãy Tổ 2', 'day_only')).toBe('DÃY 2');
    });

    it('giữ nguyên định dạng DÃY khi tên ban đầu chỉ có số hoặc DÃY', () => {
      expect(formatAisleTitle('1', 'day_only')).toBe('DÃY 1');
      expect(formatAisleTitle('DÃY 2', 'day_only')).toBe('DÃY 2');
    });
  });

  describe('Định dạng to_only (Ẩn chữ "DÃY", chỉ giữ chữ "TỔ")', () => {
    it('tự động loại bỏ chữ DÃY từ DÃY TỔ 1, DÃY 1...', () => {
      expect(formatAisleTitle('TỔ 1', 'to_only')).toBe('TỔ 1');
      expect(formatAisleTitle('DÃY TỔ 2', 'to_only')).toBe('TỔ 2');
      expect(formatAisleTitle('Dãy 3', 'to_only')).toBe('TỔ 3');
      expect(formatAisleTitle('4', 'to_only')).toBe('TỔ 4');
    });
  });

  describe('Xử lý biên ngoại lệ (Edge Cases)', () => {
    it('trả về rỗng khi input rỗng', () => {
      expect(formatAisleTitle('')).toBe('');
      expect(formatAisleTitle('   ')).toBe('');
    });
  });
});

describe('seatingAisleUtils - resolveAisleNumber', () => {
  it('tự động theo cửa (auto_door): khi cửa bên Phải, Dãy 1 ở bên Phải (4, 3, 2, 1)', () => {
    expect(resolveAisleNumber(0, 4, 'auto_door', 'right')).toBe(4);
    expect(resolveAisleNumber(1, 4, 'auto_door', 'right')).toBe(3);
    expect(resolveAisleNumber(2, 4, 'auto_door', 'right')).toBe(2);
    expect(resolveAisleNumber(3, 4, 'auto_door', 'right')).toBe(1);
  });

  it('tự động theo cửa (auto_door): khi cửa bên Trái, Dãy 1 ở bên Trái (1, 2, 3, 4)', () => {
    expect(resolveAisleNumber(0, 4, 'auto_door', 'left')).toBe(1);
    expect(resolveAisleNumber(1, 4, 'auto_door', 'left')).toBe(2);
    expect(resolveAisleNumber(2, 4, 'auto_door', 'left')).toBe(3);
    expect(resolveAisleNumber(3, 4, 'auto_door', 'left')).toBe(4);
  });

  it('từ Trái sang Phải (left_to_right): luôn là 1, 2, 3, 4 bất kể vị trí cửa', () => {
    expect(resolveAisleNumber(0, 4, 'left_to_right', 'right')).toBe(1);
    expect(resolveAisleNumber(3, 4, 'left_to_right', 'right')).toBe(4);
  });

  it('từ Phải sang Trái (right_to_left): luôn là 4, 3, 2, 1 bất kể vị trí cửa', () => {
    expect(resolveAisleNumber(0, 4, 'right_to_left', 'left')).toBe(4);
    expect(resolveAisleNumber(3, 4, 'right_to_left', 'left')).toBe(1);
  });

  it('tùy chọn từng dãy (custom): lấy theo bảng số chỉ định thủ công', () => {
    const custom = { 0: 2, 1: 1, 2: 4, 3: 3 };
    expect(resolveAisleNumber(0, 4, 'custom', 'right', custom)).toBe(2);
    expect(resolveAisleNumber(1, 4, 'custom', 'right', custom)).toBe(1);
    expect(resolveAisleNumber(2, 4, 'custom', 'right', custom)).toBe(4);
    expect(resolveAisleNumber(3, 4, 'custom', 'right', custom)).toBe(3);
  });
});

describe('seatingAisleUtils - resolveAisleTitle', () => {
  it('kết hợp đánh số theo Cửa bên Trái và định dạng day_only', () => {
    expect(
      resolveAisleTitle('TỔ 4', {
        aisleIndex: 0,
        totalAisles: 4,
        doorPosition: 'left',
        format: 'day_only',
        numberingMode: 'auto_door',
      })
    ).toBe('DÃY 1');

    expect(
      resolveAisleTitle('TỔ 1', {
        aisleIndex: 3,
        totalAisles: 4,
        doorPosition: 'left',
        format: 'day_only',
        numberingMode: 'auto_door',
      })
    ).toBe('DÃY 4');
  });

  it('kết hợp đánh số theo Cửa bên Phải và định dạng day_only', () => {
    expect(
      resolveAisleTitle('TỔ 4', {
        aisleIndex: 0,
        totalAisles: 4,
        doorPosition: 'right',
        format: 'day_only',
        numberingMode: 'auto_door',
      })
    ).toBe('DÃY 4');

    expect(
      resolveAisleTitle('TỔ 1', {
        aisleIndex: 3,
        totalAisles: 4,
        doorPosition: 'right',
        format: 'day_only',
        numberingMode: 'auto_door',
      })
    ).toBe('DÃY 1');
  });

  it('kết hợp đánh số theo Cửa và định dạng day_to', () => {
    expect(
      resolveAisleTitle('TỔ 4', {
        aisleIndex: 0,
        totalAisles: 4,
        doorPosition: 'left',
        format: 'day_to',
      })
    ).toBe('DÃY TỔ 1');
  });
});
