import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { usePosts } from '../../contexts/PostContext';
import { mediaService } from '../../services/mediaService';
import { StorageLimitError } from '../../services/postService';
import { albumService } from '../../services/albumService';
import { MAX_FILES_PER_POST, MAX_VIDEO_DURATION_SECONDS } from '../../config/limits';
import type { Album, MediaItem } from '../../types/models';
import { Button } from '../shared/Button';
import { LoadingSpinner } from '../shared/LoadingSpinner';
import './UploadFlow.css';

interface SelectedFile {
  file: File;
  preview: string;
  isVideo: boolean;
  duration?: number;
}

// Sheet positions on phones: closed (off screen), half (stops mid-screen), full
type Snap = 'closed' | 'half' | 'full';
const SHEET_ANIMATION_MS = 300;
const DESCRIPTION_MAX = 160;

function useIsPhone() {
  const query = '(max-width: 768px)';
  const [isPhone, setIsPhone] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setIsPhone(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return isPhone;
}

/**
 * Upload panel. Rendered over the album feed (nested route /albums/:albumId/upload):
 * a draggable bottom sheet on phones that opens halfway, a centered dialog on larger screens.
 */
export function UploadFlow() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { createPost } = usePosts();
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const { albumId = '' } = useParams<{ albumId: string }>();
  // undefined = loading, null = no such album
  const [album, setAlbum] = useState<Album | null | undefined>(undefined);
  const albumPath = `/albums/${albumId}`;
  const isPhone = useIsPhone();
  const [albumLoadFailed, setAlbumLoadFailed] = useState(false);

  useEffect(() => {
    albumService
      .getAlbum(albumId)
      .then(setAlbum)
      .catch((err) => {
        console.error('Failed to load album:', err);
        setAlbumLoadFailed(true);
        setAlbum(null);
      });
  }, [albumId]);

  const [selectedFiles, setSelectedFiles] = useState<SelectedFile[]>([]);
  const [description, setDescription] = useState('');
  const [isCompressing, setIsCompressing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [compressionProgress, setCompressionProgress] = useState({ current: 0, total: 0, percent: 0 });
  const [error, setError] = useState<string | null>(null);
  const busy = isCompressing || isUploading;

  // ---- Sheet state -------------------------------------------------------
  const [snap, setSnap] = useState<Snap>('closed');
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ startY: number; startTime: number; moved: boolean } | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const previewsRef = useRef<SelectedFile[]>([]);
  previewsRef.current = selectedFiles;

  // Slide in after the first paint so the opening animation runs
  useEffect(() => {
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setSnap('half'));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, []);

  // The page behind shouldn't scroll while the sheet is open
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
      previewsRef.current.forEach((sf) => URL.revokeObjectURL(sf.preview));
    };
  }, []);

  const closeSheet = useCallback(() => {
    setSnap('closed');
    window.setTimeout(() => navigate(albumPath, { replace: true }), SHEET_ANIMATION_MS);
  }, [navigate, albumPath]);

  const requestClose = useCallback(() => {
    if (!busy) closeSheet();
  }, [busy, closeSheet]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [requestClose]);

  // Once there's something to edit, give it the whole screen
  useEffect(() => {
    if (selectedFiles.length > 0) setSnap((s) => (s === 'half' ? 'full' : s));
  }, [selectedFiles.length]);

  const handleDragStart = (e: React.PointerEvent) => {
    if (!isPhone) return;
    drag.current = { startY: e.clientY, startTime: performance.now(), moved: false };
    setDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleDragMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    let dy = e.clientY - drag.current.startY;
    if (Math.abs(dy) > 4) drag.current.moved = true;
    const sheetHeight = sheetRef.current?.offsetHeight ?? window.innerHeight;
    const halfOffset = sheetHeight - window.innerHeight * 0.5;
    if (snap === 'full' && dy < 0) dy = dy / 4; // rubber-band past the top
    if (snap === 'half' && dy < -halfOffset) dy = -halfOffset + (dy + halfOffset) / 4;
    setDragY(dy);
  };

  const handleDragEnd = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const { startY, startTime, moved } = drag.current;
    const dy = e.clientY - startY;
    const velocity = dy / Math.max(1, performance.now() - startTime); // px per ms
    drag.current = null;
    setDragging(false);
    setDragY(0);

    if (!moved) {
      // Tapping the handle toggles between half and full
      setSnap((s) => (s === 'half' ? 'full' : 'half'));
      return;
    }
    const flickDown = velocity > 0.5;
    const flickUp = velocity < -0.5;
    if (snap === 'half') {
      if (dy < -60 || flickUp) setSnap('full');
      else if (dy > 80 || flickDown) requestClose();
    } else if (snap === 'full') {
      const sheetHeight = sheetRef.current?.offsetHeight ?? window.innerHeight;
      if (dy > sheetHeight * 0.6) requestClose();
      else if (dy > 100 || flickDown) setSnap('half');
    }
  };

  // ---- Files -------------------------------------------------------------
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const files = Array.from(input.files || []);
    input.value = ''; // allow picking the same file again

    if (selectedFiles.length + files.length > MAX_FILES_PER_POST) {
      setError(`Maximum ${MAX_FILES_PER_POST} files per post`);
      return;
    }

    setError(null);

    for (const file of files) {
      const validation = mediaService.validateFile(file);
      if (!validation.valid) {
        setError(validation.error || 'Invalid file');
        continue;
      }

      const isVideo = file.type.startsWith('video/');
      let preview = '';
      let duration: number | undefined;

      if (isVideo) {
        try {
          duration = await mediaService.getVideoDuration(file);
          if (duration > MAX_VIDEO_DURATION_SECONDS) {
            setError(`Videos can be up to ${MAX_VIDEO_DURATION_SECONDS} seconds (this one is ${duration}s)`);
            continue;
          }
          preview = await mediaService.generateThumbnail(file);
        } catch (err) {
          console.error('Failed to process video:', err);
          setError('Failed to process video');
          continue;
        }
      } else {
        preview = URL.createObjectURL(file);
      }

      setSelectedFiles(prev => [...prev, { file, preview, isVideo, duration }]);
    }
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles(prev => {
      const newFiles = [...prev];
      URL.revokeObjectURL(newFiles[index].preview);
      newFiles.splice(index, 1);
      return newFiles;
    });
  };

  const openGallery = () => galleryInputRef.current?.click();
  const openCamera = () => cameraInputRef.current?.click();

  const handlePublish = async () => {
    if (!user || selectedFiles.length === 0) return;

    setIsCompressing(true);
    setCompressionProgress({ current: 0, total: selectedFiles.length, percent: 0 });
    // Compression errors carry a useful message (e.g. "video too long"); network errors don't
    let stage: 'compress' | 'upload' = 'compress';

    try {
      const compressedMedia: MediaItem[] = [];

      for (let i = 0; i < selectedFiles.length; i++) {
        const sf = selectedFiles[i];
        setCompressionProgress({ current: i + 1, total: selectedFiles.length, percent: 0 });

        let blob: Blob;
        if (sf.isVideo) {
          blob = await mediaService.compressVideo(sf.file, (progress) =>
            setCompressionProgress({ current: i + 1, total: selectedFiles.length, percent: Math.round(progress * 100) })
          );
        } else {
          blob = await mediaService.compressImage(sf.file);
        }

        // postService uploads blob: URLs to Firebase Storage
        const mediaItem: MediaItem = {
          id: `media-${Date.now()}-${i}`,
          type: sf.isVideo ? 'video' : 'image',
          url: URL.createObjectURL(blob),
          fileSize: blob.size,
        };
        if (sf.isVideo && sf.duration !== undefined) {
          mediaItem.duration = sf.duration;
        }
        compressedMedia.push(mediaItem);
      }

      setIsCompressing(false);
      setIsUploading(true);
      stage = 'upload';

      await createPost({
        userId: user.id,
        userName: user.displayName,
        userProfilePicture: user.profilePicture,
        description,
        media: compressedMedia,
        likes: 0,
        likedBy: [],
        albumId,
      });

      // The new post is already at the top of the feed behind the sheet
      setIsUploading(false);
      closeSheet();
    } catch (err) {
      console.error('Upload failed:', err);
      setError(
        err instanceof StorageLimitError || (stage === 'compress' && err instanceof Error)
          ? err.message
          : 'Upload failed. Check your connection and try again.'
      );
      setIsCompressing(false);
      setIsUploading(false);
    }
  };

  const canPublish = selectedFiles.length > 0 && !busy && album?.locked === false;
  const acceptsUploads = album?.locked === false;

  // ---- Render ------------------------------------------------------------
  const sheetClass = [
    'upload-sheet',
    `upload-sheet--${snap}`,
    dragging ? 'upload-sheet--dragging' : '',
  ].join(' ');
  const sheetStyle = isPhone && dragY !== 0 ? { '--drag-y': `${dragY}px` } as React.CSSProperties : undefined;

  return (
    <div className={`upload-overlay upload-overlay--${snap}`}>
      <div className="upload-backdrop" onClick={requestClose} aria-hidden="true" />

      <div
        ref={sheetRef}
        className={sheetClass}
        style={sheetStyle}
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-sheet-title"
      >
        {/* Drag area: handle + title */}
        <div
          className="upload-sheet-header"
          onPointerDown={handleDragStart}
          onPointerMove={handleDragMove}
          onPointerUp={handleDragEnd}
          onPointerCancel={handleDragEnd}
        >
          <div className="upload-sheet-handle" aria-hidden="true" />
          <div className="upload-sheet-titlebar">
            <h2 id="upload-sheet-title" className="upload-title">
              {album ? `Post to ${album.title}` : 'New post'}
            </h2>
            <button
              className="upload-sheet-close"
              onClick={requestClose}
              onPointerDown={(e) => e.stopPropagation()}
              disabled={busy}
              aria-label="Close"
            >
              ×
            </button>
          </div>
        </div>

        {/* Hidden pickers: gallery (multiple) and camera (direct capture on phones) */}
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*,video/*"
          multiple
          onChange={handleFileSelect}
          hidden
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*,video/*"
          capture="environment"
          onChange={handleFileSelect}
          hidden
        />

        <div className="upload-sheet-body">
          {album === undefined ? (
            <div className="upload-empty"><LoadingSpinner size="large" /></div>
          ) : !acceptsUploads ? (
            <div className="upload-empty">
              <p className="upload-empty-text">
                {albumLoadFailed
                  ? "Couldn't load this album. Check your connection and try again."
                  : album === null
                    ? "This album doesn't exist."
                    : `${album.title} is archived and no longer accepts uploads.`}
              </p>
              <Button onClick={requestClose}>Close</Button>
            </div>
          ) : selectedFiles.length === 0 ? (
            <>
              <div className="upload-pick">
                <button className="upload-pick-option" onClick={openGallery}>
                  <span className="upload-pick-icon" aria-hidden="true">🖼️</span>
                  <span className="upload-pick-label">Gallery</span>
                  <span className="upload-pick-hint">Photos &amp; videos</span>
                </button>
                <button className="upload-pick-option upload-pick-camera" onClick={openCamera}>
                  <span className="upload-pick-icon" aria-hidden="true">📷</span>
                  <span className="upload-pick-label">Camera</span>
                  <span className="upload-pick-hint">Take one now</span>
                </button>
              </div>
              <p className="upload-limits">
                Up to {MAX_FILES_PER_POST} files · videos up to {MAX_VIDEO_DURATION_SECONDS}s · compressed automatically
              </p>
              {error && (
                <div className="upload-error">
                  {error}
                  <Button variant="secondary" onClick={() => setError(null)}>Dismiss</Button>
                </div>
              )}
            </>
          ) : (
            <>
              {/* Media Preview */}
              <div className="upload-media-preview">
                {selectedFiles.map((sf, index) => (
                  <div key={sf.preview} className="upload-media-item">
                    <img
                      src={sf.preview}
                      alt={`Selected ${index + 1}`}
                      className="upload-media-thumbnail"
                    />
                    {sf.isVideo && (
                      <span className="upload-media-play-icon">▶</span>
                    )}
                    <button
                      className="upload-media-remove"
                      onClick={() => handleRemoveFile(index)}
                      disabled={busy}
                      aria-label="Remove file"
                    >
                      ×
                    </button>
                    <span className="upload-media-size">
                      {(sf.file.size / 1024 / 1024).toFixed(1)} MB
                    </span>
                  </div>
                ))}

                {selectedFiles.length < MAX_FILES_PER_POST && !busy && (
                  <button className="upload-add-more" onClick={openGallery}>
                    <span className="upload-add-icon">+</span>
                    <span>Add more</span>
                  </button>
                )}
              </div>

              {/* Description */}
              <div className="upload-description">
                <label htmlFor="description" className="upload-label">
                  Description
                </label>
                <textarea
                  id="description"
                  className="upload-textarea"
                  placeholder="Share your experience... #DevFest"
                  value={description}
                  onChange={(e) => setDescription(e.target.value.slice(0, DESCRIPTION_MAX))}
                  onFocus={() => setSnap('full')}
                  maxLength={DESCRIPTION_MAX}
                  disabled={busy}
                />
                <span className="upload-char-count">
                  {description.length}/{DESCRIPTION_MAX}
                </span>
              </div>

              {isCompressing && (
                <div className="upload-progress">
                  <LoadingSpinner size="small" />
                  <span>
                    Compressing {compressionProgress.current}/{compressionProgress.total}
                    {compressionProgress.percent > 0 && ` (${compressionProgress.percent}%)`}...
                  </span>
                </div>
              )}

              {isUploading && (
                <div className="upload-progress">
                  <LoadingSpinner size="small" />
                  <span>Uploading your post...</span>
                </div>
              )}

              {error && (
                <div className="upload-error">
                  {error}
                  <Button variant="secondary" onClick={() => setError(null)}>
                    Dismiss
                  </Button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Publish stays pinned to the bottom of the sheet, above the keyboard/home bar */}
        {acceptsUploads && selectedFiles.length > 0 && (
          <div className="upload-sheet-footer">
            <Button
              onClick={handlePublish}
              disabled={!canPublish}
              className="upload-publish-button"
            >
              {isCompressing ? 'Compressing…' : isUploading ? 'Uploading…' : 'Publish'}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
