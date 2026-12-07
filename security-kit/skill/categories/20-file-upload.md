# Category 20: File Uploads Are Validated Server-Side (CWE-434, CWE-79)

**Bindings:** `safeUploadInterceptor`, `safeFileInput`

## Rules

- Backend: NEVER accept an upload with a bare `FileInterceptor` / `FilesInterceptor` / `AnyFilesInterceptor` (or bare multer). Route every upload through one shared interceptor that enforces an extension + MIME allow-list; narrow the list per endpoint when it needs less.
- NEVER allow `.svg`, `.html`, `.htm`, `.js`, or `.xml` — they execute script when served.
- Frontend: the `accept` attribute is a hint, not a control (it does nothing on drag-and-drop). Validate the extension on both the picker and the drop handler.
- Serve user-uploaded files with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`.
- Defense in depth where possible: magic-byte (file signature) checks, malware scanning, storage outside the web root.
- Enforce a size limit server-side on every upload (`limits: { fileSize }` in multer, or the shared interceptor's option), matching what the UI promises. Without one, files of any size are accepted.
- Malware scanning, where the product promises it, is **on by default**: a missing setting means scan. If the scanner is unavailable or times out, fail closed (reject or quarantine the file) instead of passing it through unscanned.

## Correct pattern

```typescript
@Post("upload")
@UseInterceptors(validatedUpload({ allowedExtensions: [".pdf", ".png"] })) // project helper
upload(@UploadedFile() file: Express.Multer.File) {}
```

## Bad pattern

```typescript
@UseInterceptors(FileInterceptor("file")) // BAD: any file type accepted
```
