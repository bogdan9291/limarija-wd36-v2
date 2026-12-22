const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require("electron");
const path = require("path"), fs = require("fs");
const { Core } = require("./core.js");

let core, win, updater = null, updMsg = "";
const dataDir = () => path.join(app.getPath("userData"), "podaci");

function createWindow() {
  win = new BrowserWindow({
    width: 1360, height: 900, minWidth: 1000, minHeight: 640, backgroundColor: "#1f2430",
    title: "Limarija WD-36 2.0", autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, sandbox: false, nodeIntegration: false },
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, "..", "app", "index.html"));
  // linkovi (mejl, internet) se otvaraju u spoljnom programu, nikad u prozoru aplikacije
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^(https?|mailto):/i.test(url)) shell.openExternal(url); return { action: "deny" }; });
  win.webContents.on("will-navigate", (e, url) => { if (!url.startsWith("file:")) { e.preventDefault(); if (/^(https?|mailto):/i.test(url)) shell.openExternal(url); } });
}

async function saveFile({ filename, data }) {
  const dir = path.join(app.getPath("documents"), "Limarija WD-36 2.0");
  fs.mkdirSync(dir, { recursive: true });
  const r = await dialog.showSaveDialog(win, { defaultPath: path.join(dir, String(filename).replace(/[\\/:*?"<>|]/g, "_")) });
  if (r.canceled || !r.filePath) return { ok: false };
  fs.writeFileSync(r.filePath, Buffer.from(data));
  if (/\.pdf$/i.test(r.filePath)) shell.openPath(r.filePath);
  return { ok: true, path: r.filePath };
}

/* ---------- direktna štampa nalepnica (bez prozora za štampu) ----------
   Svaka nalepnica se štampa kao poseban posao tačno zadate veličine (62 mm × visina), uspravno, bez margina. */
async function printLabels({ printer, css, labels }) {
  if (!printer || !Array.isArray(labels) || !labels.length) throw new Error("Nema šta da se štampa.");
  let n = 0;
  for (const L of labels) {
    const h = Math.max(10, Math.min(1000, Number(L.h) || 60)), w = Number(L.w) || 62;
    const pw = new BrowserWindow({ show: false, width: 700, height: 900, webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false } });
    try {
      const html = "<!doctype html><meta charset=utf-8><style>" + String(css || "") + "@page{margin:0}html,body{margin:0;padding:0;background:#fff}#lblRoot{display:block!important;position:static!important;visibility:visible!important;width:" + w + "mm}</style><body><div id=\"lblRoot\">" + String(L.html || "") + "</div>";
      await pw.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(html));
      await new Promise((res, rej) => pw.webContents.print(
        { silent: true, deviceName: printer, printBackground: true, landscape: false, margins: { marginType: "none" }, pageSize: { width: Math.round(w * 1000), height: Math.round(h * 1000) } },
        (ok, why) => (ok ? res() : rej(new Error(why || "štampač nije prihvatio posao")))));
      n++;
    } finally { try { pw.destroy(); } catch (e) { /* ignoriši */ } }
  }
  return { ok: true, n };
}

/* ---------- automatsko ažuriranje (GitHub Releases) ---------- */
function setupUpdater() {
  if (!app.isPackaged) return;
  try {
    updater = require("electron-updater").autoUpdater;
    updater.autoDownload = true;
    updater.autoInstallOnAppQuit = true;
    updater.on("update-available", (i) => { updMsg = "Preuzimam verziju " + i.version + "…"; });
    updater.on("update-not-available", () => { updMsg = "Imaš najnoviju verziju."; });
    updater.on("error", (e) => { updMsg = "Provera ažuriranja nije uspela (nema interneta?)."; });
    updater.on("update-downloaded", async (i) => {
      updMsg = "Verzija " + i.version + " je spremna.";
      const r = await dialog.showMessageBox(win, { type: "info", buttons: ["Ažuriraj i pokreni ponovo", "Kasnije"], defaultId: 0, cancelId: 1,
        title: "Nova verzija", message: "Dostupna je nova verzija programa (" + i.version + ").", detail: "Podaci ostaju netaknuti. Ako izabereš „Kasnije“, program se ažurira pri sledećem zatvaranju." });
      if (r.response === 0) { core.flush(); updater.quitAndInstall(); }
    });
    setTimeout(() => updater.checkForUpdates().catch(() => {}), 5000);
  } catch (e) { updater = null; }
}
async function checkUpdate() {
  if (!updater) return "Ažuriranje radi samo u instaliranom programu.";
  updMsg = "Proveravam…";
  try { await updater.checkForUpdates(); } catch (e) { return "Provera ažuriranja nije uspela (nema interneta?)."; }
  return updMsg;
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) app.quit();
else {
  app.on("second-instance", () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    core = new Core(dataDir(), { version: app.getVersion() });
    const reset = path.join(core.dir, "reset-lozinke.txt");
    if (fs.existsSync(reset)) { core.backupNow("pre-reseta-lozinke"); core.handle("auth.resetOwner"); fs.unlinkSync(reset); core.flush(); }
    core.autoBackup();
    ipcMain.handle("wd", async (e, op, a) => {
      if (op === "file.save") { core.need(); return saveFile(a); }
      if (op === "app.openBackups") { core.owner(); return shell.openPath(core.backupDir); }
      if (op === "app.backupNow") { core.owner(); core.snapshot(); return core.backupInfo(); }
      if (op === "app.backupInfo") { core.owner(); return core.backupInfo(); }
      if (op === "app.pickMirror") {
        core.owner();
        const r = await dialog.showOpenDialog(win, { title: "Dodatni folder za rezervne kopije", properties: ["openDirectory", "createDirectory"] });
        if (!r.canceled && r.filePaths[0]) core.setMirror(r.filePaths[0]);
        return core.backupInfo();
      }
      if (op === "app.clearMirror") { core.owner(); core.setMirror(""); return core.backupInfo(); }
      if (op === "app.printers") { core.need(); const l = await win.webContents.getPrintersAsync(); return l.map((p) => ({ name: p.name, isDefault: !!p.isDefault })); }
      if (op === "app.printLabels") { core.need(); return printLabels(a); }
      if (op === "app.update") { core.owner(); return checkUpdate(); }
      if (op === "app.logout") { core.handle("auth.logout"); win.webContents.reload(); return true; }
      return core.handle(op, a);
    });
    setInterval(() => { try { core.snapshot(); } catch (e) { /* ne ruši program */ } }, 30 * 60 * 1000);
    createWindow();
    setupUpdater();
    app.on("activate", () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
  });
  app.on("before-quit", () => { if (core) { core.flush(); try { core.snapshot(); } catch (e) { /* ignoriši */ } } });
  app.on("window-all-closed", () => { if (core) core.flush(); app.quit(); });
}
