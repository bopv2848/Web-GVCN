import {
  detectFaceAndCalculateCrop,
  type CropBoundingBox,
  type FaceDetectionResult,
} from './faceDetectionCrop';

/**
 * Tiện ích nén ảnh chân dung học sinh sang định dạng WebP siêu nhẹ (128x128px)
 * Tự động cắt vuông tỷ lệ 1:1 căn giữa khuôn mặt (Face Detection Auto-Crop) và giảm dung lượng xuống ~5-25 KB.
 */

export interface CompressionOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  squareCrop?: boolean;
  faceDetection?: boolean;
  customCropBox?: CropBoundingBox;
}

export interface CompressedImageResult {
  file: File;
  dataUrl: string;
  originalSize: number;
  compressedSize: number;
  width: number;
  height: number;
  cropBox?: CropBoundingBox;
  faceDetection?: FaceDetectionResult;
}

export async function compressAvatarToWebP(
  source: File | Blob,
  options: CompressionOptions = {}
): Promise<CompressedImageResult> {
  const {
    maxWidth = 128,
    maxHeight = 128,
    quality = 0.85,
    squareCrop = true,
    faceDetection = true,
    customCropBox,
  } = options;

  const originalSize = source.size;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc file ảnh.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File ảnh bị lỗi hoặc không được hỗ trợ.'));
      img.onload = async () => {
        try {
          const canvas = document.createElement('canvas');
          let sourceX = 0;
          let sourceY = 0;
          let sourceWidth = img.naturalWidth;
          let sourceHeight = img.naturalHeight;
          let faceDetectionResult: FaceDetectionResult | undefined;
          let appliedCropBox: CropBoundingBox | undefined;

          // Nếu bật cắt vuông 1:1 (chuẩn Avatar học sinh)
          if (squareCrop) {
            if (customCropBox) {
              sourceX = customCropBox.x;
              sourceY = customCropBox.y;
              sourceWidth = customCropBox.width;
              sourceHeight = customCropBox.height;
              appliedCropBox = customCropBox;
            } else if (faceDetection) {
              faceDetectionResult = await detectFaceAndCalculateCrop(img);
              sourceX = faceDetectionResult.cropBox.x;
              sourceY = faceDetectionResult.cropBox.y;
              sourceWidth = faceDetectionResult.cropBox.width;
              sourceHeight = faceDetectionResult.cropBox.height;
              appliedCropBox = faceDetectionResult.cropBox;
            } else {
              const minDim = Math.min(sourceWidth, sourceHeight);
              sourceX = Math.round((sourceWidth - minDim) / 2);
              sourceY = Math.round((sourceHeight - minDim) / 2);
              sourceWidth = minDim;
              sourceHeight = minDim;
              appliedCropBox = { x: sourceX, y: sourceY, width: minDim, height: minDim };
            }

            canvas.width = Math.min(maxWidth, sourceWidth);
            canvas.height = Math.min(maxHeight, sourceHeight);
          } else {
            let targetW = sourceWidth;
            let targetH = sourceHeight;
            if (targetW > maxWidth || targetH > maxHeight) {
              const ratio = Math.min(maxWidth / targetW, maxHeight / targetH);
              targetW = Math.round(targetW * ratio);
              targetH = Math.round(targetH * ratio);
            }
            canvas.width = targetW;
            canvas.height = targetH;
          }

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            return reject(new Error('Không thể khởi tạo Canvas 2D context.'));
          }

          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';

          // Vẽ ảnh vào canvas với kích thước tối ưu
          ctx.drawImage(
            img,
            sourceX,
            sourceY,
            sourceWidth,
            sourceHeight,
            0,
            0,
            canvas.width,
            canvas.height
          );

          // Xuất ảnh chuẩn WebP
          const dataUrl = canvas.toDataURL('image/webp', quality);

          canvas.toBlob(
            (blob) => {
              if (!blob) {
                return reject(new Error('Không thể nén ảnh sang WebP blob.'));
              }

              const fileName =
                source instanceof File
                  ? source.name.replace(/\.[^/.]+$/, '') + '.webp'
                  : 'avatar.webp';

              const compressedFile = new File([blob], fileName, {
                type: 'image/webp',
                lastModified: Date.now(),
              });

              resolve({
                file: compressedFile,
                dataUrl,
                originalSize,
                compressedSize: blob.size,
                width: canvas.width,
                height: canvas.height,
                cropBox: appliedCropBox,
                faceDetection: faceDetectionResult,
              });
            },
            'image/webp',
            quality
          );
        } catch (err) {
          reject(err);
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(source);
  });
}
