const themeStorageKey = "dotform-theme";

export const restoreThemeScript = `
  try {
    const theme = localStorage.getItem("${themeStorageKey}");
    if (theme === "light" || theme === "dark") {
      document.documentElement.dataset.theme = theme;
    }
  } catch {
    // Fall back to the system theme when storage is unavailable.
  }
`;

export function toggleTheme() {
  const { dataset } = document.documentElement;
  const dark = dataset.theme
    ? dataset.theme === "dark"
    : window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = dark ? "light" : "dark";
  dataset.theme = theme;

  try {
    window.localStorage.setItem(themeStorageKey, theme);
  } catch {
    // The toggle still works for this page when storage is unavailable.
  }
}
