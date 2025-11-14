# Firestore Error Fix - Explanation

## 🐛 The Problem

You encountered two Firestore errors when trying to upload posts:

### Error 1: "Unsupported field value: undefined"
```
Function addDoc() called with invalid data. 
Unsupported field value: undefined
```

### Error 2: "Invalid nested entity"
```
Property array contains an invalid nested entity
```

## 🔍 Root Cause

**Firestore does not allow `undefined` values in documents.**

Your `MediaItem` interface has optional fields:
```typescript
export interface MediaItem {
  id: string;
  type: 'image' | 'video';
  url: string;
  thumbnailUrl?: string;      // ← Optional (can be undefined)
  duration?: number;           // ← Optional (can be undefined)
  fileSize: number;
}
```

When you tried to save a post with media items, these optional fields were `undefined`, which Firestore rejected.

## ✅ The Solution

The fix removes `undefined` values before sending data to Firestore:

### Before (Broken)
```typescript
uploadedMedia.push({
  ...mediaItem,           // Includes undefined values
  url: downloadURL,
});
```

### After (Fixed)
```typescript
const cleanMediaItem: any = {
  id: mediaItem.id,
  type: mediaItem.type,
  url: downloadURL,
  fileSize: mediaItem.fileSize,
};

// Only add optional fields if they have values
if (mediaItem.thumbnailUrl) {
  cleanMediaItem.thumbnailUrl = mediaItem.thumbnailUrl;
}
if (mediaItem.duration !== undefined && mediaItem.duration !== null) {
  cleanMediaItem.duration = mediaItem.duration;
}

uploadedMedia.push(cleanMediaItem);
```

## 🎯 What Changed

1. **Explicit field assignment** - Only include fields that have values
2. **Conditional optional fields** - Check if optional fields exist before adding them
3. **Clean post data** - Explicitly construct the post object instead of spreading

## 📝 Key Takeaway

**Firestore Rule**: Never send `undefined` values to Firestore. Either:
- Omit the field entirely (what we did)
- Use `null` instead of `undefined`
- Use Firebase's `deleteField()` to explicitly remove fields

## ✨ Now You Can

- ✅ Upload images without errors
- ✅ Upload videos without errors
- ✅ Upload multiple media items
- ✅ All optional fields handled correctly

## 🧪 Test It

1. Restart your dev server (if running):
   ```bash
   npm run dev
   ```

2. Try uploading:
   - A single image
   - Multiple images
   - A video
   - Mix of images and videos

All should work now! 🎉

## 📚 Related Documentation

- **Firestore Data Types**: https://firebase.google.com/docs/firestore/manage-data/data-types
- **Firestore Best Practices**: https://firebase.google.com/docs/firestore/best-practices

---

**Fixed by**: Cleaning data before sending to Firestore
**Files modified**: `src/services/postService.ts`
