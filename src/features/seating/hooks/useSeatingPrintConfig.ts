import { useState, useEffect, useCallback } from 'react';
import type { ClassInfo } from '../../../types/auth';
import { formatPhoneNumber, type PhoneDisplayFormat } from '../utils/seatingPhoneUtils';
import type { AisleHeaderFormat, AisleNumberingMode } from '../utils/seatingAisleUtils';

export interface SeatingPrintCustomHeader {
  schoolName: string;
  className: string;
  teacherName: string;
  phoneNumber?: string;
  phoneFormat?: PhoneDisplayFormat;
  academicYear: string;
  title: string;
  appliedDate: string;
  modeNote?: string;
  colorMode: 'color' | 'monochrome';
  fontSize?: 12 | 13 | 14;
  nameCase?: 'default' | 'uppercase';
  autoFitLongNames?: boolean;
  showClassSize?: boolean;
  classSizeText?: string;
  showDoorArrow?: boolean;
  teacherDeskPosition?: 'left' | 'center' | 'right';
  doorPosition?: 'left' | 'right';
  doorAngle?: number;
  showRoleBadges?: boolean;
  roleBadgePosition?: RoleBadgePosition;
  showOfficerRoster?: boolean;
  reverseDeskNumbering?: boolean;
  aisleHeaderFormat?: AisleHeaderFormat;
  aisleNumberingMode?: AisleNumberingMode;
  customAisleNumbers?: Record<number, number | string>;
}

export type RoleBadgePosition = 'below_name' | 'top_right';

interface UseSeatingPrintConfigProps {
  currentClass: ClassInfo | null;
  userFullName?: string;
  userPhone?: string;
  isRotationEnabled: boolean;
  activeWeekMode: 'odd' | 'even';
  schoolWeekNumber: number;
}

