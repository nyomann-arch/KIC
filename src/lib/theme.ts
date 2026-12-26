export const themeStorageKey = "kic-theme";
export const sidebarStorageKey = "kic-sidebar";

export type ThemeChoice = "light" | "dark" | "system";

export function readThemeChoice(): ThemeChoice {
  try {
    const stored = localStorage.getItem(themeStorageKey);
    if (stored === "light" || stored === "dark" || stored === "system") {
      return stored;
    }
  } catch {
    /* storage can be blocked */
  }
  return "system";
}

export function applyTheme(choice: ThemeChoice) {
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const dark = choice === "dark" || (choice === "system" && systemDark);
  const root = document.documentElement;
  root.dataset.theme = dark ? "dark" : "light";
  root.dataset.themeChoice = choice;
  try {
    localStorage.setItem(themeStorageKey, choice);
  } catch {
    /* storage can be blocked */
  }
}

export function toggleSidebarCollapsed() {
  const root = document.documentElement;
  const collapsed = root.dataset.sidebar !== "collapsed";
  if (collapsed) root.dataset.sidebar = "collapsed";
  else delete root.dataset.sidebar;
  try {
    localStorage.setItem(sidebarStorageKey, collapsed ? "collapsed" : "expanded");
  } catch {
    /* storage can be blocked */
  }
}

export const themeBootScript = `(function(){try{var t=localStorage.getItem("${themeStorageKey}");var s=localStorage.getItem("${sidebarStorageKey}");var dark=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);var root=document.documentElement;root.dataset.theme=dark?"dark":"light";root.dataset.themeChoice=t==="light"||t==="dark"?t:"system";if(s==="collapsed")root.dataset.sidebar="collapsed";}catch(e){}})();`;
