import React from 'react';

export interface RoleBadgeProps {
  role?: string;
  className?: string;
  onClick?: () => void;
}

/**
 * Huy hiệu cán sự lớp 6A6 với màu sắc và biểu tượng đặc trưng
 * Hỗ trợ nhấp 1 chạm để mở pop-up xem cẩm nang nhiệm vụ tự quản
 */
export const RoleBadge: React.FC<RoleBadgeProps> = ({ role, className = '', onClick }) => {
  const rawRole = role || 'Thành viên';
  const normalized = rawRole.trim().toLowerCase();

  const interactiveClasses = onClick
    ? 'cursor-pointer hover:scale-105 active:scale-95 hover:shadow-xs transition-all select-none'
    : '';

  // 1. Lớp trưởng: Màu vàng đồng đặc trưng
  if (normalized.includes('lớp trưởng') || normalized === 'lt') {
    return (
      <span
        data-testid="role-badge-lop-truong"
        onClick={onClick}
        role={onClick ? 'button' : undefined}
        className={`inline-flex items-center gap-1 text-[10.5px] font-black uppercase px-2.5 py-0.5 rounded-lg bg-amber-100 text-amber-900 border border-amber-300 shadow-2xs ${interactiveClasses} ${className}`}
        title={onClick ? 'Bấm để xem cẩm nang nhiệm vụ Lớp Trưởng' : 'Ban cán sự: Lớp trưởng điều hành chung toàn lớp'}
      >
        <span className="text-xs">👑</span>
        <span>Lớp Trưởng</span>
      </span>
    );
  }

  // 2. Lớp phó học tập: Màu xanh dương đặc trưng
  if (normalized.includes('học tập') || normalized === 'pht') {
    return (
      <span
        data-testid="role-badge-pho-hoc-tap"
        onClick={onClick}
        role={onClick ? 'button' : undefined}
        className={`inline-flex items-center gap-1 text-[10.5px] font-black uppercase px-2.5 py-0.5 rounded-lg bg-blue-100 text-blue-900 border border-blue-300 shadow-2xs ${interactiveClasses} ${className}`}
        title={onClick ? 'Bấm để xem cẩm nang nhiệm vụ Phó Học Tập' : 'Ban cán sự: Lớp phó phụ trách học tập & nề nếp'}
      >
        <span className="text-xs">📘</span>
        <span>Phó Học Tập</span>
      </span>
    );
  }

  // 3. Lớp phó văn thể: Màu hồng nghệ thuật (tuân thủ quy tắc không dùng màu tím)
  if (
    normalized.includes('văn thể') ||
    normalized.includes('văn nghệ') ||
    normalized === 'pvt' ||
    normalized === 'pvtm'
  ) {
    return (
      <span
        data-testid="role-badge-pho-van-the"
        onClick={onClick}
        role={onClick ? 'button' : undefined}
        className={`inline-flex items-center gap-1 text-[10.5px] font-black uppercase px-2.5 py-0.5 rounded-lg bg-pink-100 text-pink-900 border border-pink-300 shadow-2xs ${interactiveClasses} ${className}`}
        title={onClick ? 'Bấm để xem cẩm nang nhiệm vụ Phó Văn Thể' : 'Ban cán sự: Lớp phó phụ trách văn thể & phong trào'}
      >
        <span className="text-xs">🎨</span>
        <span>Phó Văn Thể</span>
      </span>
    );
  }

  // 4. Lớp phó lao động / Lớp phó khác: Màu xanh lam/biển
  if (
    normalized.includes('lao động') ||
    normalized === 'plđ' ||
    (normalized.includes('phó') && !normalized.includes('tổ'))
  ) {
    const isLaoDong = normalized.includes('lao động') || normalized === 'plđ';
    return (
      <span
        data-testid="role-badge-lop-pho"
        onClick={onClick}
        role={onClick ? 'button' : undefined}
        className={`inline-flex items-center gap-1 text-[10.5px] font-black uppercase px-2.5 py-0.5 rounded-lg bg-sky-100 text-sky-900 border border-sky-300 shadow-2xs ${interactiveClasses} ${className}`}
        title={onClick ? `Bấm để xem cẩm nang nhiệm vụ ${rawRole}` : `Ban cán sự: ${rawRole}`}
      >
        <span className="text-xs">{isLaoDong ? '🧹' : '🛡️'}</span>
        <span>{isLaoDong ? 'Phó Lao Động' : rawRole}</span>
      </span>
    );
  }

  // 5. Cờ đỏ: Màu đỏ tươi/rose với icon ngôi sao
  if (
    normalized.includes('cờ đỏ') ||
    normalized.includes('sao đỏ') ||
    normalized === 'cđ'
  ) {
    return (
      <span
        data-testid="role-badge-co-do"
        onClick={onClick}
        role={onClick ? 'button' : undefined}
        className={`inline-flex items-center gap-1 text-[10.5px] font-black uppercase px-2.5 py-0.5 rounded-lg bg-rose-100 text-rose-900 border border-rose-300 shadow-2xs ${interactiveClasses} ${className}`}
        title={onClick ? 'Bấm để xem cẩm nang nhiệm vụ Cờ Đỏ' : 'Ban cán sự: Đội cờ đỏ nề nếp thi đua'}
      >
        <span className="text-xs">⭐</span>
        <span>Cờ Đỏ</span>
      </span>
    );
  }

  // 6. Tổ trưởng: Màu xanh lục đặc trưng
  if (normalized.includes('tổ trưởng') || normalized === 'tt') {
    return (
      <span
        data-testid="role-badge-to-truong"
        onClick={onClick}
        role={onClick ? 'button' : undefined}
        className={`inline-flex items-center gap-1 text-[10.5px] font-black uppercase px-2.5 py-0.5 rounded-lg bg-emerald-100 text-emerald-900 border border-emerald-300 shadow-2xs ${interactiveClasses} ${className}`}
        title={onClick ? 'Bấm để xem cẩm nang nhiệm vụ Tổ Trưởng' : 'Ban cán sự: Tổ trưởng tự quản tổ'}
      >
        <span className="text-xs">🚩</span>
        <span>{rawRole.includes('Tổ') ? rawRole : 'Tổ Trưởng'}</span>
      </span>
    );
  }

  // 7. Tổ phó: Màu xanh ngọc (Teal)
  if (normalized.includes('tổ phó') || normalized === 'tp') {
    return (
      <span
        data-testid="role-badge-to-pho"
        onClick={onClick}
        role={onClick ? 'button' : undefined}
        className={`inline-flex items-center gap-1 text-[10.5px] font-bold uppercase px-2 py-0.5 rounded-lg bg-teal-100 text-teal-900 border border-teal-300 shadow-2xs ${interactiveClasses} ${className}`}
        title={onClick ? 'Bấm để xem cẩm nang nhiệm vụ Tổ Phó' : 'Ban cán sự: Tổ phó hỗ trợ tổ trưởng'}
      >
        <span className="text-xs">🌱</span>
        <span>{rawRole.includes('Tổ') ? rawRole : 'Tổ Phó'}</span>
      </span>
    );
  }

  // 6. Thành viên thông thường
  return (
    <span
      data-testid="role-badge-thanh-vien"
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      className={`inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 border border-slate-200/70 ${interactiveClasses} ${className}`}
      title={onClick ? 'Bấm để xem trách nhiệm thành viên' : 'Học sinh thành viên lớp 6A6'}
    >
      {rawRole}
    </span>
  );
};
