---
"@lottiefiles/dotlottie-web": patch
---

Emit `unfreeze` only when the player was frozen, so a paused animation entering the viewport no longer emits a spurious event.
