import React, { Suspense, lazy } from 'react';
import { ClassroomTimerWidget } from './ClassroomTimerWidget';
import type { SpinHistoryItem } from './PresentationSidePanel';
import type { WinnerStudentInfo } from './RandomStudentModal';
import type { BattleMatch } from '../types/battleTypes';
import type { RemoteSessionInfo } from '../services/seatingRemoteService';
import type { TimerExternalAction } from '../hooks/useSeatingRemoteDeck';
import type { SeatingPickMode } from '../hooks/useSeatingRandomPicker';
import type {
  SeatAssignmentWithStudent,
  SeatingMedicalAnalysis,
  SeatingPreset,
  ClassroomElementsConfig,
} from '../../../types/seating';
import type { SeatingPrintCustomHeader } from '../hooks/useSeatingPrintConfig';
import type { EpidemicAlert } from '../../../types/attendance';
import type { Student } from '../../../types/student';

const StudentMedicalModal = lazy(() =>
  import('./StudentMedicalModal').then((m) => ({ default: m.StudentMedicalModal }))
);
const ClusterDetailModal = lazy(() =>
  import('./ClusterDetailModal').then((m) => ({ default: m.ClusterDetailModal }))
);
const MedicalReportModal = lazy(() =>
  import('../../attendance/components/MedicalReportModal').then((m) => ({
    default: m.MedicalReportModal,
  }))
);
const SchoolYearStartModal = lazy(() =>
  import('./SchoolYearStartModal').then((m) => ({ default: m.SchoolYearStartModal }))
);
const SeatingPresetsModal = lazy(() =>
  import('./SeatingPresetsModal').then((m) => ({ default: m.SeatingPresetsModal }))
);
const RoomLayoutConfigModal = lazy(() =>
  import('./RoomLayoutConfigModal').then((m) => ({ default: m.RoomLayoutConfigModal }))
);
const RandomStudentModal = lazy(() =>
  import('./RandomStudentModal').then((m) => ({ default: m.RandomStudentModal }))
);
const TeamBattleModal = lazy(() =>
  import('./TeamBattleModal').then((m) => ({ default: m.TeamBattleModal }))
);
const SeatingPrintModal = lazy(() =>
  import('./SeatingPrintModal').then((m) => ({ default: m.SeatingPrintModal }))
);
const RemotePairingModal = lazy(() =>
  import('./RemotePairingModal').then((m) => ({ default: m.RemotePairingModal }))
);
const CalledStudentsDrawer = lazy(() =>
  import('./CalledStudentsDrawer').then((m) => ({ default: m.CalledStudentsDrawer }))
);

