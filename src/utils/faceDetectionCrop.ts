/**
 * Tiện ích Nhận diện khuôn mặt & Tự động căn giữa chân dung học sinh (Face Detection Auto-Crop)
 * Sử dụng Native Shape Detection API (window.FaceDetector) với 0 KB tải thêm,
 * kết hợp thuật toán tỷ lệ vàng chân dung học sinh (Smart Portrait Heuristic Fallback).
 */

export interface CropBoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DetectedFaceBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FaceDetectionResult {
  hasFace: boolean;
  faceCount: number;
  cropBox: CropBoundingBox;
  method: 'native-face-detector' | 'smart-portrait-heuristic' | 'manual-custom';
  detectedFaces?: DetectedFaceBox[];
}

/**
 * Kiểm tra xem trình duyệt có hỗ trợ Native FaceDetector API không
 */
export function isNativeFaceDetectorSupported(): boolean {
  return typeof window !== 'undefined' && 'FaceDetector' in window;
}

/**
 * Tính toán khung vuông 1:1 tối ưu từ một khuôn mặt được nhận diện
 * Giữ nguyên đỉnh đầu, tóc phía trên và lấy một phần ngực/vai áo bên dưới (chuẩn thẻ học sinh)
 */
export function calculateOptimalFaceCrop(
  face: DetectedFaceBox,
  imageWidth: number,
  imageHeight: number
): CropBoundingBox {
  const minImageDim = Math.min(imageWidth, imageHeight);

  // Kích thước khung crop lý tưởng: gấp khoảng 2.2 đến 2.6 lần chiều cao khuôn mặt
  // Đảm bảo không bé hơn khuôn mặt và không lớn hơn kích thước nhỏ nhất của ảnh
  const idealCropSize = Math.max(face.height * 2.3, face.width * 2.1);
  const cropSize = Math.min(minImageDim, Math.max(Math.round(idealCropSize), Math.round(face.height * 1.5)));

  // Tâm của khuôn mặt
  const faceCenterX = face.x + face.width / 2;
  const faceCenterY = face.y + face.height / 2;

  // Chuẩn ảnh thẻ học sinh: Mắt và tâm mặt nằm ở khoảng 40% - 43% từ trên xuống
  let cropX = faceCenterX - cropSize / 2;
  let cropY = faceCenterY - cropSize * 0.42;

  // Đảm bảo khung crop không tràn ra ngoài viền ảnh
  if (cropX < 0) cropX = 0;
  if (cropY < 0) cropY = 0;
  if (cropX + cropSize > imageWidth) cropX = Math.max(0, imageWidth - cropSize);
  if (cropY + cropSize > imageHeight) cropY = Math.max(0, imageHeight - cropSize);

  return {
    x: Math.round(cropX),
    y: Math.round(cropY),
    width: Math.round(cropSize),
    height: Math.round(cropSize),
  };
}

/**
 * Thuật toán dự phòng chân dung thông minh (Smart Portrait Heuristic Fallback)
 * Dành cho trường hợp trình duyệt không hỗ trợ FaceDetector hoặc ảnh quá tối/nghiêng
 */
export function calculateSmartPortraitCrop(
  imageWidth: number,
  imageHeight: number
): CropBoundingBox {
  const minDim = Math.min(imageWidth, imageHeight);

  if (imageHeight > imageWidth) {
    // Ảnh dọc (portrait): Khuôn mặt thông thường nằm ở 1/3 phía trên của ảnh
    const cropSize = minDim;
    const cropX = 0;
    // Đặt khung crop bắt đầu từ ~12% chiều cao ảnh để bao trọn đầu và vai
    const idealY = Math.round(imageHeight * 0.12);
    const cropY = Math.min(idealY, imageHeight - cropSize);

    return {
      x: cropX,
      y: Math.max(0, cropY),
      width: cropSize,
      height: cropSize,
    };
  } else if (imageWidth > imageHeight) {
    // Ảnh ngang (landscape): Khuôn mặt học sinh thường ở chính giữa theo trục ngang
    const cropSize = minDim;
    const cropX = Math.round((imageWidth - cropSize) / 2);
    const cropY = 0;

    return {
      x: cropX,
      y: cropY,
      width: cropSize,
      height: cropSize,
    };
  } else {
    // Ảnh vuông sẵn
    return {
      x: 0,
      y: 0,
      width: minDim,
      height: minDim,
    };
  }
}

/**
 * Hàm phân tích và tự động nhận diện khuôn mặt để tính toán khung cắt 1:1
 */
export async function detectFaceAndCalculateCrop(
  imageSource: HTMLImageElement | ImageBitmap
): Promise<FaceDetectionResult> {
  const imageWidth = 'naturalWidth' in imageSource ? imageSource.naturalWidth : imageSource.width;
  const imageHeight = 'naturalHeight' in imageSource ? imageSource.naturalHeight : imageSource.height;

  // Thử dùng Native FaceDetector của trình duyệt nếu có hỗ trợ
  if (isNativeFaceDetectorSupported()) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const FaceDetectorClass = (window as any).FaceDetector;
      const detector = new FaceDetectorClass({ fastMode: true, maxDetectedFaces: 5 });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const rawFaces: any[] = await detector.detect(imageSource);

      if (rawFaces && rawFaces.length > 0) {
        const detectedFaces: DetectedFaceBox[] = rawFaces.map((f) => ({
          x: f.boundingBox.x,
          y: f.boundingBox.y,
          width: f.boundingBox.width,
          height: f.boundingBox.height,
        }));

        // Tìm khuôn mặt nổi bật nhất (kết hợp diện tích lớn nhất và gần trục tâm ảnh)
        const imageCenterX = imageWidth / 2;
        const imageCenterY = imageHeight / 2;

        const bestFace = detectedFaces.reduce((best, current) => {
          const currentArea = current.width * current.height;
          const bestArea = best.width * best.height;

          // Khoảng cách tới tâm
          const currentDist = Math.hypot(current.x + current.width / 2 - imageCenterX, current.y + current.height / 2 - imageCenterY);
          const bestDist = Math.hypot(best.x + best.width / 2 - imageCenterX, best.y + best.height / 2 - imageCenterY);

          // Điểm ưu tiên: diện tích lớn hơn và gần tâm hơn
          const currentScore = currentArea / (1 + currentDist * 0.5);
          const bestScore = bestArea / (1 + bestDist * 0.5);

          return currentScore > bestScore ? current : best;
        });

        const cropBox = calculateOptimalFaceCrop(bestFace, imageWidth, imageHeight);

        return {
          hasFace: true,
          faceCount: detectedFaces.length,
          cropBox,
          method: 'native-face-detector',
          detectedFaces,
        };
      }
    } catch (err) {
      console.warn('Native FaceDetector không khả dụng hoặc gặp lỗi quét:', err);
    }
  }

  // Dự phòng: Áp dụng thuật toán chân dung thông minh
  const fallbackCrop = calculateSmartPortraitCrop(imageWidth, imageHeight);
  return {
    hasFace: false,
    faceCount: 0,
    cropBox: fallbackCrop,
    method: 'smart-portrait-heuristic',
  };
}
