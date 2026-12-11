const fs = require('fs');
const path = require('path');
const { chromium } = require('@playwright/test');

async function convertImageToWebp() {
  const inputJpg = path.resolve(__dirname, '../public/logo-truong-thcs-Tan-Hai.jpg');
  const outputWebp = path.resolve(__dirname, '../public/logo-truong-thcs-Tan-Hai.webp');
  const rootWebp = path.resolve(__dirname, '../logo-truong-thcs-Tan-Hai.webp');

  const jpgBuffer = fs.readFileSync(inputJpg);
  const base64Jpg = `data:image/jpeg;base64,${jpgBuffer.toString('base64')}`;

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  const webpBase64 = await page.evaluate(async (dataUrl) => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const MAX_SIZE = 512;
        let width = img.naturalWidth;
        let height = img.naturalHeight;
        if (width > MAX_SIZE || height > MAX_SIZE) {
          if (width > height) {
            height = Math.round((height * MAX_SIZE) / width);
            width = MAX_SIZE;
          } else {
            width = Math.round((width * MAX_SIZE) / height);
            height = MAX_SIZE;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);
        const webp = canvas.toDataURL('image/webp', 0.85);
        resolve(webp);
      };
      img.onerror = reject;
      img.src = dataUrl;
    });
  }, base64Jpg);

  await browser.close();

  const base64Data = webpBase64.replace(/^data:image\/webp;base64,/, '');
  const webpBuffer = Buffer.from(base64Data, 'base64');

  fs.writeFileSync(outputWebp, webpBuffer);
  fs.writeFileSync(rootWebp, webpBuffer);

  const originalSize = fs.statSync(inputJpg).size;
  const newSize = fs.statSync(outputWebp).size;
  const reduction = (((originalSize - newSize) / originalSize) * 100).toFixed(1);

  console.log(`Tối ưu độ phân giải 512px WebP thành công!`);
  console.log(`Kích thước cũ (JPG): ${(originalSize / 1024).toFixed(1)} KB`);
  console.log(`Kích thước mới (WebP): ${(newSize / 1024).toFixed(1)} KB`);
  console.log(`Tiết kiệm dung lượng: ${reduction}%`);
}

convertImageToWebp().catch((err) => {
  console.error('Lỗi chuyển đổi:', err);
  process.exit(1);
});
