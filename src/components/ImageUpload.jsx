import { useCallback, useRef, useState } from "react";
import { processImageFile } from "../utils/image.js";

/**
 * @param {{
 *   preview: string | null;
 *   onPreview: (dataUrl: string) => void;
 *   onError: (message: string) => void;
 *   disabled?: boolean;
 * }} props
 */
export default function ImageUpload({
  preview,
  onPreview,
  onError,
  disabled = false,
}) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFile = useCallback(
    async (file) => {
      if (!file || disabled) return;
      const result = await processImageFile(file);
      if (!result.ok) {
        onError(result.message);
        return;
      }
      onPreview(result.dataUrl);
    },
    [disabled, onError, onPreview],
  );

  const onDrop = useCallback(
    (e) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile],
  );

  return (
    <section className="upload-section" aria-label="이미지 업로드">
      <div
        className={`upload-zone ${dragOver ? "upload-zone--active" : ""} ${preview ? "upload-zone--has-preview" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        {preview ? (
          <img
            src={preview}
            alt="업로드한 냉장고 사진 미리보기"
            className="upload-preview"
          />
        ) : (
          <div className="upload-placeholder">
            <span className="upload-icon" aria-hidden="true">
              📷
            </span>
            <p className="upload-title">냉장고 사진을 올려 주세요</p>
            <p className="upload-hint">
              드래그 앤 드롭 또는 아래 버튼으로 선택 (JPG, PNG, WebP · 최대 10MB)
            </p>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          className="upload-input"
          disabled={disabled}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
            e.target.value = "";
          }}
        />
      </div>

      <button
        type="button"
        className="btn btn-secondary"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
      >
        사진 선택
      </button>
    </section>
  );
}
