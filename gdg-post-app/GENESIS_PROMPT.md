# GDG Post - Genesis Prompt

## Project Recreation Prompt

Build a complete, production-ready social media web application called "GDG Post" with the following exact specifications:

---

## 🎨 DESIGN PHILOSOPHY

Create a **minimalistic, hollow aesthetic** social app with these strict design principles:

### Visual Style
- **Aesthetic**: Clean, minimalistic, "hollow" design with prominent borders
- **No shadows**: Completely flat design with zero box-shadows
- **Border-focused**: All elements use visible black borders (1-2px) for definition
- **White space**: Generous padding and spacing throughout
- **Rounded corners**: Everything has rounded borders (8px, 16px, or 24px radius)
- **Simple icons**: Use emoji or simple Unicode characters (👍, ⬇️, ↗️, +, ×, ‹, ›)

### Color Palette (EXACT)
```css
--color-background: #FFFFFF (pure white)
--color-text-primary: #000000 (pure black)
--color-text-secondary: #666666 (medium gray)
--color-border: #000000 (black, 1-2px width)
--color-accent: #FFD700 (gold/yellow for highlights)
--color-button-bg: #FFFFFF (white with black border)
--color-button-hover: #F5F5F5 (very light gray)
--color-error: #DC2626 (red)
--color-success: #16A34A (green)
```

### Typography
- **Font**: System font stack: `-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', sans-serif`
- **Sizes**: Title (48px), Heading (32px), Body (16px), Small (14px), Button (18px)
- **Weight**: Regular (400) for most text, Medium (500) for emphasis, Bold (600) for buttons
- **Line height**: 1.5 for body text, 1.2 for headings

### Spacing Scale
```css
--spacing-xs: 4px
--spacing-sm: 8px
--spacing-md: 16px
--spacing-lg: 24px
--spacing-xl: 32px
--spacing-2xl: 48px
```

### Border Radius
```css
--radius-sm: 8px (buttons, inputs)
--radius-md: 16px (cards, containers)
--radius-lg: 24px (modals, profile header)
```

### Component Patterns

