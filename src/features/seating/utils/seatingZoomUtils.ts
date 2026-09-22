/**
 * Tiện ích tính toán tự động bù trừ kích thước chữ theo mức Thu Phóng (Zoom Compensation).
 *
 * Yêu cầu nghiệp vụ:
 * - Khi thu nhỏ mức zoom sâu (dưới 60%), hệ thống tự động nhân thêm hệ số bù
 *   kích cỡ font chữ để tên học sinh không bao giờ bị bé hơn 18px trên màn hình vật lý.
 * - Công thức quy đổi:
 *   physicalFontSize = internalFontSize * (zoomLevel / 100)
 *   => internalFontSize = targetPhysicalFontSize / (zoomLevel / 100)
 */

export interface CompensatedNameSizes {
  firstLinePx: number;
  secondLinePx: number;
  singleLinePx: number;
  isDeepZoom: boolean;
}

export function computeCompensatedNameSizes(
  zoomLevel: number | undefined,
  isLargeText: boolean,
  isLongName: boolean,
  isVeryLongName: boolean,
  secondLineLength?: number,
  firstLineLength?: number
): CompensatedNameSizes {
  const effectiveZoom = zoomLevel && zoomLevel > 0 ? zoomLevel : 100;
  const zoomScale = effectiveZoom / 100;
  const isDeepZoom = effectiveZoom < 60;

  if (isDeepZoom) {
    // Thu nhỏ mức zoom sâu (< 60%): Kích hoạt Zoom Compensation
    // Đảm bảo tên học sinh luôn hiển thị >= 18px vật lý trên màn hình máy chiếu/TV
    let targetPhysicalSecondPx = 18;
    let targetPhysicalFirstPx = 11;

    if (isLargeText) {
      // Chế độ Chữ Siêu To khi zoom sâu: Tăng độ nổi bật vượt trội
      if (isVeryLongName) {
        targetPhysicalSecondPx = 18.5;
        targetPhysicalFirstPx = 11.5;
      } else if (isLongName) {
        targetPhysicalSecondPx = 20;
        targetPhysicalFirstPx = 12.5;
      } else {
        targetPhysicalSecondPx = 22;
        targetPhysicalFirstPx = 13.5;
      }
    } else {
      // Chế độ Chuẩn khi zoom sâu: Tối thiểu 18px vật lý cho tên học sinh
      if (isVeryLongName) {
        targetPhysicalSecondPx = 17.5;
        targetPhysicalFirstPx = 10.5;
      } else if (isLongName) {
        targetPhysicalSecondPx = 18;
        targetPhysicalFirstPx = 11;
      } else {
        targetPhysicalSecondPx = 18.5;
        targetPhysicalFirstPx = 11.5;
      }
    }

    return {
      firstLinePx: Math.round(targetPhysicalFirstPx / zoomScale),
      secondLinePx: Math.round(targetPhysicalSecondPx / zoomScale),
      singleLinePx: Math.round(targetPhysicalSecondPx / zoomScale),
      isDeepZoom: true,
    };
  }

  // Khi mức zoom bình thường (>= 60%):
  if (isLargeText) {
    // Chế độ Chữ Siêu To: Tên to rõ nhưng không tràn khung thẻ
    const scaleFactor = Math.min(1, zoomScale);
    let baseSecondPx = 22;
    if (secondLineLength !== undefined) {
      if (secondLineLength >= 10) {
        baseSecondPx = 15;
      } else if (secondLineLength >= 8) {
        baseSecondPx = 16.5;
      } else {
        baseSecondPx = 18.5;
      }
    } else {
      baseSecondPx = isVeryLongName ? 19 : isLongName ? 22 : 26;
    }

    let baseFirstPx = 13;
    if (firstLineLength !== undefined) {
      if (firstLineLength >= 14) {
        baseFirstPx = 11;
      } else if (firstLineLength >= 10) {
        baseFirstPx = 12;
      } else {
        baseFirstPx = 13;
      }
    } else {
      baseFirstPx = isVeryLongName ? 12 : isLongName ? 13 : 14;
    }

    const baseSinglePx = isVeryLongName ? 20 : isLongName ? 23 : 25;

    return {
      firstLinePx: Math.round(baseFirstPx / scaleFactor),
      secondLinePx: Math.round(baseSecondPx / scaleFactor),
      singleLinePx: Math.round(baseSinglePx / scaleFactor),
      isDeepZoom: false,
    };
  }

  // Chế độ Chuẩn (xem bình thường cự ly gần): Tự động co giãn theo độ dài ký tự
  let secondLinePx = 15;
  if (secondLineLength !== undefined) {
    if (secondLineLength >= 10) {
      secondLinePx = 12;
    } else if (secondLineLength >= 8) {
      secondLinePx = 13;
    } else {
      secondLinePx = 14;
    }
  } else if (isVeryLongName) {
    secondLinePx = 13;
  } else if (isLongName) {
    secondLinePx = 14;
  }

  let firstLinePx = 11.5;
  if (firstLineLength !== undefined) {
    if (firstLineLength >= 14) {
      firstLinePx = 9.5;
    } else if (firstLineLength >= 10) {
      firstLinePx = 10.5;
    } else {
      firstLinePx = 11.5;
    }
  } else if (isVeryLongName) {
    firstLinePx = 10;
  } else if (isLongName) {
    firstLinePx = 11;
  }

  const singleLinePx = isVeryLongName ? 13 : isLongName ? 14 : 15;
  return { firstLinePx, secondLinePx, singleLinePx, isDeepZoom: false };
}
