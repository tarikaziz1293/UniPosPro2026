// ═══════════════════════════════════════════════════════════════
// UniPOS Pro — Firebase Auth + Firestore Sync (Production)
// ═══════════════════════════════════════════════════════════════
// Features:
//  ✅ Google Gmail login (popup, no copy-paste)
//  ✅ Email + Password register/login
//  ✅ Same data across ALL devices for same account
//  ✅ Auto-save to Firestore (realtime)
//  ✅ XLSX export to Google Drive for recovery
//  ✅ Offline support (Firestore cache)
// ═══════════════════════════════════════════════════════════════

import { initializeApp, getApps }             from "firebase/app";
import {
  getAuth, onAuthStateChanged, signOut,
  GoogleAuthProvider, signInWithPopup,
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  updateProfile,
  type User,
}                                              from "firebase/auth";
import {
  getFirestore, doc, setDoc, getDoc,
  enableIndexedDbPersistence,
}                                              from "firebase/firestore";
import { firebaseConfig }                      from "./firebaseConfig";
import * as XLSX                               from "xlsx";

// ─── Admin contact shown on the pending-approval screen ────────
export const ADMIN_CONTACT_EMAIL = "tarikaziz815@gmail.com";

// ─── Init ─────────────────────────────────────────────────────
const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db   = getFirestore(app);

// Enable offline persistence (works even without internet)
enableIndexedDbPersistence(db).catch(() => {/* multi-tab: ignore */});

// ─── Types ────────────────────────────────────────────────────
export interface AppUser {
  uid:     string;
  email:   string;
  name:    string;
  picture: string;
  status:  "pending" | "approved";
}

// ─── Approval status: read existing, or create as "pending" on first sign-in ──
// Stored at users/{uid} (a top-level doc, separate from users/{uid}/data/appData)
// so it's easy to find and edit by hand in the Firebase console.
async function getOrCreateStatus(uid: string, email: string, name: string): Promise<"pending" | "approved"> {
  const ref = doc(db, "users", uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists() && snap.data()?.status) {
      return snap.data()!.status === "approved" ? "approved" : "pending";
    }
  } catch (e) {
    console.error("Status read failed:", e);
    // If we can't even read, fail safe to pending rather than crashing the app.
    return "pending";
  }
  // First time we're seeing this uid — create the status doc as pending.
  // Plain setDoc (no merge) so this is unambiguously a CREATE for security rules.
  try {
    await setDoc(ref, { email, name, status: "pending", createdAt: Date.now() });
  } catch (e) {
    console.error("Status create failed:", e);
  }
  return "pending";
}

// ─── Auth state listener (call once in App) ───────────────────
export function onAuthChange(cb: (user: AppUser | null) => void): () => void {
  return onAuthStateChanged(auth, async (fbUser: User | null) => {
    if (!fbUser) { cb(null); return; }
    const name = fbUser.displayName || fbUser.email?.split("@")[0] || "User";
    const status = await getOrCreateStatus(fbUser.uid, fbUser.email || "", name);
    cb({
      uid:     fbUser.uid,
      email:   fbUser.email || "",
      name,
      picture: fbUser.photoURL || "",
      status,
    });
  });
}

// ─── Google Login (popup) ─────────────────────────────────────
export async function loginWithGoogle(): Promise<AppUser | null> {
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const result = await signInWithPopup(auth, provider);
    const u = result.user;
    const name = u.displayName || "";
    const status = await getOrCreateStatus(u.uid, u.email || "", name);
    return { uid: u.uid, email: u.email || "", name, picture: u.photoURL || "", status };
  } catch (e: any) {
    if (e.code === "auth/popup-closed-by-user") return null;
    throw e;
  }
}

// ─── Email Register ───────────────────────────────────────────
export async function registerWithEmail(name: string, email: string, password: string): Promise<AppUser | null> {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName: name });
  const status = await getOrCreateStatus(cred.user.uid, email, name);
  return { uid: cred.user.uid, email, name, picture: "", status };
}

// ─── Email Login ──────────────────────────────────────────────
export async function loginWithEmail(email: string, password: string): Promise<AppUser | null> {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  const u = cred.user;
  const name = u.displayName || email.split("@")[0];
  const status = await getOrCreateStatus(u.uid, u.email || email, name);
  return { uid: u.uid, email: u.email || "", name, picture: u.photoURL || "", status };
}

// ─── Logout ───────────────────────────────────────────────────
export async function logout(): Promise<void> {
  await signOut(auth);
}

// ─── Firestore: Save app data ─────────────────────────────────
export async function saveData(uid: string, appData: object): Promise<boolean> {
  try {
    await setDoc(doc(db, "users", uid, "data", "appData"), {
      payload:   JSON.stringify(appData),
      updatedAt: Date.now(),
    });
    return true;
  } catch (e) {
    console.error("Firestore save error:", e);
    return false;
  }
}

