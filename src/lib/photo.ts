const MAX_SIDE = 1600;

/**
 * Redraws a photo at a sensible size as a JPEG data URL. Phone photos can
 * carry GPS coordinates; redrawing keeps only the pixels, so a catch photo
 * never gives away where it was taken. It also keeps large photos under the
 * server's upload limit.
 */
export async function preparePhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is unavailable');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    if (!dataUrl.startsWith('data:image/jpeg')) throw new Error('Could not convert the photo');
    return dataUrl;
  } finally {
    URL.revokeObjectURL(url);
  }
}
