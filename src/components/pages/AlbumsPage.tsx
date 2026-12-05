import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { albumService } from '../../services/albumService';
import type { AlbumSummary, MediaItem } from '../../types/models';
import { LoadingSpinner } from '../shared/LoadingSpinner';
import './TimelinePage.css';
import './AlbumsPage.css';

function PreviewTile({ media }: { media: MediaItem }) {
  if (media.type === 'video') {
    return media.thumbnailUrl ? (
      <img src={media.thumbnailUrl} alt="" loading="lazy" />
    ) : (
      // #t= makes browsers render a frame instead of a black box
      <video src={`${media.url}#t=0.5`} muted playsInline preload="metadata" />
    );
  }
  return <img src={media.url} alt="" loading="lazy" />;
}

function AlbumCard({ album, onOpen }: { album: AlbumSummary; onOpen: () => void }) {
  return (
    <button className="album-card" onClick={onOpen} aria-label={`Open ${album.title}`}>
      <div className={`album-stack album-stack-${album.previews.length}`}>
        {album.previews.length === 0 ? (
          <div className="album-stack-empty">
            <span>📁</span>
            {!album.locked && <small>No photos yet, be the first!</small>}
          </div>
        ) : (
          // Rendered back to front so the newest photo ends up on top
          [...album.previews].reverse().map((media, i) => (
            <div key={media.id ?? i} className="album-stack-photo">
              <PreviewTile media={media} />
            </div>
          ))
        )}
        {album.locked && <span className="album-badge">🔒 Archived</span>}
      </div>
      <div className="album-info">
        <span className="album-title">{album.title}</span>
        <span className="album-meta">
          {album.postCount} {album.postCount === 1 ? 'post' : 'posts'}
          {album.locked ? ' · view only' : ' · open for uploads'}
        </span>
      </div>
    </button>
  );
}

export function AlbumsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [albums, setAlbums] = useState<AlbumSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    albumService
      .getAlbumSummaries()
      .then(setAlbums)
      .catch((err) => {
        console.error('Failed to load albums:', err);
        setError("Couldn't load albums. Check your connection and refresh.");
      });
  }, []);

  return (
    <div className="albums-page">
      <header className="timeline-header">
        <h1 className="timeline-logo">DevFest Memories</h1>
        <button
          className="timeline-profile-button"
          onClick={() => user && navigate(`/profile/${user.id}`)}
          aria-label="View profile"
        >
          <img src={user?.profilePicture} alt={user?.displayName} className="timeline-profile-pic" />
          <span className="timeline-profile-name">{user?.displayName}</span>
        </button>
      </header>

      <main className="albums-main">
        <h2 className="albums-heading">Albums</h2>
        {error ? (
          <div className="albums-message">{error}</div>
        ) : albums === null ? (
          <div className="albums-message">
            <LoadingSpinner size="large" />
          </div>
        ) : albums.length === 0 ? (
          <div className="albums-message">No albums yet.</div>
        ) : (
          <div className="albums-grid">
            {albums.map((album) => (
              <AlbumCard key={album.id} album={album} onOpen={() => navigate(`/albums/${album.id}`)} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
