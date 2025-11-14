# Firebase Setup Checklist

Print this checklist and check off each item as you complete it!

## ☐ Phase 1: Firebase Project Setup (10 minutes)

### Create Project
- [ ] Go to https://console.firebase.google.com/
- [ ] Click "Add project" or "Create a project"
- [ ] Enter project name: `gdg-post-app`
- [ ] Click Continue
- [ ] (Optional) Enable Google Analytics
- [ ] Click "Create project"
- [ ] Wait for project creation
- [ ] Click "Continue"

### Enable Authentication
- [ ] Click "Build" → "Authentication" in sidebar
- [ ] Click "Get started"
- [ ] Click "Sign-in method" tab
- [ ] Find "Google" in the list
- [ ] Click on "Google"
- [ ] Toggle "Enable" switch to ON
- [ ] Enter your email as support email
- [ ] Click "Save"

### Create Firestore Database
- [ ] Click "Build" → "Firestore Database" in sidebar
- [ ] Click "Create database"
- [ ] Select "Start in production mode"
- [ ] Click "Next"
- [ ] Choose a location (e.g., us-central1)
- [ ] Click "Enable"
- [ ] Wait for database creation

### Create Storage Bucket
- [ ] Click "Build" → "Storage" in sidebar
- [ ] Click "Get started"
- [ ] Select "Start in production mode"
- [ ] Click "Next"
- [ ] Choose same location as Firestore
- [ ] Click "Done"

---

## ☐ Phase 2: Get Configuration (5 minutes)

### Register Web App
- [ ] Click "Project Overview" (home icon)
- [ ] Click the Web icon (`</>`)
- [ ] Enter app nickname: `GDG Post Web App`
- [ ] Do NOT check "Also set up Firebase Hosting"
- [ ] Click "Register app"

### Copy Configuration
- [ ] Copy `apiKey` value
- [ ] Copy `authDomain` value
- [ ] Copy `projectId` value
- [ ] Copy `storageBucket` value
- [ ] Copy `messagingSenderId` value
- [ ] Copy `appId` value
- [ ] Click "Continue to console"

---

## ☐ Phase 3: Configure Your App (2 minutes)

### Update Environment Variables
- [ ] Open `.env` file in project root
- [ ] Paste `apiKey` into `VITE_FIREBASE_API_KEY`
- [ ] Paste `authDomain` into `VITE_FIREBASE_AUTH_DOMAIN`
- [ ] Paste `projectId` into `VITE_FIREBASE_PROJECT_ID`
- [ ] Paste `storageBucket` into `VITE_FIREBASE_STORAGE_BUCKET`
- [ ] Paste `messagingSenderId` into `VITE_FIREBASE_MESSAGING_SENDER_ID`
- [ ] Paste `appId` into `VITE_FIREBASE_APP_ID`
- [ ] Save the file

---

## ☐ Phase 4: Security Rules (5 minutes)

### Firestore Rules
- [ ] Go to "Firestore Database" → "Rules" tab
- [ ] Open `FIREBASE_SETUP_GUIDE.md` section 7.1
- [ ] Copy the Firestore rules
- [ ] Paste into Firebase Console rules editor
- [ ] Click "Publish"
- [ ] Wait for confirmation

### Storage Rules
- [ ] Go to "Storage" → "Rules" tab
- [ ] Open `FIREBASE_SETUP_GUIDE.md` section 7.2
- [ ] Copy the Storage rules
- [ ] Paste into Firebase Console rules editor
- [ ] Click "Publish"
- [ ] Wait for confirmation

---

## ☐ Phase 5: Test Your App (10 minutes)

### Start Development Server
- [ ] Open terminal in project directory
- [ ] Run `npm install` (if not done already)
- [ ] Run `npm run dev`
- [ ] Open http://localhost:5173 in browser

### Test Authentication
- [ ] Click "Sign in with Google" button
- [ ] Select your Google account
- [ ] Grant permissions
- [ ] Verify you're redirected to timeline
- [ ] Check Firebase Console → Authentication → Users
- [ ] Verify your user appears in the list

### Test User Profile Creation
- [ ] Go to Firebase Console → Firestore Database
- [ ] Verify `users` collection exists
- [ ] Click on your user document
- [ ] Verify all fields are populated:
  - [ ] displayName
  - [ ] email
  - [ ] profilePicture
  - [ ] joinDate
  - [ ] totalPosts (should be 0)
  - [ ] totalLikes (should be 0)

### Test Post Creation
- [ ] In your app, click "+ upload" button
- [ ] Click "Select Media"
- [ ] Choose an image or video file
- [ ] Verify preview appears
- [ ] Enter a description (e.g., "Test post")
- [ ] Click "Post" button
- [ ] Wait for upload to complete
- [ ] Verify post appears in timeline

