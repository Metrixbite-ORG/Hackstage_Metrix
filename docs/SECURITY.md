# Security notes

## Implemented
- **Authentication**: Better Auth email+password (scrypt hashing), DB-backed sessions, HttpOnly cookies (`Secure` when `APP_URL` is https), built-in CSRF protection via origin checks, and per-IP rate limiting on sign-in (`AUTH_SIGNIN_LIMIT_PER_MIN`, default 15/min) and sign-up.
- **Authorization**: server-side on every mutation and protected page. It checks ownership, org membership and role (`ORG_PERMISSIONS`), opportunity management rights and booking participation. Inaccessible resources return 404 (no existence leaks). The workspace cookie never grants permissions. `User.role` is not client-writable.
- **Input validation**: Zod on all server actions. Lengths are bounded, enums are strict, and money is converted to integer minor units server-side. Amounts from the browser are never trusted for derived values (lineup costs are recomputed server-side).
- **Uploads**: type is detected from magic bytes (`file-type`). Size limit comes from `MAX_UPLOAD_SIZE_MB`. Images are re-encoded with `sharp`, which strips EXIF/GPS. Files get random storage keys and the path resolver blocks traversal. Private media is only served to its owner through `/api/media/[id]` with `Cache-Control: private, no-store` and `nosniff`.
- **Media access**: public assets are cacheable. Private assets are visible to their owner, or to organizers when the contributor shared the submission with their event. Original downloads (`?download=1`) require ownership or an active, unexpired license held by the user's organization.
- **Conversations, bookings, licenses**: each page and action checks participation server-side and returns 404 otherwise.
- **Redirects**: `safeNextPath()` only allows same-origin relative paths.
- **AI**: provider keys are server-only. User text is wrapped as data (`userData()`), output is schema-validated, and slugs/IDs are filtered against the DB. AI cannot call privileged operations. Each user is rate-limited to 40 AI calls per 10 minutes, and usage is logged without prompt contents.
- **Headers**: `X-Content-Type-Options`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy` (`next.config.ts`).
- **Errors**: `runAction()` maps errors to generic Romanian messages and logs details server-side only.
- **Secrets**: `.env` is git-ignored and env is validated at boot (`src/lib/env.ts`). No server values use `NEXT_PUBLIC_`.
- **Privacy**: emails and contact details are never rendered publicly. Talent can hide city, social links and experience.

## Known gaps / production to-dos
- Content reporting, user blocking and moderation tools (admin page is read-only today).
- Password reset and email verification (no email provider configured).
- A Content-Security-Policy header (needs a nonce strategy for Next inline scripts).
- Distributed rate limiting (Better Auth's limiter is in-memory per instance).
- Malware scanning of uploads and transcoding/validation of video duration.
- Audit log table for sensitive operations.

## Legal review required before production
Data protection (GDPR), copyright, image and performer rights, marketplace obligations, payment processing and taxation, consumer protection, and employment-related AI rules. The in-app terms and privacy pages are marked as preliminary drafts.
