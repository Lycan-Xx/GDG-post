# Deployment Environment Variables Fix

## Issue
Your deployed app is still loading mock data despite adding environment variables. This happens because environment variables need to be properly configured in your deployment platform during the build process.

## Root Cause
Vite uses `import.meta.env.*` to access environment variables, but these values must be:
1. Available during the build time (not runtime)
2. Prefixed with `VITE_` in Vite projects
3. Properly injected into the build by your hosting platform

## Solution

### 1. Local Development (.env.local)
Create a `.env.local` file in your project root with your Firebase credentials:
```
VITE_FIREBASE_API_KEY=your_key_here
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### 2. Production Deployment

#### For Vercel:
1. Go to your project settings on Vercel
2. Navigate to **Settings** → **Environment Variables**
3. Add each variable with the **VITE_** prefix:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
4. Redeploy your application

#### For Netlify:
1. Go to **Site settings** → **Build & deploy** → **Environment**
2. Add the same environment variables with **VITE_** prefix
3. Trigger a new deployment

#### For GitHub Pages:
1. Since GitHub Pages doesn't support environment variables directly, you need to:
   - Use GitHub Secrets and a GitHub Actions workflow
   - Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v2
      
      - name: Create env file
        run: |
          echo "VITE_FIREBASE_API_KEY=${{ secrets.VITE_FIREBASE_API_KEY }}" >> .env.production
          echo "VITE_FIREBASE_AUTH_DOMAIN=${{ secrets.VITE_FIREBASE_AUTH_DOMAIN }}" >> .env.production
          echo "VITE_FIREBASE_PROJECT_ID=${{ secrets.VITE_FIREBASE_PROJECT_ID }}" >> .env.production
          echo "VITE_FIREBASE_STORAGE_BUCKET=${{ secrets.VITE_FIREBASE_STORAGE_BUCKET }}" >> .env.production
          echo "VITE_FIREBASE_MESSAGING_SENDER_ID=${{ secrets.VITE_FIREBASE_MESSAGING_SENDER_ID }}" >> .env.production
          echo "VITE_FIREBASE_APP_ID=${{ secrets.VITE_FIREBASE_APP_ID }}" >> .env.production
      
      - name: Setup Node.js
        uses: actions/setup-node@v2
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Build
        run: npm run build
      
      - name: Deploy
        uses: peaceiris/actions-gh-pages@v3
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./dist
```

### 3. Verify Environment Variables are Loaded
Add this temporary check to your `firebase.ts` to verify variables are loaded:

```typescript
console.log('Firebase Config:', {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ? '✓ Loaded' : '✗ Missing',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ? '✓ Loaded' : '✗ Missing',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ? '✓ Loaded' : '✗ Missing',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ? '✓ Loaded' : '✗ Missing',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ? '✓ Loaded' : '✗ Missing',
  appId: import.meta.env.VITE_FIREBASE_APP_ID ? '✓ Loaded' : '✗ Missing',
});
```

Open your browser's DevTools console after deploying to confirm all variables are loaded.

## Why This Works
- **Vite** processes environment variables at build time and injects them directly into the bundle
- **VITE_** prefix is required for Vite to expose variables to the client
- Deployment platforms (Vercel, Netlify) read environment variables during the build step
- Your app no longer needs to fall back to mock data because Firebase is properly configured

## Common Issues

### Still seeing mock data?
1. Hard refresh (Ctrl+Shift+R or Cmd+Shift+R)
2. Clear browser cache
3. Check DevTools console for Firebase errors
4. Verify environment variables are set in your deployment platform
5. Trigger a new deployment after setting variables

### "Firebase config is not initialized"?
1. Check that all 6 Firebase variables are set (not just some)
2. Verify the values are correct from your Firebase Console
3. Ensure the project ID matches your actual Firebase project

