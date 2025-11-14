# Firebase Setup Guide - Complete Step-by-Step Instructions

This guide will walk you through setting up Firebase for your GDG Post app, from creating a Firebase project to deploying your app.

## Table of Contents
1. [Create Firebase Project](#1-create-firebase-project)
2. [Enable Authentication](#2-enable-authentication)
3. [Set Up Firestore Database](#3-set-up-firestore-database)
4. [Set Up Firebase Storage](#4-set-up-firebase-storage)
5. [Get Firebase Configuration](#5-get-firebase-configuration)
6. [Configure Your App](#6-configure-your-app)
7. [Set Up Security Rules](#7-set-up-security-rules)
8. [Test Your Setup](#8-test-your-setup)
9. [Deploy to Firebase Hosting (Optional)](#9-deploy-to-firebase-hosting-optional)

---

## 1. Create Firebase Project

### Step 1.1: Go to Firebase Console
- Visit [https://console.firebase.google.com/](https://console.firebase.google.com/)
- Sign in with your Google account

### Step 1.2: Create New Project
1. Click **"Add project"** or **"Create a project"**
2. Enter project name: `gdg-post-app` (or your preferred name)
3. Click **Continue**
4. (Optional) Enable Google Analytics - Toggle ON if you want analytics
5. If enabled, select or create an Analytics account
6. Click **Create project**
7. Wait for project creation (takes ~30 seconds)
8. Click **Continue** when ready

---

## 2. Enable Authentication

### Step 2.1: Navigate to Authentication
1. In the left sidebar, click **"Build"** → **"Authentication"**
2. Click **"Get started"** button

### Step 2.2: Enable Google Sign-In
1. Click on the **"Sign-in method"** tab
2. Find **"Google"** in the providers list
3. Click on **"Google"**
4. Toggle the **"Enable"** switch to ON
5. Enter a **Project support email** (your email)
6. Click **"Save"**

### Step 2.3: Add Authorized Domain (for production)
1. Still in Authentication, go to **"Settings"** tab
2. Scroll to **"Authorized domains"**
3. `localhost` is already added for development
4. Later, add your production domain here (e.g., `your-app.web.app`)

---

## 3. Set Up Firestore Database

### Step 3.1: Create Firestore Database
1. In the left sidebar, click **"Build"** → **"Firestore Database"**
2. Click **"Create database"** button

### Step 3.2: Choose Location
1. Select **"Start in production mode"** (we'll add rules next)
2. Click **"Next"**
3. Choose a **Cloud Firestore location** (pick closest to your users)
   - Example: `us-central1` for North America
   - Example: `europe-west1` for Europe
   - **Note:** This cannot be changed later!
4. Click **"Enable"**
5. Wait for database creation (~1 minute)

### Step 3.3: Create Collections Structure
Your database will have two main collections:

**Collection: `users`**
- Document ID: User's Firebase Auth UID
- Fields:
  - `displayName` (string)
  - `email` (string)
  - `profilePicture` (string - URL)
  - `joinDate` (timestamp)
  - `totalPosts` (number)
  - `totalLikes` (number)

**Collection: `posts`**
- Document ID: Auto-generated
- Fields:
  - `userId` (string)
  - `userName` (string)
  - `userProfilePicture` (string - URL)
  - `description` (string)
  - `media` (array of objects)
  - `likes` (number)
  - `likedBy` (array of strings - user IDs)
  - `timestamp` (timestamp)

*Note: Collections will be created automatically when you create your first post*

---

## 4. Set Up Firebase Storage

### Step 4.1: Create Storage Bucket
1. In the left sidebar, click **"Build"** → **"Storage"**
2. Click **"Get started"** button

### Step 4.2: Set Up Storage Rules
1. Select **"Start in production mode"**
2. Click **"Next"**
3. Choose the same location as your Firestore database
4. Click **"Done"**

### Step 4.3: Folder Structure
Your storage will organize files like this:
```
posts/
  ├── {userId}/
  │   ├── {timestamp}_{random}.jpg
  │   ├── {timestamp}_{random}.mp4
  │   └── ...
```

*Note: Folders are created automatically when files are uploaded*

---

## 5. Get Firebase Configuration

### Step 5.1: Register Your Web App
1. Go to **Project Overview** (home icon in sidebar)
2. Click the **Web icon** (`</>`) to add a web app
3. Enter app nickname: `GDG Post Web App`
4. **Do NOT** check "Also set up Firebase Hosting" (we'll do this later if needed)
5. Click **"Register app"**

### Step 5.2: Copy Configuration
You'll see a code snippet like this:
```javascript
const firebaseConfig = {
  apiKey: "AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
  authDomain: "gdg-post-app.firebaseapp.com",
  projectId: "gdg-post-app",
  storageBucket: "gdg-post-app.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef1234567890"
};
```

**Copy these values** - you'll need them in the next step!

6. Click **"Continue to console"**

---

## 6. Configure Your App

### Step 6.1: Update Environment Variables
1. Open the `.env` file in your project root
2. Fill in the values from your Firebase config:

```env
VITE_FIREBASE_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
VITE_FIREBASE_AUTH_DOMAIN=gdg-post-app.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=gdg-post-app
VITE_FIREBASE_STORAGE_BUCKET=gdg-post-app.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:abcdef1234567890
```

### Step 6.2: Verify Installation
Run this command to ensure Firebase is installed:
```bash
npm install
```

---

## 7. Set Up Security Rules

### Step 7.1: Firestore Security Rules
1. Go to **Firestore Database** → **Rules** tab
2. Replace the default rules with:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Helper function to check if user is authenticated
    function isSignedIn() {
      return request.auth != null;
    }
    
    // Helper function to check if user owns the resource
    function isOwner(userId) {
      return isSignedIn() && request.auth.uid == userId;
    }
    
    // Users collection
    match /users/{userId} {
      // Anyone can read user profiles
      allow read: if true;
      
      // Only the user can create/update their own profile
      allow create: if isOwner(userId);
      allow update: if isOwner(userId);
      
      // Users cannot delete their profile
      allow delete: if false;
    }
    
    // Posts collection
    match /posts/{postId} {
      // Anyone can read posts
      allow read: if true;
      
      // Only authenticated users can create posts
      allow create: if isSignedIn() 
                    && request.resource.data.userId == request.auth.uid;
      
      // Only post owner can delete their posts
      allow delete: if isSignedIn() 
                    && resource.data.userId == request.auth.uid;
      
      // Anyone authenticated can update posts (for likes)
      allow update: if isSignedIn();
    }
  }
}
```

3. Click **"Publish"**

### Step 7.2: Storage Security Rules
1. Go to **Storage** → **Rules** tab
2. Replace the default rules with:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    
    // Helper function to check if user is authenticated
    function isSignedIn() {
      return request.auth != null;
    }
    
    // Helper function to check file size (max 10MB)
    function isValidSize() {
      return request.resource.size < 10 * 1024 * 1024;
    }
    
    // Helper function to check if file is an image or video
    function isValidFileType() {
      return request.resource.contentType.matches('image/.*') 
          || request.resource.contentType.matches('video/.*');
    }
    
    // Posts media files
    match /posts/{userId}/{fileName} {
      // Anyone can read media files
      allow read: if true;
      
      // Only authenticated users can upload to their own folder
      allow create: if isSignedIn() 
                    && request.auth.uid == userId
                    && isValidSize()
                    && isValidFileType();
      
      // Only the owner can delete their files
      allow delete: if isSignedIn() 
                    && request.auth.uid == userId;
    }
  }
}
```

3. Click **"Publish"**

---

## 8. Test Your Setup

### Step 8.1: Start Development Server
```bash
npm run dev
```

### Step 8.2: Test Authentication
1. Open [http://localhost:5173](http://localhost:5173)
2. Click **"Sign in with Google"**
3. Select your Google account
4. You should be redirected to the timeline

### Step 8.3: Verify User Creation
1. Go to Firebase Console → **Firestore Database**
2. You should see a `users` collection with your user document
3. Check that all fields are populated correctly

### Step 8.4: Test Post Creation
1. In your app, click the **"+ upload"** button
2. Select an image or video
3. Add a description
4. Click **"Post"**
5. Wait for upload to complete

### Step 8.5: Verify Post in Firebase
1. Go to Firebase Console → **Firestore Database**
2. You should see a `posts` collection with your post document
3. Go to **Storage**
4. You should see your uploaded media in `posts/{yourUserId}/`

### Step 8.6: Test Other Features
- ✅ Like a post (check Firestore updates)
- ✅ View your profile
- ✅ Delete a post (check Storage file is deleted)
- ✅ Sign out and sign in again

---

## 9. Deploy to Firebase Hosting (Optional)

### Step 9.1: Install Firebase CLI
```bash
npm install -g firebase-tools
```

### Step 9.2: Login to Firebase
```bash
firebase login
```

### Step 9.3: Initialize Firebase Hosting
```bash
firebase init hosting
```

Select these options:
- **Use an existing project**: Choose your `gdg-post-app` project
- **Public directory**: `dist`
- **Configure as single-page app**: `Yes`
- **Set up automatic builds with GitHub**: `No` (or Yes if you want)
- **Overwrite index.html**: `No`

### Step 9.4: Build Your App
```bash
npm run build
```

### Step 9.5: Deploy
```bash
firebase deploy --only hosting
```

### Step 9.6: Access Your Live App
After deployment, you'll get a URL like:
```
https://gdg-post-app.web.app
```

### Step 9.7: Add Production Domain to Auth
1. Go to Firebase Console → **Authentication** → **Settings**
2. Under **Authorized domains**, click **"Add domain"**
3. Add your deployment URL (without `https://`)

---

## Troubleshooting

### Issue: "Firebase: Error (auth/unauthorized-domain)"
**Solution**: Add your domain to Authorized domains in Authentication settings

### Issue: "Missing or insufficient permissions"
**Solution**: Check your Firestore security rules are published correctly

### Issue: "Storage upload fails"
**Solution**: 
- Check Storage security rules
- Verify file size is under 10MB
- Ensure file is image or video format

### Issue: "Posts not loading"
**Solution**:
- Check browser console for errors
- Verify Firestore rules allow read access
- Check if posts collection exists in Firestore

### Issue: Environment variables not loading
**Solution**:
- Restart dev server after changing `.env`
- Verify variable names start with `VITE_`
- Check `.env` file is in project root

---

## Database Indexes (If Needed)

If you get an error about missing indexes when querying posts, Firebase will provide a link to create the index automatically. Click the link and wait for index creation.

Common indexes needed:
- Collection: `posts`
  - Fields: `userId` (Ascending), `timestamp` (Descending)

---

## Monitoring and Analytics

### View Usage
- **Authentication**: See sign-in activity
- **Firestore**: Monitor reads/writes
- **Storage**: Track storage usage and bandwidth

### Set Up Alerts
1. Go to **Project Settings** → **Integrations**
2. Set up email alerts for quota limits

---

## Next Steps

✅ Your Firebase integration is complete!

Optional enhancements:
- Add Firebase Analytics for user insights
- Set up Cloud Functions for server-side logic
- Enable offline persistence for Firestore
- Add push notifications with Firebase Cloud Messaging
- Implement user search with Algolia or similar

---

## Support

- **Firebase Documentation**: [https://firebase.google.com/docs](https://firebase.google.com/docs)
- **Firebase Console**: [https://console.firebase.google.com/](https://console.firebase.google.com/)
- **Stack Overflow**: Tag questions with `firebase` and `google-cloud-firestore`

---

**Congratulations! Your GDG Post app is now powered by Firebase! 🎉**