**Buttons:**
- White background with 2px black border
- 8px border radius
- 12px vertical, 24px horizontal padding
- Hover: Light gray background (#F5F5F5)
- Minimum 44px height for touch targets

**Cards:**
- White background with 1px black border
- 16px border radius
- 16px padding
- NO shadows (hollow aesthetic)

**Inputs:**
- White background with 1px black border
- 8px border radius
- 12px padding
- Focus: 2px border width

---

## 📱 APPLICATION STRUCTURE

### Tech Stack (MANDATORY)
- **Framework**: React 18 + TypeScript (strict mode)
- **Build Tool**: Vite
- **Routing**: React Router v6
- **State**: React Context API
- **Backend**: Firebase (Firestore + Storage + Auth)
- **Styling**: Plain CSS with CSS Modules or separate CSS files
- **Date Formatting**: date-fns
- **Authentication**: Firebase Google OAuth

### Project Structure
```
src/
├── components/
│   ├── shared/              # Reusable components
│   │   ├── Button.tsx/css
│   │   ├── Card.tsx/css
│   │   ├── Input.tsx/css
│   │   ├── LoadingSpinner.tsx/css
│   │   └── SkeletonLoader.tsx/css
│   ├── pages/               # Page components
│   │   ├── WelcomeScreen.tsx/css
│   │   ├── TimelinePage.tsx/css
│   │   └── ProfilePage.tsx/css
│   ├── PostCard/            # Post display
│   │   ├── PostCard.tsx
│   │   └── PostCard.css
│   ├── UploadFlow/          # Upload interface
│   │   ├── UploadFlow.tsx
│   │   └── UploadFlow.css
│   └── FullScreenGallery/   # Gallery viewer
│       ├── FullScreenGallery.tsx
│       └── FullScreenGallery.css
├── contexts/
│   ├── AuthContext.tsx      # Authentication state
│   └── PostContext.tsx      # Posts state
├── services/
│   ├── authService.ts       # Firebase Auth
│   ├── postService.ts       # Firestore operations
│   └── mediaService.ts      # File handling & compression
├── types/
│   ├── models.ts            # Data interfaces
│   ├── services.ts          # Service interfaces
│   └── props.ts             # Component props
├── config/
│   └── firebase.ts          # Firebase config
├── App.tsx                  # Routing setup
├── index.css                # Global styles
└── main.tsx                 # Entry point
```

---

## 🔥 FIREBASE INTEGRATION

### Required Firebase Services
1. **Authentication**: Google OAuth only
2. **Firestore**: Posts and user data
3. **Storage**: Media files (images/videos)

### Firestore Structure
```
users/
  {userId}/
    displayName: string
    email: string
    profilePicture: string
    joinDate: timestamp
    totalPosts: number
    totalLikes: number

posts/
  {postId}/
    userId: string
    userName: string
    userProfilePicture: string
    description: string (max 160 chars)
    media: array of {
      id: string
      type: 'image' | 'video'
      url: string
      thumbnailUrl?: string
      duration?: number
      fileSize: number
    }
    likes: number
    likedBy: array of userIds
    timestamp: timestamp
```

### Firebase Configuration
Create `.env` file with placeholders:
```
VITE_FIREBASE_API_KEY=your_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain_here
VITE_FIREBASE_PROJECT_ID=your_project_id_here
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket_here
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id_here
VITE_FIREBASE_APP_ID=your_app_id_here
```

---

## 📄 PAGES & FEATURES

### 1. Welcome Screen (`/`)
**Layout:**
- Full-screen centered container
- Large title: "social post app" (48px, centered)
- Sign-in button below title with Google icon
- Rounded border container (24px radius, 2px black border)
- Max width: 500px

**Button:**
- Text: "sign in with google"
- Google "G" icon (gradient background: #4285F4, #34A853, #FBBC05, #EA4335)
- Min width: 250px
- Loading state with spinner

**Behavior:**
- Click triggers Firebase Google OAuth
- On success: redirect to `/timeline`
- On error: show error message with retry

---

### 2. Timeline Page (`/timeline`)
**Header (sticky):**
- Logo: "GDG Post" (left, 32px font)
- Profile button (right): circular avatar + username in rounded pill
- Border bottom: 1px black
- Background: white
- Padding: 16px 24px

**Feed:**
- Max width: 600px, centered
- Posts in reverse chronological order
- Infinite scroll (load 10 posts at a time)
- Skeleton loaders while loading
- Empty state: "No posts yet. Be the first to share!"

**Floating Upload Button (bottom-right):**
- Circular on mobile (56px diameter)
- Pill-shaped on desktop with "+ upload" text
- Fixed position
- Black border, white background
- Box shadow: `0 4px 12px rgba(0, 0, 0, 0.1)`
- Hover: scale(1.05)

**Return Button (top-left):**
- "← Back to Timeline" text
- Positioned absolutely or in header
- Only on profile/upload pages

---

### 3. Post Card Component
**Structure:**
```
┌─────────────────────────────────┐
│ 👤 Username    2 hours ago      │
│                                 │
│ Description text here...        │
│                                 │
│ ┌─────────────────────────┐    │
│ │                         │    │
│ │      Media Gallery      │    │
│ │     (1-3 items)         │    │
│ │                         │    │
│ └─────────────────────────┘    │
│ ● ● ○ (indicators if >1)       │
│                                 │
│ 👍 12    ⬇️ save               │
└─────────────────────────────────┘
```

**Specifications:**
- Card: 16px radius, 1px black border, 16px padding
- Avatar: 40px circle, 1px border
- Username: 16px, medium weight
- Timestamp: 14px, gray, relative (e.g., "2 hours ago")
- Description: 16px, max 160 characters, word-wrap
- Media: Max height 500px, object-fit cover, 8px radius
- Video: Play button overlay, duration badge (bottom-right)
- Navigation: Left/right arrows (40px circles) if multiple media
- Indicators: 8px circles, white/transparent, bottom-center
- Actions: Border buttons, 36px height, gap 16px

**Interactions:**
- Single tap image: Open full-screen gallery
- Double tap image: Like post (Instagram-style)
- Tap username/avatar: Navigate to profile
- Tap like button: Toggle like
- Tap download: Download current media

---

### 4. Upload Flow (`/upload`)
**Layout:**
- Centered modal (max-width: 600px)
- Return button: "← Back to Timeline" (top-left, absolute)
- Header: "Cancel" (left) | "Create Post" (center) | spacer (right)
- Border: 2px black, 24px radius
- Padding: 32px

**File Selection:**
- Hidden input: `accept="image/*,video/*"` multiple
- Initial state: "Select photos or videos to share" + button
- Max 3 files
- Validation: Images/videos only, max 50MB each

**Preview State:**
- Horizontal scroll of thumbnails (150x150px)
- Each thumbnail:
  - 1px border, 8px radius
  - Play icon overlay (videos)
  - File size badge (bottom)
  - X button (top-right, 24px circle)
- "Add More" button if < 3 files (dashed border)

**Description:**
- Label: "Description"
- Textarea: min-height 100px, 1px border, 8px radius
- Placeholder: "Share your experience... #EventName"
- Character counter: "0/160" (bottom-right)
- Max length: 160 characters

**Compression:**
- Auto-start on file selection
- Progress: "Compressing... 2/3 complete" with spinner
- Images: max 1920px width, 0.8 quality, Canvas API
- Videos: Use MediaRecorder API or keep original

**Publish:**
- Button disabled during compression
- Click: Show "Uploading your post..." overlay
- Upload to Firebase Storage
- Save to Firestore
- Success: "Post published! ✓" → redirect to timeline
- Error: "Upload failed. Check your connection and try again." + Retry button

---

### 5. Profile Page (`/profile/:userId`)
**Return Button:**
- "← Back to Timeline" (top-left)
- Always visible (own profile and others)

**Header Card:**
- Large avatar: 100px circle, 2px border
- Display name: 32px, medium weight
- Email: 16px, gray (own profile only)
- Join date: "Member since November 2024" (14px, gray)
- Stats: "5 posts • 23 total likes received" (16px, medium)
- Sign out button: Secondary style (own profile only)
- Rounded border: 16px radius, 1px black border
- Padding: 24px

**Posts Section:**
- Title: "My uploads" (own) or "Posts" (others)
- Grid: 2 columns (mobile), 3 (tablet), 4 (desktop)
- Gap: 16px
- Each item:
  - Square aspect ratio
  - First media as thumbnail
  - Like count overlay (bottom-left, on hover)
  - Play icon (videos)
  - Three-dot menu (own posts, top-right, on hover)

**Delete Flow:**
- Click three-dot → Show menu
- Click delete → Confirmation dialog
- Dialog: "Delete this post? This cannot be undone."
- Buttons: "Cancel" (secondary) | "Delete" (danger, red)
- On confirm: Delete from Firestore + Storage

**Empty State:**
- "You haven't posted yet. Share your first memory!" (own)
- "This user hasn't posted yet." (others)

---

### 6. Full-Screen Gallery (`/post/:postId`)
**Layout:**
- Full viewport overlay
- Background: `rgba(0, 0, 0, 0.95)`
- Z-index: 2000

**Close Button:**
- Top-right: 48px circle, white background
- "×" symbol (32px)
- Hover: scale(1.1)

**Media Display:**
- Centered, max-width/height: 100%
- Object-fit: contain
- Videos: Native controls, autoplay

**Navigation (if multiple media):**
- Left/right arrows: 56px circles, white background
- Position: absolute, 50% vertical
- Indicators: "1 / 3" badge (top-center, dark background)
- Keyboard: Arrow keys, Escape to close

**Info Panel (bottom):**
- Background: `rgba(0, 0, 0, 0.9)`
- Padding: 24px
- Avatar + username + timestamp
- Description (if any)
- Actions: Like | Download | Share buttons
- Share: Use native Web Share API or copy link

---

## 🎯 CRITICAL FEATURES

### Media Handling
**Compression (Client-side):**
```typescript
// Images
- Max width: 1920px
- Quality: 0.8
- Use Canvas API
- Convert to JPEG

// Videos
- Use MediaRecorder API
- Max resolution: 720p
- Or keep original if < 50MB
```

**Validation:**
```typescript
- File types: image/*, video/*
- Max size: 50MB per file
- Max count: 3 files per post
- Show specific errors
```

**Upload to Firebase:**
```typescript
// Storage path
posts/{userId}/{postId}/{mediaId}.{ext}

// Generate download URL
// Save URL to Firestore
```

### Infinite Scroll
```typescript
// Use Intersection Observer
- Load 10 posts per batch
- Observe sentinel element
- Show skeleton loaders
- Handle end of feed
```

### Like System
```typescript
// Optimistic updates
- Update UI immediately
- Update Firestore
- Track likedBy array (user IDs)
- Prevent duplicate likes
```

### Responsive Design
**Breakpoints:**
```css
/* Mobile-first */
@media (min-width: 768px) { /* Tablet */ }
@media (min-width: 1024px) { /* Desktop */ }
```

**Adjustments:**
- Timeline: 1 col (mobile) → 2 (tablet) → 3 (desktop)
- Profile grid: 2 cols (mobile) → 3 (tablet) → 4 (desktop)
- Upload: Full-screen (mobile) → Modal (desktop)
- Touch targets: Min 44x44px
- Font sizes: Scale down on mobile

---

## 🔧 IMPLEMENTATION DETAILS

### TypeScript Interfaces
```typescript
interface User {
  id: string;
  displayName: string;
  email: string;
  profilePicture: string;
  joinDate: Date;
  totalPosts: number;
  totalLikes: number;
}

interface MediaItem {
  id: string;
  type: 'image' | 'video';
  url: string;
  thumbnailUrl?: string;
  duration?: number;
  fileSize: number;
}

interface Post {
  id: string;
  userId: string;
  userName: string;
  userProfilePicture: string;
  description: string;
  media: MediaItem[];
  likes: number;
  likedBy: string[];
  timestamp: Date;
}
```

### Context Providers
```typescript
// AuthContext
- user: User | null
- isAuthenticated: boolean
- isLoading: boolean
- signIn: () => Promise<void>
- signOut: () => Promise<void>

// PostContext
- posts: Post[]
- loading: boolean
- refreshPosts: () => Promise<void>
- loadMorePosts: () => Promise<void>
- createPost: (post) => Promise<void>
- deletePost: (postId) => Promise<void>
- likePost: (postId) => Promise<void>
```

### Firebase Services
```typescript
// authService.ts
- signInWithGoogle(): Promise<User>
- signOut(): Promise<void>
- getCurrentUser(): User | null
- onAuthStateChanged(callback)

// postService.ts
- getPosts(limit, lastDoc): Promise<Post[]>
- createPost(post): Promise<Post>
- deletePost(postId): Promise<void>
- likePost(postId, userId): Promise<void>
- getUserPosts(userId): Promise<Post[]>

// mediaService.ts
- compressImage(file): Promise<Blob>
- compressVideo(file): Promise<Blob>
- uploadMedia(file, path): Promise<string>
- deleteMedia(url): Promise<void>
- generateThumbnail(videoFile): Promise<string>
- getVideoDuration(file): Promise<number>
- validateFile(file): { valid: boolean; error?: string }
```

### Routing
```typescript
<Routes>
  <Route path="/" element={<WelcomeScreen />} />
  <Route path="/timeline" element={<ProtectedRoute><TimelinePage /></ProtectedRoute>} />
  <Route path="/upload" element={<ProtectedRoute><UploadFlow /></ProtectedRoute>} />
  <Route path="/profile/:userId" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
  <Route path="/post/:postId" element={<ProtectedRoute><FullScreenGallery /></ProtectedRoute>} />
</Routes>
```

---

## ✨ ANIMATIONS & TRANSITIONS

### Fade In (Posts)
```css
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
animation: fadeIn 0.3s ease;
```

### Highlight (New Posts)
```css
@keyframes highlight {
  0%, 100% { box-shadow: none; }
  50% { box-shadow: 0 0 20px rgba(255, 215, 0, 0.5); }
}
animation: highlight 2s ease;
```

### Skeleton Loading
```css
@keyframes skeleton-loading {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
background: linear-gradient(90deg, #F5F5F5 0%, #E5E5E5 50%, #F5F5F5 100%);
background-size: 200% 100%;
animation: skeleton-loading 1.5s ease-in-out infinite;
```

### Hover Effects
```css
/* Buttons */
transition: all 150ms ease;
:hover { background-color: #F5F5F5; transform: scale(1.05); }

/* Cards */
transition: background-color 150ms ease;
:hover { background-color: #F5F5F5; }
```

---

## 📦 DELIVERABLES

Provide complete, copy-paste ready code with:

1. **Full project structure** with all files
2. **package.json** with exact dependencies
3. **All TypeScript files** with proper types
4. **All CSS files** with exact styling
5. **Firebase configuration** with .env template
6. **README.md** with setup instructions
7. **No mock data** - only Firebase integration
8. **Production-ready** code with error handling
9. **Responsive** and mobile-optimized
10. **Accessible** with ARIA labels and keyboard navigation

### Required Dependencies
```json
{
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.26.0",
    "firebase": "^10.13.0",
    "date-fns": "^3.6.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "typescript": "^5.5.3",
    "vite": "^5.4.1"
  }
}
```

---

## 🎯 QUALITY CHECKLIST

Before delivering, ensure:

- [ ] Exact color palette used (#FFFFFF, #000000, #666666, #FFD700)
- [ ] All borders are 1-2px black, no shadows
- [ ] All corners are rounded (8px, 16px, or 24px)
- [ ] System font stack used throughout
- [ ] Spacing scale followed (4px, 8px, 16px, 24px, 32px, 48px)
- [ ] Mobile-first responsive design
- [ ] Touch targets minimum 44x44px
- [ ] Firebase fully integrated (no mock data)
- [ ] Google OAuth working
- [ ] Image/video compression implemented
- [ ] Infinite scroll working
- [ ] Like system with optimistic updates
- [ ] Delete with confirmation
- [ ] Full-screen gallery with keyboard nav
- [ ] Loading states (skeletons, spinners)
- [ ] Error handling with user-friendly messages
- [ ] Smooth animations and transitions
- [ ] Clean, readable TypeScript code
- [ ] Proper component organization
- [ ] .env template for Firebase config
- [ ] README with setup instructions

---

## 🚀 FINAL NOTES

**This is a production-ready application.** The code should:
- Run immediately after `npm install` and adding Firebase credentials
- Have zero console errors or warnings
- Be fully typed with TypeScript
- Follow React best practices
- Be optimized for performance
- Handle all edge cases
- Provide excellent UX

**The design is minimalistic and hollow** - think of it as a "wireframe come to life" with black borders defining everything, no shadows, and generous white space. Every element should feel clean, simple, and intentional.

**Firebase is the only backend** - no mock data, no localStorage fallbacks. Everything should integrate directly with Firebase services.

Generate the complete, production-ready codebase now.
