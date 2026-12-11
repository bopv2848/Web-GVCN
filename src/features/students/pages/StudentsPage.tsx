import React, { useState, useEffect, useMemo, useCallback, Suspense, lazy } from 'react';
import type { Student, Group } from '../../../types/student';
import { studentService } from '../services/studentService';
import type { StudentFormData } from '../schemas/studentSchema';
import { useAuth } from '../../../hooks/useAuth';
import { canDeleteAllStudents } from '../../../utils/permissionUtils';
import { showToast } from '../../../services/feedbackService';
import { StudentCard } from '../components/StudentCard';
import { StudentsFilterToolbar } from '../components/StudentsFilterToolbar';
import { StudentsBatchActionBar } from '../components/StudentsBatchActionBar';
import { StudentsModalsHost } from '../components/StudentsModalsHost';
import { customRolesService } from '../services/customRolesService';
import {
  isSameOfficerRole,
  isRedFlagRole,
  isClassLevelOfficerRole,
  isGroupLevelOfficerRole,
  isAnyOfficerRole,
  normalizeRoleToOption,
  getOfficerRoleQuota,
} from '../utils/roleUtils';
import { Button } from '../../../components/common/Button';
import { LoadingSpinner } from '../../../components/common/LoadingSpinner';

const ClassOfficerOrgChart = lazy(() =>
  import('../components/ClassOfficerOrgChart').then((m) => ({ default: m.ClassOfficerOrgChart }))
);
const StudentsTableView = lazy(() =>
  import('../components/StudentsTableView').then((m) => ({ default: m.StudentsTableView }))
);

