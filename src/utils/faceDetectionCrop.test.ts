import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  calculateOptimalFaceCrop,
  calculateSmartPortraitCrop,
  detectFaceAndCalculateCrop,
  isNativeFaceDetectorSupported,
  type DetectedFaceBox,
} from './faceDetectionCrop';

describe('faceDetectionCrop utilities', () => {
  describe('calculateOptimalFaceCrop', () => {
    it('căn chỉnh khung vuông 1:1 bao quanh khuôn mặt và chừa biên độ trên đầu cho ảnh đứng', () => {
      // Ảnh 800 x 1200, khuôn mặt ở giữa x=350, y=200, rộng 100, cao 120
      const face: DetectedFaceBox = { x: 350, y: 200, width: 100, height: 120 };
      const crop = calculateOptimalFaceCrop(face, 800, 1200);

      expect(crop.width).toBe(crop.height); // Khung vuông 1:1
      expect(crop.width).toBeGreaterThanOrEqual(180); // Đủ rộng bao quanh đầu
      expect(crop.width).toBeLessThanOrEqual(800); // Không vượt quá viền ảnh
      expect(crop.x).toBeGreaterThanOrEqual(0);
      expect(crop.y).toBeGreaterThanOrEqual(0);
      // Tâm mặt x=400 phải nằm bên trong khung crop
      expect(crop.x).toBeLessThanOrEqual(400);
      expect(crop.x + crop.width).toBeGreaterThanOrEqual(400);
    });

    it('không bị tràn ra ngoài biên khi khuôn mặt nằm sát mép trên hoặc mép trái', () => {
      const face: DetectedFaceBox = { x: 10, y: 15, width: 120, height: 150 };
      const crop = calculateOptimalFaceCrop(face, 500, 500);

      expect(crop.x).toBe(0);
      expect(crop.y).toBe(0);
      expect(crop.width).toBe(crop.height);
    });
  });

  describe('calculateSmartPortraitCrop (Fallback Heuristic)', () => {
    it('căn vào vùng 1/3 phía trên khi ảnh là ảnh dọc (Portrait)', () => {
      const crop = calculateSmartPortraitCrop(600, 1000);

      expect(crop.width).toBe(600);
      expect(crop.height).toBe(600);
      expect(crop.x).toBe(0);
      // y bắt đầu từ khoảng 12% của 1000 = 120
      expect(crop.y).toBe(120);
    });

    it('căn giữa theo trục ngang khi ảnh là ảnh ngang (Landscape)', () => {
      const crop = calculateSmartPortraitCrop(1200, 800);

      expect(crop.width).toBe(800);
      expect(crop.height).toBe(800);
      expect(crop.x).toBe(200); // (1200 - 800) / 2
      expect(crop.y).toBe(0);
    });

    it('giữ nguyên kích thước khi ảnh là hình vuông', () => {
      const crop = calculateSmartPortraitCrop(500, 500);

      expect(crop).toEqual({ x: 0, y: 0, width: 500, height: 500 });
    });
  });

  describe('detectFaceAndCalculateCrop', () => {
    beforeEach(() => {
      vi.restoreAllMocks();
    });

    it('kiểm tra tính khả dụng của Native FaceDetector', () => {
      expect(typeof isNativeFaceDetectorSupported()).toBe('boolean');
    });

    it('tự động sử dụng Smart Portrait Heuristic khi trình duyệt không hỗ trợ Native FaceDetector', async () => {
      // Đảm bảo không có window.FaceDetector
      // @ts-expect-error Mocking window property
      delete window.FaceDetector;

      const mockImg = {
        naturalWidth: 600,
        naturalHeight: 1000,
      } as HTMLImageElement;

      const result = await detectFaceAndCalculateCrop(mockImg);

      expect(result.hasFace).toBe(false);
      expect(result.faceCount).toBe(0);
      expect(result.method).toBe('smart-portrait-heuristic');
      expect(result.cropBox.width).toBe(600);
      expect(result.cropBox.height).toBe(600);
    });

    it('sử dụng Native FaceDetector khi trình duyệt hỗ trợ', async () => {
      const mockDetect = vi.fn().mockResolvedValue([
        {
          boundingBox: { x: 250, y: 150, width: 100, height: 120 },
        },
      ]);

      // Mock window.FaceDetector (Vitest v5 yêu cầu constructor là class/function thường, không dùng arrow function)
      const winWithFaceDetector = window as Window & { FaceDetector?: unknown };
      winWithFaceDetector.FaceDetector = vi.fn().mockImplementation(function () {
        return {
          detect: mockDetect,
        };
      });

      const mockImg = {
        naturalWidth: 800,
        naturalHeight: 1200,
      } as HTMLImageElement;

      const result = await detectFaceAndCalculateCrop(mockImg);

      expect(result.hasFace).toBe(true);
      expect(result.faceCount).toBe(1);
      expect(result.method).toBe('native-face-detector');
      expect(result.cropBox.width).toBe(result.cropBox.height);
      expect(mockDetect).toHaveBeenCalled();

      // Dọn dẹp mock
      delete (window as Window & { FaceDetector?: unknown }).FaceDetector;
    });

    it('chọn khuôn mặt nổi bật nhất khi phát hiện nhiều khuôn mặt trong ảnh', async () => {
      const mockDetect = vi.fn().mockResolvedValue([
        {
          boundingBox: { x: 50, y: 60, width: 40, height: 40 }, // mặt nhỏ ở góc
        },
        {
          boundingBox: { x: 300, y: 200, width: 150, height: 180 }, // mặt lớn ở trung tâm
        },
      ]);

      const winWithFaceDetector = window as Window & { FaceDetector?: unknown };
      winWithFaceDetector.FaceDetector = vi.fn().mockImplementation(function () {
        return {
          detect: mockDetect,
        };
      });

      const mockImg = {
        naturalWidth: 800,
        naturalHeight: 1000,
      } as HTMLImageElement;

      const result = await detectFaceAndCalculateCrop(mockImg);

      expect(result.hasFace).toBe(true);
      expect(result.faceCount).toBe(2);
      expect(result.method).toBe('native-face-detector');
      // Khung crop phải bao quanh mặt lớn ở tâm
      expect(result.cropBox.x).toBeLessThanOrEqual(375);
      expect(result.cropBox.x + result.cropBox.width).toBeGreaterThanOrEqual(375);

      delete (window as Window & { FaceDetector?: unknown }).FaceDetector;
    });
  });
});
