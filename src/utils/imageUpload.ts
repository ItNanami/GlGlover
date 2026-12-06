export const MAX_UPLOAD_DATA_URL_CHARS = 340000;
const MAX_INPUT_FILE_BYTES = 25 * 1024 * 1024; // 25 MB

export interface CompressImageOptions {
  maxWidth?: number;
  maxHeight?: number;
  maxChars?: number;
}

export interface CompressedImageResult {
  dataUrl: string;
  width: number;
  height: number;
  kb: number;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Không thể đọc dữ liệu ảnh từ máy.'));
      }
    };
    reader.onerror = () => reject(new Error('Lỗi khi đọc tệp ảnh từ thiết bị.'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Không thể giải mã tệp ảnh này. Hãy thử ảnh JPG, PNG hoặc WebP.'));
    img.src = src;
  });
}

export function estimateDataUrlKb(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const base64Len = commaIdx >= 0 ? dataUrl.length - commaIdx - 1 : dataUrl.length;
  return Math.max(1, Math.round((base64Len * 0.75) / 1024));
}

export async function compressImageFileToDataUrl(
  file: File,
  options: CompressImageOptions = {}
): Promise<CompressedImageResult> {
  const maxWidth = options.maxWidth ?? 960;
  const maxHeight = options.maxHeight ?? 1200;
  const maxChars = options.maxChars ?? MAX_UPLOAD_DATA_URL_CHARS;

  const lowerName = (file.name || '').toLowerCase();
  const isSvg = file.type === 'image/svg+xml' || lowerName.endsWith('.svg');
  if (isSvg) {
    throw new Error('Định dạng SVG không được hỗ trợ tải lên. Hãy chọn ảnh JPG, PNG, WebP hoặc GIF.');
  }

  const hasRasterExtension = /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(lowerName);
  const isImageMime = Boolean(file.type && file.type.startsWith('image/'));
  if (!isImageMime && !hasRasterExtension) {
    throw new Error('Vui lòng chọn đúng tệp hình ảnh (JPG, PNG, WebP hoặc GIF).');
  }

  if (file.size > MAX_INPUT_FILE_BYTES) {
    throw new Error('Tệp ảnh quá lớn (tối đa 25 MB). Vui lòng chọn ảnh nhẹ hơn.');
  }

  // Keep small animated GIFs intact if they already fit within the Firestore payload cap
  if (file.type === 'image/gif' || lowerName.endsWith('.gif')) {
    const rawGifUrl = await readFileAsDataUrl(file);
    if (rawGifUrl.startsWith('data:image/gif;base64,') && rawGifUrl.length <= maxChars) {
      const img = await loadImageElement(rawGifUrl);
      return {
        dataUrl: rawGifUrl,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        kb: estimateDataUrlKb(rawGifUrl),
      };
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const origW = img.naturalWidth || img.width || 1;
    const origH = img.naturalHeight || img.height || 1;

    const baseRatio = Math.min(1, maxWidth / origW, maxHeight / origH);
    const scaleSteps = [1, 0.82, 0.66, 0.5, 0.36];
    const qualitySteps = [0.86, 0.76, 0.66, 0.54, 0.42];

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Trình duyệt không hỗ trợ xử lý nén ảnh Canvas.');
    }

    for (const scaleFactor of scaleSteps) {
      const targetW = Math.max(1, Math.round(origW * baseRatio * scaleFactor));
      const targetH = Math.max(1, Math.round(origH * baseRatio * scaleFactor));
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.clearRect(0, 0, targetW, targetH);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, targetW, targetH);

      for (const quality of qualitySteps) {
        // Prefer WebP (smaller + preserves transparency), fall back to JPEG
        let encoded = canvas.toDataURL('image/webp', quality);
        if (!encoded.startsWith('data:image/webp;base64,')) {
          ctx.fillStyle = '#070B19';
          ctx.fillRect(0, 0, targetW, targetH);
          ctx.drawImage(img, 0, 0, targetW, targetH);
          encoded = canvas.toDataURL('image/jpeg', quality);
        }

        if (encoded.length <= maxChars) {
          return {
            dataUrl: encoded,
            width: targetW,
            height: targetH,
            kb: estimateDataUrlKb(encoded),
          };
        }
      }
    }

    throw new Error(
      'Ảnh sau khi nén vẫn vượt giới hạn lưu trữ đám mây (~250 KB). Hãy chọn ảnh có độ phân giải nhỏ hơn.'
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
