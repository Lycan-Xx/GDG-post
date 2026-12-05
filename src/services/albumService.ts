import {
  collection,
  doc,
  getDoc,
  getDocs,
  getCountFromServer,
  limit,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import type { Album, AlbumSummary, MediaItem } from '../types/models';

const PREVIEW_COUNT = 3;

function toAlbum(id: string, data: Record<string, unknown>): Album {
  return {
    id,
    title: String(data.title ?? id),
    year: Number(data.year ?? 0),
    locked: data.locked === true,
  };
}

class FirebaseAlbumService {
  private albumsPromise: Promise<Album[]> | null = null;

  /** All albums, newest year first. Cached for the session; locking happens rarely. */
  getAlbums(): Promise<Album[]> {
    if (!this.albumsPromise) {
      this.albumsPromise = getDocs(query(collection(db, 'albums'), orderBy('year', 'desc')))
        .then((snapshot) => snapshot.docs.map((d) => toAlbum(d.id, d.data())))
        .catch((error) => {
          this.albumsPromise = null;
          throw error;
        });
    }
    return this.albumsPromise;
  }

  async getAlbum(albumId: string): Promise<Album | null> {
    const cached = (await this.getAlbums().catch(() => [])).find((a) => a.id === albumId);
    if (cached) return cached;
    const snapshot = await getDoc(doc(db, 'albums', albumId));
    return snapshot.exists() ? toAlbum(snapshot.id, snapshot.data()) : null;
  }

  /** Albums with their post counts and a few recent media items for the folder preview. */
  async getAlbumSummaries(): Promise<AlbumSummary[]> {
    this.albumsPromise = null; // the folders page is the place to pick up newly created/locked albums
    const albums = await this.getAlbums();
    const postsRef = collection(db, 'posts');

    return Promise.all(
      albums.map(async (album) => {
        const inAlbum = where('albumId', '==', album.id);
        const [countSnapshot, latestSnapshot] = await Promise.all([
          getCountFromServer(query(postsRef, inAlbum)),
          getDocs(query(postsRef, inAlbum, orderBy('timestamp', 'desc'), limit(PREVIEW_COUNT * 2))),
        ]);

        const firstMedia = latestSnapshot.docs
          .map((d) => (d.data().media as MediaItem[] | undefined)?.[0])
          .filter((m): m is MediaItem => Boolean(m));
        // Prefer photos for the preview stack; fall back to videos
        const previews = [
          ...firstMedia.filter((m) => m.type === 'image'),
          ...firstMedia.filter((m) => m.type !== 'image'),
        ].slice(0, PREVIEW_COUNT);

        return { ...album, postCount: countSnapshot.data().count, previews };
      })
    );
  }
}

export const albumService = new FirebaseAlbumService();
