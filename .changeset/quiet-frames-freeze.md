---
"@lottiefiles/dotlottie-web": patch
---

Honor rendering loop changes made by event listeners during an animation frame. Freezing inside a state machine event stops scheduling frames, and resuming inside the same listener schedules only one frame.
