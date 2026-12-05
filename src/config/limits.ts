// Per-user storage quota (all years combined). Keep in sync with firestore.rules.
export const STORAGE_LIMIT_MB = 50;
export const STORAGE_LIMIT_BYTES = STORAGE_LIMIT_MB * 1024 * 1024;

const MB = 1024 * 1024;

export const MAX_FILES_PER_POST = 3;

// What we accept from the user's device, before compression
export const MAX_IMAGE_INPUT_BYTES = 25 * MB;
export const MAX_VIDEO_INPUT_BYTES = 300 * MB;
export const MAX_VIDEO_DURATION_SECONDS = 60;

// The most a single file may be after compression. Keep in sync with storage.rules.
export const MAX_UPLOAD_FILE_BYTES = 20 * MB;
export const MAX_UPLOAD_FILE_MB = MAX_UPLOAD_FILE_BYTES / MB;

// Compression targets
export const IMAGE_MAX_EDGE = 2048; // px, longest side
export const IMAGE_JPEG_QUALITY = 0.82;
export const VIDEO_MAX_EDGE = 1280; // px, longest side (720p)
export const VIDEO_BITRATE = 2_000_000; // ~15MB per minute including audio
export const AUDIO_BITRATE = 128_000;

// Profile bio. Keep in sync with firestore.rules.
export const BIO_MAX_LENGTH = 150;