export interface SeatingModalsHostProps {
  classNameTitle: string;
  schoolNameTitle: string;
  logoUrl?: string;
  userPhone?: string;
  selectedStudent: Student | null;
  onCloseSelectedStudent: () => void;
  medicalAnalysis: SeatingMedicalAnalysis;
  sickReasonMap: Map<string, string>;
  isClusterModalOpen: boolean;
  onCloseClusterModal: () => void;
  epidemicAlert: EpidemicAlert | null;
  isMedicalReportOpen: boolean;
  onOpenMedicalReport: () => void;
  onCloseMedicalReport: () => void;
  isStartDateModalOpen: boolean;
  onCloseStartDateModal: () => void;
  schoolYearStartDate: string;
  onSaveStartDate: (date: string) => Promise<void>;
  isPresetsModalOpen: boolean;
  onClosePresetsModal: () => void;
  presets: SeatingPreset[];
  assignments: SeatAssignmentWithStudent[];
  elementsConfig: ClassroomElementsConfig;
  onSaveCurrentAsPreset: (
    name: string,
    description: string,
    elementsConfig?: Partial<ClassroomElementsConfig>
  ) => Promise<void> | void;
  onApplyPreset: (preset: SeatingPreset) => void;
  onDeletePreset: (presetId: string) => Promise<void> | void;
  onUpdatePreset: (presetId: string, name: string, description: string) => Promise<void> | void;
  isLayoutConfigModalOpen: boolean;
  onCloseLayoutConfigModal: () => void;
  totalRows: number;
  totalCols: number;
  totalStudentsCount: number;
  femaleStudentsCount: number;
  onUpdateLayoutDimensions: (rows: number, cols: number) => Promise<void>;
  onUpdateElementsConfig: (partial: Partial<ClassroomElementsConfig>) => void;
  isPrintModalOpen: boolean;
  onClosePrintModal: () => void;
  headerConfig: SeatingPrintCustomHeader;
  onUpdateHeaderConfig: (partial: Partial<SeatingPrintCustomHeader>) => void;
  onResetHeaderConfig: () => void;
  onExportPdf: () => Promise<void>;
  isExportingPdf: boolean;
  isTimerWidgetOpen: boolean;
  onCloseTimerWidget: () => void;
  timerExternalAction: TimerExternalAction | null;
  onTimerStateChange: (state: {
    remainingSeconds: number;
    isRunning: boolean;
    totalSeconds: number;
  }) => void;
  isWinnerModalOpen: boolean;
  winnerStudent: WinnerStudentInfo | null;
  onSpinAgain: (overrideMode?: SeatingPickMode) => void;
  onAwardPoints: (points: number, reason: string) => Promise<void>;
  onAssignTask: (taskText: string) => void;
  onCloseWinnerModal: () => void;
  isBattleModalOpen: boolean;
  currentBattle: BattleMatch | null;
  onAwardBattlePoints: (team: 'teamA' | 'teamB' | 'both', points: number, reason: string) => Promise<void>;
  onAssignBattleTask: (taskText: string) => void;
  onCloseBattleModal: () => void;
  isRemoteModalOpen: boolean;
  onCloseRemoteModal: () => void;
  remoteSession: RemoteSessionInfo;
  isRemoteConnected: boolean;
  connectedDeviceName: string;
  isCalledDrawerOpen: boolean;
  onCloseCalledDrawer: () => void;
  spinHistory: SpinHistoryItem[];
  onRemoveHistoryItem: (id: string) => void;
  onClearHistory: () => void;
  onAwardCalledStudentPoints: (
    studentId: string,
    studentName: string,
    points: number,
    reason: string
  ) => Promise<void>;
}

