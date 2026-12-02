/**
 * Compresses an uploaded image File into a compact Data URL suitable for
 * local preview and localStorage persistence.
 */
export function compressImageToDataUrl(
  file: File,
  maxWidth = 1280,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error(`Unsupported file type: ${file.name}`));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image file."));

    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== "string") {
        reject(new Error("Unexpected file reader result."));
        return;
      }

      // Preserve animated GIFs or SVGs as-is
      if (file.type === "image/gif" || file.type === "image/svg+xml") {
        resolve(result);
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetWidth = Math.round(img.width * scale);
        const targetHeight = Math.round(img.height * scale);

        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(result);
          return;
        }

        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        const mime =
          file.type === "image/png" ? "image/webp" : "image/jpeg";
        const compressed = canvas.toDataURL(mime, quality);
        resolve(compressed.length < result.length ? compressed : result);
      };

      img.src = result;
    };

    reader.readAsDataURL(file);
  });
}
