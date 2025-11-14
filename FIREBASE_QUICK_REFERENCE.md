# Firebase Quick Reference

## Essential Commands

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Deploy to Firebase Hosting
firebase deploy --only hosting
```

## Firebase Console Quick Links

- **Project Overview**: https://console.firebase.google.com/project/YOUR_PROJECT_ID
- **Authentication**: https://console.firebase.google.com/project/YOUR_PROJECT_ID/authentication
- **Firestore**: https://console.firebase.google.com/project/YOUR_PROJECT_ID/firestore
- **Storage**: https://console.firebase.google.com/project/YOUR_PROJECT_ID/storage

## Environment Variables (.env)

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

## Firestore Collections Structure

### users/{userId}
```javascript
{
  displayName: string,
  email: string,
  profilePicture: string,
  joinDate: timestamp,
  totalPosts: number,
  totalLikes: number
}
```

### posts/{postId}
```javascript
{
  userId: string,
  userName: string,
  userProfilePicture: string,
  description: string,
  media: [
    {
      id: string,
      type: 'image' | 'video',
      url: string,
      thumbnailUrl?: string,
      duration?: number,
      fileSize: number
    }
  ],
  likes: number,
  likedBy: string[],
  timestamp: timestamp
}
```

## Storage Structure

```
posts/
  └── {userId}/
      ├── {timestamp}_{random}.jpg
      ├── {timestamp}_{random}.mp4
      └── ...
```

## Security Rules Summary

### Firestore
- **Users**: Anyone can read, only owner can create/update
- **Posts**: Anyone can read, authenticated users can create, only owner can delete

### Storage
- **Read**: Public
- **Write**: Authenticated users to their own folder only
- **Max file size**: 10MB
- **Allowed types**: Images and videos only

## Common Firebase Operations

### Check Auth Status
```typescript
import { auth } from './config/firebase';
console.log('Current user:', auth.currentUser);
```

### Query Posts
```typescript
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from './config/firebase';

const q = query(
  collection(db, 'posts'),
  orderBy('timestamp', 'desc'),
  limit(10)
);
const snapshot = await getDocs(q);
```

### Upload File
```typescript
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from './config/firebase';

const storageRef = ref(storage, `posts/${userId}/${fileName}`);
await uploadBytes(storageRef, file);
const url = await getDownloadURL(storageRef);
```

## Troubleshooting Checklist

- [ ] Firebase package installed (`npm install firebase`)
- [ ] `.env` file created with all variables
- [ ] Dev server restarted after `.env` changes
- [ ] Firebase project created in console
- [ ] Google Auth enabled
- [ ] Firestore database created
- [ ] Storage bucket created
- [ ] Security rules published
- [ ] Domain added to authorized domains (for production)

## Testing Checklist

- [ ] Sign in with Google works
- [ ] User document created in Firestore
- [ ] Can create a post
- [ ] Post document appears in Firestore
- [ ] Media file uploaded to Storage
- [ ] Can like/unlike posts
- [ ] Can delete own posts
- [ ] Media file deleted from Storage when post deleted
- [ ] Can view user profiles
- [ ] Can sign out

## Performance Tips

1. **Enable Firestore Persistence** (offline support):
```typescript
import { enableIndexedDbPersistence } from 'firebase/firestore';
enableIndexedDbPersistence(db);
```

2. **Optimize Images Before Upload**:
   - Already implemented in `mediaService.ts`
   - Max dimension: 1920px
   - Quality: 0.8

3. **Use Firestore Indexes**:
   - Firebase will prompt you to create indexes when needed
   - Click the provided link to auto-create

4. **Monitor Quota Usage**:
   - Free tier: 50K reads/day, 20K writes/day
   - Check usage in Firebase Console

## Cost Optimization

### Free Tier Limits (Spark Plan)
- **Authentication**: Unlimited
- **Firestore**: 50K reads, 20K writes, 20K deletes per day
- **Storage**: 5GB stored, 1GB downloaded per day
- **Hosting**: 10GB storage, 360MB/day bandwidth

### Tips to Stay Within Free Tier
- Implement pagination (already done)
- Cache data in React state
- Optimize queries (use indexes)
- Compress images before upload (already done)
- Delete unused media files

## Useful Firebase CLI Commands

```bash
# Login
firebase login

# List projects
firebase projects:list

# Select project
firebase use your-project-id

# View current project
firebase projects:list

# Deploy everything
firebase deploy

# Deploy only hosting
firebase deploy --only hosting

# Deploy only rules
firebase deploy --only firestore:rules
firebase deploy --only storage:rules

# Open Firebase console
firebase open
```

## Migration from Mock Data

The app now uses Firebase instead of localStorage. Old mock data will not be migrated automatically. Users will need to:

1. Sign in with Google (creates new user profile)
2. Upload posts again (they'll be stored in Firebase)

To preserve mock data (optional):
- Export from localStorage before switching
- Manually create Firestore documents with the same structure
- Upload media files to Storage

## Support Resources

- **Firebase Docs**: https://firebase.google.com/docs
- **Firestore Docs**: https://firebase.google.com/docs/firestore
- **Storage Docs**: https://firebase.google.com/docs/storage
- **Auth Docs**: https://firebase.google.com/docs/auth
- **Stack Overflow**: Tag `firebase`
