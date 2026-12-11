import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth';
import { pointsService, type GroupPointsSummary } from '../services/pointsService';
import { studentService } from '../../students/services/studentService';
import { AwardPointsModal } from '../components/AwardPointsModal';
import { ReverseTransactionModal } from '../components/ReverseTransactionModal';
import { PointsGroupLeaderboard } from '../components/PointsGroupLeaderboard';
import { PointsLedgerSection } from '../components/PointsLedgerSection';
import type { PointCategory, PointTransaction } from '../../../types/points';
import type { Student, Group } from '../../../types/student';
import { showToast } from '../../../services/feedbackService';
import { playPointsChime, playUndoChime } from '../../../utils/soundNotification';
import { getAcademicWeekInfo } from '../../../utils/academicWeekUtils';

export const PointsPage: React.FC = () => {
  const { currentClass, user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const classId = currentClass?.id || '66666666-6666-6666-6666-666666666666';

  const [groupSummaries, setGroupSummaries] = useState<GroupPointsSummary[]>([]);
  const [transactions, setTransactions] = useState<PointTransaction[]>([]);
  const [categories, setCategories] = useState<PointCategory[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRealtimeActive, setIsRealtimeActive] = useState<boolean>(false);
  const [realtimeStatus, setRealtimeStatus] = useState<'connected' | 'connecting' | 'error'>('connecting');
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [highlightedTxId, setHighlightedTxId] = useState<string | null>(null);

  // State Modal Hoàn tác giao dịch kèm ghi chú phản hồi cho Ban cán sự
  const [reversingTx, setReversingTx] = useState<PointTransaction | null>(null);
  const [isReversing, setIsReversing] = useState<boolean>(false);

  const studentsRef = useRef<Student[]>([]);
  const profilesMapRef = useRef<Record<string, string>>({
    '601dce7f-13e4-4680-b2f9-f86ed1a17079': 'Thầy Phan Văn Bộ (GVCN)',
    'dd877932-f537-412d-baf5-018ba482a1e3': 'Lê Ngọc Anh (Lớp trưởng)',
  });

  // Bộ lọc lịch sử sổ cái
  const currentAcademicWeek = useMemo(() => getAcademicWeekInfo(new Date()), []);
  const [filterWeek, setFilterWeek] = useState<'all' | 'this_week' | 'last_week' | 'today'>('this_week');
  const [filterDay, setFilterDay] = useState<'all' | '2' | '3' | '4' | '5' | '6'>('all');
  const [filterSpecificWeek, setFilterSpecificWeek] = useState<string>('all');
  const [filterGroup, setFilterGroup] = useState<string>('all');
  const [filterType, setFilterType] = useState<'all' | 'add' | 'subtract' | 'reversal'>('all');
  const [filterCreator, setFilterCreator] = useState<'all' | 'bancansu' | 'gvcn'>('all');
  const [searchKeyword, setSearchKeyword] = useState<string>('');

  // Chế độ lọc Bảng Xếp Hạng 4 Tổ: Xem điểm Tuần này vs Cả học kỳ
  const [leaderboardPeriod, setLeaderboardPeriod] = useState<'week' | 'all'>('week');

  const activeWeekNumber = useMemo(() => {
    if (filterSpecificWeek !== 'all') {
      return Number(filterSpecificWeek);
    }
    return currentAcademicWeek.weekNumber;
  }, [filterSpecificWeek, currentAcademicWeek]);

  const leaderboardPeriodRef = useRef(leaderboardPeriod);
  useEffect(() => {
    leaderboardPeriodRef.current = leaderboardPeriod;
  }, [leaderboardPeriod]);

  const activeWeekNumberRef = useRef(activeWeekNumber);
  useEffect(() => {
    activeWeekNumberRef.current = activeWeekNumber;
  }, [activeWeekNumber]);

  const loadGroupSummaries = useCallback(async () => {
    try {
      const filter =
        leaderboardPeriodRef.current === 'week'
          ? { period: 'week' as const, weekNumber: activeWeekNumberRef.current }
          : { period: 'all' as const };
      const sumData = await pointsService.getGroupPointsSummary(classId, filter);
      setGroupSummaries(sumData);
    } catch (err) {
      console.warn('Lỗi tải tổng hợp điểm tổ:', err);
    }
  }, [classId]);

  useEffect(() => {
    loadGroupSummaries();
  }, [leaderboardPeriod, activeWeekNumber, loadGroupSummaries]);

  // Nhận diện giao dịch do Ban Cán Sự hay GVCN chấm
  const isBcsTransaction = useCallback((tx: PointTransaction) => {
    const by = (tx.createdBy || '').toLowerCase();
    return (
      by.includes('bcs') ||
      by.includes('ban cán sự') ||
      by.includes('lớp trưởng') ||
      by.includes('ngọc anh') ||
      tx.createdBy === 'dd877932-f537-412d-baf5-018ba482a1e3'
    );
  }, []);

  const isGvcnTransaction = useCallback((tx: PointTransaction) => {
    const by = (tx.createdBy || '').toLowerCase();
    return (
      by.includes('thầy') ||
      by.includes('bộ') ||
      by.includes('gvcn') ||
      by.includes('giáo viên') ||
      tx.createdBy === '601dce7f-13e4-4680-b2f9-f86ed1a17079' ||
      by.includes('dev-gvcn')
    );
  }, []);

  const creatorCounts = useMemo(() => {
    let bcs = 0;
    let gvcn = 0;
    transactions.forEach((tx) => {
      if (isBcsTransaction(tx)) bcs++;
      else if (isGvcnTransaction(tx)) gvcn++;
    });
    return { bcs, gvcn, total: transactions.length };
  }, [transactions, isBcsTransaction, isGvcnTransaction]);

  const highlightTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Tự động mở modal khi có query param ?action=award
  useEffect(() => {
    if (searchParams.get('action') === 'award') {
      setIsModalOpen(true);
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete('action');
          return next;
        },
        { replace: true }
      );
    }
  }, [searchParams, setSearchParams]);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  useEffect(() => {
    studentsRef.current = students;
  }, [students]);

  // 1. Tải toàn bộ dữ liệu ban đầu
  const loadInitialData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [sumData, txData, catData, stdData, grpData, profMap] = await Promise.all([
        pointsService.getGroupPointsSummary(
          classId,
          leaderboardPeriodRef.current === 'week'
            ? { period: 'week', weekNumber: activeWeekNumberRef.current }
            : { period: 'all' }
        ),
        pointsService.getRecentTransactions(classId, 100),
        pointsService.getCategories(classId),
        studentService.getStudents(classId),
        studentService.getGroups(classId),
        pointsService.getProfilesMap(),
      ]);
      setGroupSummaries(sumData);
      setTransactions(txData);
      setCategories(catData);
      setStudents(stdData);
      setGroups(grpData);
      if (profMap) {
        profilesMapRef.current = { ...profilesMapRef.current, ...profMap };
      }
    } catch (err) {
      console.error('Lỗi nạp dữ liệu thi đua:', err);
    } finally {
      setIsLoading(false);
    }
  }, [classId]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // 2. Kích hoạt kết nối Realtime WebSockets
  useEffect(() => {
    setIsRealtimeActive(true);
    setRealtimeStatus('connecting');

    const unsubscribe = pointsService.subscribeToPoints(
      classId,
      async (payload) => {
        if (payload.eventType === 'INSERT' && payload.new) {
          const newRow = payload.new;
          const studentInfo = studentsRef.current.find((s) => s.id === newRow.student_id);
          const creatorName =
            profilesMapRef.current[newRow.created_by] || 'Ban Cán Sự / GVCN';

          const newTx: PointTransaction = {
            id: newRow.id,
            studentId: newRow.student_id,
            studentName: studentInfo?.fullName || 'Học sinh',
            groupName: studentInfo?.groupName || undefined,
            points: newRow.points,
            stars: newRow.stars,
            reason: newRow.reason,
            note: newRow.note,
            occurredAt: newRow.occurred_at,
            createdBy: creatorName,
            reversalOfId: newRow.reversal_of_id,
          };

          setTransactions((prev) => [newTx, ...prev.filter((t) => t.id !== newTx.id)]);
          await loadGroupSummaries();

          const isReversalTx = Boolean(newRow.reversal_of_id) || (newRow.reason || '').includes('[HOÀN TÁC]');
          if (isReversalTx) {
            playUndoChime();
            const subtext = newRow.note ? `Lý do phản hồi: "${newRow.note}"` : newRow.reason;
            showToast(
              `↩️ ${creatorName} đã hoàn tác giao dịch điểm của ${studentInfo?.fullName || 'học sinh'}${subtext ? `\n${subtext}` : ''}`,
              'warning',
              { title: '⚡ Hoàn tác giao dịch', durationMs: 5000 }
            );
          } else {
            playPointsChime();
            const sign = newRow.points > 0 ? '+' : '';
            showToast(
              `${creatorName} vừa chấm ${sign}${newRow.points} điểm cho ${studentInfo?.fullName || 'học sinh'}${newRow.reason ? `\n"${newRow.reason}"` : ''}`,
              'success',
              { title: '⚡ Ban Cán Sự vừa ghi điểm', durationMs: 5000 }
            );
          }

          setHighlightedTxId(newTx.id);
          if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
          highlightTimeoutRef.current = setTimeout(() => {
            setHighlightedTxId(null);
          }, 3500);
        } else if (payload.eventType === 'DELETE' && payload.old) {
          const deletedId = payload.old.id;
          setTransactions((prev) => prev.filter((t) => t.id !== deletedId));
          await loadGroupSummaries();

          playUndoChime();
          showToast('Một giao dịch chấm điểm vừa được hoàn tác / thu hồi từ xa.', 'warning', {
            title: '⚡ Hoàn tác giao dịch',
            durationMs: 4000,
          });
        }
      },
      (status) => {
        if (status === 'SUBSCRIBED') {
          setRealtimeStatus('connected');
        } else if (status === 'TIMED_OUT' || status === 'CHANNEL_ERROR') {
          setRealtimeStatus('error');
        } else {
          setRealtimeStatus('connecting');
        }
      }
    );

    return () => {
      setIsRealtimeActive(false);
      unsubscribe();
      if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
    };
  }, [classId, loadGroupSummaries]);

  const getFilterDateRange = useCallback((filter: 'all' | 'this_week' | 'last_week' | 'today') => {
    if (filter === 'all') return null;

    const now = new Date();
    if (filter === 'today') {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
      return { start, end };
    }

    const offset = filter === 'last_week' ? 1 : 0;
    const dayOfWeek = now.getDay();
    const distanceToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - distanceToMonday - offset * 7, 0, 0, 0, 0);
    const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6, 23, 59, 59, 999);

    return { start: monday, end: sunday };
  }, []);

  const filteredTransactions = useMemo(() => {
    const range = getFilterDateRange(filterWeek);
    const kw = searchKeyword.trim().toLowerCase();

    return transactions.filter((tx) => {
      if (range) {
        const txDate = new Date(tx.occurredAt);
        if (txDate < range.start || txDate > range.end) {
          return false;
        }
      }

      if (filterSpecificWeek !== 'all') {
        const txWeek = getAcademicWeekInfo(new Date(tx.occurredAt)).weekNumber;
        if (txWeek !== Number(filterSpecificWeek)) {
          return false;
        }
      }

      if (filterDay !== 'all') {
        const txDay = new Date(tx.occurredAt).getDay();
        const dayTarget = Number(filterDay);
        if (txDay !== dayTarget - 1) {
          return false;
        }
      }

      if (filterGroup !== 'all') {
        const std = students.find((s) => s.id === tx.studentId);
        const matchesGroup =
          std?.groupId === filterGroup ||
          std?.groupName === filterGroup ||
          tx.groupName === filterGroup;
        if (!matchesGroup) return false;
      }

      const isReversal = Boolean(tx.reversalOfId) || tx.reason.includes('[HOÀN TÁC]');
      if (filterType === 'reversal') {
        if (!isReversal) return false;
      } else if (filterType === 'add') {
        if (isReversal || tx.points <= 0) return false;
      } else if (filterType === 'subtract') {
        if (isReversal || tx.points >= 0) return false;
      }

      if (kw) {
        const nameMatch = (tx.studentName || '').toLowerCase().includes(kw);
        const reasonMatch = (tx.reason || '').toLowerCase().includes(kw);
        const noteMatch = (tx.note || '').toLowerCase().includes(kw);
        if (!nameMatch && !reasonMatch && !noteMatch) return false;
      }

      if (filterCreator === 'bancansu') {
        if (!isBcsTransaction(tx)) return false;
      } else if (filterCreator === 'gvcn') {
        if (!isGvcnTransaction(tx)) return false;
      }

      return true;
    });
  }, [
    transactions,
    filterWeek,
    filterDay,
    filterSpecificWeek,
    filterGroup,
    filterType,
    filterCreator,
    searchKeyword,
    getFilterDateRange,
    students,
    isBcsTransaction,
    isGvcnTransaction,
  ]);

  const totalFilteredPoints = useMemo(() => {
    return filteredTransactions.reduce((acc, tx) => acc + tx.points, 0);
  }, [filteredTransactions]);

  const isFilterActive =
    filterWeek !== 'this_week' ||
    filterDay !== 'all' ||
    filterSpecificWeek !== 'all' ||
    filterGroup !== 'all' ||
    filterType !== 'all' ||
    filterCreator !== 'all' ||
    Boolean(searchKeyword.trim());

  // 3. Hoàn tác giao dịch kèm lý do phản hồi cho Ban cán sự
  const handleConfirmReverse = async (reason: string) => {
    if (!reversingTx) return;
    setIsReversing(true);

    try {
      const res = await pointsService.reverseTransaction(reversingTx.id, reason);
      if (res) {
        const [, txData] = await Promise.all([
          loadGroupSummaries(),
          pointsService.getRecentTransactions(classId, 100),
        ]);
        setTransactions(txData);

        playUndoChime();
        showToast(
          `Đã hoàn tác giao dịch của em ${reversingTx.studentName}\nLý do phản hồi: "${reason}"`,
          'warning',
          { title: '↩️ Hoàn tác giao dịch', durationMs: 5000 }
        );
        setReversingTx(null);
      }
    } catch (err: unknown) {
      const error = err as { message?: string };
      showToast('Lỗi hoàn tác: ' + (error.message || 'Không thể hoàn tác'), 'error');
    } finally {
      setIsReversing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Trạng thái Realtime */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 md:p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl md:text-2xl font-black text-slate-850 tracking-tight">
              Tích Điểm & Sổ Cái Thi Đua 6A6
            </h2>
            {isRealtimeActive && realtimeStatus === 'connected' && (
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black bg-emerald-50 text-emerald-700 border border-emerald-300 animate-pulse">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>Realtime Live (Đã đồng bộ)</span>
              </span>
            )}
            {isRealtimeActive && realtimeStatus === 'connecting' && (
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-300 animate-pulse">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                <span>Đang kết nối WebSocket...</span>
              </span>
            )}
            {(!isRealtimeActive || realtimeStatus === 'error') && (
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-500">
                <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                <span>Ngoại tuyến (Chế độ cục bộ)</span>
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 font-semibold mt-1">
            Sổ cái minh bạch Append-only • Đồng bộ tức thì giữa Điện thoại Ban Cán Sự & Máy tính GVCN
          </p>
        </div>
      </div>

      {/* Bảng Xếp Hạng Thi Đua 4 Tổ */}
      <PointsGroupLeaderboard
        groupSummaries={groupSummaries}
        leaderboardPeriod={leaderboardPeriod}
        activeWeekNumber={activeWeekNumber}
        onChangePeriod={setLeaderboardPeriod}
      />

      {/* Dòng Nhật Ký Sổ Cái Thời Gian Thực */}
      <PointsLedgerSection
        isLoading={isLoading}
        transactions={transactions}
        filteredTransactions={filteredTransactions}
        totalFilteredPoints={totalFilteredPoints}
        students={students}
        groups={groups}
        highlightedTxId={highlightedTxId}
        currentAcademicWeekNumber={currentAcademicWeek.weekNumber}
        filterWeek={filterWeek}
        setFilterWeek={setFilterWeek}
        filterDay={filterDay}
        setFilterDay={setFilterDay}
        filterSpecificWeek={filterSpecificWeek}
        setFilterSpecificWeek={setFilterSpecificWeek}
        filterGroup={filterGroup}
        setFilterGroup={setFilterGroup}
        filterType={filterType}
        setFilterType={setFilterType}
        filterCreator={filterCreator}
        setFilterCreator={setFilterCreator}
        searchKeyword={searchKeyword}
        setSearchKeyword={setSearchKeyword}
        creatorCounts={creatorCounts}
        isFilterActive={isFilterActive}
        isBcsTransaction={isBcsTransaction}
        canReverse={user?.role === 'gvcn' || user?.role === 'admin'}
        onRequestReverse={setReversingTx}
      />

      {/* Modal Chấm điểm */}
      <AwardPointsModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        classId={classId}
        onSuccess={() => {
          loadInitialData();
        }}
        onCategoryAdded={(newCat) => {
          setCategories((prev) => [...prev, newCat]);
        }}
        onCategoryUpdated={(updatedCat) => {
          setCategories((prev) =>
            prev.map((c) => (c.id === updatedCat.id ? updatedCat : c))
          );
        }}
        students={students}
        groups={groups}
        categories={categories}
        groupSummaries={groupSummaries}
      />

      {/* Modal Hoàn tác giao dịch kèm lý do phản hồi cho Ban cán sự */}
      <ReverseTransactionModal
        isOpen={Boolean(reversingTx)}
        onClose={() => setReversingTx(null)}
        transaction={reversingTx}
        onConfirm={handleConfirmReverse}
        isLoading={isReversing}
      />
    </div>
  );
};
