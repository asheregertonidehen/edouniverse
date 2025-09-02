# Firestore Security Rules for Base64 Audio Storage

Copy and paste these rules into your Firebase Console → Firestore Database → Rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow users to read and write their own recordings
    match /recordings/{document} {
      allow read, write: if request.auth != null && 
                         request.auth.uid == resource.data.userId;
      allow create: if request.auth != null && 
                    request.auth.uid == request.resource.data.userId;
    }
    
    // Allow users to read and write their own user profile data
    match /users/{userId} {
      allow read, write: if request.auth != null && 
                         request.auth.uid == userId;
    }
  }
}
```

## Important Notes:

1. **File Size Limits**: Firestore documents have a 1MB limit, so audio recordings should be kept short (typically under 30-60 seconds for good quality)

2. **Cost**: Firestore is free up to:
   - 50,000 reads per day
   - 20,000 writes per day
   - 20,000 deletes per day
   - 1GB storage

3. **Performance**: Base64 encoding increases file size by ~33%, so actual audio data should be smaller than 750KB to fit in Firestore

## Alternative Free Storage Options:

If you want longer recordings, consider these free alternatives:

### Option A: Supabase (Free tier: 500MB storage)
### Option B: Cloudinary (Free tier: 25GB bandwidth)
### Option C: Local Storage with IndexedDB (Stores on user's device)

Let me know if you'd like me to implement any of these alternatives!
