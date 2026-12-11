import React, { useState, useEffect, useMemo, useCallback } from 'react';
import type { Student, Group } from '../../../types/student';
import { studentService } from '../services/studentService';
import type { StudentFormData } from '../schemas/studentSchema';
import { useAuth } from '../../../hooks/useAuth';
import { canDeleteAllStudents } from '../../../utils/permissionUtils';

import { StudentCard } from '../components/StudentCard';
import { RoleBadge } from '../components/RoleBadge';
import { OfficerTaskModal } from '../components/OfficerTaskModal';
import { StudentFormModal } from '../components/StudentFormModal';
import { DeleteStudentModal } from '../components/DeleteStudentModal';
import { DeleteAllStudentsModal } from '../components/DeleteAllStudentsModal';
import { ImportExportModal } from '../components/ImportExportModal';
import { BatchAvatarUploadModal } from '../components/BatchAvatarUploadModal';
import { ReorderStudentsModal } from '../components/ReorderStudentsModal';
import { InviteTokenModal } from '../components/InviteTokenModal';
import { ClassOfficerOrgChart } from '../components/ClassOfficerOrgChart';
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

export const StudentsPage: React.FC = () => {
  const { currentClass, user, membership } = useAuth();
  const classId = currentClass?.id || '66666666-6666-6666-6666-666666666666';
  const canDeleteAll = canDeleteAllStudents(user, membership);

  const [students, setStudents] = useState<Student[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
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

  // Load Data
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

  // 1. Cán sự Cấp Lớp (Lớp trưởng, các Lớp phó, Thủ quỹ, Sao đỏ / Cờ đỏ, chuyên trách)
  const classOfficerCount = useMemo(() => {
    return students.filter((s) => isClassLevelOfficerRole(s.classRole)).length;
  }, [students]);

  // 2. Cán sự Cấp Tổ (4 Tổ trưởng & 4 Tổ phó)
  const groupLeaderCount = useMemo(() => {
    return students.filter((s) => isGroupLevelOfficerRole(s.classRole)).length;
  }, [students]);

  // 3. Tổng số nhân sự tự quản toàn lớp (chuẩn xác 100%, không bị sót Đội Cờ Đỏ)
  const totalAssignedOfficers = useMemo(() => {
    return students.filter((s) => isAnyOfficerRole(s.classRole)).length;
  }, [students]);

  const redFlagCount = useMemo(() => {
    return students.filter((s) => isRedFlagRole(s.classRole)).length;
  }, [students]);

  // Filtered Students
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
      if (selectedGroup === 'all') {
        matchGroup = true;
      } else if (selectedGroup === 'officers') {
        matchGroup = isOfficer;
      } else if (selectedGroup === 'class_officers') {
        matchGroup = isClassOfficer;
      } else if (selectedGroup === 'group_leaders') {
        matchGroup = isGroupLeader;
      } else if (selectedGroup === 'co_do') {
        matchGroup = isRedFlag;
      } else {
        matchGroup = s.groupName === selectedGroup;
      }

      let matchRole = true;
      if (selectedRoleFilter === 'all') {
        matchRole = true;
      } else if (selectedRoleFilter === 'officers') {
        matchRole = isOfficer;
      } else if (selectedRoleFilter === 'class_officers') {
        matchRole = isClassOfficer;
      } else if (selectedRoleFilter === 'group_leaders') {
        matchRole = isGroupLeader;
      } else if (selectedRoleFilter === 'co_do') {
        matchRole = isRedFlag;
      } else if (selectedRoleFilter === 'Thành viên') {
        matchRole = !s.classRole || normalizeRoleToOption(s.classRole) === 'Thành viên';
      } else {
        matchRole = isSameOfficerRole(s.classRole, selectedRoleFilter);
      }

      const matchGender = selectedGender === 'all' || s.gender === selectedGender;
      const studentBoarding = s.boardingType || 'Ngoại trú';
      const matchBoarding =
        selectedBoardingFilter === 'all' || studentBoarding === selectedBoardingFilter;

      let matchTalent = true;
      if (selectedTalentFilter === 'all') {
        matchTalent = true;
      } else if (selectedTalentFilter === 'has_talent') {
        matchTalent = Boolean(s.talents && s.talents.trim().length > 0);
      } else {
        matchTalent = Boolean(
          s.talents &&
          s.talents.toLowerCase().includes(selectedTalentFilter.toLowerCase().trim())
        );
      }

      return matchSearch && matchGroup && matchRole && matchGender && matchBoarding && matchTalent;
    });
  }, [students, searchQuery, selectedGroup, selectedRoleFilter, selectedGender, selectedBoardingFilter, selectedTalentFilter]);

  // Thống kê năng khiếu học sinh phục vụ lọc hội thi & hội khỏe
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

  // Statistics KPI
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

  // Handlers
  const handleSaveStudent = async (formData: StudentFormData) => {
    // Nếu gán chức vụ có giới hạn số lượng (LT: 1, PHT: 2, PVT: 1, PLĐ: 1),
    // kiểm tra quota: chỉ chuyển bạn cũ về Thành viên khi số lượng đã đạt hoặc vượt tối đa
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
        showToast(
          `Đã chuyển em ${holderToDemote.fullName} về "Thành viên" do chức vụ ${formData.classRole} chỉ cho phép tối đa ${quota} bạn.`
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
      showToast('Thao tác bị từ chối: Chỉ GVCN chính thức mới có quyền xóa toàn bộ học sinh!');
      return;
    }
    const res = await studentService.deleteAllStudents(classId, {
      role: user?.role,
      membershipRole: membership?.role,
    });
    showToast(`Đã xóa sạch toàn bộ ${res.count} học sinh. Thầy/Cô có thể nạp danh sách mới ngay bây giờ!`);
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
        // Gỡ phân công học sinh đang giữ vai trò này
        const currentHolder = replaceStudentId
          ? students.find((s) => s.id === replaceStudentId)
          : students.find((s) => isSameOfficerRole(s.classRole, standardTitle));
        if (currentHolder) {
          await studentService.updateStudentRole(classId, currentHolder.id, 'Thành viên');
          showToast(`Đã hủy phân công chức vụ "${standardTitle}" của em ${currentHolder.fullName}`);
        }
        if (customRoleId) {
          customRolesService.updateCustomRoleStudent(classId, customRoleId, null);
        }
      } else {
        // Nếu có chỉ định rõ học sinh bị thay thế (ví dụ đổi một trong hai PHT)
        if (replaceStudentId && replaceStudentId !== studentId) {
          await studentService.updateStudentRole(classId, replaceStudentId, 'Thành viên');
        } else if (!replaceStudentId && quota < Infinity) {
          // Kiểm tra xem số lượng hiện tại đã đạt quota hay chưa
          const existingHolders = students.filter(
            (s) => isSameOfficerRole(s.classRole, standardTitle) && s.id !== studentId
          );
          if (existingHolders.length >= quota) {
            await studentService.updateStudentRole(classId, existingHolders[0].id, 'Thành viên');
          }
        }

        await studentService.updateStudentRole(classId, studentId, standardTitle);
        const assignedStudent = students.find((s) => s.id === studentId);
        showToast(
          `Đã phân công em ${assignedStudent?.fullName || 'học sinh'} làm "${standardTitle}" thành công!`
        );

        if (customRoleId) {
          customRolesService.updateCustomRoleStudent(classId, customRoleId, studentId);
        }
      }
      await loadData();
    } catch (err) {
      console.error('Lỗi khi phân công cán sự:', err);
      showToast('Có lỗi xảy ra khi phân công. Vui lòng thử lại!');
    }
  };

  const handleToggleSelectStudent = (id: string) => {
    setSelectedStudentIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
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
      showToast(`Đã chuyển ${count} học sinh sang hình thức "${targetType}" thành công!`);
      setSelectedStudentIds(new Set());
      await loadData();
    } catch (err: unknown) {
      const error = err as { message?: string };
      showToast(`Lỗi cập nhật hàng loạt: ${error.message || 'Không thể thực hiện'}`);
    } finally {
      setIsBatchUpdating(false);
    }
  };

  return (
    <div className="space-y-6 relative">
      {/* Toast thông báo phân công thành công */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-slate-900/95 text-white px-5 py-3 rounded-2xl shadow-2xl text-xs font-black flex items-center gap-2 border border-slate-700 backdrop-blur-md animate-bounce">
          <span>✨</span>
          <span>{toastMessage}</span>
        </div>
      )}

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
          <p className="text-2xl font-black text-primary mt-1">{stats.total} <span className="text-xs font-semibold text-slate-400">học sinh</span></p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Giới tính</span>
          <p className="text-2xl font-black text-slate-800 mt-1">
            <span className="text-blueAccent">{stats.maleCount}♂</span> / <span className="text-rose-500">{stats.femaleCount}♀</span>
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Lưu trú</span>
          <p className="text-xl md:text-2xl font-black text-slate-800 mt-1">
            <span className="text-emerald-600" title="Ngoại trú">{stats.dayCount} Ngoại</span>
            <span className="text-slate-300 mx-1">/</span>
            <span className="text-amber-600" title="Bán trú">{stats.boardingCount} Bán</span>
            {stats.residentCount > 0 && (
              <>
                <span className="text-slate-300 mx-1">/</span>
                <span className="text-indigo-600" title="Nội trú">{stats.residentCount} Nội</span>
              </>
            )}
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Liên kết Phụ huynh</span>
          <p className="text-2xl font-black text-emerald-600 mt-1">{stats.guardianLinkedCount}/{stats.total}</p>
        </div>
      </div>

      {/* Tab Switcher: Danh Sách Học Sinh VS Cơ Cấu Ban Cán Sự */}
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
              activeTab === 'officers' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-900 border border-amber-300'
            }`}
          >
            <span>{totalAssignedOfficers} nhân sự</span>
            <span className="opacity-80 font-medium text-[9px]">({classOfficerCount} Lớp • {groupLeaderCount} Tổ)</span>
          </span>
        </button>
      </div>

      {activeTab === 'officers' ? (
        <ClassOfficerOrgChart
          students={students}
          groups={groups}
          classId={classId}
          onSelectOfficer={(stu) => setTaskStudent(stu)}
          onAssignOfficer={handleAssignOfficer}
        />
      ) : (
        <>
          {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="🔍 Tìm kiếm học sinh theo họ tên..."
            className="w-full pl-4 pr-10 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 focus:border-primary outline-none"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
            >
              ✕
            </button>
          )}
        </div>

        {/* Group Filter & Quick Role Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          <button
            onClick={() => {
              setSelectedGroup('all');
              setSelectedRoleFilter('all');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              selectedGroup === 'all' && selectedRoleFilter === 'all'
                ? 'bg-primary text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Tất cả ({students.length})
          </button>
          <button
            onClick={() => {
              setSelectedGroup('all');
              setSelectedRoleFilter(selectedRoleFilter === 'class_officers' ? 'all' : 'class_officers');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
              selectedRoleFilter === 'class_officers'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200'
            }`}
            title="Lọc riêng Ban Cán Sự Lớp (Lớp trưởng, các Lớp phó, Thủ quỹ, Sao đỏ)"
          >
            <span>👑</span>
            <span>Cán sự Lớp ({classOfficerCount})</span>
          </button>
          <button
            onClick={() => {
              setSelectedGroup('all');
              setSelectedRoleFilter(selectedRoleFilter === 'group_leaders' ? 'all' : 'group_leaders');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
              selectedRoleFilter === 'group_leaders'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-blue-50 text-blue-900 hover:bg-blue-100 border border-blue-200'
            }`}
            title="Lọc riêng Ban Tự Quản 4 Tổ (Tổ trưởng, Tổ phó)"
          >
            <span>🚩</span>
            <span>Cán sự Tổ ({groupLeaderCount})</span>
          </button>
          <button
            onClick={() => {
              setSelectedGroup('all');
              setSelectedRoleFilter(selectedRoleFilter === 'co_do' ? 'all' : 'co_do');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
              selectedRoleFilter === 'co_do'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-rose-50 text-rose-900 hover:bg-rose-100 border border-rose-200'
            }`}
            title="Bấm 1 chạm lọc riêng nhóm Đội Cờ Đỏ"
          >
            <span>⭐</span>
            <span>Cờ đỏ ({redFlagCount})</span>
          </button>
          {groups.map((g) => (
            <button
              key={g.id}
              onClick={() => setSelectedGroup(selectedGroup === g.name ? 'all' : g.name)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                selectedGroup === g.name
                  ? 'bg-primary text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {g.name}
            </button>
          ))}
        </div>

        {/* Filters & View Mode */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Menu lọc chức vụ chi tiết */}
          <select
            value={selectedRoleFilter}
            onChange={(e) => {
              setSelectedRoleFilter(e.target.value);
              if (e.target.value === 'officers' || e.target.value === 'class_officers' || e.target.value === 'group_leaders' || e.target.value === 'co_do') {
                setSelectedGroup('all');
              }
            }}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 bg-white outline-none focus:border-primary"
            title="Lọc nhanh danh sách học sinh theo chức vụ"
          >
            <option value="all">🎖️ Tất cả chức vụ ({students.length})</option>
            <option value="class_officers">👑 Cán Sự Cấp Lớp ({classOfficerCount})</option>
            <option value="group_leaders">🚩 Cán Sự Tổ (TT/TP) ({groupLeaderCount})</option>
            <option value="co_do">⭐ Đội Cờ Đỏ ({redFlagCount})</option>
            <option value="Thành viên">⚪ Thành viên ({Math.max(0, students.length - totalAssignedOfficers)})</option>
            <option disabled>──────────</option>
            <option value="Lớp trưởng (LT)">👑 Lớp trưởng (LT)</option>
            <option value="Lớp phó học tập (PHT)">📘 Lớp phó học tập (PHT)</option>
            <option value="Lớp phó văn thể (PVT)">🎨 Lớp phó văn thể (PVT)</option>
            <option value="Lớp phó lao động (PLĐ)">🧹 Lớp phó lao động (PLĐ)</option>
            <option value="Tổ trưởng (TT)">🚩 Tổ trưởng (TT)</option>
            <option value="Tổ phó (TP)">🌱 Tổ phó (TP)</option>
            <option value="Cờ đỏ (CĐ)">⭐ Cờ đỏ (CĐ)</option>
          </select>

          <select
            value={selectedGender}
            onChange={(e) => setSelectedGender(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 bg-white"
          >
            <option value="all">Tất cả giới tính</option>
            <option value="Nam">Nam</option>
            <option value="Nữ">Nữ</option>
          </select>

          {/* Bộ lọc Hình thức lưu trú */}
          <select
            value={selectedBoardingFilter}
            onChange={(e) => setSelectedBoardingFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 bg-white outline-none focus:border-primary"
            title="Lọc nhanh danh sách học sinh theo hình thức lưu trú"
          >
            <option value="all">🏠 Tất cả lưu trú ({students.length})</option>
            <option value="Ngoại trú">🚶 Ngoại trú ({stats.dayCount})</option>
            <option value="Bán trú">🍲 Bán trú ({stats.boardingCount})</option>
            <option value="Nội trú">🛏️ Nội trú ({stats.residentCount})</option>
          </select>

          {/* Bộ lọc Năng khiếu & Sở trường (Hội khỏe Phù Đổng & Hội thi) */}
          <select
            value={selectedTalentFilter}
            onChange={(e) => setSelectedTalentFilter(e.target.value)}
            className={`px-3 py-2 rounded-xl border text-xs font-bold outline-none transition-all ${
              selectedTalentFilter !== 'all'
                ? 'border-sky-500 bg-sky-50 text-sky-900 ring-1 ring-sky-400 font-black'
                : 'border-slate-300 text-slate-700 bg-white focus:border-primary'
            }`}
            title="Lọc nhanh học sinh theo năng khiếu cho các cuộc thi và Hội khỏe Phù Đổng"
          >
            <option value="all">🎨 Tất cả năng khiếu ({students.length})</option>
            <option value="has_talent">✨ Có năng khiếu ({talentStats.totalWithTalents})</option>
            <option disabled>──────────</option>
            <option value="bóng đá">⚽ Bóng đá ({talentStats.footballCount})</option>
            <option value="vẽ">🎨 Vẽ tranh / Mỹ thuật ({talentStats.drawingCount})</option>
            <option value="mc">🎤 MC / Dẫn chương trình ({talentStats.mcCount})</option>
            <option value="cầu lông">🏸 Cầu lông ({talentStats.badmintonCount})</option>
            <option value="cờ vua">♟️ Cờ vua ({talentStats.chessCount})</option>
            <option value="bơi">🏊 Bơi lội ({talentStats.swimmingCount})</option>
            <option value="nhạc">🎵 Âm nhạc / Ca hát ({talentStats.musicCount})</option>
          </select>

          {/* Nút Chọn nhanh nhiều học sinh */}
          <button
            type="button"
            onClick={handleToggleSelectAll}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 cursor-pointer ${
              selectedStudentIds.size > 0
                ? 'bg-primary text-white border-primary shadow-xs'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
            title="Chọn hoặc bỏ chọn tất cả học sinh đang hiển thị"
          >
            <span>{selectedStudentIds.size > 0 ? '✓' : '☑'}</span>
            <span>
              {selectedStudentIds.size > 0 ? `Đã chọn (${selectedStudentIds.size})` : 'Chọn nhiều'}
            </span>
          </button>

          <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'grid' ? 'bg-white shadow-xs text-primary' : 'text-slate-500'
              }`}
              title="Xem dạng thẻ"
            >
              📱 Thẻ
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'table' ? 'bg-white shadow-xs text-primary' : 'text-slate-500'
              }`}
              title="Xem dạng bảng"
            >
              📄 Bảng
            </button>
          </div>
        </div>

        {/* Chỉ báo bộ lọc Năng khiếu đang kích hoạt */}
        {selectedTalentFilter !== 'all' && (
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-sky-50 border border-sky-200 text-xs text-sky-900 font-bold animate-fade-in shadow-2xs">
            <span>🎨 Đang lọc năng khiếu:</span>
            <span className="px-2.5 py-0.5 rounded-lg bg-white border border-sky-300 text-sky-850 font-black">
              {selectedTalentFilter === 'has_talent'
                ? 'Tất cả học sinh có năng khiếu'
                : selectedTalentFilter.toUpperCase()}
            </span>
            <span className="text-slate-500 font-medium">
              (Tìm thấy {filteredStudents.length} học sinh)
            </span>
            <button
              onClick={() => setSelectedTalentFilter('all')}
              className="ml-auto text-sky-700 hover:text-rose-600 font-black text-xs cursor-pointer px-2 py-0.5 rounded-lg hover:bg-sky-100 transition-colors flex items-center gap-1"
              title="Xóa bộ lọc năng khiếu"
            >
              <span>✕</span>
              <span>Bỏ lọc năng khiếu</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Student List */}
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
            Lớp học hiện chưa có học sinh nào. Thầy/Cô hãy tải lên tệp Excel danh sách học sinh mới hoặc thêm từng em thủ công để bắt đầu năm học.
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
            {searchQuery ? `Không có kết quả khớp với từ khóa "${searchQuery}"` : 'Không có học sinh trong bộ lọc này.'}
          </p>
        </div>
      ) : (
        <>
          {/* Floating/Sticky Batch Action Toolbar khi có học sinh được chọn */}
          {selectedStudentIds.size > 0 && (
            <div className="sticky top-2 z-30 bg-slate-900/95 backdrop-blur-md text-white p-3.5 md:p-4 rounded-2xl shadow-xl border border-slate-700 flex flex-wrap items-center justify-between gap-3 animate-fade-in">
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-black bg-primary px-3 py-1.5 rounded-xl shadow-xs">
                  Đã chọn {selectedStudentIds.size}/{filteredStudents.length} em
                </span>
                <button
                  type="button"
                  onClick={handleToggleSelectAll}
                  className="text-xs text-slate-300 hover:text-white underline font-semibold transition-colors cursor-pointer"
                >
                  {selectedStudentIds.size === filteredStudents.length
                    ? 'Bỏ chọn tất cả'
                    : 'Chọn tất cả'}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedStudentIds(new Set())}
                  className="text-xs text-rose-300 hover:text-rose-200 font-semibold transition-colors cursor-pointer"
                >
                  Hủy chọn
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-300 mr-1 hidden sm:inline">
                  Chuyển lưu trú nhanh:
                </span>
                <button
                  type="button"
                  disabled={isBatchUpdating}
                  onClick={() => handleBatchUpdateBoarding('Ngoại trú')}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-black transition-all shadow-xs disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                  title="Chuyển toàn bộ các em đã chọn sang Ngoại trú"
                >
                  <span>🚶</span>
                  <span>Chuyển Ngoại trú</span>
                </button>
                <button
                  type="button"
                  disabled={isBatchUpdating}
                  onClick={() => handleBatchUpdateBoarding('Bán trú')}
                  className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 active:scale-95 text-white text-xs font-black transition-all shadow-xs disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                  title="Chuyển toàn bộ các em đã chọn sang Bán trú"
                >
                  <span>🍲</span>
                  <span>Chuyển Bán trú</span>
                </button>
                <button
                  type="button"
                  disabled={isBatchUpdating}
                  onClick={() => handleBatchUpdateBoarding('Nội trú')}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white text-xs font-black transition-all shadow-xs disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                  title="Chuyển toàn bộ các em đã chọn sang Nội trú"
                >
                  <span>🛏️</span>
                  <span>Chuyển Nội trú</span>
                </button>
              </div>
            </div>
          )}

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
            /* Compact Table View */
            <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-3.5 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={
                            filteredStudents.length > 0 &&
                            selectedStudentIds.size === filteredStudents.length
                          }
                          onChange={handleToggleSelectAll}
                          className="w-4 h-4 rounded border-slate-300 text-primary accent-primary cursor-pointer"
                          title="Chọn hoặc bỏ chọn tất cả học sinh đang hiển thị"
                        />
                      </th>
                      <th className="p-3.5">STT</th>
                      <th className="p-3.5">Họ và tên</th>
                      <th className="p-3.5">Tổ</th>
                      <th className="p-3.5">Chức vụ</th>
                      <th className="p-3.5">Lưu trú</th>
                      <th className="p-3.5">Điểm / Sao</th>
                      <th className="p-3.5">Phụ huynh</th>
                      <th className="p-3.5 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredStudents.map((student, idx) => (
                      <tr
                        key={student.id}
                        className={`transition-colors ${
                          selectedStudentIds.has(student.id)
                            ? 'bg-indigo-50/60 hover:bg-indigo-50/80'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="p-3.5 text-center">
                          <input
                            type="checkbox"
                            checked={selectedStudentIds.has(student.id)}
                            onChange={() => handleToggleSelectStudent(student.id)}
                            className="w-4 h-4 rounded border-slate-300 text-primary accent-primary cursor-pointer"
                          />
                        </td>
                        <td className="p-3.5 text-slate-400 font-semibold">{idx + 1}</td>
                        <td className="p-3.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-slate-850 block">{student.fullName}</span>
                            {Boolean(student.goals && (student.points >= 20 || student.stars >= 10)) && (
                              <span
                                className="text-[9.5px] font-black px-1.5 py-0.2 rounded bg-amber-100 text-amber-900 border border-amber-300"
                                title="Đã hoàn thành mục tiêu năm học"
                              >
                                🏆 Đạt MT
                              </span>
                            )}
                            {Boolean(student.points >= 22 || student.stars >= 12) && (
                              <span
                                className="text-[9.5px] font-black px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-900 border border-emerald-300"
                                title="Dũng sĩ tiến bộ vượt bậc"
                              >
                                🚀 Tiến bộ
                              </span>
                            )}
                            {Boolean(student.talents && student.talents.trim().length > 0 && student.points >= 18) && (
                              <span
                                className="text-[9.5px] font-black px-1.5 py-0.2 rounded bg-rose-100 text-rose-900 border border-rose-300"
                                title="Chiến binh cống hiến phong trào"
                              >
                                🎨 Phong trào
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400 block">
                            {student.gender} {student.birthDate ? `• ${student.birthDate}` : ''}
                          </span>
                          {(student.talents || student.goals) && (
                            <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-slate-500 truncate max-w-xs">
                              {student.talents && (
                                <span className="text-sky-700 bg-sky-50 px-1 rounded truncate">
                                  🎨 {student.talents}
                                </span>
                              )}
                              {student.goals && (
                                <span className="text-amber-700 bg-amber-50 px-1 rounded truncate">
                                  🎯 {student.goals}
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="p-3.5 font-bold text-slate-700">{student.groupName}</td>
                        <td className="p-3.5">
                          <RoleBadge
                            role={student.classRole}
                            onClick={() => setTaskStudent(student)}
                          />
                        </td>
                        <td className="p-3.5 text-slate-600">{student.boardingType || 'Ngoại trú'}</td>
                        <td className="p-3.5">
                          <span className="font-bold text-emerald-600">+{student.points}đ</span>
                          <span className="text-amber-500 font-bold ml-1.5">⭐{student.stars}</span>
                        </td>
                    <td className="p-3.5">
                      {student.guardianStatus === 'active' ? (
                        <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md font-bold text-[10px]">
                          ✓ Đã nối
                        </span>
                      ) : (
                        <button
                          onClick={() => setInviteStudent(student)}
                          className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md font-bold text-[10px] hover:bg-amber-100"
                        >
                          🔗 Gửi mã
                        </button>
                      )}
                    </td>
                    <td className="p-3.5 text-right space-x-1 whitespace-nowrap">
                      <button
                        onClick={() => {
                          setEditingStudent(student);
                          setIsFormOpen(true);
                        }}
                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"
                        title="Sửa"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => setDeletingStudent(student)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                        title="Xóa"
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  )}
</>
)}

      {/* Modals */}
      <StudentFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSubmit={handleSaveStudent}
        student={editingStudent}
        groups={groups}
        allStudents={students}
        classId={classId}
      />

      <DeleteStudentModal
        isOpen={Boolean(deletingStudent)}
        onClose={() => setDeletingStudent(null)}
        onConfirm={handleDeleteStudent}
        student={deletingStudent}
      />

      <ImportExportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onSuccess={loadData}
        students={students}
        classId={classId}
        className={currentClass?.name || '6A6'}
        onOpenDeleteAll={canDeleteAll ? () => setIsDeleteAllOpen(true) : undefined}
        canDeleteAll={canDeleteAll}
      />

      <BatchAvatarUploadModal
        isOpen={isBatchAvatarOpen}
        onClose={() => setIsBatchAvatarOpen(false)}
        students={students}
        classId={classId}
        onSuccess={loadData}
      />

      <ReorderStudentsModal
        isOpen={isReorderOpen}
        onClose={() => setIsReorderOpen(false)}
        students={students}
        classId={classId}
        className={currentClass?.name || '6A6'}
        onSuccess={() => {
          loadData();
          showToast('Đã đánh lại STT và chuẩn hóa mã học sinh thành công!');
        }}
      />

      <DeleteAllStudentsModal
        isOpen={isDeleteAllOpen}
        onClose={() => setIsDeleteAllOpen(false)}
        onConfirm={handleDeleteAllStudents}
        students={students}
        className={currentClass?.name || '6A6'}
        onOpenImport={() => setIsImportOpen(true)}
        canDeleteAll={canDeleteAll}
      />

      <InviteTokenModal
        isOpen={Boolean(inviteStudent)}
        onClose={() => setInviteStudent(null)}
        student={inviteStudent}
      />

      <OfficerTaskModal
        isOpen={Boolean(taskStudent)}
        onClose={() => setTaskStudent(null)}
        student={taskStudent}
      />
    </div>
  );
};
