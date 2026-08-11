---
name: Artifact build environment
description: Required environment values for validating the root web artifact outside its managed workflow.
---

The SPECguard web build requires both `PORT` and `BASE_PATH`; the managed artifact workflow injects them automatically, while manual production-build checks must provide them explicitly.

**Why:** The Vite configuration intentionally fails fast when artifact routing values are missing.

**How to apply:** Use the managed workflow for normal previews, or provide `PORT` and `BASE_PATH=/` for standalone build verification.