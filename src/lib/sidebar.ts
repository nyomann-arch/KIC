export const sidebarStorageKey = "kic-sidebar";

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

export const sidebarBootScript = `(function(){try{var s=localStorage.getItem("${sidebarStorageKey}");if(s==="collapsed")document.documentElement.dataset.sidebar="collapsed";}catch(e){}})();`;
