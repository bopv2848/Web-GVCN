import { supabase } from '../../../services/supabaseClient';
import { sandboxService } from '../../sandbox/services/sandboxService';
import type {
  ClassroomElementsConfig,
  TeacherDeskPosition,
  DoorPosition,
} from '../../../types/seating';

export function parseClassroomElementsConfig(
  raw: Partial<ClassroomElementsConfig>
): ClassroomElementsConfig {
  return {
    teacherDeskPosition: ['left', 'center', 'right'].includes(raw.teacherDeskPosition as string)
      ? (raw.teacherDeskPosition as TeacherDeskPosition)
      : 'right',
    doorPosition: ['left', 'right'].includes(raw.doorPosition as string)
      ? (raw.doorPosition as DoorPosition)
      : 'right',
    doorAngle: typeof raw.doorAngle === 'number' ? ((raw.doorAngle % 360) + 360) % 360 : 180,
    teacherDeskLabel:
      typeof raw.teacherDeskLabel === 'string' && raw.teacherDeskLabel.trim()
        ? raw.teacherDeskLabel.trim()
        : undefined,
    teacherDeskWidth:
      typeof raw.teacherDeskWidth === 'number' &&
      raw.teacherDeskWidth >= 200 &&
      raw.teacherDeskWidth <= 600
        ? Math.round(raw.teacherDeskWidth)
        : 384,
    teacherDeskScale:
      typeof raw.teacherDeskScale === 'number' &&
      raw.teacherDeskScale >= 70 &&
      raw.teacherDeskScale <= 150
        ? Math.round(raw.teacherDeskScale)
        : 100,
    doorWidth:
      typeof raw.doorWidth === 'number' && raw.doorWidth >= 100 && raw.doorWidth <= 400
        ? Math.round(raw.doorWidth)
        : 180,
    doorScale:
      typeof raw.doorScale === 'number' && raw.doorScale >= 70 && raw.doorScale <= 150
        ? Math.round(raw.doorScale)
        : 100,
    studentDeskScale:
      typeof raw.studentDeskScale === 'number' &&
      raw.studentDeskScale >= 70 &&
      raw.studentDeskScale <= 140
        ? Math.round(raw.studentDeskScale)
        : 100,
    isDimensionsLocked: typeof raw.isDimensionsLocked === 'boolean' ? raw.isDimensionsLocked : false,
  };
}

/**
 * Lấy cấu hình lớp đầy đủ từ Supabase Cloud (class_configs -> classes.settings -> localStorage)
 */
export async function getClassSeatingConfig(classId: string): Promise<{
  rotationEnabled: boolean;
  schoolYearStartDate: string;
}> {
  const defaultStartDate = '2026-09-01';
  let rotationEnabled = false;
  let schoolYearStartDate = defaultStartDate;

  try {
    const { data: cfgData, error: cfgErr } = await supabase
      .from('class_configs')
      .select('seating_rotation_enabled, school_year_start_date')
      .eq('class_id', classId)
      .maybeSingle();

    if (!cfgErr && cfgData) {
      if (typeof cfgData.seating_rotation_enabled === 'boolean') {
        rotationEnabled = cfgData.seating_rotation_enabled;
      }
      if (cfgData.school_year_start_date) {
        schoolYearStartDate = cfgData.school_year_start_date;
      }
      localStorage.setItem(`seating_rotation_enabled_${classId}`, String(rotationEnabled));
      localStorage.setItem(`school_year_start_date_${classId}`, schoolYearStartDate);
      return { rotationEnabled, schoolYearStartDate };
    }

    const { data: classData, error: classErr } = await supabase
      .from('classes')
      .select('settings')
      .eq('id', classId)
      .maybeSingle();

    if (!classErr && classData?.settings) {
      const settings = classData.settings as Record<string, unknown>;
      if (typeof settings.seating_rotation_enabled === 'boolean') {
        rotationEnabled = settings.seating_rotation_enabled;
      }
      if (typeof settings.school_year_start_date === 'string' && settings.school_year_start_date) {
        schoolYearStartDate = settings.school_year_start_date;
      }
      localStorage.setItem(`seating_rotation_enabled_${classId}`, String(rotationEnabled));
      localStorage.setItem(`school_year_start_date_${classId}`, schoolYearStartDate);
      return { rotationEnabled, schoolYearStartDate };
    }
  } catch (err) {
    console.warn('Lỗi đọc cấu hình lớp từ Cloud:', err);
  }

  const savedRot = localStorage.getItem(`seating_rotation_enabled_${classId}`);
  if (savedRot !== null) rotationEnabled = savedRot === 'true';
  const savedDate = localStorage.getItem(`school_year_start_date_${classId}`);
  if (savedDate) schoolYearStartDate = savedDate;

  return { rotationEnabled, schoolYearStartDate };
}

/**
 * Đồng bộ cấu hình vào trường settings của bảng classes
 */
