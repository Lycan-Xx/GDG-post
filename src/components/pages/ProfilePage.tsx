import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { useAuth } from '../../contexts/AuthContext';
import { usePosts } from '../../contexts/PostContext';
import { postService } from '../../services/postService';
import { albumService } from '../../services/albumService';
import { userService } from '../../services/userService';
import { BIO_MAX_LENGTH } from '../../config/limits';
import type { MediaItem, Post, User } from '../../types/models';
import { Button } from '../shared/Button';
import { LoadingSpinner } from '../shared/LoadingSpinner';
import { Card } from '../shared/Card';
import { StorageIndicator } from '../shared/StorageIndicator';
import './ProfilePage.css';

function PostThumbnail({ media, alt }: { media: MediaItem; alt: string }) {
  if (media.type === 'video') {
    // #t= makes mobile browsers draw a frame instead of a black box
    return (
      <video
        src={`${media.url}#t=0.5`}
        className="profile-post-image"
        muted
        playsInline
        preload="metadata"
      />
    );
  }
  return <img src={media.url} alt={alt} className="profile-post-image" loading="lazy" decoding="async" />;
}

function BioEditor({ initial, onSave, onCancel }: {
  initial: string;
  onSave: (bio: string) => Promise<void>;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSave(draft);
    } catch (err) {
      console.error('Failed to save bio:', err);
      setError("Couldn't save your bio. Try again.");
      setSaving(false);
    }
  };

  return (
    <div className="profile-bio-editor">
      <textarea
        className="profile-bio-input"
        value={draft}
        onChange={(e) => setDraft(e.target.value.slice(0, BIO_MAX_LENGTH))}
        maxLength={BIO_MAX_LENGTH}
        rows={3}
        placeholder="Tell people a little about yourself"
        aria-label="Bio"
        autoFocus
      />
      <div className="profile-bio-editor-footer">
        <span className="profile-bio-count">{draft.length}/{BIO_MAX_LENGTH}</span>
        <div className="profile-bio-editor-actions">
          <Button variant="secondary" onClick={onCancel} disabled={saving}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
        </div>
      </div>
      {error && <p className="profile-bio-error">{error}</p>}
    </div>
  );
}