// ─── Firestore: Load app data ─────────────────────────────────
export async function loadData(uid: string): Promise<object | null> {
  try {
    const snap = await getDoc(doc(db, "users", uid, "data", "appData"));
    if (!snap.exists()) return null;
    const raw = snap.data()?.payload;
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    console.error("Firestore load error:", e);
    return null;
  }
}

// ─── XLSX Export (download locally) ──────────────────────────
export function exportXlsx(appData: any): void {
  const wb = XLSX.utils.book_new();

  // Inventory sheet
  const inv = (appData.inventory || []).map((p: any) => {
    const qty = (p.colors || []).reduce((s: number, c: any) =>
      s + Object.values(c.sizeQtys || {}).reduce((a: any, b: any) => Number(a) + Number(b), 0), 0);
    return { ID: p.id, Title: p.title, Brand: p.brandName, SKU: p.skuId, Category: p.category, Department: p.department, MRP: p.mrp, Purchase: p.purchaseValue, TotalStock: qty, MinStock: p.minimumStock };
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(inv), "Inventory");

  // Sales Invoices
  const sales = (appData.salesInvoices || []).map((inv: any) => ({
    ID: inv.id, Date: inv.date, Client: inv.client,
    Items: (inv.items || []).map((i: any) => `${i.name} x${i.qty}`).join("; "),
    Total: inv.total, Status: inv.status, Channel: inv.channel,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sales), "Sales Invoices");

  // Purchase Invoices
  const purchases = (appData.purchaseInvoices || []).map((inv: any) => ({
    ID: inv.id, Date: inv.date, Supplier: inv.supplier,
    Items: (inv.items || []).map((i: any) => `${i.name} x${i.qty}`).join("; "),
    Total: inv.total, Status: inv.status,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(purchases), "Purchase Invoices");

  // Clients
  const clients = (appData.clients || []).map((c: any) => ({
    Name: c.name, Shop: c.shopName, Proprietor: c.proprietor, Phone: c.phone,
    Email: c.email, Balance: c.balance, TotalInvoiced: c.totalInvoiced, TotalPaid: c.totalPaid, CreditLimit: c.credit,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(clients), "Clients");

  // Expenses
  const expenses = (appData.expenses || []).map((e: any) => ({
    Date: e.date, Category: e.category, Description: e.description,
    Amount: e.amount, PaymentMethod: e.paymentMethod,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(expenses), "Expenses");

  // Cashflow
  const cashflow = (appData.cashflows || []).map((c: any) => ({
    Date: c.date, Type: c.type, Category: c.category, Description: c.description, Amount: c.amount,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(cashflow), "Cash Flow");

  XLSX.writeFile(wb, `UniPOS_Backup_${new Date().toISOString().split("T")[0]}.xlsx`);
}

// ─── Google Drive XLSX Upload ─────────────────────────────────
// Uses Google Identity Services token (obtained after Google login)
// This uploads the XLSX file to user's own Google Drive
export async function uploadXlsxToDrive(appData: any): Promise<boolean> {
  try {
    // Get current Google access token via Firebase
    const currentUser = auth.currentUser;
    if (!currentUser) return false;

    // Re-authenticate to get Google Drive token
    const provider = new GoogleAuthProvider();
    provider.addScope("https://www.googleapis.com/auth/drive.file");
    const result = await signInWithPopup(auth, provider);
    // @ts-ignore
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const accessToken = credential?.accessToken;
    if (!accessToken) return false;

    // Build XLSX
    const wb = XLSX.utils.book_new();
    const inv = (appData.inventory || []).map((p: any) => {
      const qty = (p.colors || []).reduce((s: number, c: any) =>
        s + Object.values(c.sizeQtys || {}).reduce((a: any, b: any) => Number(a) + Number(b), 0), 0);
      return { ID: p.id, Title: p.title, Brand: p.brandName, MRP: p.mrp, Stock: qty };
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(inv.length ? inv : [{}]), "Inventory");
    const sales = (appData.salesInvoices || []).map((i: any) => ({ ID: i.id, Date: i.date, Client: i.client, Total: i.total, Status: i.status }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sales.length ? sales : [{}]), "Sales");
    const wbOut = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const blob = new Blob([wbOut], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });

    // Upload to Drive
    const fileName = `UniPOS_Backup_${new Date().toISOString().split("T")[0]}.xlsx`;

    // Check if file exists
    const searchRes = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=name='${fileName}' and trashed=false&fields=files(id)`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    const searchData = await searchRes.json();
    const existingId = searchData.files?.[0]?.id;

    if (existingId) {
      await fetch(`https://www.googleapis.com/upload/drive/v3/files/${existingId}?uploadType=media`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
        body: blob,
      });
    } else {
      const form = new FormData();
      form.append("metadata", new Blob([JSON.stringify({ name: fileName, mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })], { type: "application/json" }));
      form.append("file", blob);
      await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart", {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}` },
        body: form,
      });
    }
    return true;
  } catch (e) {
    console.error("Drive XLSX upload error:", e);
    return false;
  }
}
