---
name: Auth preview session
description: Browser preview authentication needs a client-side session fallback in addition to the secure cookie.
---

For this artifact's proxied preview, keep the secure HttpOnly cookie but also retain the returned session token for the active browser tab and send it as a bearer token. The auth route should trust the cached authenticated user rather than an earlier unauthenticated query error.

**Why:** The preview proxy can drop or fail to replay the session cookie between requests, leaving the UI stuck on the login screen even though login succeeds.

**How to apply:** Preserve both cookie and bearer authentication paths for preview-facing web clients, and clear the tab token on logout.