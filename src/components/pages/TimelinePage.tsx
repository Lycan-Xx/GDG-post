import { useEffect, useRef, useState } from 'react';
import { Outlet, useMatch, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { usePosts } from '../../contexts/PostContext';
import { PostCardSkeleton } from '../shared/SkeletonLoader';
import { PostCard } from '../PostCard/PostCard';
import { albumService } from '../../services/albumService';
import type { Album } from '../../types/models';
import './TimelinePage.css';
import './AlbumsPage.css';

export function TimelinePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { posts, loading, refreshPosts, loadMorePosts, likePost } = usePosts();
  const observerTarget = useRef<HTMLDivElement>(null);
  const { albumId = '' } = useParams<{ albumId: string }>();
  // undefined = loading, null = no such album
  const [album, setAlbum] = useState<Album | null | undefined>(undefined);
  const [albumLoadFailed, setAlbumLoadFailed] = useState(false);
  const uploadOpen = useMatch('/albums/:albumId/upload') !== null;

  useEffect(() => {
    setAlbum(undefined);
    setAlbumLoadFailed(false);
    albumService
      .getAlbum(albumId)
      .then(setAlbum)
      .catch((error) => {
        console.error('Failed to load album:', error);
        setAlbumLoadFailed(true);
        setAlbum(null);
      });
  }, [albumId]);

  // Load initial posts
  useEffect(() => {
    refreshPosts();
  }, [refreshPosts]);

  // Infinite scroll observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loading) {
          loadMorePosts();
        }
      },
      { threshold: 0.1 }
    );

    const currentTarget = observerTarget.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
    };
  }, [loading, loadMorePosts]);

  // Pull to refresh (future enhancement)
  // const handleRefresh = useCallback(async () => {
  //   setIsRefreshing(true);
  //   await refreshPosts();
  //   setIsRefreshing(false);
  // }, [refreshPosts]);

  const handleOwnProfileClick = () => {
    if (user) {
      navigate(`/profile/${user.id}`);
    }
  };

  const handleUploadClick = () => {
    navigate(`/albums/${albumId}/upload`);
  };

  const canUpload = album != null && !album.locked;

  const handleLike = (postId: string) => {
    likePost(postId);
  };

  const handleProfileClick = (userId: string) => {
    navigate(`/profile/${userId}`);
  };

  return (
    <div className="timeline-page">
      {/* Header */}
      <header className="timeline-header">
        <div className="album-header-left">
          <button className="album-back-button" onClick={() => navigate('/albums')}>
            ← Albums
          </button>
          <h1 className="timeline-logo">{album?.title ?? ''}</h1>
        </div>
        <button 
          className="timeline-profile-button"
          onClick={handleOwnProfileClick}
          aria-label="View profile"
        >
          <img 
            src={user?.profilePicture} 
            alt={user?.displayName}
            className="timeline-profile-pic"
          />
          <span className="timeline-profile-name">{user?.displayName}</span>
        </button>
      </header>

      {album?.locked && (
        <div className="album-archived-banner">
          🔒 Archived album: no new uploads. You can still like posts, and remove your own from your profile.
        </div>
      )}

      {/* Posts Feed */}
      <main className="timeline-feed">
        {loading && posts.length === 0 ? (
          // Initial loading state
          <>
            <PostCardSkeleton />
            <PostCardSkeleton />
            <PostCardSkeleton />
          </>
        ) : album === null ? (
          <div className="timeline-empty">
            <p>{albumLoadFailed ? "Couldn't load this album. Check your connection and refresh." : "This album doesn't exist."}</p>
          </div>
        ) : posts.length === 0 ? (
          // Empty state
          <div className="timeline-empty">
            <p>{canUpload ? 'No posts yet. Be the first to share!' : 'No posts in this album.'}</p>
          </div>
        ) : (
          // Posts list
          <>
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                onLike={handleLike}
                onProfileClick={handleProfileClick}
              />
            ))}
            
            {/* Loading more indicator */}
            {loading && <PostCardSkeleton />}
            
            {/* Intersection observer target */}
            <div ref={observerTarget} style={{ height: '20px' }} />
          </>
        )}
      </main>

      {/* Upload panel (nested route /albums/:albumId/upload) */}
      <Outlet />

      {/* Floating Upload Button (open albums only) */}
      {canUpload && !uploadOpen && (
        <button
          className="timeline-upload-button"
          onClick={handleUploadClick}
          aria-label="Upload post"
        >
          <span className="upload-icon">+</span>
          <span className="upload-text">upload</span>
        </button>
      )}
    </div>
  );
}
