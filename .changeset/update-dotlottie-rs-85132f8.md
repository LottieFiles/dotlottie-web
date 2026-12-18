---
"@lottiefiles/dotlottie-web": minor
---

Update dotlottie-rs to 85132f8: v0.1.62 with ThorVG 1.2.0-dev.

* A theme or slot changed while the animation holds a single frame, such as by a state machine `SetTheme` action, is now drawn right away (#1020).
* A position slot changed while paused now moves the layer on the same frame (#1019).
* A state machine `SetString` action keeps a plain value such as `"idle"`. It reads another input only when the value starts with `$`.
* ThorVG fixes for stale transforms after slot edits, a repeated unpremultiply on partial redraw, and the JPEG and TTF loaders. Anti-aliasing at shape edges can differ slightly from the previous version.
