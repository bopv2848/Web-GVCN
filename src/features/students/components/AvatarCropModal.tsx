import React, { useState, useRef, useEffect, useCallback } from 'react';
import type { CropBoundingBox, FaceDetectionResult } from '../../../utils/faceDetectionCrop';
import { detectFaceAndCalculateCrop } from '../../../utils/faceDetectionCrop';

interface AvatarCropModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageFile: File;
  initialCropBox?: CropBoundingBox;
  faceDetectionResult?: FaceDetectionResult;
  studentName?: string;
  onApplyCrop: (cropBox: CropBoundingBox) => void;
}

export const AvatarCropModal: React.FC<AvatarCropModalProps> = ({
  isOpen,
  onClose,
  imageFile,
  initialCropBox,
  faceDetectionResult,
  studentName = 'học sinh',
  onApplyCrop,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const [imageSrc, setImageSrc] = useState<string>('');

  // Tọa độ crop theo pixel của ảnh gốc
  const [cropBox, setCropBox] = useState<CropBoundingBox>({ x: 0, y: 0, width: 200, height: 200 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [boxStart, setBoxStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Tỷ lệ scale của ảnh hiển thị so với kích thước thật
  const [displayScale, setDisplayScale] = useState<number>(1);

  // Tạo URL ảnh khi mở modal
  useEffect(() => {
    if (isOpen && imageFile) {
      const url = URL.createObjectURL(imageFile);
      setImageSrc(url);
      setImageLoaded(false);

      return () => {
        URL.revokeObjectURL(url);
      };
    }
  }, [isOpen, imageFile]);

  // Cập nhật tỷ lệ hiển thị khi resize hoặc ảnh tải xong
  const updateDisplayScale = useCallback(() => {
    if (imageRef.current && containerRef.current && imageDimensions.width > 0) {
      const rect = imageRef.current.getBoundingClientRect();
      const scale = rect.width / imageDimensions.width;
      setDisplayScale(scale > 0 ? scale : 1);
    }
  }, [imageDimensions.width]);

  useEffect(() => {
    window.addEventListener('resize', updateDisplayScale);
    return () => window.removeEventListener('resize', updateDisplayScale);
  }, [updateDisplayScale]);

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    const naturalW = img.naturalWidth;
    const naturalH = img.naturalHeight;
    setImageDimensions({ width: naturalW, height: naturalH });
    setImageLoaded(true);

    if (initialCropBox) {
      setCropBox(initialCropBox);
    } else if (faceDetectionResult?.cropBox) {
      setCropBox(faceDetectionResult.cropBox);
    } else {
      const minDim = Math.min(naturalW, naturalH);
      setCropBox({
        x: Math.round((naturalW - minDim) / 2),
        y: Math.round((naturalH - minDim) / 2),
        width: minDim,
        height: minDim,
      });
    }

    setTimeout(updateDisplayScale, 50);
  };

  // Kéo di chuyển khung crop
  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
    setBoxStart({ x: cropBox.x, y: cropBox.y });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || displayScale <= 0) return;

    const deltaX = (e.clientX - dragStart.x) / displayScale;
    const deltaY = (e.clientY - dragStart.y) / displayScale;

    const newX = Math.max(0, Math.min(imageDimensions.width - cropBox.width, Math.round(boxStart.x + deltaX)));
    const newY = Math.max(0, Math.min(imageDimensions.height - cropBox.height, Math.round(boxStart.y + deltaY)));

    setCropBox((prev) => ({
      ...prev,
      x: newX,
      y: newY,
    }));
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  // Thay đổi kích thước khung crop (Zoom in/out)
  const handleZoomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newSize = Number(e.target.value);
    const minDim =
      imageDimensions.width > 0 && imageDimensions.height > 0
        ? Math.min(imageDimensions.width, imageDimensions.height)
        : Math.max(400, newSize);
    const clampedSize = Math.max(80, Math.min(minDim, newSize));

    // Giữ nguyên tâm khi thay đổi kích thước
    const centerX = cropBox.x + cropBox.width / 2;
    const centerY = cropBox.y + cropBox.height / 2;

    let newX = Math.round(centerX - clampedSize / 2);
    let newY = Math.round(centerY - clampedSize / 2);

    if (newX < 0) newX = 0;
    if (newY < 0) newY = 0;
    if (newX + clampedSize > imageDimensions.width) newX = imageDimensions.width - clampedSize;
    if (newY + clampedSize > imageDimensions.height) newY = imageDimensions.height - clampedSize;

    setCropBox({
      x: newX,
      y: newY,
      width: clampedSize,
      height: clampedSize,
    });
  };

  // Tự động nhận diện lại khuôn mặt
  const handleAutoDetectAgain = async () => {
    if (!imageRef.current) return;
    try {
      const res = await detectFaceAndCalculateCrop(imageRef.current);
      setCropBox(res.cropBox);
    } catch (err) {
      console.warn('Lỗi quét lại khuôn mặt:', err);
    }
  };

  const handleApply = () => {
    onApplyCrop(cropBox);
    onClose();
  };

  if (!isOpen) return null;

  const minCropDimension = Math.min(imageDimensions.width || 400, imageDimensions.height || 400);

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm animate-fade-in"
      onPointerUp={handlePointerUp}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl border border-slate-150 w-full max-w-2xl flex flex-col overflow-hidden animate-scale-up"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-100 bg-slate-50/80">
          <div>
            <h3 className="text-sm sm:text-base font-black text-slate-800 flex items-center gap-2">
              <span>✂️</span>
              <span>Căn Chỉnh Khung Ảnh Thẻ • {studentName}</span>
            </h3>
            <p className="text-[11px] text-slate-500 font-medium">
              Kéo chuột để di chuyển khung ảnh • Kéo thanh trượt để thu phóng cỡ ảnh thẻ 1:1
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/80 transition-colors font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Khu vực xem và kéo khung cắt ảnh */}
        <div
          ref={containerRef}
          className="relative bg-slate-900 p-4 sm:p-6 flex items-center justify-center overflow-hidden select-none min-h-[320px] max-h-[55vh]"
          onPointerMove={handlePointerMove}
        >
          {imageSrc && (
            <div className="relative inline-block max-w-full max-h-[50vh]">
              <img
                ref={imageRef}
                src={imageSrc}
                alt="Chân dung gốc"
                onLoad={handleImageLoad}
                className="max-w-full max-h-[50vh] object-contain pointer-events-none rounded-xl"
              />

              {/* Khung cắt tương tác trực tiếp */}
              {imageLoaded && (
                <div
                  onPointerDown={handlePointerDown}
                  style={{
                    left: `${cropBox.x * displayScale}px`,
                    top: `${cropBox.y * displayScale}px`,
                    width: `${cropBox.width * displayScale}px`,
                    height: `${cropBox.height * displayScale}px`,
                  }}
                  className={`absolute border-2 rounded-2xl cursor-grab transition-shadow ${
                    isDragging ? 'border-primary ring-4 ring-primary/40 cursor-grabbing shadow-2xl' : 'border-sky-400 ring-2 ring-sky-400/30 shadow-lg'
                  }`}
                >
                  {/* Lớp phủ tâm ngắm & hình tròn mô phỏng Avatar */}
                  <div className="w-full h-full rounded-full border border-dashed border-white/60 pointer-events-none flex items-center justify-center">
                    <div className="w-3 h-3 border-t border-l border-white/80 pointer-events-none"></div>
                  </div>
                  {/* Nhãn kéo */}
                  <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-sky-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-xs whitespace-nowrap pointer-events-none">
                    Kéo để chỉnh
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Thanh điều khiển Thu phóng & Tự động */}
        <div className="p-4 sm:p-5 bg-white border-t border-slate-100 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex-1 flex items-center gap-3">
              <span className="text-xs font-bold text-slate-600 shrink-0">🔍 Thu phóng:</span>
              <input
                type="range"
                min={Math.round(minCropDimension * 0.25)}
                max={minCropDimension}
                value={cropBox.width}
                onChange={handleZoomChange}
                className="w-full accent-primary cursor-pointer"
              />
              <span className="text-xs font-black text-slate-700 w-12 text-right">
                {cropBox.width}px
              </span>
            </div>

            <button
              type="button"
              onClick={handleAutoDetectAgain}
              className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 self-end sm:self-auto"
              title="Quét lại vị trí khuôn mặt bằng thuật toán AI / Heuristic"
            >
              <span>✨</span>
              <span>Tự căn lại mặt</span>
            </button>
          </div>

          {/* Footer nút hành động */}
          <div className="flex items-center justify-end gap-2.5 pt-1 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="px-5 py-2 rounded-xl bg-primary hover:bg-secondary text-white text-xs font-black shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
            >
              <span>✓</span>
              <span>Áp dụng khung này</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
