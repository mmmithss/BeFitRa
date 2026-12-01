# Next Release Roadmap — BeFitRaa Backend

## 1. User Workout Photo Upload (Strava / Instagram-Style Sharing)

Currently, `WorkoutLog.photo` and `POST /api/workouts/:logId/share` accept an optional `photo` URL string (or placeholder). Uploading raw image files directly from the user's device is deferred to the next release.

### Why Cloud Object Storage Is Required
The backend deploys to Vercel serverless ([vercel.json](./vercel.json)), which has:
- An **ephemeral, read-only local filesystem** (local disk uploads are lost across invocations).
- A **4.5 MB serverless request payload limit**.

Therefore, user-uploaded workout photos should be stored in a managed cloud provider with a **generous free tier** and either signed direct-to-cloud uploads from the Expo app or server-side streaming.

### Recommended Free-Tier Providers (with Set Limits)
1. **Cloudinary (Recommended first choice)**
   - **Free tier limits**: 25 monthly credits (e.g., up to **25 GB storage** or **25 GB monthly bandwidth / 25,000 transformations** — hard-capped unless upgraded, with built-in image resizing/compression for mobile feeds).
   - **Integration path**: Add `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` to `env.config.ts`, then implement:
     - `POST /api/uploads/workout-image/signature` (returns a short-lived signed upload payload so Expo uploads directly to Cloudinary without hitting Vercel's 4.5 MB body limit), **or**
     - `POST /api/uploads/workout-image` using `multer` memory storage + `cloudinary.uploader.upload_stream`.
2. **Cloudflare R2 (Alternative)**
   - **Free tier limits**: **10 GB/month storage**, 1M Class A ops, 10M Class B ops, and **$0 egress fees** (requires a Cloudflare account & custom bucket domain).
   - **Integration path**: Presigned `PUT` URLs via `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner`.
3. **UploadThing (Alternative)**
   - **Free tier limits**: **2 GB storage** and unlimited uploads within cap, with first-class TypeScript/Express middleware.

### Planned Endpoints & Schema Hooks (Already Prepared)
- `WorkoutLog.photo` (`string | undefined`) and `shareCardData.photo` are already wired in the database and API responses.
- Next-release additions:
  - `POST /api/uploads/workout-image/signature` (authenticated) to generate a scoped upload signature tied to `req.currentUser._id`.
  - Validate allowed MIME types (`image/jpeg`, `image/png`, `image/webp`) and max file size (e.g., 5–10 MB).
  - Optionally delete the old Cloudinary asset when a user replaces or removes a shared workout photo.