export const SeatingModalsHost: React.FC<SeatingModalsHostProps> = ({
  classNameTitle,
  schoolNameTitle,
  logoUrl,
  userPhone,
  selectedStudent,
  onCloseSelectedStudent,
  medicalAnalysis,
  sickReasonMap,
  isClusterModalOpen,
  onCloseClusterModal,
  epidemicAlert,
  isMedicalReportOpen,
  onOpenMedicalReport,
  onCloseMedicalReport,
  isStartDateModalOpen,
  onCloseStartDateModal,
  schoolYearStartDate,
  onSaveStartDate,
  isPresetsModalOpen,
  onClosePresetsModal,
  presets,
  assignments,
  elementsConfig,
  onSaveCurrentAsPreset,
  onApplyPreset,
  onDeletePreset,
  onUpdatePreset,
  isLayoutConfigModalOpen,
  onCloseLayoutConfigModal,
  totalRows,
  totalCols,
  totalStudentsCount,
  femaleStudentsCount,
  onUpdateLayoutDimensions,
  onUpdateElementsConfig,
  isPrintModalOpen,
  onClosePrintModal,
  headerConfig,
  onUpdateHeaderConfig,
  onResetHeaderConfig,
  onExportPdf,
  isExportingPdf,
  isTimerWidgetOpen,
  onCloseTimerWidget,
  timerExternalAction,
  onTimerStateChange,
  isWinnerModalOpen,
  winnerStudent,
  onSpinAgain,
  onAwardPoints,
  onAssignTask,
  onCloseWinnerModal,
  isBattleModalOpen,
  currentBattle,
  onAwardBattlePoints,
  onAssignBattleTask,
  onCloseBattleModal,
  isRemoteModalOpen,
  onCloseRemoteModal,
  remoteSession,
  isRemoteConnected,
  connectedDeviceName,
  isCalledDrawerOpen,
  onCloseCalledDrawer,
  spinHistory,
  onRemoveHistoryItem,
  onClearHistory,
  onAwardCalledStudentPoints,
}) => {
  return (
    <Suspense fallback={null}>
      {selectedStudent && (
        <StudentMedicalModal
          student={selectedStudent}
          medicalAnalysis={medicalAnalysis}
          sickReasonMap={sickReasonMap}
          onClose={onCloseSelectedStudent}
        />
      )}

      {isClusterModalOpen && (
        <ClusterDetailModal
          isOpen={isClusterModalOpen}
          onClose={onCloseClusterModal}
          clusters={medicalAnalysis.clusters}
          onOpenMedicalReport={onOpenMedicalReport}
        />
      )}

      {epidemicAlert && isMedicalReportOpen && (
        <MedicalReportModal
          isOpen={isMedicalReportOpen}
          onClose={onCloseMedicalReport}
          alert={epidemicAlert}
          className={classNameTitle}
          schoolName={schoolNameTitle}
          teacherName="Thầy Phan Văn Bộ"
        />
      )}

      {isStartDateModalOpen && (
        <SchoolYearStartModal
          isOpen={isStartDateModalOpen}
          onClose={onCloseStartDateModal}
          currentStartDate={schoolYearStartDate}
          onSave={onSaveStartDate}
        />
      )}

      {isPresetsModalOpen && (
        <SeatingPresetsModal
          isOpen={isPresetsModalOpen}
          onClose={onClosePresetsModal}
          presets={presets}
          currentAssignments={assignments}
          currentElementsConfig={elementsConfig}
          onSaveCurrentAsPreset={onSaveCurrentAsPreset}
          onApplyPreset={onApplyPreset}
          onDeletePreset={onDeletePreset}
          onUpdatePreset={onUpdatePreset}
        />
      )}

      {isLayoutConfigModalOpen && (
        <RoomLayoutConfigModal
          isOpen={isLayoutConfigModalOpen}
          onClose={onCloseLayoutConfigModal}
          currentRows={totalRows}
          currentCols={totalCols}
          totalStudents={totalStudentsCount}
          elementsConfig={elementsConfig}
          onSave={onUpdateLayoutDimensions}
          onSaveElementsConfig={onUpdateElementsConfig}
        />
      )}

      {isPrintModalOpen && (
        <SeatingPrintModal
          isOpen={isPrintModalOpen}
          onClose={onClosePrintModal}
          headerConfig={headerConfig}
          onUpdateHeaderConfig={onUpdateHeaderConfig}
          onResetHeaderConfig={onResetHeaderConfig}
          logoUrl={logoUrl}
          onExportPdf={onExportPdf}
          isExportingPdf={isExportingPdf}
          totalStudents={totalStudentsCount}
          femaleStudents={femaleStudentsCount}
          elementsConfig={elementsConfig}
          userPhone={userPhone}
        />
      )}

      <ClassroomTimerWidget
        isOpen={isTimerWidgetOpen}
        onClose={onCloseTimerWidget}
        externalAction={timerExternalAction}
        onTimerStateChange={onTimerStateChange}
      />

      {isWinnerModalOpen && (
        <RandomStudentModal
          isOpen={isWinnerModalOpen}
          winner={winnerStudent}
          onSpinAgain={onSpinAgain}
          onAwardPoints={onAwardPoints}
          onAssignTask={onAssignTask}
          onClose={onCloseWinnerModal}
        />
      )}

      {isBattleModalOpen && (
        <TeamBattleModal
          isOpen={isBattleModalOpen}
          battle={currentBattle}
          onSpinAgain={onSpinAgain}
          onAwardPoints={onAwardBattlePoints}
          onAssignTask={onAssignBattleTask}
          onClose={onCloseBattleModal}
        />
      )}

      {isRemoteModalOpen && (
        <RemotePairingModal
          isOpen={isRemoteModalOpen}
          onClose={onCloseRemoteModal}
          session={remoteSession}
          isConnected={isRemoteConnected}
          connectedDeviceName={connectedDeviceName}
        />
      )}

      {isCalledDrawerOpen && (
        <CalledStudentsDrawer
          isOpen={isCalledDrawerOpen}
          onClose={onCloseCalledDrawer}
          historyItems={spinHistory}
          onRemoveItem={onRemoveHistoryItem}
          onClearAll={onClearHistory}
          totalStudents={totalStudentsCount}
          onAwardPoints={onAwardCalledStudentPoints}
        />
      )}
    </Suspense>
  );
};
