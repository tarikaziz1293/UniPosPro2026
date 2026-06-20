// ═══════════════════════════════════════════════════════════════
// UniPOS Pro — Google Drive Sync & Auth Module (Production)
// ═══════════════════════════════════════════════════════════════

const CLIENT_ID = "252292177505-2683shr2ouoq2jk1j12hrds0jp8i61bk.apps.googleusercontent.com";
const CLIENT_SECRET = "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";
const REDIRECT_URI = "urn:ietf:wg:oauth:2.0:oob";
const SCOPES = [
  "https://www.googleapis.com/auth/drive.file",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
].join(" ");

const DATA_FILE_NAME   = "unipos_pro_data.json";
const BACKUP_CSV_NAME  = "unipos_pro_backup.csv";
const TOKEN_KEY        = "unipos_token_v2";
const USER_KEY         = "unipos_user_v2";

export interface GToken { access_token: string; refresh_token: string; expiry: number; }
export interface GUser  { email: string; name: string; picture: string; }

// ─── Token helpers ────────────────────────────────────────────
export function getToken(): GToken | null {
  try { return JSON.parse(localStorage.getItem(TOKEN_KEY) || "null"); } catch { return null; }
}
function setToken(t: GToken) { localStorage.setItem(TOKEN_KEY, JSON.stringify(t)); }
export function clearAuth() { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); }
export function getUser(): GUser | null {
  try { return JSON.parse(localStorage.getItem(USER_KEY) || "null"); } catch { return null; }
}
function setUser(u: GUser) { localStorage.setItem(USER_KEY, JSON.stringify(u)); }

export function isLoggedIn(): boolean {
  const t = getToken();
  return !!(t && (Date.now() < t.expiry - 30000 || t.refresh_token));
}

// ─── Refresh ──────────────────────────────────────────────────
export async function refreshToken(): Promise<string | null> {
  const t = getToken();
  if (!t?.refresh_token) return null;
  try {
    const r = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: CLIENT_ID, client_secret: CLIENT_SECRET, refresh_token: t.refresh_token, grant_type: "refresh_token" }),
    });
    const d = await r.json();
    if (d.access_token) { setToken({ ...t, access_token: d.access_token, expiry: Date.now() + d.expires_in * 1000 }); return d.access_token; }
    return null;
  } catch { return null; }
}

export async function getValidToken(): Promise<string | null> {
  const t = getToken();
  if (!t) return null;
  if (Date.now() < t.expiry - 30000) return t.access_token;
  return await refreshToken();
}

// ─── OAuth URL ────────────────────────────────────────────────
export function getAuthUrl(): string {
  return "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({
    client_id: CLIENT_ID, redirect_uri: REDIRECT_URI, response_type: "code",
    scope: SCOPES, access_type: "offline", prompt: "consent select_account",
  });
}

// ─── Login with code ──────────────────────────────────────────
export async function loginWithCode(code: string): Promise<GUser | null> {
  try {
    const r = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: CLIENT_ID, client_secret: CLIENT_SECRET, redirect_uri: REDIRECT_URI, grant_type: "authorization_code" }),
    });
    const d = await r.json();
    if (!d.access_token) return null;
    setToken({ access_token: d.access_token, refresh_token: d.refresh_token, expiry: Date.now() + d.expires_in * 1000 });
    const ur = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", { headers: { Authorization: `Bearer ${d.access_token}` } });
    const user: GUser = await ur.json();
    setUser(user);
    return user;
  } catch { return null; }
}

// ─── Drive helpers ────────────────────────────────────────────
async function findFile(token: string, name: string): Promise<string | null> {
  try {
    const r = await fetch(`https://www.googleapis.com/drive/v3/files?q=name='${name}' and trashed=false&fields=files(id)`, { headers: { Authorization: `Bearer ${token}` } });
    const d = await r.json();
    return d.files?.[0]?.id || null;
  } catch { return null; }
}

