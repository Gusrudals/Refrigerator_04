import imageCompression from "browser-image-compression";

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_SIZE_MB = 10;

/**
 * @param {File} file
 * @returns {Promise<{ ok: true; dataUrl: string } | { ok: false; message: string }>}
 */
export async function processImageFile(file) {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return {
      ok: false,
      message: "JPG, PNG, WebP 형식만 업로드할 수 있습니다.",
    };
  }

  if (file.size > MAX_SIZE_MB * 1024 * 1024) {
    return {
      ok: false,
      message: `파일 크기는 최대 ${MAX_SIZE_MB}MB까지 가능합니다.`,
    };
  }

  try {
    const compressed = await imageCompression(file, {
      maxSizeMB: 2,
      maxWidthOrHeight: 1920,
      useWebWorker: true,
      fileType: file.type === "image/webp" ? "image/webp" : "image/jpeg",
    });

    const dataUrl = await fileToDataUrl(compressed);
    return { ok: true, dataUrl };
  } catch {
    return { ok: false, message: "이미지 처리 중 오류가 발생했습니다." };
  }
}

/**
 * @param {File} file
 * @returns {Promise<string>}
 */
function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(/** @type {string} */ (reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
