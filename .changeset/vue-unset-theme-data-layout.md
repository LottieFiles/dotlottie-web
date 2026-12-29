---
"@lottiefiles/dotlottie-vue": patch
---

Reset the theme when the `themeData` prop is removed or cleared (including `''` or `null`), and restore the default layout when the `layout` prop is removed. Clearing `themeData` calls `resetTheme()` (and re-applies any active theme), so slots set imperatively via `setSlots` / `setColorSlot` are also cleared.
