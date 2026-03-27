# CineGen AI — Critical Fixes & UI Overhaul

## Current State
- Simulated video generation using a hash of the prompt to pick from 8 sample MP4s — causes same video for same prompt (by design) but feels broken
- No login/signup UI — only a generic avatar icon in navbar; auth is not wired
- Duration/quality/aspect controls exist in UI but have no visible effect (simulation)
- Progress timer has a 1% random failure chance with minimal error feedback
- Video modal player exists and works
- Responsive layout exists but some elements (credits, auth) are hidden on mobile
- SplashScreen uses a stable callback (already fixed in v5)

## Requested Changes (Diff)

### Add
- Internet Identity login/signup: visible Login button in navbar on all screen sizes; modal or inline auth flow using the `authorization` Caffeine component
- Auth-gated generation: if not logged in, prompt user to log in before generating
- Per-generation random video assignment using `Date.now() + Math.random()` seed (not a deterministic hash), so each new generation always gets a different random video
- Duration label displayed on video cards and in history so user can see the selected duration
- Clear error toast + retry button when generation fails, with a descriptive message
- Inline video player card in the Recent Generations sidebar for completed videos (thumbnail/preview area + play button), not just a small play button
- "No credits" and API error states with clear explanatory messages
- Loading skeleton states for the generations list

### Modify
- Navbar: always show Login/Logout button (not hidden on mobile); credits badge visible on all sizes
- `promptToVideoIndex` → replace with random index selection per generation (stored in generation object)
- Video generation progress: reduce random failure rate to near 0 (demo is supposed to "work")
- UI polish: increase card spacing, add gradient accents, tighter typography, better empty states
- Improve responsive layout: stack controls on mobile properly, ensure full-width on small screens
- History tab: show inline video preview thumbnails using `<video>` poster frames

### Remove
- Deterministic hash-based video assignment
- Hidden credits badge on mobile (make it always visible or accessible)

## Implementation Plan
1. Select `authorization` component
2. Regenerate backend Motoko to support user-specific generation storage with auth
3. Frontend:
   a. Wire Internet Identity login via useInternetIdentity hook — Login button always visible in navbar
   b. Replace `promptToVideoIndex` with random video selection stored per LocalGeneration
   c. Fix failure rate in progress timer (set to 0 for demo reliability)
   d. Add inline video player in recent generations cards for completed items
   e. Add proper error toasts with messages for all failure states
   f. Polish UI: better spacing, cleaner cards, improved mobile layout
   g. Show duration/quality tags on generation cards
