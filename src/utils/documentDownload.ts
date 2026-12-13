import { toSafeExternalUrl } from './mediaUrl';

export const ALLOWED_DATA_DOC_REGEX =
  /^data:application\/(pdf|msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document|octet-stream);base64,/i;

export function isRealDocumentUrl(url?: string): boolean {
  if (!url) return false;
  return Boolean(toSafeExternalUrl(url) || ALLOWED_DATA_DOC_REGEX.test(url.trim()));
}

/**
 * Mengunduh dokumen dari data URL (menggunakan Blob agar aman untuk file > 2 MB di Chromium)
 * atau membuka tautan HTTPS eksternal secara aman.
 */
export function openOrDownloadDocument(
  rawUrl: string | undefined,
  fileNameBase: string,
  fileType = 'PDF'
): boolean {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();

  const safeExternal = toSafeExternalUrl(trimmed);
  if (safeExternal) {
    window.open(safeExternal, '_blank', 'noopener,noreferrer');
    return true;
  }

  if (!ALLOWED_DATA_DOC_REGEX.test(trimmed)) {
    return false;
  }

  const ext = fileType.toLowerCase() === 'docx' ? 'docx' : fileType.toLowerCase() === 'doc' ? 'doc' : 'pdf';
  const safeBase = fileNameBase.replace(/[^\w\s-]/g, '').trim() || 'dokumen-sop';
  const fileName = `${safeBase}.${ext}`;

  try {
    const commaIdx = trimmed.indexOf(',');
    const meta = trimmed.slice(5, commaIdx);
    const mime = meta.split(';')[0] || 'application/pdf';
    const b64 = trimmed.slice(commaIdx + 1);
    const binaryStr = atob(b64);
    const len = binaryStr.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i += 1) {
      bytes[i] = binaryStr.charCodeAt(i);
    }

    const blob = new Blob([bytes], { type: mime });
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 15000);
    return true;
  } catch {
    return false;
  }
}
