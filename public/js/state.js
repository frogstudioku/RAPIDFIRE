/* State aplikasi, variabel global UI, dan pembuat workspace kosong untuk akun baru. */
'use strict';

  let state = (() => {
    try {
      const cached = JSON.parse(JSON.stringify(DEFAULT_DATA));
      cached.isAuthenticated = false;
      return cached;
    } catch {
      return JSON.parse(JSON.stringify(DEFAULT_DATA));
    }
  })();

  // New Firebase accounts start with an empty workspace, never another user's sample records.
  function createEmptyUserData(user) {
    const clean = JSON.parse(JSON.stringify(DEFAULT_DATA));
    const workspace = clean.workspaces?.[0] || { id: "workspace-main", name: "Workspace", members: [] };
    const base = clean.bases?.[0];
    const table = base?.tables?.[0];
    const suffix = (user.uid || "main").slice(0, 20);
    workspace.id = "ws-" + suffix;
    workspace.name = (user.displayName || user.email?.split("@")[0] || "My") + " Workspace";
    workspace.ownerEmail = user.email || "";
    workspace.members = [];
    if (base) {
      base.id = "base-" + suffix;
      base.workspaceId = workspace.id;
      base.name = "My First Base";
      base.starred = false;
      base.shared = false;
      base.googleDriveBackup = { enabled: false, email: "", sheetName: "", sheetId: "", lastSyncedAt: "", syncCount: 0, logs: [] };
      base.tables = table ? [table] : [];
      if (table) { table.id = "table-" + suffix; table.name = "Table 1"; table.hidden = false; table.records = []; }
    }
    clean.workspaces = [workspace];
    clean.bases = base ? [base] : [];
    clean.activeWorkspaceFilter = "ALL";
    clean.activeBaseId = base?.id || "";
    clean.activeTableId = table?.id || "";
    clean.isAuthenticated = true;
    const displayName = user.displayName || user.email?.split("@")[0] || "User";
    clean.user = { name: displayName, email: user.email || "", initials: displayName.split(/\\s+/).filter(Boolean).map(part => part[0]).join("").slice(0, 2).toUpperCase() };
    return clean;
  }

  let undoHistory = [];
  let currentFooterSlug = 'firetable-platform';
  let heroTab = 'grid';
  let heroInterval = null;
  let activeBarcodeStream = null;
  let showHiddenTables = false;
  let resizingCol = null;
  let activeGdriveSheetPreviewTab = 0;
  let pendingDeleteBaseId = null;
