import { describe, it, expect } from 'vitest';
import { formatPhoneNumber } from './seatingPhoneUtils';

describe('seatingPhoneUtils - formatPhoneNumber', () => {
  it('định dạng số điện thoại 10 số dạng dấu chấm (dots)', () => {
    expect(formatPhoneNumber('0866732848', 'dots')).toBe('0866.732.848');
    expect(formatPhoneNumber('0912345678', 'dots')).toBe('0912.345.678');
  });

  it('định dạng số điện thoại 10 số dạng khoảng trắng (spaces)', () => {
    expect(formatPhoneNumber('0866732848', 'spaces')).toBe('0866 732 848');
    expect(formatPhoneNumber('0912345678', 'spaces')).toBe('0912 345 678');
  });

  it('định dạng số điện thoại 10 số dạng liền (raw)', () => {
    expect(formatPhoneNumber('0866.732.848', 'raw')).toBe('0866732848');
    expect(formatPhoneNumber('0866 732 848', 'raw')).toBe('0866732848');
  });

  it('bảo toàn tiền tố SĐT/ĐT khi định dạng', () => {
    expect(formatPhoneNumber('SĐT: 0866732848', 'dots')).toBe('SĐT: 0866.732.848');
    expect(formatPhoneNumber('ĐT: 0866732848', 'spaces')).toBe('ĐT: 0866 732 848');
  });

  it('xử lý chuỗi rỗng hoặc undefined một cách an toàn', () => {
    expect(formatPhoneNumber('', 'dots')).toBe('');
    expect(formatPhoneNumber(undefined, 'dots')).toBe('');
  });

  it('giữ nguyên định dạng nếu chuỗi không phải là 10 hoặc 11 chữ số', () => {
    expect(formatPhoneNumber('19001000', 'dots')).toBe('19001000');
    expect(formatPhoneNumber('Liên hệ văn phòng', 'dots')).toBe('Liên hệ văn phòng');
  });
});