// ─── Save JSON ────────────────────────────────────────────────
export async function saveData(appData: object): Promise<boolean> {
  const token = await getValidToken();
  if (!token) return false;
  try {
    const fileId = await findFile(token, DATA_FILE_NAME);
    const blob = new Blob([JSON.stringify(appData, null, 2)], { type: "application/json" });
    if (fileId) {
      const r = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`, { method: "PATCH", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: blob });
      return r.ok;
    } else {
      const form = new FormData();
      form.append("metadata", new Blob([JSON.stringify({ name: DATA_FILE_NAME, mimeType: "application/json" })], { type: "application/json" }));
      form.append("file", blob);
      const r = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form });
      return r.ok;
    }
  } catch { return false; }
}

// ─── Load JSON ────────────────────────────────────────────────
export async function loadData(): Promise<object | null> {
  const token = await getValidToken();
  if (!token) return null;
  try {
    const fileId = await findFile(token, DATA_FILE_NAME);
    if (!fileId) return null;
    const r = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) return null;
    return await r.json();
  } catch { return null; }
}

// ─── CSV escape helper ────────────────────────────────────────
function csvRow(cols: any[]): string {
  return cols.map(v => {
    const s = v == null ? "" : String(v);
    return s.includes(",") || s.includes('"') || s.includes("\n") ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(",") + "\r\n";
}

// ─── Export CSV backup to Drive ───────────────────────────────
export async function exportCsvToDrive(appData: any): Promise<boolean> {
  const token = await getValidToken();
  if (!token) return false;
  try {
    let csv = "";

    // ── Inventory ──
    csv += "=== INVENTORY ===\r\n";
    csv += csvRow(["ID","Title","Brand","SKU","Category","Sub","Dept","MRP","Purchase","Dealer","TotalStock","MinStock"]);
    (appData.inventory || []).forEach((p: any) => {
      const qty = (p.colors || []).reduce((s: number, c: any) => s + Object.values(c.sizeQtys || {}).reduce((a: any, b: any) => Number(a) + Number(b), 0), 0);
      csv += csvRow([p.id, p.title, p.brandName, p.skuId, p.category, p.subcategory, p.department, p.mrp, p.purchaseValue, p.dealerPrice, qty, p.minimumStock]);
    });
    csv += "\r\n";

    // ── Sales Invoices ──
    csv += "=== SALES INVOICES ===\r\n";
    csv += csvRow(["ID","Date","Client","Items","Total","Status","Channel"]);
    (appData.salesInvoices || []).forEach((inv: any) => {
      const items = (inv.items || []).map((i: any) => `${i.name} x${i.qty}`).join("; ");
      csv += csvRow([inv.id, inv.date, inv.client, items, inv.total, inv.status, inv.channel]);
    });
    csv += "\r\n";

    // ── Purchase Invoices ──
    csv += "=== PURCHASE INVOICES ===\r\n";
    csv += csvRow(["ID","Date","Supplier","Items","Total","Status"]);
    (appData.purchaseInvoices || []).forEach((inv: any) => {
      const items = (inv.items || []).map((i: any) => `${i.name} x${i.qty}`).join("; ");
      csv += csvRow([inv.id, inv.date, inv.supplier, items, inv.total, inv.status]);
    });
    csv += "\r\n";

    // ── Clients ──
    csv += "=== CLIENTS ===\r\n";
    csv += csvRow(["Name","Shop","Proprietor","Phone","Email","Balance","TotalInvoiced","TotalPaid","CreditLimit"]);
    (appData.clients || []).forEach((c: any) => {
      csv += csvRow([c.name, c.shopName, c.proprietor, c.phone, c.email, c.balance, c.totalInvoiced, c.totalPaid, c.credit]);
    });
    csv += "\r\n";

    // ── Expenses ──
    csv += "=== EXPENSES ===\r\n";
    csv += csvRow(["Date","Category","Description","Amount","PaymentMethod"]);
    (appData.expenses || []).forEach((e: any) => {
      csv += csvRow([e.date, e.category, e.description, e.amount, e.paymentMethod]);
    });
    csv += "\r\n";

    // ── Cashflows ──
    csv += "=== CASHFLOW ===\r\n";
    csv += csvRow(["Date","Type","Category","Description","Amount"]);
    (appData.cashflows || []).forEach((c: any) => {
      csv += csvRow([c.date, c.type, c.category, c.description, c.amount]);
    });

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const fileId = await findFile(token, BACKUP_CSV_NAME);
    if (fileId) {
      const r = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`, { method: "PATCH", headers: { Authorization: `Bearer ${token}`, "Content-Type": "text/csv" }, body: blob });
      return r.ok;
    } else {
      const form = new FormData();
      form.append("metadata", new Blob([JSON.stringify({ name: BACKUP_CSV_NAME, mimeType: "text/csv" })], { type: "application/json" }));
      form.append("file", blob);
      const r = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form });
      return r.ok;
    }
  } catch (e) { console.error("CSV export failed:", e); return false; }
}
