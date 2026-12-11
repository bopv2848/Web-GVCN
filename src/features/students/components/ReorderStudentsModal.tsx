import React, { useState, useMemo } from 'react';
import type { Student } from '../../../types/student';
import { studentService, type ReorderPreviewItem } from '../services/studentService';

interface ReorderStudentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  classId: string;
  className?: string;
  onSuccess: () => void;
}

export const ReorderStudentsModal: React.FC<ReorderStudentsModalProps> = ({
  isOpen,
  onClose,
  students,
  classId,
  className = '6A6',
  onSuccess,
}) => {
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Tính toán trước danh sách học sinh sau khi đánh lại STT
  const previewItems: ReorderPreviewItem[] = useMemo(() => {
    if (!isOpen || !students || students.length === 0) return [];
    return studentService.previewReorderStudents(students, className);
  }, [isOpen, students, className]);

  // Thống kê số lượng thay đổi
  const changedCount = useMemo(() => {
    return previewItems.filter((i) => i.hasChanged).length;
  }, [previewItems]);

  const unchangedCount = useMemo(() => {
    return previewItems.length - changedCount;
  }, [previewItems, changedCount]);

  if (!isOpen) return null;

  const handleApply = async () => {
    setIsSaving(true);
    setErrorMsg(null);
    try {
      await studentService.applyReorderStudents(classId, previewItems);
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMsg(error.message || 'Không thể lưu số thứ tự mới. Vui lòng thử lại.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
      <div
        className="bg-white rounded-3xl shadow-2xl border border-slate-150 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-scale-up"
        role="dialog"
        aria-modal="true"
      >
        {/* Header Modal */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-850 flex items-center gap-2">
              <span>🔢</span>
              <span>Đánh Lại Số Thứ Tự & Chuẩn Hóa Mã Học Sinh</span>
            </h2>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Sắp xếp theo chuẩn tiếng Việt Bộ GD&ĐT (Tên → Họ & Đệm) • Cập nhật STT và Mã liên tục từ 1 đến {previewItems.length}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/80 transition-colors cursor-pointer font-bold disabled:opacity-40"
          >
            ✕
          </button>
        </div>

        {/* Nội dung Modal */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 custom-scrollbar">
          {/* Banner Thống kê */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-100 border border-slate-200/80 flex flex-col">
              <span className="text-[11px] font-bold text-slate-500 uppercase">Sĩ số lớp</span>
              <span className="text-xl sm:text-2xl font-black text-slate-800 mt-0.5">
                {previewItems.length} <span className="text-xs font-semibold text-slate-400">em</span>
              </span>
            </div>
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex flex-col">
              <span className="text-[11px] font-bold text-emerald-700 uppercase">Cần cập nhật</span>
              <span className="text-xl sm:text-2xl font-black text-emerald-800 mt-0.5">
                {changedCount} <span className="text-xs font-semibold text-emerald-600">em</span>
              </span>
            </div>
            <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200/80 flex flex-col">
              <span className="text-[11px] font-bold text-sky-700 uppercase">Giữ nguyên</span>
              <span className="text-xl sm:text-2xl font-black text-sky-800 mt-0.5">
                {unchangedCount} <span className="text-xs font-semibold text-sky-600">em</span>
              </span>
            </div>
          </div>

          {/* Cảnh báo lỗi nếu có */}
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold animate-fade-in">
              ⚠️ {errorMsg}
            </div>
          )}

          {/* Bảng Xem trước Danh sách */}
          <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="max-h-[380px] overflow-y-auto custom-scrollbar">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-100/90 sticky top-0 z-10 border-b border-slate-200 text-slate-600 font-bold">
                  <tr>
                    <th className="py-2.5 px-3 w-16 text-center">STT Mới</th>
                    <th className="py-2.5 px-3">Họ và Tên</th>
                    <th className="py-2.5 px-3 w-24">Tổ</th>
                    <th className="py-2.5 px-3 w-28 text-center">STT Cũ ➜ Mới</th>
                    <th className="py-2.5 px-3 w-36 text-center">Mã Cũ ➜ Mới</th>
                    <th className="py-2.5 px-3 w-28 text-center">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {previewItems.map((item) => (
                    <tr
                      key={item.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        item.hasChanged ? 'bg-emerald-50/30' : ''
                      }`}
                    >
                      <td className="py-2 px-3 text-center font-black text-slate-800">
                        #{item.newIndex}
                      </td>
                      <td className="py-2 px-3 font-bold text-slate-800">
                        {item.fullName}
                      </td>
                      <td className="py-2 px-3 text-slate-500 font-semibold text-[11px]">
                        {item.groupName || 'Tổ ?'}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <span className="text-slate-400 font-medium">#{item.oldIndex}</span>
                        <span className="mx-1 text-slate-400">➜</span>
                        <span className={`font-black ${item.oldIndex !== item.newIndex ? 'text-emerald-700' : 'text-slate-700'}`}>
                          #{item.newIndex}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-center font-mono text-[11px]">
                        <span className="text-slate-400">{item.oldCode || '---'}</span>
                        <span className="mx-1 text-slate-400">➜</span>
                        <span className={`font-black ${item.oldCode !== item.newCode ? 'text-emerald-700' : 'text-slate-700'}`}>
                          {item.newCode}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-center">
                        {item.hasChanged ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800">
                            ✓ Cập nhật
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-500">
                            Giữ nguyên
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer Modal */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50/70">
          <p className="text-[11px] text-slate-500 font-medium">
            💡 <strong>Lưu ý:</strong> Sau khi áp dụng, toàn bộ sổ điểm danh, sổ theo dõi và thẻ học sinh sẽ được đồng bộ theo mã mới này.
          </p>
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleApply}
              disabled={isSaving}
              className="px-5 py-2.5 rounded-xl bg-primary hover:bg-secondary text-white text-xs font-black shadow-sm transition-all cursor-pointer disabled:opacity-50 flex items-center gap-2"
            >
              {isSaving ? (
                <>
                  <span className="inline-block w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Đang lưu cơ sở dữ liệu...</span>
                </>
              ) : (
                <>
                  <span>✓</span>
                  <span>Xác nhận áp dụng ({previewItems.length} em)</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
