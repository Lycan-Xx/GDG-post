import type { MediaService } from '../types/services';
import {
  MAX_IMAGE_INPUT_BYTES,
  MAX_VIDEO_INPUT_BYTES,
  MAX_UPLOAD_FILE_BYTES,
  MAX_UPLOAD_FILE_MB,
  IMAGE_MAX_EDGE,
  IMAGE_JPEG_QUALITY,
  VIDEO_MAX_EDGE,
  VIDEO_BITRATE,
  AUDIO_BITRATE,
} from '../config/limits';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];

const toMB = (bytes: number) => Math.round(bytes / (1024 * 1024));

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Failed to compress image'))),
      type,
      quality
    );
  });
}

class BrowserMediaService implements MediaService {
  validateFile(file: File): { valid: boolean; error?: string } {
    const isImage = ALLOWED_IMAGE_TYPES.includes(file.type);
    const isVideo = ALLOWED_VIDEO_TYPES.includes(file.type);

    if (!isImage && !isVideo) {
      return { valid: false, error: 'Invalid file type (JPEG, PNG, GIF, WebP, MP4, WebM or MOV only)' };
    }
    if (isImage && file.size > MAX_IMAGE_INPUT_BYTES) {
      return { valid: false, error: `Image too large (max ${toMB(MAX_IMAGE_INPUT_BYTES)}MB)` };
    }
    if (isVideo && file.size > MAX_VIDEO_INPUT_BYTES) {
      return { valid: false, error: `Video too large (max ${toMB(MAX_VIDEO_INPUT_BYTES)}MB before compression)` };
    }
    return { valid: true };
  }

  /**
   * Resizes so the longest side is at most `maxEdge` and re-encodes as JPEG.
   * GIFs are kept as-is (re-encoding would lose the animation), and if the
   * original is already smaller than the result, the original is kept.
   */
  async compressImage(file: File, maxEdge: number = IMAGE_MAX_EDGE, quality: number = IMAGE_JPEG_QUALITY): Promise<Blob> {
    if (file.type === 'image/gif') {
      if (file.size > MAX_UPLOAD_FILE_BYTES) {
        throw new Error(`GIF too large (max ${MAX_UPLOAD_FILE_MB}MB)`);
      }
      return file;
    }

    const img = await loadImage(file);
    const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.round(img.naturalWidth * scale);
    const height = Math.round(img.naturalHeight * scale);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Failed to get canvas context');

    // JPEG has no transparency: paint white first so transparent PNGs don't turn black
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const compressed = await canvasToBlob(canvas, 'image/jpeg', quality);
    const originalIsUsable = scale === 1 && (file.type === 'image/jpeg' || file.type === 'image/webp');
    return originalIsUsable && file.size <= compressed.size ? file : compressed;
  }

  /**
   * Re-encodes to 720p MP4 (H.264 when available) at ~2 Mbps using the browser's
   * hardware encoder (WebCodecs). Falls back to the original file when the
   * browser can't encode video, as long as it fits the per-file limit.
   */
  async compressVideo(file: File, onProgress?: (progress: number) => void): Promise<Blob> {
    let compressed: Blob | null = null;
    try {
      compressed = await this.transcodeVideo(file, onProgress);
    } catch (error) {
      console.warn('Video compression unavailable, using original file:', error);
    }

    const best = compressed && compressed.size < file.size ? compressed : file;
    if (best.size > MAX_UPLOAD_FILE_BYTES) {
      throw new Error(
        compressed
          ? `Video is still over ${MAX_UPLOAD_FILE_MB}MB after compression. Try a shorter clip.`
          : `This browser can't compress videos, and this one is over ${MAX_UPLOAD_FILE_MB}MB. Try a shorter clip or use Chrome.`
      );
    }
    return best;
  }

  private async transcodeVideo(file: File, onProgress?: (progress: number) => void): Promise<Blob> {
    // Loaded on demand so the encoder library isn't in the main bundle
    const {
      Input, Output, Conversion, BlobSource, BufferTarget, Mp4OutputFormat, ALL_FORMATS, Quality, canEncodeVideo,
    } = await import('mediabunny');

    const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
    try {
      const track = await input.getPrimaryVideoTrack();
      if (!track) throw new Error('No video track found');

      const longEdge = Math.max(track.displayWidth, track.displayHeight);
      const scale = Math.min(1, VIDEO_MAX_EDGE / longEdge);
      // Encoders want even dimensions
      const width = Math.round((track.displayWidth * scale) / 2) * 2;
      const height = Math.round((track.displayHeight * scale) / 2) * 2;
      const useAvc = await canEncodeVideo('avc', { width, height });

      const output = new Output({
        format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
        target: new BufferTarget(),
      });
      const conversion = await Conversion.init({
        input,
        output,
        tracks: 'primary',
        video: {
          width,
          height,
          fit: 'contain',
          ...(useAvc ? { codec: 'avc' as const } : {}),
          quality: new Quality({ bitrate: VIDEO_BITRATE }),
        },
        audio: { quality: new Quality({ bitrate: AUDIO_BITRATE }) },
        showWarnings: false,
      });
      if (!conversion.isValid) {
        throw new Error(`Can't convert video: ${conversion.discardedTracks.map((t) => t.reason).join(', ')}`);
      }

      conversion.onProgress = (progress) => onProgress?.(progress);
      await conversion.execute();

      const buffer = output.target.buffer;
      if (!buffer) throw new Error('Video conversion produced no output');
      return new Blob([buffer], { type: 'video/mp4' });
    } finally {
      input.dispose();
    }
  }

  async generateThumbnail(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.muted = true;
      video.playsInline = true;
      const url = URL.createObjectURL(file);

      video.onloadedmetadata = () => {
        // Seek to 1 second or 10% of video duration
        video.currentTime = Math.min(1, video.duration * 0.1);
      };

      video.onseeked = () => {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        URL.revokeObjectURL(url);
        if (!ctx) {
          reject(new Error('Failed to get canvas context'));
          return;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };

      video.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Failed to load video'));
      };

      video.src = url;
    });
  }

  async getVideoDuration(file: File): Promise<number> {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      video.preload = 'metadata';

      video.onloadedmetadata = () => {
        URL.revokeObjectURL(video.src);
        resolve(Math.round(video.duration));
      };

      video.onerror = () => {
        URL.revokeObjectURL(video.src);
        reject(new Error('Failed to load video'));
      };

      video.src = URL.createObjectURL(file);
    });
  }
}

export const mediaService = new BrowserMediaService();