export function ProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const { user: currentUser, signOut } = useAuth();
  const { deletePost } = usePosts();

  const [userPosts, setUserPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [lockedAlbumIds, setLockedAlbumIds] = useState<Set<string>>(new Set());
  const [isEditingBio, setIsEditingBio] = useState(false);

  const isOwnProfile = currentUser?.id === userId;
  // Someone else's profile is loaded from Firestore; undefined = still loading, null = not found
  const [otherUser, setOtherUser] = useState<User | null | undefined>(undefined);
  const profileUser = isOwnProfile ? currentUser : otherUser;

  useEffect(() => {
    albumService
      .getAlbums()
      .then((albums) => setLockedAlbumIds(new Set(albums.filter((a) => a.locked).map((a) => a.id))))
      .catch((error) => console.error('Failed to load albums:', error));
  }, []);

  useEffect(() => {
    if (!userId || isOwnProfile) return;
    setOtherUser(undefined);
    userService
      .getUser(userId)
      .then(setOtherUser)
      .catch((error) => {
        console.error('Failed to load profile:', error);
        setOtherUser(null);
      });
  }, [userId, isOwnProfile]);

  useEffect(() => {
    const loadUserPosts = async () => {
      if (!userId) return;

      setLoading(true);
      try {
        const posts = await postService.getUserPosts(userId);
        setUserPosts(posts);
      } catch (error) {
        console.error('Failed to load user posts:', error);
      } finally {
        setLoading(false);
      }
    };

    loadUserPosts();
  }, [userId]);

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/');
    } catch (error) {
      console.error('Sign out failed:', error);
    }
  };

  const handleSaveBio = async (bio: string) => {
    if (!currentUser) return;
    await userService.updateBio(currentUser.id, bio);
    setIsEditingBio(false);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteConfirm) return;

    setDeleting(true);
    try {
      await deletePost(deleteConfirm);
      setUserPosts(prev => prev.filter(p => p.id !== deleteConfirm));
      setDeleteConfirm(null);
    } catch (error) {
      console.error('Failed to delete post:', error);
    } finally {
      setDeleting(false);
    }
  };

  if (profileUser === undefined) {
    return (
      <div className="profile-page">
        <div className="profile-loading"><LoadingSpinner size="large" /></div>
      </div>
    );
  }

  if (profileUser === null) {
    return (
      <div className="profile-page">
        <button className="profile-back-button" onClick={() => navigate('/albums')}>
          ← Back to Albums
        </button>
        <div className="profile-error">User not found</div>
      </div>
    );
  }

  const totalLikes = userPosts.reduce((sum, post) => sum + post.likes, 0);
  const postToDelete = userPosts.find((p) => p.id === deleteConfirm);

  return (
    <div className="profile-page">
      {/* Back Button */}
      <button className="profile-back-button" onClick={() => navigate('/albums')}>
        ← Back to Albums
      </button>

      {/* Profile Header */}
      <Card className="profile-header">
        <div className="profile-header-content">
          <img
            src={profileUser.profilePicture}
            alt={profileUser.displayName}
            className="profile-picture"
          />
          <div className="profile-info">
            <h1 className="profile-name">{profileUser.displayName}</h1>
            {isOwnProfile && (
              <p className="profile-email">{profileUser.email}</p>
            )}
            <p className="profile-join-date">
              Member since {format(profileUser.joinDate, 'MMMM yyyy')}
            </p>
            <p className="profile-stats">
              {userPosts.length} {userPosts.length === 1 ? 'post' : 'posts'} •{' '}
              {totalLikes} {totalLikes === 1 ? 'like' : 'likes'} received
            </p>
          </div>
        </div>

        {/* Bio */}
        {isOwnProfile && isEditingBio ? (
          <BioEditor
            initial={profileUser.bio}
            onSave={handleSaveBio}
            onCancel={() => setIsEditingBio(false)}
          />
        ) : profileUser.bio ? (
          <div className="profile-bio">
            <p className="profile-bio-text">{profileUser.bio}</p>
            {isOwnProfile && (
              <button className="profile-bio-edit" onClick={() => setIsEditingBio(true)}>
                Edit bio
              </button>
            )}
          </div>
        ) : isOwnProfile ? (
          <button className="profile-bio-add" onClick={() => setIsEditingBio(true)}>
            + Add a short bio
          </button>
        ) : null}

        {isOwnProfile && (
          <>
            <StorageIndicator
              storageUsed={profileUser.storageUsed}
              storageLimit={profileUser.storageLimit}
            />
            <Button variant="secondary" onClick={handleSignOut} className="profile-signout">
              sign out
            </Button>
          </>
        )}
      </Card>

      {/* Posts Section */}
      <div className="profile-posts-section">
        <h2 className="profile-section-title">
          {isOwnProfile ? 'My uploads' : 'Posts'}
        </h2>

        {loading ? (
          <div className="profile-loading">
            <LoadingSpinner size="large" />
          </div>
        ) : userPosts.length === 0 ? (
          <div className="profile-empty">
            <p>
              {isOwnProfile
                ? "You haven't posted yet. Share your first memory!"
                : "This user hasn't posted yet."}
            </p>
          </div>
        ) : (
          <div className="profile-posts-grid">
            {userPosts.map((post) => (
              <div key={post.id} className="profile-post-item">
                <div
                  className="profile-post-thumbnail"
                  onClick={() => navigate(`/post/${post.id}`)}
                  role="button"
                  tabIndex={0}
                >
                  <PostThumbnail media={post.media[0]} alt={post.description} />
                  {post.media[0].type === 'video' && (
                    <span className="profile-post-play-icon">▶</span>
                  )}
                  <div className="profile-post-overlay">
                    <span className="profile-post-likes">
                      👍 {post.likes}
                    </span>
                  </div>
                </div>

                {lockedAlbumIds.has(post.albumId) && (
                  <span className="profile-post-archived" title="In an archived album">🔒</span>
                )}

                {isOwnProfile && (
                  <button
                    className="profile-post-menu"
                    onClick={() => setDeleteConfirm(post.id)}
                    aria-label="Delete post"
                  >
                    ⋮
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      {deleteConfirm && (
        <div className="profile-dialog-overlay">
          <Card className="profile-dialog">
            <h3 className="profile-dialog-title">Delete this post?</h3>
            <p className="profile-dialog-message">
              {postToDelete && lockedAlbumIds.has(postToDelete.albumId)
                ? 'This post is in an archived album. Deleting it removes it from the archive for good and frees up your storage.'
                : 'This cannot be undone.'}
            </p>
            <div className="profile-dialog-actions">
              <Button variant="secondary" onClick={() => setDeleteConfirm(null)} disabled={deleting}>
                Cancel
              </Button>
              <Button variant="danger" onClick={handleDeleteConfirm} disabled={deleting}>
                {deleting ? 'Deleting…' : 'Delete'}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