### Verify Post in Firestore
- [ ] Go to Firebase Console → Firestore Database
- [ ] Verify `posts` collection exists
- [ ] Click on your post document
- [ ] Verify all fields are populated:
  - [ ] userId
  - [ ] userName
  - [ ] userProfilePicture
  - [ ] description
  - [ ] media (array with your file)
  - [ ] likes (should be 0)
  - [ ] likedBy (empty array)
  - [ ] timestamp

### Verify Media in Storage
- [ ] Go to Firebase Console → Storage
- [ ] Click on `posts` folder
- [ ] Click on your user ID folder
- [ ] Verify your uploaded file is there
- [ ] Click on the file to see details

### Test Like Functionality
- [ ] In your app, click the heart icon on your post
- [ ] Verify heart turns filled/colored
- [ ] Verify like count increases to 1
- [ ] Go to Firebase Console → Firestore → posts → your post
- [ ] Verify `likes` is now 1
- [ ] Verify `likedBy` array contains your user ID
- [ ] Click heart again to unlike
- [ ] Verify like count decreases to 0

### Test Profile View
- [ ] Click on your profile picture in header
- [ ] Verify you see your profile page
- [ ] Verify your post appears in the grid
- [ ] Verify stats show correct numbers

### Test Post Deletion
- [ ] On your profile page, click "..." on your post
- [ ] Click "Delete"
- [ ] Click "Delete" in confirmation dialog
- [ ] Verify post disappears from profile
- [ ] Go to Firebase Console → Firestore → posts
- [ ] Verify post document is deleted
- [ ] Go to Firebase Console → Storage
- [ ] Verify media file is deleted

### Test Sign Out
- [ ] Click "Sign out" button
- [ ] Verify you're redirected to login page
- [ ] Verify you can sign in again

---

## ☐ Phase 6: Final Verification (2 minutes)

### Browser Console Check
- [ ] Open browser DevTools (F12)
- [ ] Check Console tab for errors
- [ ] Verify no Firebase errors appear

### Firebase Console Check
- [ ] Authentication: Verify user count
- [ ] Firestore: Verify collections exist
- [ ] Storage: Verify files are organized correctly
- [ ] Usage: Check quotas are within limits

### Cross-Browser Test (Optional)
- [ ] Test in Chrome
- [ ] Test in Firefox
- [ ] Test in Safari
- [ ] Test in Edge

### Mobile Test (Optional)
- [ ] Test on mobile device
- [ ] Verify responsive design works
- [ ] Test upload from mobile camera

---

## ☐ Phase 7: Deploy (Optional - 10 minutes)

### Install Firebase CLI
- [ ] Run `npm install -g firebase-tools`
- [ ] Run `firebase login`
- [ ] Sign in with your Google account

### Initialize Hosting
- [ ] Run `firebase init hosting`
- [ ] Select your project
- [ ] Set public directory to `dist`
- [ ] Configure as single-page app: Yes
- [ ] Don't overwrite index.html

### Build and Deploy
- [ ] Run `npm run build`
- [ ] Verify build completes successfully
- [ ] Run `firebase deploy --only hosting`
- [ ] Wait for deployment
- [ ] Copy the hosting URL

### Add Production Domain
- [ ] Go to Firebase Console → Authentication → Settings
- [ ] Under "Authorized domains", click "Add domain"
- [ ] Paste your hosting URL (without https://)
- [ ] Click "Add"

### Test Live App
- [ ] Open your hosting URL in browser
- [ ] Test sign in
- [ ] Test creating a post
- [ ] Test all features

---

## 🎉 Congratulations!

If all items are checked, your Firebase integration is complete!

### What You've Accomplished:
✅ Set up Firebase project with all services
✅ Configured authentication with Google
✅ Set up Firestore database
✅ Set up Firebase Storage
✅ Configured security rules
✅ Tested all app features
✅ (Optional) Deployed to production

### Next Steps:
- Share your app with friends
- Monitor usage in Firebase Console
- Add more features (see README.md)
- Optimize performance
- Add analytics

### Need Help?
- See `FIREBASE_SETUP_GUIDE.md` for detailed instructions
- See `FIREBASE_QUICK_REFERENCE.md` for common tasks
- Check `IMPLEMENTATION_SUMMARY.md` for troubleshooting

---

**Setup Time Tracking:**
- Phase 1: _____ minutes
- Phase 2: _____ minutes
- Phase 3: _____ minutes
- Phase 4: _____ minutes
- Phase 5: _____ minutes
- Phase 6: _____ minutes
- Phase 7: _____ minutes (optional)
- **Total: _____ minutes**

Target: ~20 minutes (without deployment)