export async function syncToClassSettings(
  classId: string,
  updates: {
    rotationEnabled?: boolean;
    schoolYearStartDate?: string;
    rows?: number;
    cols?: number;
  }
): Promise<void> {
  try {
    const { data } = await supabase
      .from('classes')
      .select('settings')
      .eq('id', classId)
      .maybeSingle();

    const currentSettings = (data?.settings as Record<string, unknown>) || {};
    const nextSettings = { ...currentSettings };
    if (updates.rotationEnabled !== undefined) {
      nextSettings.seating_rotation_enabled = updates.rotationEnabled;
    }
    if (updates.schoolYearStartDate !== undefined) {
      nextSettings.school_year_start_date = updates.schoolYearStartDate;
    }
    if (updates.rows !== undefined) {
      nextSettings.seating_rows = updates.rows;
    }
    if (updates.cols !== undefined) {
      nextSettings.seating_cols = updates.cols;
    }

    await supabase.from('classes').update({ settings: nextSettings }).eq('id', classId);
  } catch (err) {
    console.warn('Không thể đồng bộ settings vào classes:', err);
  }
}

/**
 * Cập nhật cấu hình lớp lên Supabase Cloud (Chế độ xoay và/hoặc Ngày bắt đầu năm học)
 */
export async function updateClassSeatingConfig(
  classId: string,
  updates: { rotationEnabled?: boolean; schoolYearStartDate?: string },
  syncSettingsFn: typeof syncToClassSettings = syncToClassSettings
): Promise<void> {
  if (updates.rotationEnabled !== undefined) {
    localStorage.setItem(`seating_rotation_enabled_${classId}`, String(updates.rotationEnabled));
  }
  if (updates.schoolYearStartDate !== undefined) {
    localStorage.setItem(`school_year_start_date_${classId}`, updates.schoolYearStartDate);
  }

  try {
    const payload: Record<string, unknown> = {
      class_id: classId,
      updated_at: new Date().toISOString(),
    };
    if (updates.rotationEnabled !== undefined) {
      payload.seating_rotation_enabled = updates.rotationEnabled;
    }
    if (updates.schoolYearStartDate !== undefined) {
      payload.school_year_start_date = updates.schoolYearStartDate;
    }

    const { error: cfgErr } = await supabase
      .from('class_configs')
      .upsert(payload, { onConflict: 'class_id' });

    if (!cfgErr) {
      await syncSettingsFn(classId, updates);
      return;
    }
  } catch {
    // Tiếp tục fallback vào classes.settings
  }

  await syncSettingsFn(classId, updates);
}

/**
 * Lấy cấu hình vị trí Bàn Giáo Viên & Cửa Ra Vào từ cột elements_config bảng classes
 */
export async function getClassroomElementsConfig(
  classId: string
): Promise<ClassroomElementsConfig | null> {
  if (sandboxService.isSandboxActive()) {
    return null;
  }
  try {
    const { data, error } = await supabase
      .from('classes')
      .select('elements_config')
      .eq('id', classId)
      .maybeSingle();

    if (error || !data || !data.elements_config) {
      return null;
    }

    return parseClassroomElementsConfig(data.elements_config as Partial<ClassroomElementsConfig>);
  } catch (err) {
    console.warn('Lỗi tải cấu hình elements_config từ Supabase:', err);
    return null;
  }
}

/**
 * Lưu cấu hình vị trí Bàn Giáo Viên & Cửa Ra Vào vào cột elements_config bảng classes
 */
export async function saveClassroomElementsConfig(
  classId: string,
  config: ClassroomElementsConfig
): Promise<boolean> {
  if (sandboxService.isSandboxActive()) {
    return true;
  }
  try {
    const { error } = await supabase
      .from('classes')
      .update({
        elements_config: config,
        updated_at: new Date().toISOString(),
      })
      .eq('id', classId);

    if (error) {
      console.warn('Lỗi lưu elements_config lên Supabase classes:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('Ngoại lệ khi lưu elements_config lên Supabase:', err);
    return false;
  }
}

/**
 * Đăng ký lắng nghe thay đổi vị trí Bàn Giáo Viên & Cửa Ra Vào theo thời gian thực
 */
export function subscribeToClassroomElements(
  classId: string,
  onElementsChange: (config: ClassroomElementsConfig) => void,
  onStatusChange?: (status: 'connected' | 'connecting' | 'disconnected') => void
) {
  if (sandboxService.isSandboxActive() || !classId) {
    if (onStatusChange) onStatusChange('connected');
    return () => {};
  }

  if (onStatusChange) onStatusChange('connecting');

  const channelName = `realtime-classroom-elements-${classId}`;
  const channel = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'classes',
        filter: `id=eq.${classId}`,
      },
      (payload: { new?: { elements_config?: Partial<ClassroomElementsConfig> } }) => {
        const elementsConfig = payload?.new?.elements_config;
        if (elementsConfig) {
          onElementsChange(parseClassroomElementsConfig(elementsConfig));
        }
      }
    )
    .subscribe((status) => {
      if (!onStatusChange) return;
      if (status === 'SUBSCRIBED') {
        onStatusChange('connected');
      } else if (status === 'TIMED_OUT' || status === 'CHANNEL_ERROR' || status === 'CLOSED') {
        onStatusChange('disconnected');
      }
    });

  return () => {
    if (onStatusChange) onStatusChange('disconnected');
    supabase.removeChannel(channel);
  };
}
