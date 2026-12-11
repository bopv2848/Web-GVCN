import React, { Suspense, lazy } from 'react';
import type { Student, Group } from '../../../types/student';
import type { StudentFormData } from '../schemas/studentSchema';

const StudentFormModal = lazy(() =>
  import('./StudentFormModal').then((m) => ({ default: m.StudentFormModal }))
);
const DeleteStudentModal = lazy(() =>
  import('./DeleteStudentModal').then((m) => ({ default: m.DeleteStudentModal }))
);
const DeleteAllStudentsModal = lazy(() =>
  import('./DeleteAllStudentsModal').then((m) => ({ default: m.DeleteAllStudentsModal }))
);
const ImportExportModal = lazy(() =>
  import('./ImportExportModal').then((m) => ({ default: m.ImportExportModal }))
);
const BatchAvatarUploadModal = lazy(() =>
  import('./BatchAvatarUploadModal').then((m) => ({ default: m.BatchAvatarUploadModal }))
);
const ReorderStudentsModal = lazy(() =>
  import('./ReorderStudentsModal').then((m) => ({ default: m.ReorderStudentsModal }))
);
const InviteTokenModal = lazy(() =>
  import('./InviteTokenModal').then((m) => ({ default: m.InviteTokenModal }))
);
const OfficerTaskModal = lazy(() =>
  import('./OfficerTaskModal').then((m) => ({ default: m.OfficerTaskModal }))
);

interface StudentsModalsHostProps {
  classId: string;
  className: string;
  canDeleteAll: boolean;
  students: Student[];
  groups: Group[];
  isFormOpen: boolean;
  editingStudent: Student | null;
  onCloseForm: () => void;
  onSaveStudent: (formData: StudentFormData) => Promise<void>;
  deletingStudent: Student | null;
  onCloseDelete: () => void;
  onConfirmDelete: (studentId: string) => Promise<void>;
  isImportOpen: boolean;
  onCloseImport: () => void;
  onReloadData: () => Promise<void>;
  onOpenDeleteAll: () => void;
  isBatchAvatarOpen: boolean;
  onCloseBatchAvatar: () => void;
  isReorderOpen: boolean;
  onCloseReorder: () => void;
  onReorderSuccess: () => void;
  isDeleteAllOpen: boolean;
  onCloseDeleteAll: () => void;
  onConfirmDeleteAll: () => Promise<void>;
  onOpenImport: () => void;
  inviteStudent: Student | null;
  onCloseInvite: () => void;
  taskStudent: Student | null;
  onCloseTask: () => void;
}

export const StudentsModalsHost: React.FC<StudentsModalsHostProps> = ({
  classId,
  className,
  canDeleteAll,
  students,
  groups,
  isFormOpen,
  editingStudent,
  onCloseForm,
  onSaveStudent,
  deletingStudent,
  onCloseDelete,
  onConfirmDelete,
  isImportOpen,
  onCloseImport,
  onReloadData,
  onOpenDeleteAll,
  isBatchAvatarOpen,
  onCloseBatchAvatar,
  isReorderOpen,
  onCloseReorder,
  onReorderSuccess,
  isDeleteAllOpen,
  onCloseDeleteAll,
  onConfirmDeleteAll,
  onOpenImport,
  inviteStudent,
  onCloseInvite,
  taskStudent,
  onCloseTask,
}) => {
  return (
    <Suspense fallback={null}>
      {isFormOpen && (
        <StudentFormModal
          isOpen={isFormOpen}
          onClose={onCloseForm}
          onSubmit={onSaveStudent}
          student={editingStudent}
          groups={groups}
          allStudents={students}
          classId={classId}
        />
      )}

      {deletingStudent && (
        <DeleteStudentModal
          isOpen={Boolean(deletingStudent)}
          onClose={onCloseDelete}
          onConfirm={onConfirmDelete}
          student={deletingStudent}
        />
      )}

      {isImportOpen && (
        <ImportExportModal
          isOpen={isImportOpen}
          onClose={onCloseImport}
          onSuccess={onReloadData}
          students={students}
          classId={classId}
          className={className}
          onOpenDeleteAll={canDeleteAll ? onOpenDeleteAll : undefined}
          canDeleteAll={canDeleteAll}
        />
      )}

      {isBatchAvatarOpen && (
        <BatchAvatarUploadModal
          isOpen={isBatchAvatarOpen}
          onClose={onCloseBatchAvatar}
          students={students}
          classId={classId}
          onSuccess={onReloadData}
        />
      )}

      {isReorderOpen && (
        <ReorderStudentsModal
          isOpen={isReorderOpen}
          onClose={onCloseReorder}
          students={students}
          classId={classId}
          className={className}
          onSuccess={onReorderSuccess}
        />
      )}

      {isDeleteAllOpen && (
        <DeleteAllStudentsModal
          isOpen={isDeleteAllOpen}
          onClose={onCloseDeleteAll}
          onConfirm={onConfirmDeleteAll}
          students={students}
          className={className}
          onOpenImport={onOpenImport}
          canDeleteAll={canDeleteAll}
        />
      )}

      {inviteStudent && (
        <InviteTokenModal
          isOpen={Boolean(inviteStudent)}
          onClose={onCloseInvite}
          student={inviteStudent}
        />
      )}

      {taskStudent && (
        <OfficerTaskModal
          isOpen={Boolean(taskStudent)}
          onClose={onCloseTask}
          student={taskStudent}
        />
      )}
    </Suspense>
  );
};