export const useSeatingPrintConfig = ({
  currentClass,
  userFullName,
  userPhone,
  isRotationEnabled,
  activeWeekMode,
  schoolWeekNumber,
}: UseSeatingPrintConfigProps) => {
  const classId = currentClass?.id || 'default_class';
  const storageKey = `gvcn_seating_print_config_${classId}`;

  const getDefaultConfig = useCallback((): SeatingPrintCustomHeader => {
    const rawName = currentClass?.name || '6A6';
    const cleanClass = rawName.replace(/^lớp\s+/i, '').trim();

    let defaultTeacher = 'Thầy Phan Văn Bộ';
    if (userFullName) {
      if (userFullName.startsWith('Thầy ') || userFullName.startsWith('Cô ')) {
        defaultTeacher = userFullName;
      } else {
        defaultTeacher = `Thầy/Cô ${userFullName}`;
      }
    }

    // Tự động lấy số điện thoại từ User Profile (userPhone hoặc localStorage gvcn_user_profile)
    let profilePhone = userPhone?.trim();
    if (!profilePhone && typeof window !== 'undefined') {
      try {
        const savedUserProfile = localStorage.getItem('gvcn_user_profile');
        if (savedUserProfile) {
          const parsed = JSON.parse(savedUserProfile);
          if (parsed?.phone?.trim()) {
            profilePhone = parsed.phone.trim();
          }
        }
      } catch {
        // ignore
      }
    }

    const defaultPhone = profilePhone || '0866732848';

    const defaultModeNote = isRotationEnabled
      ? `Chế độ: Áp dụng ${
          activeWeekMode === 'even' ? 'Tuần Chẵn (Tổ 3-4-1-2)' : 'Tuần Lẻ (Tổ 4-3-2-1)'
        } • Tuần ${schoolWeekNumber}`
      : 'Chế độ: Chỗ ngồi cố định';

    return {
      schoolName: currentClass?.schoolName || 'TRƯỜNG THCS TÂN HẢI',
      className: `LỚP ${cleanClass}`,
      teacherName: defaultTeacher,
      phoneNumber: formatPhoneNumber(defaultPhone, 'dots'),
      phoneFormat: 'dots',
      academicYear: currentClass?.academicYear || '2026 - 2027',
      title: 'SƠ ĐỒ CHỖ NGỒI HỌC SINH',
      appliedDate: new Date().toLocaleDateString('vi-VN'),
      modeNote: defaultModeNote,
      colorMode: 'color',
      fontSize: 14,
      nameCase: 'default',
      autoFitLongNames: true,
      showClassSize: true,
      classSizeText: '',
      showDoorArrow: true,
      teacherDeskPosition: 'center',
      doorPosition: 'right',
      doorAngle: 180,
      showRoleBadges: true,
      roleBadgePosition: 'below_name',
      reverseDeskNumbering: true,
      aisleHeaderFormat: 'day_to',
      aisleNumberingMode: 'auto_door',
      customAisleNumbers: { 0: 1, 1: 2, 2: 3, 3: 4 },
    };
  }, [currentClass, userFullName, userPhone, isRotationEnabled, activeWeekMode, schoolWeekNumber]);

  const [headerConfig, setHeaderConfig] = useState<SeatingPrintCustomHeader>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        const defaults = getDefaultConfig();

        const phoneFormat: PhoneDisplayFormat = parsed.phoneFormat || 'dots';

        // Tự động nhận diện & di chuyển dữ liệu nếu người dùng đã nhập SĐT vào ô Năm học cũ
        let academicYear = parsed.academicYear || defaults.academicYear;
        let phoneNumber = parsed.phoneNumber ?? defaults.phoneNumber;

        const isPhonePattern = (str?: string) => !!str && /^[0-9+\s().-]{9,15}$/.test(str.trim());
        const isYearPattern = (str?: string) => !!str && /(20\d\d|năm\s*học)/i.test(str);

        if (!parsed.phoneNumber && isPhonePattern(parsed.academicYear)) {
          phoneNumber = formatPhoneNumber(parsed.academicYear.trim(), phoneFormat);
          if (isYearPattern(parsed.modeNote)) {
            academicYear = parsed.modeNote.trim();
          } else {
            academicYear = defaults.academicYear;
          }
        } else if (phoneNumber) {
          phoneNumber = formatPhoneNumber(phoneNumber, phoneFormat);
        }

        return {
          ...defaults,
          ...parsed,
          academicYear,
          phoneNumber,
          phoneFormat,
          fontSize: parsed.fontSize || 14,
          nameCase: parsed.nameCase || 'default',
          autoFitLongNames: parsed.autoFitLongNames !== false,
          showClassSize: parsed.showClassSize !== false,
          classSizeText: parsed.classSizeText || '',
          showDoorArrow: parsed.showDoorArrow !== false,
          teacherDeskPosition: parsed.teacherDeskPosition || 'center',
          doorPosition: parsed.doorPosition || 'right',
          doorAngle: typeof parsed.doorAngle === 'number' ? parsed.doorAngle : 180,
          showRoleBadges: parsed.showRoleBadges !== false,
          roleBadgePosition: parsed.roleBadgePosition || 'below_name',
          reverseDeskNumbering: parsed.reverseDeskNumbering !== false,
        };
      }
    } catch {
      // ignore
    }
    return getDefaultConfig();
  });

  // Tự động đồng bộ số điện thoại từ Hồ sơ cá nhân (User Profile) khi người dùng cập nhật hoặc khi profile tải xong
  useEffect(() => {
    if (userPhone?.trim()) {
      const formatted = formatPhoneNumber(userPhone.trim(), headerConfig.phoneFormat || 'dots');
      setHeaderConfig((prev) => {
        // Cập nhật nếu chưa có SĐT hoặc đang dùng số mẫu mặc định 0866732848
        const cleanCurrent = prev.phoneNumber ? prev.phoneNumber.replace(/\D/g, '') : '';
        if (!cleanCurrent || cleanCurrent === '0866732848') {
          return { ...prev, phoneNumber: formatted };
        }
        return prev;
      });
    }
  }, [userPhone, headerConfig.phoneFormat]);

  // Cập nhật chế độ tuần khi có sự thay đổi tuần học nếu người dùng chưa sửa thủ công
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (!saved) {
        setHeaderConfig(getDefaultConfig());
      }
    } catch {
      // ignore
    }
  }, [getDefaultConfig, storageKey]);

  const updateHeaderConfig = (partial: Partial<SeatingPrintCustomHeader>) => {
    setHeaderConfig((prev) => {
      const updated = { ...prev, ...partial };
      try {
        localStorage.setItem(storageKey, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  };

  const resetHeaderConfig = () => {
    const defaults = getDefaultConfig();
    setHeaderConfig(defaults);
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
  };

  return {
    headerConfig,
    updateHeaderConfig,
    resetHeaderConfig,
  };
};
