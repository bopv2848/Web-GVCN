import React, { useState, useRef, useMemo } from 'react';
import type { Student } from '../../../types/student';
import { storageService } from '../../../services/storageService';
import { studentService } from '../services/studentService';
import {
  matchFileToStudent,
  type MatchedAvatarItem,
} from '../utils/batchAvatarMatching';
import { AvatarCropModal } from './AvatarCropModal';
import { detectFaceAndCalculateCrop } from '../../../utils/faceDetectionCrop';
import { confirmDialog, showToast } from '../../../services/feedbackService';

export interface BatchAvatarUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  classId: string;
  onSuccess: () => void;
}

export const BatchAvatarUploadModal: React.FC<BatchAvatarUploadModalProps> = ({
  isOpen,
  onClose,
  students,
  classId,
  onSuccess,
}) => {
  const [items, setItems] = useState<MatchedAvatarItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number }>({ current: 0, total: 0 });
  const [uploadSuccessCount, setUploadSuccessCount] = useState<number | null>(null);
  const [croppingItem, setCroppingItem] = useState<MatchedAvatarItem | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  // Thống kê số lượng khớp
  const matchedCount = useMemo(() => {
    return items.filter((item) => item.matchedStudent !== null).length;
  }, [items]);

  const unmatchedCount = useMemo(() => {
    return items.filter((item) => item.matchedStudent === null).length;
  }, [items]);

  if (!isOpen) return null;

  // Xử lý nạp danh sách file ảnh vào state
  const handleFilesSelected = (files: FileList | File[]) => {
    const fileArray = Array.from(files).filter((file) =>
      file.type.startsWith('image/') || /\.(jpg|jpeg|png|webp)$/i.test(file.name)
    );

    if (fileArray.length === 0) {
      showToast('Không tìm thấy tệp hình ảnh hợp lệ (JPG, PNG, WebP).', 'warning');
      return;
    }

    const newItems: MatchedAvatarItem[] = fileArray.map((file) => {
      const matchResult = matchFileToStudent(file, students);
      return {
        id: `match-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        file,
        fileName: file.name,
        previewUrl: URL.createObjectURL(file),
        matchedStudent: matchResult.student,
        matchType: matchResult.matchType,
        matchReason: matchResult.reason,
        status: 'pending',
      };
    });

    setItems(newItems);
    setUploadSuccessCount(null);

    // Tự động nhận diện khuôn mặt ngầm (Background Face Detection)
    setTimeout(async () => {
      for (const item of newItems) {
        try {
          const img = new Image();
          img.src = item.previewUrl;
          await new Promise((res) => {
            img.onload = res;
            img.onerror = res;
          });
          const faceRes = await detectFaceAndCalculateCrop(img);
          setItems((prev) =>
            prev.map((it) => (it.id === item.id ? { ...it, faceDetectionResult: faceRes } : it))
          );
        } catch (err) {
          console.warn('Lỗi quét khuôn mặt ngầm:', err);
        }
      }
    }, 50);
  };

  // Kéo thả files
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFilesSelected(e.dataTransfer.files);
    }
  };

  // Thay đổi thủ công học sinh cho 1 file
  const handleManualStudentSelect = (itemId: string, studentId: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id === itemId) {
          const student = students.find((s) => s.id === studentId) || null;
          return {
            ...item,
            matchedStudent: student,
            matchType: student ? 'manual' : 'none',
            matchReason: student ? `Thầy/Cô chọn thủ công (${student.fullName})` : 'Chưa chọn học sinh',
          };
        }
        return item;
      })
    );
  };

  // Xóa 1 file khỏi danh sách chờ
  const handleRemoveItem = (itemId: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === itemId);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((i) => i.id !== itemId);
    });
  };

  // Tiến hành nén WebP 128x128px và đẩy lên Storage & Database
  const handleStartBatchUpload = async () => {
    const validItems = items.filter((item) => item.matchedStudent !== null);
    if (validItems.length === 0) {
      showToast('Chưa có học sinh nào được ghép với ảnh. Vui lòng kiểm tra lại danh sách.', 'warning');
      return;
    }

    setIsProcessing(true);
    setProgress({ current: 0, total: validItems.length });
    let successCount = 0;

    for (let i = 0; i < validItems.length; i++) {
      const currentItem = validItems[i];
      const student = currentItem.matchedStudent!;

      setItems((prev) =>
        prev.map((it) => (it.id === currentItem.id ? { ...it, status: 'uploading' } : it))
      );

      try {
        // storageService tự động nhận diện khuôn mặt hoặc dùng khung cắt tùy chỉnh và nén WebP 128x128px
        const cropBoxToUse = currentItem.customCropBox || currentItem.faceDetectionResult?.cropBox;
        const uploadedUrl = await storageService.uploadStudentAvatar(
          currentItem.file,
          classId,
          student.id,
          cropBoxToUse
        );

        // Cập nhật URL ảnh vào cơ sở dữ liệu
        const isDbUpdated = await studentService.updateStudentAvatar(student.id, uploadedUrl);

        if (isDbUpdated) {
          successCount++;
          setItems((prev) =>
            prev.map((it) =>
              it.id === currentItem.id
                ? { ...it, status: 'success', uploadedUrl }
                : it
            )
          );
        } else {
          throw new Error('Không thể lưu đường dẫn ảnh vào cơ sở dữ liệu.');
        }
      } catch (err: unknown) {
        const error = err as { message?: string };
        setItems((prev) =>
          prev.map((it) =>
            it.id === currentItem.id
              ? { ...it, status: 'error', errorMessage: error.message || 'Lỗi tải ảnh' }
              : it
          )
        );
      }

      setProgress({ current: i + 1, total: validItems.length });
    }

    setIsProcessing(false);
    setUploadSuccessCount(successCount);
    onSuccess();
  };

  const handleCloseModal = async () => {
    if (isProcessing) {
      const confirmed = await confirmDialog(
        'Quá trình nén và tải ảnh đang diễn ra. Thầy/Cô có chắc chắn muốn hủy?'
      );
      if (!confirmed) {
        return;
      }
    }
    // Dọn dẹp memory preview URLs
    items.forEach((item) => {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    });
    setItems([]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
      <div
        className="bg-white rounded-3xl shadow-2xl border border-slate-150 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
        role="dialog"
        aria-modal="true"
      >
        {/* Header Modal */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-850 flex items-center gap-2">
              <span>📸</span>
              <span>Khớp & Tải Ảnh Thẻ Học Sinh Hàng Loạt</span>
            </h2>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Kéo thả thư mục ảnh chụp (01.jpg, 02.jpg...) • Tự động cắt vuông & nén WebP 128x128px siêu nhẹ
            </p>
          </div>
          <button
            type="button"
            onClick={handleCloseModal}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/80 transition-colors cursor-pointer font-bold"
          >
            ✕
          </button>
        </div>

        {/* Nội dung Modal */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 custom-scrollbar">
          {/* Thông báo kết quả sau khi upload xong */}
          {uploadSuccessCount !== null && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 animate-fade-in">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🎉</span>
                <div>
                  <p className="text-xs sm:text-sm font-black text-emerald-900">
                    Đã tải lên và gắn ảnh thẻ thành công cho {uploadSuccessCount} / {progress.total} học sinh!
                  </p>
                  <p className="text-[11px] text-emerald-700 font-medium">
                    Tất cả ảnh đã được nén chuẩn WebP 128x128px, dung lượng giảm ~98% giúp hiển thị siêu mượt.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs shrink-0 cursor-pointer"
              >
                Hoàn tất
              </button>
            </div>
          )}

          {/* Khung Kéo - Thả Ảnh */}
          {items.length === 0 ? (
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`border-3 border-dashed rounded-3xl p-8 sm:p-12 text-center transition-all flex flex-col items-center justify-center gap-4 ${
                isDragging
                  ? 'border-primary bg-primary/5 scale-[0.99] shadow-inner ring-4 ring-primary/20'
                  : 'border-slate-300 hover:border-primary/70 bg-slate-50/70 hover:bg-slate-100/60'
              }`}
            >
              <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center text-3xl shadow-sm">
                📁
              </div>
              <div>
                <p className="text-sm sm:text-base font-black text-slate-800">
                  Kéo và thả thư mục ảnh (hoặc nhiều ảnh) vào đây
                </p>
                <p className="text-xs text-slate-500 font-medium mt-1 max-w-md mx-auto leading-relaxed">
                  Hệ thống tự động phân tích và gắn ảnh theo: <br />
                  <strong>1. STT đầu tên file</strong> (ví dụ: <code className="bg-white px-1.5 py-0.5 rounded border text-primary">01.jpg</code>, <code className="bg-white px-1.5 py-0.5 rounded border text-primary">02_BaoChau.png</code>) <br />
                  <strong>2. Mã học sinh</strong> (ví dụ: <code className="bg-white px-1.5 py-0.5 rounded border text-primary">HS01.jpg</code>) hoặc <strong>3. Tên không dấu</strong>
                </p>
              </div>

              {/* Nút chọn file / folder ẩn */}
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => e.target.files && handleFilesSelected(e.target.files)}
              />
              <input
                ref={folderInputRef}
                type="file"
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                {...({ webkitdirectory: '', directory: '' } as any)}
                multiple
                className="hidden"
                onChange={(e) => e.target.files && handleFilesSelected(e.target.files)}
              />

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-5 py-2.5 rounded-xl bg-primary hover:bg-secondary text-white text-xs font-black shadow-sm transition-all cursor-pointer flex items-center gap-2"
                >
                  <span>🖼️</span>
                  <span>Chọn nhiều tệp ảnh</span>
                </button>
                <button
                  type="button"
                  onClick={() => folderInputRef.current?.click()}
                  className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold shadow-xs transition-all cursor-pointer flex items-center gap-2"
                >
                  <span>📂</span>
                  <span>Chọn cả thư mục</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Thanh Thống kê & Thao tác */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-100/80 rounded-2xl border border-slate-200">
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-bold text-slate-600">
                    Tổng: <strong>{items.length}</strong> ảnh
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold">
                    ✓ Khớp: {matchedCount} em
                  </span>
                  {unmatchedCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-extrabold">
                      ⚠️ Chưa khớp: {unmatchedCount}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setItems([])}
                    disabled={isProcessing}
                    className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-600 border border-slate-300 text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    Chọn lại
                  </button>
                  <button
                    type="button"
                    onClick={handleStartBatchUpload}
                    disabled={isProcessing || matchedCount === 0}
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-primary to-indigo-700 hover:from-secondary hover:to-indigo-800 text-white text-xs font-black shadow-md shadow-primary/20 cursor-pointer disabled:opacity-50 flex items-center gap-2"
                  >
                    <span>⚡</span>
                    <span>Nén WebP & Cập nhật ({matchedCount} em)</span>
                  </button>
                </div>
              </div>

              {/* Tiến trình Upload (Progress Bar) */}
              {isProcessing && (
                <div className="p-4 bg-primary/5 border border-primary/20 rounded-2xl space-y-2 animate-fade-in">
                  <div className="flex justify-between text-xs font-bold text-slate-700">
                    <span className="flex items-center gap-2">
                      <span className="animate-spin text-sm">⏳</span>
                      <span>Đang nén chuẩn WebP 128px & tải lên Supabase...</span>
                    </span>
                    <span>
                      {progress.current} / {progress.total} (
                      {Math.round((progress.current / progress.total) * 100)}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                    <div
                      className="bg-primary h-full transition-all duration-300 rounded-full"
                      style={{ width: `${(progress.current / progress.total) * 100}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Lưới xem trước danh sách ảnh đã khớp */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[460px] overflow-y-auto p-1 custom-scrollbar">
                {items.map((item) => {
                  return (
                    <div
                      key={item.id}
                      className={`p-3 rounded-2xl border transition-all flex items-center gap-3 relative ${
                        item.status === 'success'
                          ? 'bg-emerald-50/70 border-emerald-200'
                          : item.status === 'error'
                          ? 'bg-rose-50/70 border-rose-200'
                          : item.matchedStudent
                          ? 'bg-white border-slate-200 shadow-2xs hover:border-slate-300'
                          : 'bg-amber-50/60 border-amber-200'
                      }`}
                    >
                      {/* Avatar Thumbnail */}
                      <div className="w-14 h-14 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0 relative">
                        <img
                          src={item.previewUrl}
                          alt={item.fileName}
                          className="w-full h-full object-cover"
                        />
                        {item.status === 'uploading' && (
                          <div className="absolute inset-0 bg-slate-900/40 flex items-center justify-center text-white text-xs font-black">
                            ⏳
                          </div>
                        )}
                        {item.status === 'success' && (
                          <div className="absolute inset-0 bg-emerald-600/60 flex items-center justify-center text-white text-sm font-black">
                            ✓
                          </div>
                        )}
                      </div>

                      {/* Thông tin ghép đôi */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <p className="text-[11px] font-bold text-slate-500 truncate" title={item.fileName}>
                            📄 {item.fileName}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item.id)}
                            disabled={isProcessing}
                            className="text-slate-300 hover:text-rose-500 font-black text-xs shrink-0 cursor-pointer disabled:opacity-40"
                            title="Bỏ file này"
                          >
                            ✕
                          </button>
                        </div>

                        {/* Chọn học sinh tương ứng */}
                        <select
                          value={item.matchedStudent?.id || ''}
                          onChange={(e) => handleManualStudentSelect(item.id, e.target.value)}
                          disabled={isProcessing || item.status === 'success'}
                          className={`w-full text-xs font-bold rounded-xl px-2 py-1.5 border truncate transition-all cursor-pointer ${
                            item.matchedStudent
                              ? 'bg-white text-slate-800 border-slate-200 focus:border-primary'
                              : 'bg-amber-100/80 text-amber-900 border-amber-300 font-black'
                          }`}
                        >
                          <option value="">-- Chưa chọn học sinh --</option>
                          {students.map((stu, stuIdx) => (
                            <option key={stu.id} value={stu.id}>
                              #{stuIdx + 1}. {stu.fullName} ({stu.groupName || 'Tổ ?'})
                            </option>
                          ))}
                        </select>

                        {/* Nhãn lý do khớp & Trạng thái nhận diện khuôn mặt */}
                        <div className="mt-1 flex items-center justify-between gap-1">
                          <span
                            className={`text-[10px] font-semibold truncate ${
                              item.status === 'success'
                                ? 'text-emerald-700 font-bold'
                                : item.status === 'error'
                                ? 'text-rose-600 font-bold'
                                : item.customCropBox
                                ? 'text-sky-700 font-bold'
                                : item.faceDetectionResult?.hasFace
                                ? 'text-emerald-700 font-semibold'
                                : item.matchedStudent
                                ? 'text-slate-500'
                                : 'text-amber-700 font-bold'
                            }`}
                          >
                            {item.status === 'success' ? (
                              '✓ Đã cập nhật WebP'
                            ) : item.status === 'error' ? (
                              `✕ ${item.errorMessage}`
                            ) : item.customCropBox ? (
                              '✏️ Đã chỉnh khung tay'
                            ) : item.faceDetectionResult?.hasFace ? (
                              item.faceDetectionResult.faceCount > 1
                                ? `👥 ${item.faceDetectionResult.faceCount} mặt (chọn em chính)`
                                : '👤 Căn giữa mặt'
                            ) : (
                              item.matchReason
                            )}
                          </span>

                          {!isProcessing && item.status !== 'success' && (
                            <button
                              type="button"
                              onClick={() => setCroppingItem(item)}
                              className="text-[10px] font-bold text-sky-700 hover:text-sky-900 bg-sky-50 hover:bg-sky-100 px-1.5 py-0.5 rounded border border-sky-200 transition-colors shrink-0 cursor-pointer"
                              title="Xem và chỉnh lại khung cắt chân dung 1:1"
                            >
                              ✂️ Căn lại
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer Modal */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50/70">
          <p className="text-[11px] text-slate-500 font-medium">
            💡 <strong>Mẹo đặt tên:</strong> Đặt tên file ảnh từ <code className="text-primary font-bold">01.jpg</code> đến <code className="text-primary font-bold">47.jpg</code> theo đúng STT trong sổ điểm để hệ thống tự động khớp 100%!
          </p>
          <button
            type="button"
            onClick={handleCloseModal}
            className="px-5 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold transition-all cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>

      {/* Modal Tinh chỉnh khung ảnh cắt thủ công */}
      {croppingItem && (
        <AvatarCropModal
          isOpen={Boolean(croppingItem)}
          onClose={() => setCroppingItem(null)}
          imageFile={croppingItem.file}
          initialCropBox={croppingItem.customCropBox || croppingItem.faceDetectionResult?.cropBox}
          faceDetectionResult={croppingItem.faceDetectionResult}
          studentName={croppingItem.matchedStudent?.fullName || croppingItem.fileName}
          onApplyCrop={(box) => {
            setItems((prev) =>
              prev.map((it) => (it.id === croppingItem.id ? { ...it, customCropBox: box } : it))
            );
            setCroppingItem(null);
          }}
        />
      )}
    </div>
  );
};