export const StudentsPage: React.FC = () => {
  const { currentClass, user, membership } = useAuth();
  const classId = currentClass?.id || '66666666-6666-6666-6666-666666666666';
  const canDeleteAll = canDeleteAllStudents(user, membership);

  const [students, setStudents] = useState<Student[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const notify = (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    showToast(msg, type, { durationMs: 3500 });
  };

  // Filters & View Mode
  const [activeTab, setActiveTab] = useState<'students' | 'officers'>('students');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>('all');
  const [selectedGender, setSelectedGender] = useState<string>('all');
  const [selectedBoardingFilter, setSelectedBoardingFilter] = useState<string>('all');
  const [selectedTalentFilter, setSelectedTalentFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Batch selection state
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(new Set());
  const [isBatchUpdating, setIsBatchUpdating] = useState(false);

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);
  const [isDeleteAllOpen, setIsDeleteAllOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isBatchAvatarOpen, setIsBatchAvatarOpen] = useState(false);
  const [isReorderOpen, setIsReorderOpen] = useState(false);
  const [inviteStudent, setInviteStudent] = useState<Student | null>(null);
  const [taskStudent, setTaskStudent] = useState<Student | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [studentsData, groupsData] = await Promise.all([
        studentService.getStudents(classId),
        studentService.getGroups(classId),
      ]);
      setStudents(studentsData);
      setGroups(groupsData);
    } catch (err) {
      console.warn('Lỗi tải danh sách học sinh:', err);
    } finally {
      setIsLoading(false);
    }
  }, [classId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const classOfficerCount = useMemo(
    () => students.filter((s) => isClassLevelOfficerRole(s.classRole)).length,
    [students]
  );

  const groupLeaderCount = useMemo(
    () => students.filter((s) => isGroupLevelOfficerRole(s.classRole)).length,
    [students]
  );

  const totalAssignedOfficers = useMemo(
    () => students.filter((s) => isAnyOfficerRole(s.classRole)).length,
    [students]
  );

  const redFlagCount = useMemo(
    () => students.filter((s) => isRedFlagRole(s.classRole)).length,
    [students]
  );

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        s.fullName.toLowerCase().includes(q) ||
        s.code?.toLowerCase().includes(q) ||
        s.talents?.toLowerCase().includes(q) ||
        s.goals?.toLowerCase().includes(q);

      const isClassOfficer = isClassLevelOfficerRole(s.classRole);
      const isGroupLeader = isGroupLevelOfficerRole(s.classRole);
      const isOfficer = isAnyOfficerRole(s.classRole);
      const isRedFlag = isRedFlagRole(s.classRole);

      let matchGroup = true;
      if (selectedGroup === 'officers') matchGroup = isOfficer;
      else if (selectedGroup === 'class_officers') matchGroup = isClassOfficer;
      else if (selectedGroup === 'group_leaders') matchGroup = isGroupLeader;
      else if (selectedGroup === 'co_do') matchGroup = isRedFlag;
      else if (selectedGroup !== 'all') matchGroup = s.groupName === selectedGroup;

      let matchRole = true;
      if (selectedRoleFilter === 'officers') matchRole = isOfficer;
      else if (selectedRoleFilter === 'class_officers') matchRole = isClassOfficer;
      else if (selectedRoleFilter === 'group_leaders') matchRole = isGroupLeader;
      else if (selectedRoleFilter === 'co_do') matchRole = isRedFlag;
      else if (selectedRoleFilter === 'Thành viên') {
        matchRole = !s.classRole || normalizeRoleToOption(s.classRole) === 'Thành viên';
      } else if (selectedRoleFilter !== 'all') {
        matchRole = isSameOfficerRole(s.classRole, selectedRoleFilter);
      }

      const matchGender = selectedGender === 'all' || s.gender === selectedGender;
      const studentBoarding = s.boardingType || 'Ngoại trú';
      const matchBoarding =
        selectedBoardingFilter === 'all' || studentBoarding === selectedBoardingFilter;

      let matchTalent = true;
      if (selectedTalentFilter === 'has_talent') {
        matchTalent = Boolean(s.talents && s.talents.trim().length > 0);
      } else if (selectedTalentFilter !== 'all') {
        matchTalent = Boolean(
          s.talents && s.talents.toLowerCase().includes(selectedTalentFilter.toLowerCase().trim())
        );
      }

      return matchSearch && matchGroup && matchRole && matchGender && matchBoarding && matchTalent;
    });
  }, [
    students,
    searchQuery,
    selectedGroup,
    selectedRoleFilter,
    selectedGender,
    selectedBoardingFilter,
    selectedTalentFilter,
  ]);

  const talentStats = useMemo(() => {
    const totalWithTalents = students.filter((s) => s.talents && s.talents.trim().length > 0).length;
    const footballCount = students.filter((s) => s.talents?.toLowerCase().includes('bóng đá')).length;
    const drawingCount = students.filter((s) => s.talents?.toLowerCase().includes('vẽ')).length;
    const mcCount = students.filter(
      (s) =>
        s.talents?.toLowerCase().includes('mc') ||
        s.talents?.toLowerCase().includes('thuyết trình') ||
        s.talents?.toLowerCase().includes('dẫn chương trình')
    ).length;
    const badmintonCount = students.filter((s) => s.talents?.toLowerCase().includes('cầu lông')).length;
    const chessCount = students.filter((s) => s.talents?.toLowerCase().includes('cờ vua')).length;
    const swimmingCount = students.filter((s) => s.talents?.toLowerCase().includes('bơi')).length;
    const musicCount = students.filter(
      (s) =>
        s.talents?.toLowerCase().includes('hát') ||
        s.talents?.toLowerCase().includes('nhạc') ||
        s.talents?.toLowerCase().includes('đàn')
    ).length;
    return {
      totalWithTalents,
      footballCount,
      drawingCount,
      mcCount,
      badmintonCount,
      chessCount,
      swimmingCount,
      musicCount,
    };
  }, [students]);

  const stats = useMemo(() => {
    const total = students.length;
    const maleCount = students.filter((s) => s.gender === 'Nam').length;
    const femaleCount = students.filter((s) => s.gender === 'Nữ').length;
    const dayCount = students.filter((s) => (s.boardingType || 'Ngoại trú') === 'Ngoại trú').length;
    const boardingCount = students.filter((s) => s.boardingType === 'Bán trú').length;
    const residentCount = students.filter((s) => s.boardingType === 'Nội trú').length;
    const guardianLinkedCount = students.filter((s) => s.guardianStatus === 'active').length;
    return { total, maleCount, femaleCount, dayCount, boardingCount, residentCount, guardianLinkedCount };
  }, [students]);

  const handleSaveStudent = async (formData: StudentFormData) => {
    const quota = getOfficerRoleQuota(formData.classRole);
    if (quota < Infinity) {
      const existingHolders = students.filter(
        (s) =>
          (!editingStudent || s.id !== editingStudent.id) &&
          isSameOfficerRole(s.classRole, formData.classRole)
      );
      if (existingHolders.length >= quota) {
        const holderToDemote = existingHolders[0];
        await studentService.updateStudentRole(classId, holderToDemote.id, 'Thành viên');
        notify(
          `Đã chuyển em ${holderToDemote.fullName} về "Thành viên" do chức vụ ${formData.classRole} chỉ cho phép tối đa ${quota} bạn.`,
          'info'
        );
      }
    }

    if (editingStudent) {
      await studentService.updateStudent(editingStudent.id, formData);
    } else {
      await studentService.createStudent(classId, formData);
    }
    await loadData();
  };

  const handleDeleteStudent = async (studentId: string) => {
    await studentService.softDeleteStudent(studentId);
    await loadData();
  };

  const handleDeleteAllStudents = async () => {
    if (!canDeleteAll) {
      notify('Thao tác bị từ chối: Chỉ GVCN chính thức mới có quyền xóa toàn bộ học sinh!', 'error');
      return;
    }
    const res = await studentService.deleteAllStudents(classId, {
      role: user?.role,
      membershipRole: membership?.role,
    });
    notify(`Đã xóa sạch toàn bộ ${res.count} học sinh. Thầy/Cô có thể nạp danh sách mới ngay bây giờ!`);
    await loadData();
  };

  const handleAssignOfficer = async (
    studentId: string | null,
    roleTitle: string,
    customRoleId?: string,
    replaceStudentId?: string | null
  ) => {
    const standardTitle = customRoleId ? roleTitle : normalizeRoleToOption(roleTitle);
    const quota = getOfficerRoleQuota(standardTitle);
    try {
      if (!studentId) {
        const currentHolder = replaceStudentId
          ? students.find((s) => s.id === replaceStudentId)
          : students.find((s) => isSameOfficerRole(s.classRole, standardTitle));
        if (currentHolder) {
          await studentService.updateStudentRole(classId, currentHolder.id, 'Thành viên');
          notify(`Đã hủy phân công chức vụ "${standardTitle}" của em ${currentHolder.fullName}`);
        }
        if (customRoleId) {
          customRolesService.updateCustomRoleStudent(classId, customRoleId, null);
        }
      } else {
        if (replaceStudentId && replaceStudentId !== studentId) {
          await studentService.updateStudentRole(classId, replaceStudentId, 'Thành viên');
        } else if (!replaceStudentId && quota < Infinity) {
          const existingHolders = students.filter(
            (s) => isSameOfficerRole(s.classRole, standardTitle) && s.id !== studentId
          );
          if (existingHolders.length >= quota) {
            await studentService.updateStudentRole(classId, existingHolders[0].id, 'Thành viên');
          }
        }

        await studentService.updateStudentRole(classId, studentId, standardTitle);
        const assignedStudent = students.find((s) => s.id === studentId);
        notify(
          `Đã phân công em ${assignedStudent?.fullName || 'học sinh'} làm "${standardTitle}" thành công!`
        );

        if (customRoleId) {
          customRolesService.updateCustomRoleStudent(classId, customRoleId, studentId);
        }
      }
      await loadData();
    } catch (err) {
      console.error('Lỗi khi phân công cán sự:', err);
      notify('Có lỗi xảy ra khi phân công. Vui lòng thử lại!', 'error');
    }
  };

  const handleToggleSelectStudent = (id: string) => {
    setSelectedStudentIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    if (selectedStudentIds.size === filteredStudents.length && filteredStudents.length > 0) {
      setSelectedStudentIds(new Set());
    } else {
      setSelectedStudentIds(new Set(filteredStudents.map((s) => s.id)));
    }
  };

  const handleBatchUpdateBoarding = async (targetType: 'Ngoại trú' | 'Bán trú' | 'Nội trú') => {
    if (selectedStudentIds.size === 0) return;
    setIsBatchUpdating(true);
    try {
      const count = await studentService.batchUpdateBoardingType(
        classId,
        Array.from(selectedStudentIds),
        targetType
      );
      notify(`Đã chuyển ${count} học sinh sang hình thức "${targetType}" thành công!`);
      setSelectedStudentIds(new Set());
      await loadData();
    } catch (err: unknown) {
      const error = err as { message?: string };
      notify(`Lỗi cập nhật hàng loạt: ${error.message || 'Không thể thực hiện'}`, 'error');
    } finally {
      setIsBatchUpdating(false);
    }
  };

  return (
    <div className="space-y-6 relative">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 md:p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <h2 className="text-xl md:text-2xl font-black text-slate-850 tracking-tight">
            Tổ Chức Lớp Học & Phân Tổ
          </h2>
          <p className="text-xs text-slate-500 font-semibold mt-1">
            Quản lý danh sách học sinh, cơ cấu ban cán sự, phân chia 4 tổ và liên kết phụ huynh
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canDeleteAll && students.length > 0 && (
            <Button
              type="button"
              onClick={() => setIsDeleteAllOpen(true)}
              variant="outline"
              size="md"
              className="flex-1 sm:flex-initial text-xs font-bold border-rose-200 text-rose-600 hover:bg-rose-50 hover:border-rose-300 transition-all"
              title="Xóa toàn bộ danh sách học sinh để nạp danh sách mới"
            >
              🗑️ Xóa tất cả ({students.length})
            </Button>
          )}
          {canDeleteAll && students.length > 0 && (
            <Button
              type="button"
              onClick={() => setIsReorderOpen(true)}
              variant="outline"
              size="md"
              className="flex-1 sm:flex-initial text-xs font-bold border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300 transition-all"
              title="Đánh lại số thứ tự và cập nhật mã học sinh liên tục từ 1 đến N theo bảng chữ cái tiếng Việt"
            >
              🔢 Đánh lại STT ({students.length})
            </Button>
          )}
          <Button
            onClick={() => setIsBatchAvatarOpen(true)}
            variant="outline"
            size="md"
            className="flex-1 sm:flex-initial text-xs font-bold border-sky-200 text-sky-700 hover:bg-sky-50 hover:border-sky-300 transition-all"
            title="Kéo thả hàng loạt ảnh thẻ học sinh tự động ghép theo STT hoặc Tên"
          >
            📸 Ghép ảnh thẻ ({students.length})
          </Button>
          <Button
            onClick={() => setIsImportOpen(true)}
            variant="outline"
            size="md"
            className="flex-1 sm:flex-initial text-xs font-bold"
          >
            📊 Nhập / Xuất Excel
          </Button>
          <Button
            onClick={() => {
              setEditingStudent(null);
              setIsFormOpen(true);
            }}
            variant="primary"
            size="md"
            className="flex-1 sm:flex-initial text-xs font-black"
          >
            + THÊM HỌC SINH
          </Button>
        </div>
      </div>

      {/* KPI Stats Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Sĩ số lớp</span>
          <p className="text-2xl font-black text-primary mt-1">
            {stats.total} <span className="text-xs font-semibold text-slate-400">học sinh</span>
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Giới tính</span>
          <p className="text-2xl font-black text-slate-800 mt-1">
            <span className="text-blueAccent">{stats.maleCount}♂</span> /{' '}
            <span className="text-rose-500">{stats.femaleCount}♀</span>
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Lưu trú</span>
          <p className="text-xl md:text-2xl font-black text-slate-800 mt-1">
            <span className="text-emerald-600" title="Ngoại trú">
              {stats.dayCount} Ngoại
            </span>
            <span className="text-slate-300 mx-1">/</span>
            <span className="text-amber-600" title="Bán trú">
              {stats.boardingCount} Bán
            </span>
            {stats.residentCount > 0 && (
              <>
                <span className="text-slate-300 mx-1">/</span>
                <span className="text-indigo-600" title="Nội trú">
                  {stats.residentCount} Nội
                </span>
              </>
            )}
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase">
            Liên kết Phụ huynh
          </span>
          <p className="text-2xl font-black text-emerald-600 mt-1">
            {stats.guardianLinkedCount}/{stats.total}
          </p>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex items-center gap-2 border-b border-slate-200/80 pb-2">
        <button
          onClick={() => setActiveTab('students')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all ${
            activeTab === 'students'
              ? 'bg-primary text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <span>📋 Danh Sách & Phân Tổ</span>
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full ${
              activeTab === 'students' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {stats.total}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('officers')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all ${
            activeTab === 'officers'
              ? 'bg-primary text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
          title={`Đã phân công ${totalAssignedOfficers} nhân sự: ${classOfficerCount} Cán sự Lớp • ${groupLeaderCount} Cán sự Tổ`}
        >
          <span>🏛️ Cơ Cấu Ban Cán Sự</span>
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1 ${
              activeTab === 'officers'
                ? 'bg-white/20 text-white'
                : 'bg-amber-100 text-amber-900 border border-amber-300'
            }`}
          >
            <span>{totalAssignedOfficers} nhân sự</span>
            <span className="opacity-80 font-medium text-[9px]">
              ({classOfficerCount} Lớp • {groupLeaderCount} Tổ)
            </span>
          </span>
        </button>
      </div>

      {activeTab === 'officers' ? (
        <Suspense
          fallback={
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
              <LoadingSpinner size="lg" text="Đang tải sơ đồ Ban Cán Sự..." />
            </div>
          }
        >
          <ClassOfficerOrgChart
            students={students}
            groups={groups}
            classId={classId}
            onSelectOfficer={(stu) => setTaskStudent(stu)}
            onAssignOfficer={handleAssignOfficer}
          />
        </Suspense>
      ) : (
        <>
          <StudentsFilterToolbar
            totalStudents={students.length}
            filteredCount={filteredStudents.length}
            groups={groups}
            classOfficerCount={classOfficerCount}
            groupLeaderCount={groupLeaderCount}
            totalAssignedOfficers={totalAssignedOfficers}
            redFlagCount={redFlagCount}
            dayCount={stats.dayCount}
            boardingCount={stats.boardingCount}
            residentCount={stats.residentCount}
            talentStats={talentStats}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedGroup={selectedGroup}
            onSelectGroup={setSelectedGroup}
            selectedRoleFilter={selectedRoleFilter}
            onSelectRoleFilter={setSelectedRoleFilter}
            selectedGender={selectedGender}
            onSelectGender={setSelectedGender}
            selectedBoardingFilter={selectedBoardingFilter}
            onSelectBoardingFilter={setSelectedBoardingFilter}
            selectedTalentFilter={selectedTalentFilter}
            onSelectTalentFilter={setSelectedTalentFilter}
            selectedCount={selectedStudentIds.size}
            onToggleSelectAll={handleToggleSelectAll}
            viewMode={viewMode}
            onChangeViewMode={setViewMode}
          />

          {isLoading ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
              <LoadingSpinner size="lg" text="Đang tải danh sách học sinh..." />
            </div>
          ) : students.length === 0 ? (
            <div className="p-10 md:p-14 text-center bg-white rounded-3xl border-2 border-dashed border-slate-200 shadow-xs max-w-xl mx-auto my-6 animate-fade-in">
              <div className="w-16 h-16 rounded-3xl bg-amber-50 text-amber-600 mx-auto flex items-center justify-center text-3xl mb-3 border border-amber-200/60 shadow-inner">
                📋
              </div>
              <h3 className="text-lg font-black text-slate-850">Danh Sách Học Sinh Đang Trống</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 leading-relaxed font-medium">
                Lớp học hiện chưa có học sinh nào. Thầy/Cô hãy tải lên tệp Excel danh sách học sinh
                mới hoặc thêm từng em thủ công để bắt đầu năm học.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-6">
                <Button
                  type="button"
                  onClick={() => setIsImportOpen(true)}
                  variant="primary"
                  size="md"
                  className="w-full sm:w-auto font-black text-xs px-6 shadow-md shadow-primary/25"
                >
                  📊 Nhập Danh Sách Từ Excel
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setEditingStudent(null);
                    setIsFormOpen(true);
                  }}
                  variant="outline"
                  size="md"
                  className="w-full sm:w-auto font-bold text-xs px-6"
                >
                  + Thêm Học Sinh Thủ Công
                </Button>
              </div>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
              <span className="text-4xl block mb-2">🔍</span>
              <h3 className="text-base font-black text-slate-800">Không tìm thấy học sinh nào</h3>
              <p className="text-xs text-slate-400 mt-1">
                {searchQuery
                  ? `Không có kết quả khớp với từ khóa "${searchQuery}"`
                  : 'Không có học sinh trong bộ lọc này.'}
              </p>
            </div>
          ) : (
            <>
              <StudentsBatchActionBar
                selectedCount={selectedStudentIds.size}
                filteredCount={filteredStudents.length}
                isBatchUpdating={isBatchUpdating}
                onToggleSelectAll={handleToggleSelectAll}
                onClearSelection={() => setSelectedStudentIds(new Set())}
                onBatchUpdateBoarding={handleBatchUpdateBoarding}
              />

              {viewMode === 'grid' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredStudents.map((student) => (
                    <StudentCard
                      key={student.id}
                      student={student}
                      isSelected={selectedStudentIds.has(student.id)}
                      onToggleSelect={handleToggleSelectStudent}
                      onEdit={(s) => {
                        setEditingStudent(s);
                        setIsFormOpen(true);
                      }}
                      onDelete={(s) => setDeletingStudent(s)}
                      onShowInvite={(s) => setInviteStudent(s)}
                      onShowTasks={(s) => setTaskStudent(s)}
                    />
                  ))}
                </div>
              ) : (
                <Suspense
                  fallback={
                    <div className="p-8 text-center bg-white rounded-3xl border border-slate-200">
                      <LoadingSpinner size="md" text="Đang tải chế độ xem bảng..." />
                    </div>
                  }
                >
                  <StudentsTableView
                    students={filteredStudents}
                    selectedStudentIds={selectedStudentIds}
                    onToggleSelectAll={handleToggleSelectAll}
                    onToggleSelectStudent={handleToggleSelectStudent}
                    onEditStudent={(s) => {
                      setEditingStudent(s);
                      setIsFormOpen(true);
                    }}
                    onDeleteStudent={(s) => setDeletingStudent(s)}
                    onShowInvite={(s) => setInviteStudent(s)}
                    onShowTasks={(s) => setTaskStudent(s)}
                  />
                </Suspense>
              )}
            </>
          )}
        </>
      )}

      <StudentsModalsHost
        classId={classId}
        className={currentClass?.name || '6A6'}
        canDeleteAll={canDeleteAll}
        students={students}
        groups={groups}
        isFormOpen={isFormOpen}
        editingStudent={editingStudent}
        onCloseForm={() => setIsFormOpen(false)}
        onSaveStudent={handleSaveStudent}
        deletingStudent={deletingStudent}
        onCloseDelete={() => setDeletingStudent(null)}
        onConfirmDelete={handleDeleteStudent}
        isImportOpen={isImportOpen}
        onCloseImport={() => setIsImportOpen(false)}
        onReloadData={loadData}
        onOpenDeleteAll={() => setIsDeleteAllOpen(true)}
        isBatchAvatarOpen={isBatchAvatarOpen}
        onCloseBatchAvatar={() => setIsBatchAvatarOpen(false)}
        isReorderOpen={isReorderOpen}
        onCloseReorder={() => setIsReorderOpen(false)}
        onReorderSuccess={() => {
          loadData();
          notify('Đã đánh lại STT và chuẩn hóa mã học sinh thành công!');
        }}
        isDeleteAllOpen={isDeleteAllOpen}
        onCloseDeleteAll={() => setIsDeleteAllOpen(false)}
        onConfirmDeleteAll={handleDeleteAllStudents}
        onOpenImport={() => setIsImportOpen(true)}
        inviteStudent={inviteStudent}
        onCloseInvite={() => setInviteStudent(null)}
        taskStudent={taskStudent}
        onCloseTask={() => setTaskStudent(null)}
      />
    </div>
  );
};
