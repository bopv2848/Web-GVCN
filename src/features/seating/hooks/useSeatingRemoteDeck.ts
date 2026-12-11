import { useState, useMemo, useRef, useEffect } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import type { Student } from '../../../types/student';
import type { SeatingPickMode } from './useSeatingRandomPicker';
import { seatingRemoteService, type RemoteSessionInfo } from '../services/seatingRemoteService';
import { pointsService } from '../../points/services/pointsService';
import { playPointsChime } from '../../../utils/soundNotification';
import { showToast } from '../../../services/feedbackService';

export interface TimerExternalAction {
  action: 'start' | 'pause' | 'reset' | 'set_preset';
  durationSeconds?: number;
  timestamp: number;
}

interface UseSeatingRemoteDeckParams {
  classId: string;
  allClassStudents: Student[];
  onTriggerSpin: (mode: SeatingPickMode) => void;
  onToggleViewMode: (mode: '2d' | '3d') => void;
  onToggleFullscreen: () => void;
  onOpenTimer: () => void;
}

const parseDeviceName = (ua?: string): string => {
  if (!ua) return 'Điện thoại của Thầy';
  if (/iPhone/i.test(ua)) return 'iPhone của Thầy';
  if (/iPad/i.test(ua)) return 'iPad của Thầy';
  if (/Android/i.test(ua)) {
    const match = ua.match(/Android[^;]+;\s*([^;)]+)/);
    if (match && match[1]) return match[1].trim();
    return 'Điện thoại Android';
  }
  return 'Điện thoại của Thầy';
};

export const useSeatingRemoteDeck = ({
  classId,
  allClassStudents,
  onTriggerSpin,
  onToggleViewMode,
  onToggleFullscreen,
  onOpenTimer,
}: UseSeatingRemoteDeckParams) => {
  const remoteSession = useMemo<RemoteSessionInfo>(
    () => seatingRemoteService.getOrCreateSession(classId),
    [classId]
  );

  const [isRemoteModalOpen, setIsRemoteModalOpen] = useState<boolean>(false);
  const [isRemoteConnected, setIsRemoteConnected] = useState<boolean>(false);
  const [connectedDeviceName, setConnectedDeviceName] = useState<string>('');
  const [timerExternalAction, setTimerExternalAction] = useState<TimerExternalAction | null>(null);
  const remoteChannelRef = useRef<RealtimeChannel | null>(null);

  const onTriggerSpinRef = useRef(onTriggerSpin);
  onTriggerSpinRef.current = onTriggerSpin;

  const allClassStudentsRef = useRef(allClassStudents);
  allClassStudentsRef.current = allClassStudents;

  const onToggleViewModeRef = useRef(onToggleViewMode);
  onToggleViewModeRef.current = onToggleViewMode;

  const onToggleFullscreenRef = useRef(onToggleFullscreen);
  onToggleFullscreenRef.current = onToggleFullscreen;

  const onOpenTimerRef = useRef(onOpenTimer);
  onOpenTimerRef.current = onOpenTimer;

  useEffect(() => {
    if (!classId || !remoteSession) return;

    const channel = seatingRemoteService.initHostChannel(
      classId,
      remoteSession.sessionId,
      remoteSession.pin,
      {
        onClientConnected: (deviceInfo) => {
          setIsRemoteConnected(true);
          const devName = parseDeviceName(deviceInfo.userAgent);
          setConnectedDeviceName(devName);
          showToast(`📱 Đã kết nối với ${devName}!`, 'success', { durationMs: 3500 });
        },
        onTriggerSpin: (mode) => {
          showToast(`📱 Nhận lệnh bốc thăm (${mode.toUpperCase()}) từ điện thoại...`, 'info', {
            durationMs: 2500,
          });
          onTriggerSpinRef.current(mode);
        },
        onTriggerTimer: (action, durationSeconds) => {
          onOpenTimerRef.current();
          setTimerExternalAction({
            action,
            durationSeconds,
            timestamp: Date.now(),
          });
        },
        onAwardPoints: async (payload) => {
          try {
            if (payload.studentId) {
              const targetStudent = allClassStudentsRef.current.find(
                (s) => s.id === payload.studentId
              );
              const targetName = targetStudent?.fullName || 'Học sinh';

              await pointsService.createTransaction({
                classId,
                targetType: 'student',
                studentId: payload.studentId,
                points: payload.points,
                stars: Math.max(1, Math.floor(payload.points / 2)),
                reason: payload.reason || 'Phát biểu xây dựng bài (Remote Deck)',
                note: `Thưởng điểm từ Điện thoại điều khiển (${targetName})`,
              });

              playPointsChime();
              showToast(`⭐ Điện thoại đã cộng ${payload.points} điểm cho ${targetName}!`, 'success', {
                durationMs: 3000,
              });

              if (remoteChannelRef.current) {
                seatingRemoteService.broadcastPointsAwarded(remoteChannelRef.current, {
                  studentName: targetName,
                  points: payload.points,
                });
              }
            }
          } catch (err) {
            console.error('Lỗi cộng điểm từ Remote Deck:', err);
          }
        },
        onToggleViewMode: (mode) => {
          onToggleViewModeRef.current(mode);
        },
        onToggleFullscreen: () => {
          onToggleFullscreenRef.current();
        },
      }
    );

    remoteChannelRef.current = channel;

    return () => {
      channel.unsubscribe();
      remoteChannelRef.current = null;
      setIsRemoteConnected(false);
    };
  }, [classId, remoteSession]);

  const handleTimerStateChange = (state: {
    remainingSeconds: number;
    isRunning: boolean;
    totalSeconds: number;
  }) => {
    if (remoteChannelRef.current) {
      seatingRemoteService.broadcastTimerUpdate(remoteChannelRef.current, state);
    }
  };

  return {
    remoteSession,
    isRemoteModalOpen,
    setIsRemoteModalOpen,
    isRemoteConnected,
    connectedDeviceName,
    remoteChannelRef,
    timerExternalAction,
    handleTimerStateChange,
  };
};
