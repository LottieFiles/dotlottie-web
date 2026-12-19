---
"@lottiefiles/dotlottie-react": patch
---

Clear the applied theme when the `themeId` prop is removed or set to `undefined`. Note that clearing the theme via `setTheme('')` resets slot overrides set imperatively on the instance (only `themeData` is restored afterwards), matching the Vue binding.
