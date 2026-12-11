import React from 'react';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import type { SeatingPrintCustomHeader } from '../hooks/useSeatingPrintConfig';
import type { ClassroomElementsConfig } from '../../../types/seating';
import { SeatingPrintHeaderForm } from './SeatingPrintHeaderForm';
import { SeatingPrintLayoutOptions } from './SeatingPrintLayoutOptions';
import { SeatingPrintStyleSection } from './SeatingPrintStyleSection';
import { SeatingPrintPreviewCard } from './SeatingPrintPreviewCard';

interface SeatingPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  headerConfig: SeatingPrintCustomHeader;
  onUpdateHeaderConfig: (partial: Partial<SeatingPrintCustomHeader>) => void;
  onResetHeaderConfig: () => void;
  logoUrl?: string;
  onExportPdf: () => Promise<void>;
  isExportingPdf: boolean;
  totalStudents?: number;
  femaleStudents?: number;
  elementsConfig?: ClassroomElementsConfig;
  userPhone?: string;
}

export const SeatingPrintModal: React.FC<SeatingPrintModalProps> = ({
  isOpen,
  onClose,
  headerConfig,
  onUpdateHeaderConfig,
  onResetHeaderConfig,
  logoUrl,
  onExportPdf,
  isExportingPdf,
  totalStudents,
  femaleStudents,
  elementsConfig,
  userPhone,
}) => {
  const doorPos = headerConfig.doorPosition || elementsConfig?.doorPosition || 'right';
  const doorAngle = headerConfig.doorAngle ?? elementsConfig?.doorAngle ?? 180;
  const isPointingLeft = doorAngle >= 135 && doorAngle < 315;
  const teacherDeskPos = headerConfig.teacherDeskPosition || 'center';

  const handlePrint = () => {
    onClose();
    const originalTitle = document.title;
    document.title = '';
    setTimeout(() => {
      window.print();
      setTimeout(() => {
        document.title = originalTitle;
      }, 1000);
    }, 150);
  };

  const defaultClassSizeText = `(Sĩ số: ${totalStudents ?? 0}/Nữ: ${femaleStudents ?? 0})`;
  const rawCustom = headerConfig.classSizeText?.trim();
  const previewClassSize = rawCustom
    ? rawCustom.startsWith('(')
      ? rawCustom
      : `(${rawCustom})`
    : defaultClassSizeText;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Tùy Chỉnh Tiêu Đề Văn Bản Hành Chính & In Sơ Đồ A4"
      size="2xl"
      hideOnPrint={true}
    >
      <div className="space-y-5">
        {/* Hướng dẫn nhanh */}
        <div className="bg-blue-50/80 border border-blue-200 p-3.5 rounded-2xl flex items-start gap-3 text-xs text-blue-900">
          <span className="text-xl shrink-0">🏛️</span>
          <div>
            <p className="font-black text-blue-950">
              Tùy biến trực tiếp tiêu đề hành chính trước khi Xuất PDF hoặc In A4
            </p>
            <p className="text-[11px] text-blue-800 mt-0.5 leading-relaxed">
              Thầy có thể sửa nhanh tên trường, tên GVCN, năm học và ngày lập sơ đồ. Thông tin sẽ
              tự động lưu nhớ cho các lần in sau mà không làm thay đổi cấu hình cơ sở dữ liệu.
            </p>
          </div>
        </div>

        {/* Form nhập liệu thông tin hành chính & bố cục bản in */}
        <div className="bg-slate-50/80 p-4 rounded-2xl border border-slate-200/90 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <span>✍️</span>
              <span>Thông Tin Văn Bản Hành Chính</span>
            </span>
            <button
              type="button"
              onClick={onResetHeaderConfig}
              className="text-[11px] font-bold text-amber-700 hover:text-amber-800 hover:underline flex items-center gap-1 cursor-pointer"
              title="Khôi phục lại tên trường, lớp, giáo viên mặc định của hệ thống"
            >
              <span>↺</span>
              <span>Đặt lại mặc định</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <SeatingPrintHeaderForm
              headerConfig={headerConfig}
              onUpdateHeaderConfig={onUpdateHeaderConfig}
              defaultClassSizeText={defaultClassSizeText}
              userPhone={userPhone}
            />
            <SeatingPrintLayoutOptions
              headerConfig={headerConfig}
              onUpdateHeaderConfig={onUpdateHeaderConfig}
              elementsConfig={elementsConfig}
              doorPos={doorPos}
              doorAngle={doorAngle}
              teacherDeskPos={teacherDeskPos}
            />
          </div>
        </div>

        <SeatingPrintStyleSection
          headerConfig={headerConfig}
          onUpdateHeaderConfig={onUpdateHeaderConfig}
        />

        <SeatingPrintPreviewCard
          headerConfig={headerConfig}
          logoUrl={logoUrl}
          previewClassSize={previewClassSize}
          elementsConfig={elementsConfig}
          doorPos={doorPos}
          doorAngle={doorAngle}
          isPointingLeft={isPointingLeft}
          teacherDeskPos={teacherDeskPos}
        />

        {/* Nút hành động */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-200">
          <div className="text-[11px] text-slate-500 font-medium">
            {headerConfig.colorMode === 'monochrome' ? (
              <>
                💡 Mẹo máy in Canon 2900: Đã cấu hình phông chữ{' '}
                <strong className="text-slate-800">
                  Times New Roman cỡ {headerConfig.fontSize || 14}pt{' '}
                  {headerConfig.nameCase === 'uppercase' ? '(Viết Hoa)' : ''}
                </strong>
                , tự động xuống dòng hiển thị trọn vẹn 100% họ tên học sinh. Thầy có thể in trực
                tiếp hoặc lưu file PDF để gửi Zalo.
              </>
            ) : (
              <>
                💡 Mẹo in ấn: Phông chữ{' '}
                <strong className="text-slate-800">
                  Times New Roman cỡ {headerConfig.fontSize || 14}pt{' '}
                  {headerConfig.nameCase === 'uppercase' ? '(Viết Hoa)' : ''}
                </strong>{' '}
                chuẩn thể thức hành chính. Thầy có thể in trực tiếp hoặc lưu file PDF để gửi Zalo.
              </>
            )}
          </div>
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={onClose}
              disabled={isExportingPdf}
            >
              Đóng
            </Button>

            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={onExportPdf}
              isLoading={isExportingPdf}
              className="text-xs font-black border-slate-300 text-slate-800 hover:bg-emerald-50 hover:text-emerald-800 hover:border-emerald-300 shadow-2xs flex items-center gap-1.5"
              title="Tải trực tiếp tệp PDF A4 sắc nét về máy (tiện gửi Zalo cho phụ huynh và Ban Giám Hiệu)"
            >
              <span>📥</span>
              <span>Tải tệp PDF A4</span>
            </Button>

            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={handlePrint}
              disabled={isExportingPdf}
              className="text-xs font-black shadow-md shadow-primary/20 flex items-center gap-1.5"
              title="Mở hộp thoại in của trình duyệt hoặc Lưu dạng PDF"
            >
              <span>🖨️</span>
              <span>IN NGAY (CTRL+P)</span>
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
