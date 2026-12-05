export interface User {
  id: string;
  displayName: string;
  email: string;
  profilePicture: string;
  joinDate: Date;
  totalPosts: number;
  totalLikes: number;
  storageUsed: number;
  storageLimit: number;
  bio: string; // up to BIO_MAX_LENGTH characters
}

export interface MediaItem {
  id: string;
  type: 'image' | 'video';
  url: string;
  thumbnailUrl?: string;
  duration?: number; // For videos, in seconds
  fileSize: number;
}

export interface Post {
  id: string;
  userId: string;
  userName: string;
  userProfilePicture: string;
  description: string;
  media: MediaItem[];
  likes: number;
  likedBy: string[]; // Array of user IDs who liked this post
  timestamp: Date;
  albumId: string;
}

export interface Album {
  id: string;
  title: string;
  year: number;
  locked: boolean; // archived: view and like only, no new uploads or deletes
}

export interface AlbumSummary extends Album {
  postCount: number;
  previews: MediaItem[]; // first media of the latest posts, for the folder thumbnail stack
}
