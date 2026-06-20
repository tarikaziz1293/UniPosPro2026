import React, { useState, useRef, useCallback, useMemo, useEffect } from "react";
import {
  onAuthChange, loginWithGoogle, loginWithEmail, registerWithEmail,
  logout, saveData, loadData, exportXlsx, uploadXlsxToDrive,
  ADMIN_CONTACT_EMAIL,
  type AppUser,
} from "./firebaseSync";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

// ═══════════════════════════════════════════════════════════════════════════════
// CONSTANTS & SEED DATA
// ═══════════════════════════════════════════════════════════════════════════════

const today = new Date().toISOString().split("T")[0];

const SIZES = ["XS","S","M","L","XL","XXL","3XL","4XL","One Size"];
const DEPARTMENTS = ["Men","Women","Unisex","Kids","Boys","Girls"];
const QTY_UNITS = ["PCS","BOX","CARTOON","DOZEN"];
const PRESET_COLORS = [
  { name:"Black", hex:"#1a1a1a" },{ name:"White", hex:"#f5f5f5" },
  { name:"Navy", hex:"#1e3a5f" },{ name:"Red", hex:"#dc2626" },
  { name:"Royal Blue", hex:"#2563eb" },{ name:"Sky Blue", hex:"#38bdf8" },
  { name:"Forest Green", hex:"#166534" },{ name:"Olive", hex:"#65a30d" },
  { name:"Maroon", hex:"#7f1d1d" },{ name:"Burgundy", hex:"#881337" },
  { name:"Grey", hex:"#6b7280" },{ name:"Charcoal", hex:"#374151" },
  { name:"Beige", hex:"#d4b896" },{ name:"Camel", hex:"#c2956c" },
  { name:"Brown", hex:"#78350f" },{ name:"Orange", hex:"#ea580c" },
  { name:"Yellow", hex:"#eab308" },{ name:"Pink", hex:"#ec4899" },
  { name:"Purple", hex:"#7c3aed" },{ name:"Teal", hex:"#0f766e" },
];
const CATEGORIES = {
  "Apparel":["T-Shirts","Shirts","Hoodies","Jackets","Trousers","Jeans","Shorts","Dresses","Skirts","Suits","Activewear","Innerwear","Sleepwear"],
  "Footwear":["Sneakers","Formal Shoes","Sandals","Boots","Loafers","Sports Shoes","Slippers"],
  "Accessories":["Bags","Wallets","Belts","Watches","Sunglasses","Hats & Caps","Scarves","Jewelry"],
  "Electronics":["Phones","Earphones","Chargers","Cables","Cases & Covers","Smartwatches"],
  "Home & Living":["Bedding","Towels","Curtains","Cushions","Kitchen","Decor"],
  "Beauty & Care":["Skincare","Haircare","Fragrances","Cosmetics"],
};
const SUPPLIERS_LIST = ["TechSupply Co","LeatherCraft","SportsGear Ltd","HomeBase Inc","PaperWorks","FashionHub","GlobalTextile","StyleMakers"];
const MAIN_MATERIALS = ["Cotton 100%","Polyester 100%","Cotton-Polyester Blend","Wool","Linen","Silk","Denim","Nylon","Spandex","Fleece","Leather","Faux Leather","Canvas","Mesh","Velvet","Rayon","Bamboo","Viscose"];

const SEED_PRODUCTS = [
  { id:1, title:"Premium Cotton Polo", brandName:"Ralph & Co.", styleCode:"RC-POLO-001", category:"Apparel", subcategory:"T-Shirts", department:"Men", supplier:"GlobalTextile", skuId:"RAL-AP-3412", purchaseValue:"1800.00", dealerPrice:"3200.00", mrp:"5999.00", packagingCost:"150.00", mainMaterial:"Cotton 100%", otherMaterial:"", description:"Classic polo shirt.", selectedSizes:["S","M","L","XL","XXL"], qtyUnit:"PCS", minimumStock:10, thumbnail:null,
    colors:[{ name:"Navy", hex:"#1e3a5f", images:[], sizeQtys:{S:12,M:20,L:18,XL:15,XXL:8} },{ name:"White", hex:"#f5f5f5", images:[], sizeQtys:{S:10,M:22,L:16,XL:12,XXL:6} }]},
  { id:2, title:"Classic Denim Jacket", brandName:"UrbanEdge", styleCode:"UE-DEN-204", category:"Apparel", subcategory:"Jackets", department:"Unisex", supplier:"FashionHub", skuId:"URB-AP-7821", purchaseValue:"3800.00", dealerPrice:"7500.00", mrp:"14999.00", packagingCost:"250.00", mainMaterial:"Denim", otherMaterial:"", description:"Rugged denim jacket.", selectedSizes:["S","M","L","XL"], qtyUnit:"PCS", minimumStock:5, thumbnail:null,
    colors:[{ name:"Charcoal", hex:"#374151", images:[], sizeQtys:{S:8,M:14,L:11,XL:7} },{ name:"Sky Blue", hex:"#38bdf8", images:[], sizeQtys:{S:6,M:10,L:9,XL:5} }]},
  { id:3, title:"Leather Tote Bag", brandName:"Craft&Co", styleCode:"CC-BAG-088", category:"Accessories", subcategory:"Bags", department:"Women", supplier:"LeatherCraft", skuId:"CRA-AC-5530", purchaseValue:"4200.00", dealerPrice:"8800.00", mrp:"17999.00", packagingCost:"300.00", mainMaterial:"Leather", otherMaterial:"Metal Zips", description:"Genuine leather tote.", selectedSizes:["One Size"], qtyUnit:"PCS", minimumStock:8, thumbnail:null,
    colors:[{ name:"Brown", hex:"#78350f", images:[], sizeQtys:{"One Size":25} },{ name:"Black", hex:"#1a1a1a", images:[], sizeQtys:{"One Size":30} },{ name:"Camel", hex:"#c2956c", images:[], sizeQtys:{"One Size":18} }]},
  { id:4, title:"Running Sneakers Pro", brandName:"SwiftRun", styleCode:"SR-SNK-412", category:"Footwear", subcategory:"Sneakers", department:"Unisex", supplier:"SportsGear Ltd", skuId:"SWI-FW-9912", purchaseValue:"5500.00", dealerPrice:"11000.00", mrp:"21999.00", packagingCost:"400.00", mainMaterial:"Mesh", otherMaterial:"", description:"High-performance running sneakers.", selectedSizes:["S","M","L","XL"], qtyUnit:"PCS", minimumStock:6, thumbnail:null,
    colors:[{ name:"Black", hex:"#1a1a1a", images:[], sizeQtys:{S:10,M:18,L:14,XL:8} },{ name:"Royal Blue", hex:"#2563eb", images:[], sizeQtys:{S:8,M:15,L:12,XL:6} }]},
  { id:5, title:"Wireless Earphones X1", brandName:"SonicPeak", styleCode:"SP-EAR-X1", category:"Electronics", subcategory:"Earphones", department:"Unisex", supplier:"TechSupply Co", skuId:"SON-EL-2241", purchaseValue:"2200.00", dealerPrice:"4800.00", mrp:"9999.00", packagingCost:"200.00", mainMaterial:"Nylon", otherMaterial:"", description:"Premium wireless earphones.", selectedSizes:["One Size"], qtyUnit:"BOX", minimumStock:15, thumbnail:null,
    colors:[{ name:"Black", hex:"#1a1a1a", images:[], sizeQtys:{"One Size":45} },{ name:"White", hex:"#f5f5f5", images:[], sizeQtys:{"One Size":38} }]},
];

const STOCK_HISTORY_MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const STOCK_HISTORY = STOCK_HISTORY_MONTHS.map(m => ({
  month: m,
  stockIn: Math.floor(Math.random()*200)+80,
  stockOut: Math.floor(Math.random()*150)+40,
}));

const INIT = {
  inventory: SEED_PRODUCTS,
  clients: [
    { id:1, name:"Apex Retail Group", shopName:"Apex Retail Group", proprietor:"Arif Hossain", contactName:"Rafiq Ahmed", email:"accounts@apex.com", phone:"555-0101", address:"123 Commerce St, Dhaka", balance:4250, totalInvoiced:220000, totalPaid:215750, credit:10000, lastPaymentDate:"2026-05-10", lastSalesDate:"2026-05-18", nextPaymentDate:"2026-06-01", ledger:[
      { date:"2026-05-01", desc:"Sales", ref:"INV-001", debit:120000, credit:0 },
      { date:"2026-05-10", desc:"Payment", ref:"CM-001", debit:0, credit:115750 },
      { date:"2026-05-18", desc:"Sales", ref:"INV-003", debit:99990, credit:0 },
    ]},
    { id:2, name:"StyleHub Online", shopName:"StyleHub Online", proprietor:"Nadia Islam", contactName:"Sadia Parvin", email:"billing@stylehub.io", phone:"555-0202", address:"456 Digital Ave, Chittagong", balance:1800, totalInvoiced:91795, totalPaid:89995, credit:5000, lastPaymentDate:"2026-05-12", lastSalesDate:"2026-05-19", nextPaymentDate:"2026-06-05", ledger:[
      { date:"2026-05-12", desc:"Sales", ref:"INV-002", debit:89995, credit:0 },
      { date:"2026-05-12", desc:"Payment", ref:"CM-002", debit:0, credit:88195 },
    ]},
    { id:3, name:"Local Grocery Mart", shopName:"Local Grocery Mart", proprietor:"Kamal Uddin", contactName:"Joe Smith", email:"joe@localgrocery.com", phone:"555-0303", address:"789 Main Rd, Sylhet", balance:0, totalInvoiced:175992, totalPaid:175992, credit:2000, lastPaymentDate:"2026-05-20", lastSalesDate:"2026-05-20", nextPaymentDate:"", ledger:[
      { date:"2026-05-20", desc:"Sales", ref:"INV-004", debit:175992, credit:0 },
      { date:"2026-05-20", desc:"Payment", ref:"CM-003", debit:0, credit:175992 },
    ]},
  ],
  suppliers: [
    { id:1, name:"TechSupply Co", email:"orders@techsupply.com", phone:"555-1001", balance:3200, terms:"Net 30" },
    { id:2, name:"LeatherCraft", email:"sales@leathercraft.com", phone:"555-1002", balance:800, terms:"Net 15" },
    { id:3, name:"SportsGear Ltd", email:"b2b@sportsgear.com", phone:"555-1003", balance:0, terms:"Net 30" },
    { id:4, name:"HomeBase Inc", email:"wholesale@homebase.com", phone:"555-1004", balance:1450, terms:"Net 45" },
  ],
  salesInvoices: [
    { id:"INV-001", date:today, client:"Apex Retail Group", items:[{ name:"Wireless Earphones X1", qty:10, price:9999 }], total:99990, status:"Paid", channel:"In-Store" },
    { id:"INV-002", date:today, client:"StyleHub Online", items:[{ name:"Leather Tote Bag", qty:5, price:17999 }], total:89995, status:"Unpaid", channel:"Daraz" },
    { id:"INV-003", date:today, client:"Apex Retail Group", items:[{ name:"Premium Cotton Polo", qty:20, price:5999 }], total:119980, status:"Paid", channel:"Website" },
    { id:"INV-004", date:today, client:"Local Grocery Mart", items:[{ name:"Running Sneakers Pro", qty:8, price:21999 }], total:175992, status:"Unpaid", channel:"Bulk" },
  ],
  purchaseInvoices: [
    { id:"PINV-001", date:today, supplier:"TechSupply Co", items:[{ name:"Wireless Earphones X1", qty:50, cost:2200 }], total:110000, status:"Unpaid" },
    { id:"PINV-002", date:today, supplier:"LeatherCraft", items:[{ name:"Leather Tote Bag", qty:30, cost:4200 }], total:126000, status:"Paid" },
  ],
  purchaseOrders: [
    { id:"PO-001", date:today, supplier:"SportsGear Ltd", items:[{ name:"Running Sneakers Pro", qty:20, cost:5500 }], total:110000, status:"Pending" },
  ],
  expenses: [
    { id:1, date:today, category:"Rent", description:"Monthly store rent", amount:25000, paymentMethod:"Bank Transfer" },
    { id:2, date:today, category:"Utilities", description:"Electricity & Internet", amount:3200, paymentMethod:"Auto-debit" },
    { id:3, date:today, category:"Marketing", description:"Social media ads", amount:4500, paymentMethod:"Credit Card" },
    { id:4, date:today, category:"Salaries", description:"Staff wages", amount:68000, paymentMethod:"Bank Transfer" },
  ],
  cashflows: [
    { id:1, date:today, type:"Inflow", category:"Sales", description:"Daily sales", amount:230000 },
    { id:2, date:today, type:"Outflow", category:"Supplier Payment", description:"LeatherCraft payment", amount:36000 },
    { id:3, date:today, type:"Inflow", category:"AR Collection", description:"Apex partial payment", amount:100000 },
    { id:4, date:today, type:"Outflow", category:"Expense", description:"Rent payment", amount:25000 },
  ],
  supplies: [
    { id:1, name:"Thermal Paper Rolls", qty:24, unit:"rolls", cost:25, reorder:10 },
    { id:2, name:"Packaging Bags", qty:500, unit:"pcs", cost:1.5, reorder:100 },
    { id:3, name:"Printer Ink Cartridge", qty:3, unit:"pcs", cost:180, reorder:2 },
    { id:4, name:"Barcode Labels", qty:1200, unit:"labels", cost:0.5, reorder:200 },
  ],
  supplyUsages: [],
  salesReturns: [],
  purchaseReturns: [],
  loans: [],
  investments: [],
  fixedAssets: [],
  expenseCategories: [
    { id:1, name:"Rent", subcategories:["Office Rent","Warehouse Rent","Shop Rent"] },
    { id:2, name:"Utilities", subcategories:["Electricity","Internet","Water","Gas"] },
    { id:3, name:"Marketing", subcategories:["Social Media Ads","Print Media","Events","Promotions"] },
    { id:4, name:"Salaries", subcategories:["Staff Wages","Bonuses","Allowances"] },
    { id:5, name:"Supplies", subcategories:["Office Supplies","Packaging","Printing"] },
    { id:6, name:"Insurance", subcategories:["Property Insurance","Liability Insurance"] },
    { id:7, name:"Maintenance", subcategories:["Equipment Repair","Building Maintenance"] },
    { id:8, name:"Other", subcategories:["Miscellaneous"] },
  ],
  businessInfo: { companyName:"UniPOS Business", slogan:"", logo:null, address:"", contactNo:"", altContactNo:"", email:"", altEmail:"", website:"", facebook:"", instagram:"", youtube:"", tiktok:"", whatsapp:"", darazStore:"", tradeId:"", taxId:"", bankName:"", bankAccount:"", bankBranch:"", deliveryPartner:"", returnPolicy:"", businessHours:"", founded:"" },
  users: [
    { id:1, name:"Admin User", email:"admin@unipos.com", role:"Admin", status:"Active" },
  ],
  currentUser: { id:1, name:"Admin User", email:"admin@unipos.com", role:"Admin" },
};

// ═══════════════════════════════════════════════════════════════════════════════
// THEME (from Inventory_POS)
// ═══════════════════════════════════════════════════════════════════════════════

// ── Theme mode store (module-level so all components share it) ──
let _themeMode: "dark"|"white"|"matte" = (() => {
  try { return (localStorage.getItem("unipos_theme") as any) || "dark"; } catch { return "dark"; }
})();
let _themeListeners: Array<()=>void> = [];
function getThemeMode() { return _themeMode; }
function setThemeMode(m: "dark"|"white"|"matte") {
  _themeMode = m;
  T = buildTheme(m); // keep the module-level T in sync so non-hook components (most of the app) re-render with correct colors too
  // glassCard is now a function — always reads T at call time, no refresh needed
  try { localStorage.setItem("unipos_theme", m); } catch {}
  _themeListeners.forEach(fn => fn());
}
function useThemeMode() {
  const [mode, setMode] = React.useState(_themeMode);
  React.useEffect(() => {
    const fn = () => setMode(_themeMode);
    _themeListeners.push(fn);
    return () => { _themeListeners = _themeListeners.filter(f=>f!==fn); };
  }, []);
  return mode;
}

function buildTheme(mode: "dark"|"white"|"matte") {
  if (mode === "white") return {
    // ── THEME 1: Black/White — Pure Minimal, Eye-Soothing ──
    // Crisp white backgrounds, near-black text, graphite accents.
    // Every card, section, sidebar is a shade of warm white/pearl.
    bg:"#f5f5f5", surface:"#efefef", card:"#ffffff", cardHover:"#f7f7f7",
    border:"#d9d9d9", borderAccent:"#bbbbbb",
    primary:"#111111", primaryGlow:"#11111115",
    accent:"#444444", accentGlow:"#44444420",
    success:"#1a7a4a", successGlow:"#1a7a4a18",
    danger:"#b91c1c", dangerGlow:"#b91c1c18",
    purple:"#4b3fa0", warning:"#a16207",
    text:"#111111", muted:"#444444", dim:"#888888",
    font:"'Nunito Sans','Lexend',sans-serif",
    mono:"'JetBrains Mono','Fira Code',monospace",
  };
  if (mode === "matte") return {
    // ── THEME 2: Sea Blue — Teal + Aqua Coastal Palette ──
    // Deep teal backgrounds, aqua highlights, seafoam cards.
    // Think: deep ocean floor, nautical dashboard.
    bg:"#0a2233", surface:"#0d2d42", card:"#0f3552", cardHover:"#144060",
    border:"#1a5070", borderAccent:"#1e6b95",
    primary:"#00b4d8", primaryGlow:"#00b4d820",
    accent:"#48cae4", accentGlow:"#48cae420",
    success:"#06d6a0", successGlow:"#06d6a020",
    danger:"#ef476f", dangerGlow:"#ef476f20",
    purple:"#7b2d8b", warning:"#ffd166",
    text:"#caf0f8", muted:"#90e0ef", dim:"#3a7fa0",
    font:"'Nunito Sans','Lexend',sans-serif",
    mono:"'JetBrains Mono','Fira Code',monospace",
  };
  // ── THEME 3 (DEFAULT): Dark Blue — Navy Command Centre ──
  // True dark navy backgrounds, electric blue accents, slate text.
  // Think: Bloomberg terminal, BIOS admin console.
  return {
    bg:"#070e1a", surface:"#0b1526", card:"#0f1e35", cardHover:"#132540",
    border:"#1a2f4e", borderAccent:"#243d62",
    primary:"#3b82f6", primaryGlow:"#3b82f620",
    accent:"#f59e0b", accentGlow:"#f59e0b20",
    success:"#10b981", successGlow:"#10b98120",
    danger:"#ef4444", dangerGlow:"#ef444420",
    purple:"#8b5cf6", warning:"#f97316",
    text:"#c8d8f0", muted:"#6a86a8", dim:"#2d4468",
    font:"'Nunito Sans','Lexend',sans-serif",
    mono:"'JetBrains Mono','Fira Code',monospace",
  };
}

// T is a global proxy — components that need reactivity should call useT()
let T = buildTheme(_themeMode);
function useT() {
  const mode = useThemeMode();
  return buildTheme(mode);
}

const glassCard = () => ({ background:T.card, border:`1px solid ${T.border}`, borderRadius:16 });

// ═══════════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

function getProductQty(p) {
  return p.colors.reduce((s,c) => s + p.selectedSizes.reduce((ss,sz) => ss + (Number(c.sizeQtys[sz])||0), 0), 0);
}
// ── Shared stock adjustment helper ──────────────────────────────────────────
// Adjusts inventory stock for a list of line items against an inventory array.
// sign = +1 to add stock (purchases, sales returns), -1 to remove stock (sales, purchase returns).
// Matches by product name (case-insensitive). If the item carries a `color` and `size`
// (e.g. Sales Invoice / Purchase Order lines), it adjusts that exact color+size.
// Otherwise (free-text items like Purchase Invoice / Returns), it falls back to the
// product's first color and first size, same as legacy behavior.
function adjustInventoryStock(items, sign=+1) {
  return inventory => inventory.map(prod => {
    const matches = items.filter(i => (i.name||"").toLowerCase() === (prod.title||"").toLowerCase());
    if (matches.length === 0) return prod;
    let colors = prod.colors;
    matches.forEach(match => {
      const qty = Number(match.qty)||0;
      if (qty === 0) return;
      const hasColorSize = match.color && match.size;
      colors = colors.map((c, ci) => {
        if (hasColorSize) {
          if ((c.name||"").toLowerCase() !== String(match.color).toLowerCase()) return c;
          if (!(match.size in c.sizeQtys)) return c;
          return { ...c, sizeQtys: { ...c.sizeQtys, [match.size]: Math.max(0, (Number(c.sizeQtys[match.size])||0) + sign*qty) } };
        }
        // Fallback: no color/size on the line item — adjust first color's first size
        if (ci !== 0) return c;
        const sizes = Object.keys(c.sizeQtys);
        if (sizes.length === 0) return c;
        const firstSize = sizes[0];
        return { ...c, sizeQtys: { ...c.sizeQtys, [firstSize]: Math.max(0, (Number(c.sizeQtys[firstSize])||0) + sign*qty) } };
      });
    });
    return { ...prod, colors };
  });
}
function getProductPV(p) { return Number(p.purchaseValue)||0; }
function getProductDP(p) { return Number(p.dealerPrice)||0; }
function getProductMRP(p) { return Number(p.mrp)||0; }
function getStockLevel(qty, minStock=0) {
  if (qty===0) return { label:"Out of Stock", color:T.danger, bg:T.dangerGlow };
  if (minStock>0 && qty<=minStock) return { label:"Below Min", color:T.warning, bg:T.warning+"20" };
  if (qty<20) return { label:"Low Stock", color:T.accent, bg:T.accentGlow };
  if (qty<60) return { label:"In Stock", color:T.success, bg:T.successGlow };
  return { label:"Well Stocked", color:T.primary, bg:T.primaryGlow };
}
function fmtBDT(val) {
  const n = Number(val)||0;
  return "৳"+n.toLocaleString("en-BD",{ minimumFractionDigits:2, maximumFractionDigits:2 });
}
const uid = prefix => `${prefix}-${Date.now().toString(36).toUpperCase()}`;

// ═══════════════════════════════════════════════════════════════════════════════
// SHARED UI COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════════

// ─── APP LOGO COMPONENT ───────────────────────────────────────────────────────
function AppLogo({ size=36, borderRadius=10 }: { size?: number; borderRadius?: number }) {
  return (
    <img
      src="/icons/icon-512.png"
      alt="UniPOS Pro"
      style={{ width:size, height:size, borderRadius, objectFit:"cover", flexShrink:0, display:"block" }}
    />
  );
}

function Badge({ color, bg, children, style={} }) {
  return (
    <span style={{ background:bg||color+"18", color, border:`1px solid ${color}30`,
      borderRadius:6, padding:"2px 9px", fontSize:11, fontWeight:700,
      letterSpacing:0.4, display:"inline-flex", alignItems:"center", gap:4, ...style }}>
      {children}
    </span>
  );
}

function StatusBadge({ status }) {
  const map = { Paid:T.success, Unpaid:T.danger, Pending:T.accent, Partial:T.primary, Approved:T.purple, Cancelled:T.muted, Outstanding:T.warning, Clear:T.success, Active:T.success, "Over Limit":T.danger, "Low Stock":T.danger, OK:T.success };
  const color = map[status]||T.muted;
  return <Badge color={color}>{status}</Badge>;
}

function StatCard({ icon, label, value, sub, color, glow, onClick }) {
  return (
    <div onClick={onClick} style={{
      ...glassCard(), padding:"22px 24px",
      background:`linear-gradient(135deg, ${T.card} 60%, ${glow||color+"08"})`,
      position:"relative", overflow:"hidden", cursor:onClick?"pointer":"default",
      transition:"transform 0.15s, border-color 0.15s",
    }}
      onMouseEnter={e => { if(onClick){ e.currentTarget.style.transform="translateY(-2px)"; e.currentTarget.style.borderColor=color+"66"; }}}
      onMouseLeave={e => { e.currentTarget.style.transform=""; e.currentTarget.style.borderColor=T.border; }}>
      <div style={{ position:"absolute", right:-8, top:-8, fontSize:56, opacity:0.07 }}>{icon}</div>
      <div style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:2, marginBottom:10 }}>{label}</div>
      <div style={{ fontSize:26, fontWeight:900, color:color||T.text, letterSpacing:-0.5, fontFamily:T.mono }}>{value}</div>
      {sub && <div style={{ fontSize:11, color:T.dim, marginTop:6 }}>{sub}</div>}
      {onClick && <div style={{ position:"absolute", bottom:10, right:14, fontSize:11, color:color+"88", fontWeight:700 }}>View →</div>}
      <div style={{ position:"absolute", bottom:0, left:0, right:0, height:2, background:`linear-gradient(90deg, ${color}44, transparent)` }} />

    </div>
  );
}

function SortIcon({ dir }) {
  if (!dir) return <span style={{ color:T.dim, fontSize:10 }}>⇅</span>;
  return <span style={{ color:T.primary, fontSize:10 }}>{dir==="asc"?"↑":"↓"}</span>;
}

function Field({ label, required, children }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
      <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>
        {label}{required && <span style={{ color:T.danger, marginLeft:2 }}>*</span>}
      </label>
      {children}
    </div>
  );
}

const inp = () => ({
  background:T.surface, border:`1px solid ${T.border}`, borderRadius:8,
  padding:"9px 12px", color:T.text, fontSize:13, outline:"none",
  width:"100%", boxSizing:"border-box" as const, fontFamily:T.font, transition:"border-color 0.15s",
});
const sel = () => ({ ...inp(), cursor:"pointer" });
const txta = () => ({ ...inp(), resize:"vertical" as const, minHeight:90, lineHeight:1.6 });
const btn = (color?: string, outline=false, sm=false) => {
  const c = color || T.primary;
  return {
    background:outline?"transparent":c,
    color:outline?c:"#fff",
    border:`1px solid ${c}`,
    borderRadius:8,
    padding:sm?"6px 13px":"9px 18px",
    fontSize:sm?12:13,
    fontWeight:700,
    cursor:"pointer",
    display:"inline-flex",
    alignItems:"center",
    gap:5,
    transition:"all 0.15s",
    whiteSpace:"nowrap" as const,
    fontFamily:T.font,
  };
};
const pill = (active: boolean, color?: string) => {
  const c = color || T.primary;
  return {
    padding:"5px 14px", borderRadius:20, fontSize:12, fontWeight:700, cursor:"pointer",
    background:active?c:"transparent", color:active?"#fff":T.muted,
    border:`1px solid ${active?c:T.border}`, transition:"all 0.15s",
  };
};

// ─── SALES CONSTANTS (module-level so all components can access) ───────────────
const CHANNELS = ["In-Store","Daraz","Website","Bulk"];
const getChannelColors = () => ({ "In-Store":T.primary, "Daraz":T.accent, "Website":T.success, "Bulk":T.purple });
const CHANNEL_COLORS = getChannelColors; // backward compat alias — call as CHANNEL_COLORS()
const ORDER_STATUSES = ["Processing","Shipped","Completed","Cancelled","Returned","Refunded"];
const getOrderStatusColors = () => ({ Processing:T.accent, Shipped:T.primary, Completed:T.success, Cancelled:T.muted, Returned:T.warning, Refunded:T.purple });
const ORDER_STATUS_COLORS = getOrderStatusColors; // backward compat alias — call as ORDER_STATUS_COLORS()
const PAYMENT_STATUSES = ["Paid","Unpaid","Partial"];

// ─── NAV CONFIG ────────────────────────────────────────────────────────────────
const NAV = [
  { group:"Overview", items:[{ id:"dashboard", label:"Dashboard", icon:"⬡" }] },
  { group:"Sales", items:[
    { id:"sales-invoice", label:"Sales & Invoices", icon:"🧾" },
    { id:"pos", label:"POS Terminal", icon:"🖥" },
    { id:"ar", label:"Accounts Receivable", icon:"📥" },
  ]},
  { group:"Purchasing", items:[
    { id:"purchase-invoice", label:"Purchase Invoices", icon:"📋" },
    { id:"po", label:"Purchase Orders", icon:"📦" },
    { id:"ap", label:"Accounts Payable", icon:"📤" },
  ]},
  { group:"Returns", items:[
    { id:"returns", label:"Sales / Purchase Return", icon:"↩️" },
  ]},
  { group:"Inventory", items:[
    { id:"inventory", label:"Product Catalogue", icon:"🗃" },
    { id:"supplies", label:"Supplies", icon:"🔧" },
    { id:"reorder", label:"Reorder Forecast", icon:"📊" },
  ]},
  { group:"Finance", items:[
    { id:"expenses", label:"Expenses", icon:"💸" },
    { id:"fixed-assets", label:"Fixed Assets", icon:"🏗" },
    { id:"cashflow", label:"Cash Flow", icon:"💹" },
    { id:"income", label:"Income Statement", icon:"📈" },
    { id:"financial", label:"Financial Statement", icon:"🏦" },
    { id:"loans", label:"Loan & Investment", icon:"🏧" },
  ]},
  { group:"Master Data", items:[
    { id:"clients", label:"Clients", icon:"👥" },
    { id:"suppliers", label:"Suppliers", icon:"🏭" },
    { id:"expense-categories", label:"Expense Categories", icon:"🗂" },
  ]},
  { group:"Settings", items:[
    { id:"business-info", label:"Business Info", icon:"🏢" },
    { id:"user-management", label:"User Management", icon:"👤" },
  ]},
];

// ═══════════════════════════════════════════════════════════════════════════════
// DASHBOARD VIEW
// ═══════════════════════════════════════════════════════════════════════════════

function Dashboard({ data, setActive }) {
  const [dashTab, setDashTab] = useState("today"); // today | weekly | monthly | range
  const [dateRange, setDateRange] = useState({ from:"", to:"" });
  const [graphType, setGraphType] = useState("bar"); // bar | line

  const now = new Date();
  const todayStr = now.toISOString().split("T")[0];
  const weekStart = new Date(now); weekStart.setDate(now.getDate() - now.getDay());
  const weekStartStr = weekStart.toISOString().split("T")[0];
  const monthStartStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-01`;

  const filterInvoices = (invs) => {
    if (dashTab==="today") return invs.filter(i=>i.date===todayStr);
    if (dashTab==="weekly") return invs.filter(i=>i.date>=weekStartStr&&i.date<=todayStr);
    if (dashTab==="monthly") return invs.filter(i=>i.date>=monthStartStr&&i.date<=todayStr);
    if (dashTab==="range") {
      const from = dateRange.from||"0000-00-00";
      const to = dateRange.to||"9999-12-31";
      return invs.filter(i=>i.date>=from&&i.date<=to);
    }
    return invs;
  };

  const filteredInvoices = filterInvoices(data.salesInvoices);
  const totalSales = filteredInvoices.reduce((s,i)=>s+(i.grandTotal||i.total||0),0);
  const paidSales = filteredInvoices.filter(i=>i.status==="Paid").reduce((s,i)=>s+(i.grandTotal||i.total||0),0);
  const unpaidSales = filteredInvoices.filter(i=>i.status!=="Paid").reduce((s,i)=>s+(i.remainingDue||0),0);
  const invoiceCount = filteredInvoices.length;
  const avgOrder = invoiceCount>0?totalSales/invoiceCount:0;

  const totalExpenses = data.expenses.reduce((s,e)=>s+e.amount,0);
  const totalAR = data.clients.reduce((s,c)=>s+c.balance,0);
  const totalAP = data.suppliers.reduce((s,sp)=>s+sp.balance,0);
  const cashInflow = data.cashflows.filter(c=>c.type==="Inflow").reduce((s,c)=>s+c.amount,0);
  const cashOutflow = data.cashflows.filter(c=>c.type==="Outflow").reduce((s,c)=>s+c.amount,0);
  const netProfit = totalSales - totalExpenses;

  // Build 7-day sales data for graph
  const last7 = Array.from({length:7},(_,i)=>{
    const d = new Date(); d.setDate(d.getDate()-6+i);
    const ds = d.toISOString().split("T")[0];
    const label = d.toLocaleDateString("en-US",{weekday:"short"});
    const sales = data.salesInvoices.filter(inv=>inv.date===ds).reduce((s,inv)=>s+(inv.grandTotal||inv.total||0),0);
    const expenses = data.expenses.filter(e=>e.date===ds).reduce((s,e)=>s+e.amount,0);
    return { label, date:ds, sales, expenses, profit:sales-expenses };
  });

  const lowStock = data.inventory.filter(p => {
    const qty = getProductQty(p); return qty <= (p.minimumStock||0);
  });
  const supplyLow = data.supplies.filter(s => s.qty <= s.reorder);

  const TAB_LABELS = { today:"Today", weekly:"This Week", monthly:"This Month", range:"Date Range" };

  const kpis = [
    { label:"Total Sales", val:fmtBDT(totalSales), icon:"📈", color:T.success, glow:T.successGlow, target:"sales-invoice" },
    { label:"Paid", val:fmtBDT(paidSales), icon:"✅", color:T.success, glow:T.successGlow, target:"sales-invoice" },
    { label:"Outstanding Due", val:fmtBDT(unpaidSales), icon:"⏳", color:T.danger, glow:T.dangerGlow, target:"ar" },
    { label:"Orders", val:invoiceCount, icon:"🧾", color:T.primary, glow:T.primaryGlow, target:"sales-invoice" },
    { label:"Avg Order", val:fmtBDT(avgOrder), icon:"📊", color:T.purple, glow:T.purple+"20", target:"sales-invoice" },
    { label:"Total Expenses", val:fmtBDT(totalExpenses), icon:"💸", color:T.warning, glow:T.warning+"20", target:"expenses" },
    { label:"Net Profit", val:fmtBDT(netProfit), icon:"💰", color:netProfit>=0?T.success:T.danger, glow:netProfit>=0?T.successGlow:T.dangerGlow, target:"income" },
    { label:"Net Cash", val:fmtBDT(cashInflow-cashOutflow), icon:"🏦", color:T.primary, glow:T.primaryGlow, target:"financial" },
  ];

  const ChartComponent = graphType==="line" ? LineChart : BarChart;

  return (
    <div>
      {/* Header */}
      <div className="dash-header" style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:20, gap:12, flexWrap:"wrap" }}>
        <div>
          <div className="page-title" style={{ fontSize:22, fontWeight:900, color:T.text }}>Sales Dashboard</div>
          <div className="page-sub" style={{ fontSize:13, color:T.muted, marginTop:2 }}>Real-time business overview</div>
        </div>
        {/* Period Tabs */}
        <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:8 }}>
          <div className="dash-tab-pills" style={{ display:"flex", gap:6, flexWrap:"wrap", justifyContent:"flex-end" }}>
            {Object.entries(TAB_LABELS).map(([key,label])=>(
              <button key={key} onClick={()=>setDashTab(key)} style={pill(dashTab===key)}>{label}</button>
            ))}
          </div>
          {dashTab==="range" && (
            <div style={{ display:"flex", gap:6, alignItems:"center", flexWrap:"wrap" }}>
              <input style={{ ...inp(), width:130, padding:"6px 10px", fontSize:12 }} type="date" value={dateRange.from} onChange={e=>setDateRange(d=>({...d,from:e.target.value}))} />
              <span style={{ color:T.dim }}>–</span>
              <input style={{ ...inp(), width:130, padding:"6px 10px", fontSize:12 }} type="date" value={dateRange.to} onChange={e=>setDateRange(d=>({...d,to:e.target.value}))} />
            </div>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(185px,1fr))", gap:12, marginBottom:20 }}>
        {kpis.map(k => (
          <StatCard key={k.label} icon={k.icon} label={k.label} value={k.val} color={k.color} glow={k.glow} onClick={()=>setActive(k.target)} />
        ))}
      </div>

      {/* Graph Section */}
      <div style={{ ...glassCard(), padding:20, marginBottom:16 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
          <div style={{ fontSize:14, fontWeight:700, color:T.text }}>📊 7-Day Sales vs Expenses vs Profit</div>
          <div style={{ display:"flex", gap:6 }}>
            {["bar","line"].map(t=>(
              <button key={t} onClick={()=>setGraphType(t)} style={pill(graphType===t, T.purple)}>
                {t==="bar"?"Bar Chart":"Line Chart"}
              </button>
            ))}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={240}>
          <ChartComponent data={last7} margin={{ top:5, right:10, left:0, bottom:0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={T.border} />
            <XAxis dataKey="label" tick={{ fill:T.muted, fontSize:11 }} axisLine={{ stroke:T.border }} tickLine={false} />
            <YAxis tick={{ fill:T.muted, fontSize:10 }} axisLine={false} tickLine={false} tickFormatter={v=>"৳"+(v/1000).toFixed(0)+"k"} />
            <Tooltip
              contentStyle={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:8, fontSize:12 }}
              labelStyle={{ color:T.text, fontWeight:700 }}
              formatter={(v,n)=>[fmtBDT(v), n.charAt(0).toUpperCase()+n.slice(1)]}
            />
            <Legend wrapperStyle={{ fontSize:12, color:T.muted }} />
            {graphType==="bar" ? (
              <>
                <Bar dataKey="sales" name="Sales" fill={T.success} radius={[4,4,0,0]} />
                <Bar dataKey="expenses" name="Expenses" fill={T.danger} radius={[4,4,0,0]} />
                <Bar dataKey="profit" name="Profit" fill={T.primary} radius={[4,4,0,0]} />
              </>
            ) : (
              <>
                <Line dataKey="sales" name="Sales" stroke={T.success} strokeWidth={2.5} dot={{ fill:T.success, r:4 }} />
                <Line dataKey="expenses" name="Expenses" stroke={T.danger} strokeWidth={2.5} dot={{ fill:T.danger, r:4 }} />
                <Line dataKey="profit" name="Profit" stroke={T.primary} strokeWidth={2.5} dot={{ fill:T.primary, r:4 }} />
              </>
            )}
          </ChartComponent>
        </ResponsiveContainer>
      </div>

      {/* Bottom Grid */}
      <div className="dash-bottom-grid" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>

        {/* Channel Breakdown for filtered period */}
        <div style={{ ...glassCard(), padding:20 }}>
          <div style={{ fontSize:14, fontWeight:700, color:T.text, marginBottom:14 }}>📊 {TAB_LABELS[dashTab]} by Channel</div>
          {CHANNELS.map(ch => {
            const chTotal = filteredInvoices.filter(i=>i.channel===ch).reduce((s,i)=>s+(i.grandTotal||i.total||0),0);
            const pct = totalSales>0?(chTotal/totalSales*100).toFixed(1):0;
            const count = filteredInvoices.filter(i=>i.channel===ch).length;
            return (
              <div key={ch} style={{ marginBottom:14 }}>
                <div style={{ display:"flex", justifyContent:"space-between", fontSize:13, marginBottom:5 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    <div style={{ width:8, height:8, borderRadius:"50%", background:CHANNEL_COLORS()[ch]||T.muted }} />
                    <span style={{ color:T.text, fontWeight:600 }}>{ch}</span>
                    <span style={{ color:T.dim, fontSize:11 }}>{count} orders</span>
                  </div>
                  <div style={{ display:"flex", gap:8, alignItems:"center" }}>
                    <span style={{ color:T.text, fontWeight:700, fontFamily:T.mono }}>{fmtBDT(chTotal)}</span>
                    <span style={{ color:T.dim, fontSize:11 }}>({pct}%)</span>
                  </div>
                </div>
                <div style={{ height:6, background:T.surface, borderRadius:3, overflow:"hidden" }}>
                  <div style={{ height:"100%", width:pct+"%", background:CHANNEL_COLORS()[ch]||T.muted, borderRadius:3, transition:"width 0.5s" }} />
                </div>
              </div>
            );
          })}
        </div>

        {/* Recent Invoices */}
        <div style={{ ...glassCard(), padding:20, cursor:"pointer" }} onClick={()=>setActive("sales-invoice")}>
          <div style={{ fontSize:14, fontWeight:700, color:T.text, marginBottom:14 }}>🧾 Recent Invoices ({TAB_LABELS[dashTab]})</div>
          {filteredInvoices.slice(-6).reverse().map(inv => (
            <div key={inv.id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"7px 0", borderBottom:`1px solid ${T.border}`, fontSize:13 }}>
              <div>
                <div style={{ color:T.primary, fontWeight:700, fontFamily:T.mono, fontSize:11 }}>{inv.id}</div>
                <div style={{ color:T.dim, fontSize:11 }}>{inv.client||"Walk-in"}</div>
              </div>
              <div style={{ textAlign:"right", display:"flex", gap:8, alignItems:"center" }}>
                <span style={{ color:T.text, fontWeight:700, fontFamily:T.mono, fontSize:12 }}>{fmtBDT(inv.grandTotal||inv.total)}</span>
                <StatusBadge status={inv.status} />
              </div>
            </div>
          ))}
          {filteredInvoices.length===0 && <div style={{ color:T.dim, fontSize:13, padding:"16px 0" }}>No invoices for this period</div>}
          <div style={{ color:T.primary, fontSize:12, marginTop:10, fontWeight:600 }}>View all invoices →</div>
        </div>

        {/* Low Stock Alert */}
        <div style={{ ...glassCard(), padding:20, cursor:"pointer", border:`1px solid ${T.danger}33` }} onClick={()=>setActive("reorder")}>
          <div style={{ fontSize:14, fontWeight:700, color:T.text, marginBottom:14 }}>⚠️ Low Stock Alert ({lowStock.length})</div>
          {lowStock.length===0
            ? <div style={{ color:T.dim, fontSize:13 }}>All products well stocked ✓</div>
            : lowStock.slice(0,5).map(p => {
                const qty = getProductQty(p);
                return (
                  <div key={p.id} style={{ display:"flex", justifyContent:"space-between", padding:"7px 0", borderBottom:`1px solid ${T.border}`, fontSize:13 }}>
                    <div>
                      <span style={{ color:T.text, fontWeight:600 }}>{p.title}</span>
                      <span style={{ color:T.dim, fontSize:11, marginLeft:8 }}>{p.styleCode}</span>
                    </div>
                    <span style={{ color:T.danger, fontWeight:700, fontFamily:T.mono }}>{qty} / {p.minimumStock} min</span>
                  </div>
                );
              })}
          {lowStock.length>0 && <div style={{ color:T.primary, fontSize:12, marginTop:10, fontWeight:600 }}>View all reorder forecasts →</div>}
        </div>

        {/* Inventory + Supplies summary */}
        <div style={{ ...glassCard(), padding:20 }}>
          <div style={{ fontSize:14, fontWeight:700, color:T.text, marginBottom:14 }}>🗃 Inventory & Supplies</div>
          {(() => {
            const totalQty = data.inventory.reduce((s,p)=>s+getProductQty(p),0);
            const totalMRP = data.inventory.reduce((s,p)=>s+getProductMRP(p)*getProductQty(p),0);
            const belowMin = data.inventory.filter(p=>p.minimumStock>0&&getProductQty(p)<=p.minimumStock).length;
            return (
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:14 }}>
                {[
                  { label:"Products", val:data.inventory.length, color:T.primary },
                  { label:"Total Stock", val:totalQty.toLocaleString(), color:T.text },
                  { label:"MRP Value", val:fmtBDT(totalMRP), color:T.success },
                  { label:"Below Min", val:belowMin, color:belowMin>0?T.warning:T.success },
                ].map(item => (
                  <div key={item.label} style={{ background:T.surface, borderRadius:10, padding:"10px 12px" }}>
                    <div style={{ fontSize:10, color:T.dim, fontWeight:700, textTransform:"uppercase", letterSpacing:1 }}>{item.label}</div>
                    <div style={{ fontSize:16, fontWeight:900, color:item.color, fontFamily:T.mono, marginTop:4 }}>{item.val}</div>
                  </div>
                ))}
              </div>
            );
          })()}
          <div style={{ fontSize:12, fontWeight:700, color:T.muted, marginBottom:8, textTransform:"uppercase", letterSpacing:1 }}>Supplies Low ({supplyLow.length})</div>
          {supplyLow.slice(0,3).map(s=>(
            <div key={s.id} style={{ display:"flex", justifyContent:"space-between", fontSize:12, padding:"5px 0", borderBottom:`1px solid ${T.border}` }}>
              <span style={{ color:T.text }}>{s.name}</span>
              <span style={{ color:T.danger, fontWeight:700 }}>{s.qty} {s.unit}</span>
            </div>
          ))}
          {supplyLow.length===0 && <div style={{ color:T.dim, fontSize:12 }}>All supplies OK ✓</div>}
        </div>

      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// NUMBER TO WORDS (BDT)
// ═══════════════════════════════════════════════════════════════════════════════

function numberToWords(num) {
  const ones = ["","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen"];
  const tens = ["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"];
  const scales = ["","Thousand","Lakh","Crore"];
  if (num === 0) return "Zero Taka Only";
  const n = Math.floor(num);
  const paisa = Math.round((num - n) * 100);
  function below1000(n) {
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n/10)] + (n%10?" "+ones[n%10]:"");
    return ones[Math.floor(n/100)]+" Hundred"+(n%100?" "+below1000(n%100):"");
  }
  function convert(n) {
    if (n === 0) return "";
    if (n < 1000) return below1000(n);
    if (n < 100000) return below1000(Math.floor(n/1000))+" Thousand"+(n%1000?" "+below1000(n%1000):"");
    if (n < 10000000) return below1000(Math.floor(n/100000))+" Lakh"+(n%100000?" "+convert(n%100000):"");
    return below1000(Math.floor(n/10000000))+" Crore"+(n%10000000?" "+convert(n%10000000):"");
  }
  let result = convert(n)+" Taka";
  if (paisa > 0) result += " and "+below1000(paisa)+" Paisa";
  return result+" Only";
}

// ═══════════════════════════════════════════════════════════════════════════════
// INVOICE PRINT MODAL
// ═══════════════════════════════════════════════════════════════════════════════

function InvoicePrintModal({ inv, onClose }) {
  if (!inv) return null;
  const subtotal = (inv.subtotal != null) ? inv.subtotal : inv.total;
  const prevDue = inv.previousDue || 0;
  const advance = inv.advance || 0;
  const delivery = inv.deliveryCharge || 0;
  const discountAmt = inv.discountAmount || 0;
  const grandTotal = (inv.grandTotal != null) ? inv.grandTotal : inv.total;
  const partialPaid = inv.partialPayment || 0;
  const remaining = inv.remainingDue != null ? inv.remainingDue : (grandTotal - partialPaid);

  const printInvoice = () => {
    const printContent = document.getElementById("invoice-print-area").innerHTML;
    const w = window.open("","_blank","width=780,height=700");
    w.document.write(`<!DOCTYPE html><html><head><title>Invoice ${inv.id}</title>
    <style>
      *{box-sizing:border-box;margin:0;padding:0;}
      body{font-family:'Arial',sans-serif;font-size:10px;color:#111;background:#fff;}
      .wrap{max-width:680px;margin:0 auto;padding:20px 24px;}
      .hdr{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1.5px solid #000;padding-bottom:10px;margin-bottom:12px;}
      .hdr-left h1{font-size:18px;font-weight:900;letter-spacing:-0.5px;color:#000;margin-bottom:2px;}
      .hdr-left p{font-size:9px;color:#555;}
      .hdr-right{text-align:right;font-size:9px;color:#333;line-height:1.8;}
      .hdr-right strong{font-size:13px;font-weight:900;color:#000;display:block;}
      .bill{display:inline-block;border:1px solid #ccc;border-radius:3px;padding:7px 10px;margin-bottom:10px;min-width:200px;}
      .bill-lbl{font-size:7.5px;font-weight:800;text-transform:uppercase;letter-spacing:1.5px;color:#777;margin-bottom:3px;}
      .bill-name{font-size:11px;font-weight:800;color:#000;}
      .bill-detail{font-size:9px;color:#555;margin-top:1px;line-height:1.6;}
      table{width:100%;border-collapse:collapse;margin-top:8px;}
      thead tr{background:#111;}
      thead th{padding:5px 7px;font-size:8px;font-weight:700;color:#fff;text-align:left;letter-spacing:0.4px;white-space:nowrap;}
      thead th.r{text-align:right;}
      tbody tr:nth-child(even){background:#f8f8f8;}
      tbody td{padding:4px 7px;font-size:9px;color:#222;border-bottom:1px solid #e8e8e8;vertical-align:top;}
      tbody td.r{text-align:right;}
      tbody td.bold{font-weight:700;}
      .size-chips{display:flex;flex-wrap:wrap;gap:3px;}
      .chip{background:#eee;border-radius:3px;padding:1px 5px;font-size:8px;font-weight:600;white-space:nowrap;}
      .chip span{color:#555;font-weight:400;margin-right:2px;}
      .totals{display:flex;justify-content:flex-end;margin-top:8px;}
      .totals-tbl{width:220px;border-collapse:collapse;}
      .totals-tbl td{padding:3px 8px;font-size:9px;color:#444;}
      .totals-tbl td:last-child{text-align:right;font-weight:600;}
      .totals-tbl .grand td{font-size:12px!important;font-weight:900!important;color:#000!important;border-top:1.5px solid #000;padding-top:6px!important;}
      .totals-tbl .due td{color:#a00!important;font-weight:800!important;}
      .words{border:1px solid #ccc;border-radius:3px;padding:6px 9px;margin-top:10px;font-size:8.5px;color:#222;font-weight:600;}
      .words-lbl{font-size:7px;font-weight:700;color:#888;text-transform:uppercase;letter-spacing:1px;margin-bottom:1px;}
      .sigs{display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px;margin-top:36px;}
      .sig{text-align:center;}
      .sig-line{border-top:1px solid #888;margin:0 8px 4px;}
      .sig-lbl{font-size:8px;color:#555;font-weight:600;}
      @media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact;}}
    </style></head><body><div class="wrap">${printContent}</div></body></html>`);
    w.document.close();
    setTimeout(()=>{ w.focus(); w.print(); },400);
  };

  const itemRows = Array.isArray(inv.items) ? inv.items : [];

  // Group items by product+color for compact print table
  const printGroups = [];
  itemRows.forEach(item => {
    const key = `${item.name||item.title}||${item.color}`;
    const g = printGroups.find(g=>g.key===key);
    if (g) { g.sizes.push({size:item.size, qty:item.qty}); g.totalQty+=item.qty; }
    else printGroups.push({
      key, name:item.name||item.title,
      productId:item.productId||"",
      color:item.color||"—",
      rate:item.price||item.rate||0,
      sizes:[{size:item.size, qty:item.qty}],
      totalQty:item.qty
    });
  });

  return (
    <div style={{ position:"fixed", inset:0, background:"#000000cc", display:"flex", alignItems:"flex-start", justifyContent:"center", zIndex:1100, overflowY:"auto", padding:"24px 0" }}
      onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{ width:"min(720px,98vw)", background:"#fff", borderRadius:12, overflow:"hidden", boxShadow:"0 30px 80px #00000066" }}>
        {/* Toolbar */}
        <div style={{ background:"#111", padding:"10px 18px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div style={{ color:"#fff", fontWeight:700, fontSize:13 }}>📄 {inv.id}</div>
          <div style={{ display:"flex", gap:8 }}>
            <button style={{ background:"#fff", border:"none", borderRadius:6, padding:"6px 14px", color:"#111", fontWeight:700, fontSize:12, cursor:"pointer" }} onClick={printInvoice}>🖨 Print</button>
            <button style={{ background:"transparent", border:"1px solid #ffffff44", borderRadius:6, padding:"6px 12px", color:"#fff", fontWeight:700, fontSize:12, cursor:"pointer" }} onClick={onClose}>✕</button>
          </div>
        </div>

        {/* Invoice Content */}
        <div id="invoice-print-area" style={{ padding:"20px 24px", fontFamily:"Arial,sans-serif", fontSize:10, color:"#111" }}>

          {/* Header */}
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", borderBottom:"1.5px solid #000", paddingBottom:10, marginBottom:12 }}>
            <div>
              <div style={{ fontSize:20, fontWeight:900, letterSpacing:-0.5, color:"#000" }}>INVOICE</div>
              <div style={{ fontSize:9, color:"#555", marginTop:2 }}>
                Channel: <strong style={{ color:"#000" }}>{inv.channel||"In-Store"}</strong>
                &nbsp;·&nbsp;
                Status: <strong style={{ color: inv.status==="Paid"?"#1a7a1a":"#aa0000" }}>{inv.status}</strong>
                {inv.paymentMethod && <>&nbsp;·&nbsp;<strong style={{ color:"#000" }}>{inv.paymentMethod}</strong></>}
              </div>
            </div>
            <div style={{ textAlign:"right", fontSize:9, color:"#333", lineHeight:1.8 }}>
              <div style={{ fontSize:14, fontWeight:900, color:"#000" }}>{inv.id}</div>
              <div>Date: <strong>{inv.date}</strong></div>
            </div>
          </div>

          {/* Bill To */}
          {(inv.client||inv.shopOwner||inv.clientPhone||inv.clientAddress) && (
            <div style={{ display:"inline-block", border:"1px solid #ccc", borderRadius:3, padding:"7px 10px", marginBottom:10, minWidth:200 }}>
              <div style={{ fontSize:7.5, fontWeight:800, textTransform:"uppercase", letterSpacing:1.5, color:"#777", marginBottom:3 }}>Bill To</div>
              {inv.client && <div style={{ fontSize:12, fontWeight:800, color:"#000" }}>{inv.client}</div>}
              {inv.shopOwner && <div style={{ fontSize:9, color:"#333", marginTop:1 }}>Owner: {inv.shopOwner}</div>}
              {inv.clientPhone && <div style={{ fontSize:9, color:"#555", marginTop:1 }}>{inv.clientPhone}</div>}
              {inv.clientAddress && <div style={{ fontSize:9, color:"#555" }}>{inv.clientAddress}</div>}
            </div>
          )}

          {/* Items Table */}
          <table style={{ width:"100%", borderCollapse:"collapse", marginTop:6 }}>
            <thead>
              <tr style={{ background:"#111" }}>
                {[["#",""],["Product ID",""],["Product",""],["Color",""],["Size Wise Qty",""],["Total Qty","r"],["Rate","r"],["Amount","r"]].map(([h,align])=>(
                  <th key={h} style={{ padding:"5px 7px", fontSize:8, fontWeight:700, color:"#fff", textAlign:align==="r"?"right":"left", letterSpacing:0.4, whiteSpace:"nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {printGroups.map((g,i)=>(
                <tr key={g.key} style={{ background:i%2===0?"#fff":"#f8f8f8" }}>
                  <td style={{ padding:"4px 7px", fontSize:9, color:"#888", borderBottom:"1px solid #e8e8e8" }}>{i+1}</td>
                  <td style={{ padding:"4px 7px", fontSize:8.5, color:"#666", borderBottom:"1px solid #e8e8e8", fontFamily:"monospace", whiteSpace:"nowrap" }}>{g.productId||"—"}</td>
                  <td style={{ padding:"4px 7px", fontSize:9, fontWeight:700, color:"#000", borderBottom:"1px solid #e8e8e8" }}>{g.name}</td>
                  <td style={{ padding:"4px 7px", fontSize:9, color:"#444", borderBottom:"1px solid #e8e8e8" }}>{g.color}</td>
                  <td style={{ padding:"4px 7px", borderBottom:"1px solid #e8e8e8" }}>
                    <div style={{ display:"flex", flexWrap:"wrap", gap:3 }}>
                      {g.sizes.map(s=>(
                        <span key={s.size} style={{ background:"#eee", borderRadius:3, padding:"1px 5px", fontSize:8, fontWeight:600, whiteSpace:"nowrap" }}>
                          <span style={{ color:"#888", fontWeight:400 }}>{s.size}: </span>{s.qty}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td style={{ padding:"4px 7px", fontSize:10, textAlign:"right", fontWeight:800, color:"#000", borderBottom:"1px solid #e8e8e8" }}>{g.totalQty}</td>
                  <td style={{ padding:"4px 7px", fontSize:9, textAlign:"right", color:"#555", borderBottom:"1px solid #e8e8e8" }}>৳{Number(g.rate).toLocaleString()}</td>
                  <td style={{ padding:"4px 7px", fontSize:10, textAlign:"right", fontWeight:700, color:"#000", borderBottom:"1px solid #e8e8e8" }}>৳{(g.totalQty*g.rate).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div style={{ display:"flex", justifyContent:"flex-end", marginTop:6 }}>
            <table style={{ width:210, borderCollapse:"collapse" }}>
              <tbody>
                {[
                  { label:"Subtotal", val:subtotal, color:"#333" },
                  prevDue>0 && { label:"Previous Due", val:prevDue, color:"#a00" },
                  advance>0 && { label:"Advance", val:-advance, color:"#1a7a1a" },
                  discountAmt>0 && { label:`Discount${inv.discountLabel?" ("+inv.discountLabel+")":""}`, val:-discountAmt, color:"#1a7a1a" },
                  delivery>0 && { label:"Delivery", val:delivery, color:"#333" },
                ].filter(Boolean).map(row=>(
                  <tr key={row.label}>
                    <td style={{ padding:"3px 8px", fontSize:9, color:"#555", borderBottom:"1px solid #eee" }}>{row.label}</td>
                    <td style={{ padding:"3px 8px", fontSize:9, textAlign:"right", fontWeight:600, color:row.color, borderBottom:"1px solid #eee" }}>
                      {row.val<0?"−":""}৳{Math.abs(row.val).toLocaleString()}
                    </td>
                  </tr>
                ))}
                <tr>
                  <td style={{ padding:"7px 8px", fontSize:13, fontWeight:900, color:"#000", borderTop:"1.5px solid #000" }}>Grand Total</td>
                  <td style={{ padding:"7px 8px", fontSize:13, fontWeight:900, textAlign:"right", color:"#000", borderTop:"1.5px solid #000" }}>৳{grandTotal.toLocaleString()}</td>
                </tr>
                {partialPaid>0 && (
                  <tr>
                    <td style={{ padding:"3px 8px", fontSize:9, color:"#1a7a1a" }}>Paid</td>
                    <td style={{ padding:"3px 8px", fontSize:9, textAlign:"right", fontWeight:700, color:"#1a7a1a" }}>৳{partialPaid.toLocaleString()}</td>
                  </tr>
                )}
                {remaining>0 && (
                  <tr>
                    <td style={{ padding:"3px 8px", fontSize:10, fontWeight:800, color:"#a00" }}>Remaining Due</td>
                    <td style={{ padding:"3px 8px", fontSize:10, fontWeight:800, textAlign:"right", color:"#a00" }}>৳{remaining.toLocaleString()}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* In Words */}
          <div style={{ border:"1px solid #ccc", borderRadius:3, padding:"6px 9px", marginTop:10 }}>
            <div style={{ fontSize:7, fontWeight:700, color:"#888", textTransform:"uppercase", letterSpacing:1, marginBottom:1 }}>Amount in Words</div>
            <div style={{ fontSize:9, color:"#111", fontWeight:600 }}>{numberToWords(grandTotal)}</div>
          </div>

          {/* Signatures */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:16, marginTop:36 }}>
            {["Prepared By","Authorized Signatory","Customer Signature"].map(sig=>(
              <div key={sig} style={{ textAlign:"center" }}>
                <div style={{ borderTop:"1px solid #888", marginBottom:4 }} />
                <div style={{ fontSize:8, color:"#555", fontWeight:600 }}>{sig}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// SALES SUMMARY DASHBOARD
// ═══════════════════════════════════════════════════════════════════════════════

function SalesSummary({ data }) {
  const allInv = data.salesInvoices;
  const todayStr = new Date().toISOString().split("T")[0];
  const weekStart = new Date(); weekStart.setDate(weekStart.getDate()-6);
  const weekStartStr = weekStart.toISOString().split("T")[0];
  const monthStart = new Date(); monthStart.setDate(1);
  const monthStartStr = monthStart.toISOString().split("T")[0];
  const yearStart = new Date(); yearStart.setMonth(0,1);
  const yearStartStr = yearStart.toISOString().split("T")[0];

  const sumAmt = arr => arr.reduce((s,i)=>s+Number(i.grandTotal||i.total||0),0);
  const dailySales = sumAmt(allInv.filter(i=>i.date===todayStr));
  const weeklySales = sumAmt(allInv.filter(i=>i.date>=weekStartStr));
  const monthlySales = sumAmt(allInv.filter(i=>i.date>=monthStartStr));
  const yearlySales = sumAmt(allInv.filter(i=>i.date>=yearStartStr));

  const last7 = Array.from({length:7},(_,i)=>{ const d=new Date(); d.setDate(d.getDate()-6+i); return d.toISOString().split("T")[0]; });
  const dailyChartData = last7.map(d=>({ date:d.slice(5), amount:sumAmt(allInv.filter(i=>i.date===d)) }));

  const last6Months = Array.from({length:6},(_,i)=>{ const d=new Date(); d.setMonth(d.getMonth()-5+i); return { key:`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`, label:d.toLocaleString("default",{month:"short"})+" "+d.getFullYear().toString().slice(2) }; });
  const monthlyChartData = last6Months.map(m=>({ month:m.label, amount:sumAmt(allInv.filter(i=>(i.date||"").startsWith(m.key))) }));

  const channelData = CHANNELS.map(c=>({ name:c, amount:sumAmt(allInv.filter(i=>i.channel===c)), count:allInv.filter(i=>i.channel===c).length })).filter(c=>c.amount>0);
  const CHART_COLORS = [T.primary, T.accent, T.success, T.purple, T.warning];

  const itemMap = {};
  allInv.forEach(inv=>(inv.items||[]).forEach(item=>{ const k=item.name||"Unknown"; itemMap[k]=(itemMap[k]||0)+item.qty*(item.rate||item.price||0); }));
  const itemData = Object.entries(itemMap).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([name,amount])=>({name,amount}));

  const catMap = {};
  allInv.forEach(inv=>(inv.items||[]).forEach(item=>{
    const prod = data.inventory.find(p=>p.title===item.name);
    const cat = prod?.category||"Other";
    catMap[cat]=(catMap[cat]||0)+item.qty*(item.rate||item.price||0);
  }));
  const catData = Object.entries(catMap).sort((a,b)=>b[1]-a[1]).map(([name,amount])=>({name,amount}));

  const [rangeFrom, setRangeFrom] = useState(yearStartStr);
  const [rangeTo, setRangeTo] = useState(todayStr);
  const rangeInv = allInv.filter(i=>i.date>=rangeFrom&&i.date<=rangeTo);
  const rangeTotal = sumAmt(rangeInv);

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:20 }}>
      {/* KPI Cards */}
      <div className="stat-grid-4" style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:14 }}>
        {[
          { label:"Today's Sales", val:fmtBDT(dailySales), color:T.primary, glow:T.primaryGlow, icon:"📅" },
          { label:"Weekly Sales", val:fmtBDT(weeklySales), color:T.success, glow:T.successGlow, icon:"📆" },
          { label:"Monthly Sales", val:fmtBDT(monthlySales), color:T.accent, glow:T.accentGlow, icon:"🗓" },
          { label:"Yearly Sales", val:fmtBDT(yearlySales), color:T.purple, glow:T.purple+"20", icon:"📊" },
        ].map(k=>(
          <StatCard key={k.label} icon={k.icon} label={k.label} value={k.val} color={k.color} glow={k.glow} />
        ))}
      </div>

      {/* Daily & Monthly Charts */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
        <div style={{ ...glassCard(), padding:20 }}>
          <div style={{ fontSize:14, fontWeight:800, color:T.text, marginBottom:14 }}>📅 Daily Sales (Last 7 Days)</div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={dailyChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke={T.border} />
              <XAxis dataKey="date" tick={{ fill:T.muted, fontSize:10 }} />
              <YAxis tick={{ fill:T.muted, fontSize:10 }} tickFormatter={v=>"৳"+v.toLocaleString()} width={60} />
              <Tooltip contentStyle={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:8, fontSize:12 }} formatter={v=>[fmtBDT(v),"Sales"]} />
              <Bar dataKey="amount" fill={T.primary} radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div style={{ ...glassCard(), padding:20 }}>
          <div style={{ fontSize:14, fontWeight:800, color:T.text, marginBottom:14 }}>📆 Monthly Sales (Last 6 Months)</div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={monthlyChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke={T.border} />
              <XAxis dataKey="month" tick={{ fill:T.muted, fontSize:10 }} />
              <YAxis tick={{ fill:T.muted, fontSize:10 }} tickFormatter={v=>"৳"+v.toLocaleString()} width={60} />
              <Tooltip contentStyle={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:8, fontSize:12 }} formatter={v=>[fmtBDT(v),"Sales"]} />
              <Bar dataKey="amount" fill={T.success} radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Sales by Channel & Item */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
        <div style={{ ...glassCard(), padding:20 }}>
          <div style={{ fontSize:14, fontWeight:800, color:T.text, marginBottom:14 }}>🛒 Sales by Channel</div>
          {channelData.length>0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={channelData} dataKey="amount" nameKey="name" cx="50%" cy="50%" outerRadius={70} label={({name,percent})=>`${name} ${(percent*100).toFixed(0)}%`} labelLine={false} fontSize={10}>
                  {channelData.map((_,i)=><Cell key={i} fill={CHART_COLORS[i%CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:8, fontSize:12 }} formatter={v=>[fmtBDT(v),"Sales"]} />
                <Legend wrapperStyle={{ fontSize:11, color:T.muted }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <div style={{ color:T.dim, fontSize:13 }}>No data yet</div>}
        </div>
        <div style={{ ...glassCard(), padding:20 }}>
          <div style={{ fontSize:14, fontWeight:800, color:T.text, marginBottom:14 }}>📦 Sales by Item (Top 5)</div>
          {itemData.length>0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={itemData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke={T.border} />
                <XAxis type="number" tick={{ fill:T.muted, fontSize:9 }} tickFormatter={v=>"৳"+v.toLocaleString()} />
                <YAxis type="category" dataKey="name" tick={{ fill:T.muted, fontSize:9 }} width={110} />
                <Tooltip contentStyle={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:8, fontSize:12 }} formatter={v=>[fmtBDT(v),"Revenue"]} />
                <Bar dataKey="amount" fill={T.accent} radius={[0,4,4,0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <div style={{ color:T.dim, fontSize:13 }}>No data yet</div>}
        </div>
      </div>

      {/* Sales by Category + Date Range */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
        <div style={{ ...glassCard(), padding:20 }}>
          <div style={{ fontSize:14, fontWeight:800, color:T.text, marginBottom:14 }}>🏷 Sales by Category</div>
          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {catData.map((c,i)=>(
              <div key={c.name}>
                <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, color:T.text, marginBottom:4 }}>
                  <span>{c.name}</span>
                  <span style={{ fontFamily:T.mono, color:CHART_COLORS[i%CHART_COLORS.length], fontWeight:700 }}>{fmtBDT(c.amount)}</span>
                </div>
                <div style={{ background:T.border, borderRadius:4, height:6, overflow:"hidden" }}>
                  <div style={{ height:"100%", background:CHART_COLORS[i%CHART_COLORS.length], borderRadius:4, width:`${(c.amount/catData[0].amount*100).toFixed(0)}%`, transition:"width 0.5s" }} />
                </div>
              </div>
            ))}
            {catData.length===0 && <div style={{ color:T.dim, fontSize:13 }}>No sales data yet</div>}
          </div>
        </div>
        <div style={{ ...glassCard(), padding:20 }}>
          <div style={{ fontSize:14, fontWeight:800, color:T.text, marginBottom:14 }}>📅 Sales by Date Range</div>
          <div style={{ display:"flex", gap:10, marginBottom:14, alignItems:"center" }}>
            <div style={{ flex:1 }}>
              <label style={{ fontSize:10, color:T.dim, display:"block", marginBottom:3, fontWeight:700 }}>From</label>
              <input style={inp()} type="date" value={rangeFrom} onChange={e=>setRangeFrom(e.target.value)} />
            </div>
            <div style={{ flex:1 }}>
              <label style={{ fontSize:10, color:T.dim, display:"block", marginBottom:3, fontWeight:700 }}>To</label>
              <input style={inp()} type="date" value={rangeTo} onChange={e=>setRangeTo(e.target.value)} />
            </div>
          </div>
          <div style={{ background:T.surface, borderRadius:10, padding:16, textAlign:"center" }}>
            <div style={{ fontSize:11, color:T.muted, textTransform:"uppercase", letterSpacing:1, marginBottom:8 }}>Total Sales in Range</div>
            <div style={{ fontSize:28, fontWeight:900, color:T.primary, fontFamily:T.mono }}>{fmtBDT(rangeTotal)}</div>
            <div style={{ fontSize:12, color:T.dim, marginTop:6 }}>{rangeInv.length} invoice{rangeInv.length!==1?"s":""} · {rangeFrom} → {rangeTo}</div>
          </div>
          {rangeInv.length>0 && (
            <div style={{ marginTop:12, display:"flex", gap:8 }}>
              {[
                { label:"Paid", val:sumAmt(rangeInv.filter(i=>i.status==="Paid")), color:T.success },
                { label:"Unpaid", val:sumAmt(rangeInv.filter(i=>i.status==="Unpaid")), color:T.danger },
                { label:"Partial", val:sumAmt(rangeInv.filter(i=>i.status==="Partial")), color:T.primary },
              ].map(r=>(
                <div key={r.label} style={{ flex:1, background:r.color+"12", border:`1px solid ${r.color}33`, borderRadius:8, padding:"8px 10px", textAlign:"center" }}>
                  <div style={{ fontSize:10, color:r.color, fontWeight:700, textTransform:"uppercase" }}>{r.label}</div>
                  <div style={{ fontSize:13, fontWeight:800, color:r.color, fontFamily:T.mono, marginTop:2 }}>{fmtBDT(r.val)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// SALES INVOICES
// ═══════════════════════════════════════════════════════════════════════════════

function SalesInvoices({ data, setData }) {
  const [filterChannel, setFilterChannel] = useState("");
  const [filterPayStatus, setFilterPayStatus] = useState("");
  const [filterOrderStatus, setFilterOrderStatus] = useState("");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [activeTab, setActiveTab] = useState("table"); // "table" | "summary"
  const [show, setShow] = useState(false);
  const [printInv, setPrintInv] = useState(null);
  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState("date");
  const [sortDir, setSortDir] = useState("desc");

  // New Invoice form state
  const emptyForm = {
    shopName:"", shopOwner:"", clientAddress:"", clientPhone:"", channel:"In-Store", invoiceId:"",
    items:[],
    deliveryCharge:0, paymentType:"Full", paymentMethod:"Cash",
    discountType:"Flat", discountValue:0,
  };
  const [form, setForm] = useState(emptyForm);

  // Multi-size line builder state
  // currentLine holds: productId, color, colorHex, rateType, rate, sizeQtys:{size:qty,...}
  const emptyLine = { productId:"", color:"", colorHex:"", rateType:"MRP", rate:0, sizeQtys:{}, lineDiscount:0, lineDiscountType:"Flat" };
  const [currentLine, setCurrentLine] = useState(emptyLine);

  const selectedClient = data.clients.find(c=>c.name===form.shopName||c.name===form.shopOwner);
  const prevDue = selectedClient ? selectedClient.balance : 0;
  const advance = selectedClient ? (selectedClient.advance||0) : 0;
  const selectedProduct = data.inventory.find(p=>p.id===Number(currentLine.productId)||p.title===currentLine.productId);
  const availColors = selectedProduct ? selectedProduct.colors : [];
  const selectedColor = availColors.find(c=>c.name===currentLine.color);
  const availSizes = selectedProduct ? selectedProduct.selectedSizes : [];

  const subtotal = form.items.reduce((s,i)=>s+i.qty*i.rate,0);
  const discountAmt = form.discountType==="Percentage"
    ? subtotal*(Number(form.discountValue||0)/100)
    : Number(form.discountValue||0);
  const formAdvance = Number(form.advancePayment||0);
  const grandTotal = subtotal - discountAmt + prevDue - advance - formAdvance + Number(form.deliveryCharge||0);
  const partialPayment = form.paymentType==="Full" ? grandTotal : Number(form.partialAmount||0);
  const remainingDue = grandTotal - partialPayment;

  const addLines = () => {
    if (!currentLine.productId || !currentLine.color) return;
    const prod = data.inventory.find(p=>p.title===currentLine.productId);
    const col = prod?.colors.find(c=>c.name===currentLine.color);
    const rate = Number(currentLine.rate)||0;
    const lineDiscount = Number(currentLine.lineDiscount)||0;
    const effectiveRate = currentLine.lineDiscountType==="Percentage"
      ? Math.max(0, rate - rate*(lineDiscount/100))
      : Math.max(0, rate - lineDiscount);
    const newItems = availSizes
      .filter(sz => Number(currentLine.sizeQtys[sz]||0) > 0)
      .map(sz => ({
        name: prod?.title||"",
        productId: prod?.skuId||prod?.id||"",
        color: currentLine.color,
        colorHex: col?.hex||"#888",
        size: sz,
        qty: Number(currentLine.sizeQtys[sz]),
        rateType: currentLine.rateType,
        rate: effectiveRate,
        originalRate: rate,
        lineDiscount,
        price: effectiveRate,
      }));
    if (newItems.length === 0) return;
    setForm(f=>({ ...f, items:[...f.items, ...newItems] }));
    setCurrentLine(emptyLine);
  };

  const save = () => {
    const editingInv = form.invoiceId ? data.salesInvoices.find(i=>i.id===form.invoiceId) : null;
    const invId = form.invoiceId || uid("INV");
    const discountLabel = Number(form.discountValue||0)>0
      ? (form.discountType==="Percentage" ? `${form.discountValue}%` : `Flat ৳${form.discountValue}`)
      : "";
    const inv = {
      id:invId, date:editingInv?editingInv.date:today, time:editingInv?editingInv.time:new Date().toLocaleTimeString("en-BD",{hour:"2-digit",minute:"2-digit"}),
      client:form.shopName, clientPhone:form.clientPhone, clientAddress:form.clientAddress,
      shopOwner:form.shopOwner,
      channel:form.channel, items:form.items,
      subtotal, discountAmount:discountAmt, discountLabel,
      previousDue:prevDue, advance: advance + formAdvance, advancePayment:formAdvance, deliveryCharge:Number(form.deliveryCharge||0),
      grandTotal, paymentType:form.paymentType, paymentMethod:form.paymentMethod,
      partialPayment, remainingDue,
      total:grandTotal, status: remainingDue<=0?"Paid":"Partial",
      orderStatus: editingInv?.orderStatus,
    };
    // If editing, first reverse the old invoice's effect on client balance before applying the new one
    let clients = data.clients;
    if (editingInv) {
      const reverseDelta = -((editingInv.remainingDue||0) - (editingInv.advance||0));
      clients = clients.map(c=>c.name===editingInv.client
        ? { ...c, balance: c.balance + (editingInv.remainingDue||0) - (editingInv.advance||0),
            ledger:[...(c.ledger||[]), { date:today, desc:"Invoice Edited (Reversal)", ref:invId,
              debit: reverseDelta>0?reverseDelta:0, credit: reverseDelta<0?-reverseDelta:0 }] }
        : c
      );
    }
    const newDelta = remainingDue - advance;
    clients = clients.map(c=>c.name===form.shopName
      ? { ...c, balance: Math.max(0, c.balance - advance + remainingDue),
          ledger:[...(c.ledger||[]), { date:today, desc: editingInv?"Invoice Edited":"Sale Invoice", ref:invId,
            debit: newDelta>0?newDelta:0, credit: newDelta<0?-newDelta:0 }] }
      : c
    );
    const salesInvoices = editingInv
      ? data.salesInvoices.map(i=>i.id===invId?inv:i)
      : [...data.salesInvoices, inv];
    // Adjust inventory: reverse old invoice's stock effect (if editing), then deduct new items
    const inventory = editingInv
      ? adjustInventoryStock(inv.items, -1)(adjustInventoryStock(editingInv.items||[], +1)(data.inventory))
      : adjustInventoryStock(inv.items, -1)(data.inventory);
    if (editingInv) {
      setData(d=>({ ...d, salesInvoices, clients, inventory }));
    } else {
      const cf = { id:Date.now(), refId:invId, date:today, type:"Inflow", category:"Sales", description:`Invoice ${invId}`, amount:partialPayment };
      setData(d=>({ ...d, salesInvoices, clients, inventory, cashflows:[...d.cashflows, cf] }));
    }
    setShow(false); setForm(emptyForm);
  };

  const editInv = inv => {
    setForm({
      shopName:inv.client||"", shopOwner:inv.shopOwner||"", clientAddress:inv.clientAddress||"", clientPhone:inv.clientPhone||"",
      channel:inv.channel||"In-Store", invoiceId:inv.id, items:inv.items||[],
      deliveryCharge:inv.deliveryCharge||0, paymentType:inv.paymentType||"Full", paymentMethod:inv.paymentMethod||"Cash",
      discountType: inv.discountLabel?.includes("%") ? "Percentage" : "Flat",
      discountValue: Number(inv.discountAmount)||0,
      advancePayment: inv.advancePayment||0,
      partialAmount: inv.partialPayment||0,
    });
    setShow(true);
  };

  const markPaid = id => {
    const inv = data.salesInvoices.find(i=>i.id===id);
    const amt = inv.remainingDue||inv.total;
    const clients = data.clients.map(c=>c.name===inv.client
      ? { ...c, balance:Math.max(0,c.balance-amt),
          ledger:[...(c.ledger||[]), { date:today, desc:"Payment", ref:id, debit:0, credit:amt }] }
      : c
    );
    const cf = { id:Date.now(), refId:id, date:today, type:"Inflow", category:"Sales Collection", description:`Payment for ${id}`, amount:amt };
    setData(d=>({ ...d, salesInvoices:d.salesInvoices.map(i=>i.id===id?{ ...i, status:"Paid", remainingDue:0, partialPayment:i.grandTotal||i.total } :i), clients, cashflows:[...d.cashflows, cf] }));
  };

  const deleteInv = id => {
    if (!window.confirm("Delete this invoice? Inventory & client balance will be reversed.")) return;
    const inv = data.salesInvoices.find(i=>i.id===id);
    const revDelta = inv ? -((inv.remainingDue||0) - (inv.advance||0)) : 0;
    const clients = inv ? data.clients.map(c=>c.name===inv.client
      ? { ...c, balance: Math.max(0, c.balance + (inv.remainingDue||0) - (inv.advance||0)),
          ledger:[...(c.ledger||[]), { date:today, desc:"Invoice Deleted (Reversal)", ref:id,
            debit: revDelta>0?revDelta:0, credit: revDelta<0?-revDelta:0 }] }
      : c
    ) : data.clients;
    const inventory = inv ? adjustInventoryStock(inv.items||[], +1)(data.inventory) : data.inventory;
    setData(d=>({ ...d, salesInvoices:d.salesInvoices.filter(i=>i.id!==id), clients, inventory, cashflows:d.cashflows.filter(c=>c.refId!==id) }));
  };


  const updateOrderStatus = (id, orderStatus) => {
    setData(d=>({ ...d, salesInvoices:d.salesInvoices.map(i=>i.id===id?{...i,orderStatus}:i) }));
  };

  const updatePaymentStatus = (id, status) => {
    setData(d=>({ ...d, salesInvoices:d.salesInvoices.map(i=>i.id===id?{...i,status}:i) }));
  };


  const toggleSort = field => {
    if (sortField===field) setSortDir(d=>d==="asc"?"desc":"asc");
    else { setSortField(field); setSortDir("asc"); }
  };

  const invoices = [...data.salesInvoices].filter(inv=>{
    if (search) {
      const s = search.toLowerCase();
      if (!inv.id.toLowerCase().includes(s) && !(inv.client||"").toLowerCase().includes(s)) return false;
    }
    if (filterChannel && inv.channel!==filterChannel) return false;
    if (filterPayStatus && inv.status!==filterPayStatus) return false;
    if (filterOrderStatus && (inv.orderStatus||"Processing")!==filterOrderStatus) return false;
    if (filterDateFrom && inv.date < filterDateFrom) return false;
    if (filterDateTo && inv.date > filterDateTo) return false;
    return true;
  }).sort((a,b)=>{
    let av=a[sortField]||"", bv=b[sortField]||"";
    if (sortField==="total"||sortField==="grandTotal") { av=Number(a.grandTotal||a.total||0); bv=Number(b.grandTotal||b.total||0); }
    if (av<bv) return sortDir==="asc"?-1:1;
    if (av>bv) return sortDir==="asc"?1:-1;
    return 0;
  });

  const SortTh = ({ field, label }) => (
    <th onClick={()=>toggleSort(field)} style={{ padding:"11px 14px", fontSize:10, color:sortField===field?T.primary:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface, cursor:"pointer", whiteSpace:"nowrap", userSelect:"none" }}>
      {label} <SortIcon dir={sortField===field?sortDir:null} />
    </th>
  );

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
        <div>
          <div style={{ fontSize:20, fontWeight:900, color:T.text }}>Sales &amp; Invoices</div>
          <div style={{ fontSize:12, color:T.muted }}>In-Store · Daraz · Website · Bulk</div>
        </div>
        <button style={btn()} onClick={()=>{ setForm(emptyForm); setShow(true); }}>+ New Invoice</button>
      </div>

      {/* Tabs */}
      <div style={{ display:"flex", gap:8, marginBottom:16 }}>
        {[{id:"table",label:"📋 Invoice Table"},{id:"summary",label:"📊 Sales Summary"}].map(tab=>(
          <button key={tab.id} style={{ ...pill(activeTab===tab.id), fontSize:13 }} onClick={()=>setActiveTab(tab.id)}>{tab.label}</button>
        ))}
      </div>

      {/* Search & Filter Bar */}
      <div style={{ display:"flex", gap:10, marginBottom:14, flexWrap:"wrap", alignItems:"center" }}>
        <input style={{ ...inp(), maxWidth:280, flex:"1 1 200px" }} placeholder="🔍 Search Invoice ID or Client..." value={search} onChange={e=>setSearch(e.target.value)} />
        <input style={{ ...inp(), width:130 }} type="date" value={filterDateFrom} onChange={e=>setFilterDateFrom(e.target.value)} title="From Date" />
        <input style={{ ...inp(), width:130 }} type="date" value={filterDateTo} onChange={e=>setFilterDateTo(e.target.value)} title="To Date" />
        <select style={{ ...sel(), width:130 }} value={filterChannel} onChange={e=>setFilterChannel(e.target.value)}>
          <option value="">All Channels</option>
          {CHANNELS.map(c=><option key={c}>{c}</option>)}
        </select>
        <select style={{ ...sel(), width:130 }} value={filterPayStatus} onChange={e=>setFilterPayStatus(e.target.value)}>
          <option value="">All Pay Status</option>
          {PAYMENT_STATUSES.map(s=><option key={s}>{s}</option>)}
        </select>
        <select style={{ ...sel(), width:140 }} value={filterOrderStatus} onChange={e=>setFilterOrderStatus(e.target.value)}>
          <option value="">All Order Status</option>
          {ORDER_STATUSES.map(s=><option key={s}>{s}</option>)}
        </select>
        {(search||filterChannel||filterPayStatus||filterOrderStatus||filterDateFrom||filterDateTo) && (
          <button style={btn(T.danger,true,true)} onClick={()=>{ setSearch(""); setFilterChannel(""); setFilterPayStatus(""); setFilterOrderStatus(""); setFilterDateFrom(""); setFilterDateTo(""); }}>✕ Clear</button>
        )}
        <span style={{ fontSize:12, color:T.dim, marginLeft:4 }}>{invoices.length} result{invoices.length!==1?"s":""}</span>
      </div>

      {activeTab==="table" && (
      <div style={glassCard()}>
        <div className="table-wrap" style={{ overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse" }}>
            <thead>
              <tr>
                <SortTh field="id" label="Invoice ID" />
                <SortTh field="date" label="Date / Time" />
                <SortTh field="client" label="Client Name" />
                <th style={{ padding:"11px 14px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface }}>Address</th>
                <th style={{ padding:"11px 14px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface, whiteSpace:"nowrap" }}>Contact No</th>
                <th style={{ padding:"11px 14px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface, whiteSpace:"nowrap" }}>Product Info</th>
                <SortTh field="total" label="Bill Amount" />
                <SortTh field="channel" label="Sales Channel" />
                <th style={{ padding:"11px 14px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface, whiteSpace:"nowrap" }}>Payment Status</th>
                <th style={{ padding:"11px 14px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface, whiteSpace:"nowrap" }}>Order Status</th>
                <th style={{ padding:"11px 14px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map(inv=>{
                const orderStatus = inv.orderStatus||"Processing";
                const osColor = ORDER_STATUS_COLORS()[orderStatus]||T.muted;
                const chColor = CHANNEL_COLORS()[inv.channel]||T.muted;
                // Build product info grouped by product+color
                const prodGroups = [];
                (inv.items||[]).forEach(item => {
                  const key = `${item.name}||${item.color}`;
                  const g = prodGroups.find(g=>g.key===key);
                  if (g) { g.sizes.push({size:item.size,qty:item.qty}); g.totalQty+=item.qty; }
                  else prodGroups.push({ key, name:item.name, productId:item.productId||"", color:item.color, colorHex:item.colorHex||"#888", sizes:[{size:item.size,qty:item.qty}], totalQty:item.qty });
                });
                return (
                <tr key={inv.id} style={{ borderBottom:`1px solid ${T.border}` }}
                  onMouseEnter={e=>e.currentTarget.style.background=T.cardHover}
                  onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                  {/* Invoice ID */}
                  <td style={{ padding:"11px 14px", whiteSpace:"nowrap" }}>
                    <div style={{ color:T.primary, fontWeight:700, fontFamily:T.mono, fontSize:12 }}>{inv.id}</div>
                  </td>
                  {/* Date / Time */}
                  <td style={{ padding:"11px 14px", whiteSpace:"nowrap" }}>
                    <div style={{ color:T.text, fontSize:12, fontWeight:600 }}>{inv.date}</div>
                    <div style={{ color:T.dim, fontSize:10 }}>{inv.time||"—"}</div>
                  </td>
                  {/* Client Name */}
                  <td style={{ padding:"11px 14px", color:T.text, fontSize:13, minWidth:130 }}>
                    <div style={{ fontWeight:600 }}>{inv.client||"Walk-in"}</div>
                    {inv.shopOwner && <div style={{ fontSize:11, color:T.dim }}>{inv.shopOwner}</div>}
                  </td>
                  {/* Address */}
                  <td style={{ padding:"11px 14px", color:T.muted, fontSize:12, maxWidth:130, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{inv.clientAddress||"—"}</td>
                  {/* Contact No */}
                  <td style={{ padding:"11px 14px", color:T.muted, fontSize:12, whiteSpace:"nowrap" }}>{inv.clientPhone||"—"}</td>
                  {/* Product Info: Image-ID-Color-Size-Qty */}
                  <td style={{ padding:"8px 14px", minWidth:200, maxWidth:280 }}>
                    <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                      {prodGroups.slice(0,2).map((g,gi)=>(
                        <div key={g.key+gi} style={{ display:"flex", alignItems:"flex-start", gap:6, background:T.surface, borderRadius:7, padding:"5px 8px", border:`1px solid ${T.border}` }}>
                          {/* Color swatch as "image" proxy */}
                          <div style={{ width:22, height:22, borderRadius:4, background:g.colorHex, border:`1px solid ${T.border}`, flexShrink:0, marginTop:1 }} />
                          <div style={{ flex:1, minWidth:0 }}>
                            <div style={{ fontSize:10, fontWeight:700, color:T.primary, fontFamily:T.mono, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{g.productId||"—"}</div>
                            <div style={{ fontSize:11, color:T.text, fontWeight:600, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{g.name}</div>
                            <div style={{ display:"flex", gap:4, flexWrap:"wrap", marginTop:2 }}>
                              <span style={{ fontSize:9, color:T.muted, background:T.card, borderRadius:3, padding:"1px 5px", border:`1px solid ${T.border}` }}>{g.color}</span>
                              {g.sizes.map(s=>(
                                <span key={s.size} style={{ fontSize:9, color:T.dim, background:T.card, borderRadius:3, padding:"1px 5px", border:`1px solid ${T.border}` }}>{s.size}×{s.qty}</span>
                              ))}
                              <span style={{ fontSize:9, color:T.primary, fontWeight:700 }}>={g.totalQty}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                      {prodGroups.length>2 && <div style={{ fontSize:10, color:T.dim, paddingLeft:4 }}>+{prodGroups.length-2} more product(s)</div>}
                    </div>
                  </td>
                  {/* Bill Amount */}
                  <td style={{ padding:"11px 14px", fontWeight:700, fontFamily:T.mono, color:T.text, whiteSpace:"nowrap" }}>
                    <div>{fmtBDT(inv.grandTotal||inv.total)}</div>
                    {inv.remainingDue>0 && <div style={{ fontSize:11, color:T.danger }}>Due: {fmtBDT(inv.remainingDue)}</div>}
                  </td>
                  {/* Sales Channel */}
                  <td style={{ padding:"11px 14px" }}>
                    <Badge color={chColor}>{inv.channel||"—"}</Badge>
                  </td>
                  {/* Payment Status */}
                  <td style={{ padding:"8px 14px" }}>
                    <select
                      value={inv.status}
                      onChange={e=>updatePaymentStatus(inv.id, e.target.value)}
                      style={{ ...sel(), padding:"5px 8px", fontSize:11, fontWeight:700, width:"auto", minWidth:90,
                        color: inv.status==="Paid"?T.success:inv.status==="Unpaid"?T.danger:T.primary,
                        background: inv.status==="Paid"?T.success+"15":inv.status==="Unpaid"?T.danger+"15":T.primary+"15",
                        border:`1px solid ${inv.status==="Paid"?T.success:inv.status==="Unpaid"?T.danger:T.primary}44`,
                      }}>
                      {PAYMENT_STATUSES.map(s=><option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  {/* Order Status */}
                  <td style={{ padding:"8px 14px" }}>
                    <select
                      value={orderStatus}
                      onChange={e=>updateOrderStatus(inv.id, e.target.value)}
                      style={{ ...sel(), padding:"5px 8px", fontSize:11, fontWeight:700, width:"auto", minWidth:110,
                        color: osColor,
                        background: osColor+"18",
                        border:`1px solid ${osColor}44`,
                      }}>
                      {ORDER_STATUSES.map(s=><option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  {/* Actions */}
                  <td style={{ padding:"8px 14px" }}>
                    <div style={{ display:"flex", gap:5, flexWrap:"wrap" }}>
                      <button style={btn(T.primary,true,true)} onClick={()=>setPrintInv(inv)} title="Print Invoice">🖨</button>
                      <button style={btn(T.accent,true,true)} onClick={()=>editInv(inv)} title="Edit">✏️</button>
                      <button style={btn(T.danger,true,true)} onClick={()=>deleteInv(inv.id)} title="Delete">🗑</button>
                    </div>
                  </td>
                </tr>
              );})}
              {invoices.length===0 && (
                <tr><td colSpan={11} style={{ padding:32, textAlign:"center", color:T.dim, fontSize:14 }}>No invoices found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {activeTab==="summary" && <SalesSummary data={data} />}

      {/* Print Modal */}
      {printInv && <InvoicePrintModal inv={printInv} onClose={()=>setPrintInv(null)} />}

      {/* New Invoice Modal */}
      {show && (
        <div style={{ position:"fixed", inset:0, background:"#000000cc", display:"flex", alignItems:"flex-start", justifyContent:"center", zIndex:999, overflowY:"auto", padding:"20px 0" }}
          onClick={e=>e.target===e.currentTarget&&setShow(false)}>
          <div style={{ ...glassCard(), padding:0, width:"min(860px,97vw)", maxHeight:"calc(100vh - 40px)", overflow:"hidden", display:"flex", flexDirection:"column" }}>
            <div style={{ padding:"18px 24px", borderBottom:`1px solid ${T.border}`, background:T.surface, display:"flex", justifyContent:"space-between", alignItems:"center", flexShrink:0 }}>
              <div style={{ fontSize:18, fontWeight:800, color:T.text }}>{form.invoiceId && data.salesInvoices.find(i=>i.id===form.invoiceId) ? "✏️ Edit Sales Invoice" : "📋 New Sales Invoice"}</div>
              <button style={btn(T.dim,true,true)} onClick={()=>setShow(false)}>✕ Close</button>
            </div>
            <div style={{ overflowY:"auto", padding:24, display:"flex", flexDirection:"column", gap:20 }}>

              {/* SECTION 1: Shop / Client Info */}
              <div style={{ ...glassCard(), padding:20 }}>
                <div style={{ fontSize:13, fontWeight:800, color:T.primary, textTransform:"uppercase", letterSpacing:1.5, marginBottom:14 }}>① Client Info</div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr 1fr", gap:12, marginBottom:12 }}>
                  <div>
                    <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Shop Name *</label>
                    <select style={{ ...sel(), width:"100%" }} value={form.shopName} onChange={e=>{
                      const client = data.clients.find(c=>c.name===e.target.value);
                      setForm(f=>({...f, shopName:e.target.value, clientPhone:client?.phone||f.clientPhone, clientAddress:client?.address||f.clientAddress}));
                    }}>
                      <option value="">Select shop / client</option>
                      {data.clients.map(c=><option key={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Shop Owner</label>
                    <input style={inp()} placeholder="Owner name" value={form.shopOwner} onChange={e=>setForm(f=>({...f,shopOwner:e.target.value}))} />
                  </div>
                  <div>
                    <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Contact No</label>
                    <input style={inp()} placeholder="Phone number" value={form.clientPhone} onChange={e=>setForm(f=>({...f,clientPhone:e.target.value}))} />
                  </div>
                  <div>
                    <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Invoice ID</label>
                    <input style={inp()} placeholder="Leave blank to generate" value={form.invoiceId} onChange={e=>setForm(f=>({...f,invoiceId:e.target.value}))} />
                  </div>
                </div>
                <div style={{ display:"grid", gridTemplateColumns:"2fr 1fr", gap:12 }}>
                  <div>
                    <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Address</label>
                    <input style={inp()} placeholder="Shop / delivery address" value={form.clientAddress} onChange={e=>setForm(f=>({...f,clientAddress:e.target.value}))} />
                  </div>
                  <div>
                    <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Sales Channel *</label>
                    <select style={{ ...sel(), width:"100%" }} value={form.channel} onChange={e=>setForm(f=>({...f,channel:e.target.value}))}>
                      {CHANNELS.map(c=><option key={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              {/* SECTION 2: Product Line Builder */}
              <div style={{ ...glassCard(), padding:20 }}>
                <div style={{ fontSize:13, fontWeight:800, color:T.accent, textTransform:"uppercase", letterSpacing:1.5, marginBottom:14 }}>② Product Info</div>

                {/* Multi-size line builder */}
                <div style={{ background:T.surface, borderRadius:10, padding:16, marginBottom:14 }}>
                  <div style={{ fontSize:12, fontWeight:700, color:T.muted, marginBottom:10 }}>Add Product — Select by ID or Name, then enter Qty per Size</div>

                  {/* Row 1: Product ID → auto fills rest */}
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1.8fr 1.2fr 1.2fr 1fr 0.9fr auto", gap:10, alignItems:"flex-end", marginBottom:12 }}>
                    {/* Product ID Dropdown */}
                    <div>
                      <label style={{ fontSize:10, color:T.dim, display:"block", marginBottom:3, fontWeight:700 }}>Product ID (SKU)</label>
                      <select style={{ ...sel(), width:"100%" }} value={currentLine.productId} onChange={e=>{
                        const prod = data.inventory.find(p=>p.skuId===e.target.value||p.title===e.target.value);
                        setCurrentLine(()=>({ ...emptyLine, productId:e.target.value, rate:prod?getProductMRP(prod):0 }));
                      }}>
                        <option value="">Select ID</option>
                        {data.inventory.map(p=><option key={p.id} value={p.title}>{p.skuId||p.id}</option>)}
                      </select>
                    </div>
                    {/* Product Name — auto-filled read-only */}
                    <div>
                      <label style={{ fontSize:10, color:T.dim, display:"block", marginBottom:3, fontWeight:700 }}>Product Name</label>
                      <div style={{ ...inp(), background:"#060910", color: currentLine.productId ? T.text : T.dim, fontSize:12, display:"flex", alignItems:"center" }}>
                        {currentLine.productId
                          ? (() => { const p = data.inventory.find(x=>x.title===currentLine.productId); return p ? p.title : currentLine.productId; })()
                          : <span style={{ color:T.dim }}>Auto-filled</span>
                        }
                      </div>
                    </div>
                    {/* Color Dropdown */}
                    <div>
                      <label style={{ fontSize:10, color:T.dim, display:"block", marginBottom:3, fontWeight:700 }}>Color</label>
                      <select style={{ ...sel(), width:"100%" }} value={currentLine.color} onChange={e=>{
                        const col = availColors.find(c=>c.name===e.target.value);
                        setCurrentLine(l=>({ ...l, color:e.target.value, colorHex:col?.hex||"#888", sizeQtys:{} }));
                      }} disabled={!currentLine.productId}>
                        <option value="">Select Color</option>
                        {availColors.map(c=>(
                          <option key={c.name} value={c.name}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    {/* Price Type */}
                    <div>
                      <label style={{ fontSize:10, color:T.dim, display:"block", marginBottom:3, fontWeight:700 }}>Price Type</label>
                      <select style={{ ...sel(), width:"100%" }}
                        value={currentLine.rateType}
                        onChange={e=>{
                          const prod = data.inventory.find(p=>p.title===currentLine.productId);
                          const rate = e.target.value==="DP" ? getProductDP(prod) : getProductMRP(prod);
                          setCurrentLine(l=>({ ...l, rateType:e.target.value, rate:rate||l.rate }));
                        }}
                        disabled={!currentLine.productId}>
                        <option value="MRP">MRP{currentLine.productId ? " ৳"+Number(data.inventory.find(p=>p.title===currentLine.productId)?.mrp||0).toLocaleString() : ""}</option>
                        <option value="DP">DP{currentLine.productId ? " ৳"+Number(data.inventory.find(p=>p.title===currentLine.productId)?.dealerPrice||0).toLocaleString() : ""}</option>
                      </select>
                    </div>
                    {/* Rate */}
                    <div>
                      <label style={{ fontSize:10, color:T.dim, display:"block", marginBottom:3, fontWeight:700 }}>Rate ৳</label>
                      <input style={{ ...inp(), borderColor: currentLine.color ? T.success+"88" : T.border }} type="number" value={currentLine.rate||""} onChange={e=>setCurrentLine(l=>({ ...l, rate:Number(e.target.value) }))} disabled={!currentLine.color} placeholder="0" />
                    </div>
                    {/* Per-Product Discount */}
                    <div>
                      <label style={{ fontSize:10, color:T.accent, display:"block", marginBottom:3, fontWeight:700 }}>Discount</label>
                      <div style={{ display:"flex", gap:4, marginBottom:4 }}>
                        {["Flat","Pct"].map(t=>(
                          <button key={t} style={{ ...pill(currentLine.lineDiscountType===(t==="Pct"?"Percentage":"Flat"), T.accent), flex:1, textAlign:"center", fontSize:10, padding:"3px 6px" }}
                            onClick={()=>setCurrentLine(l=>({ ...l, lineDiscountType:t==="Pct"?"Percentage":"Flat", lineDiscount:0 }))}>
                            {t==="Pct"?"% Off":"৳ Flat"}
                          </button>
                        ))}
                      </div>
                      <div style={{ position:"relative" }}>
                        <span style={{ position:"absolute", left:7, top:"50%", transform:"translateY(-50%)", color:T.accent, fontWeight:800, fontSize:11 }}>
                          {currentLine.lineDiscountType==="Percentage"?"%":"৳"}
                        </span>
                        <input style={{ ...inp(), paddingLeft:20, borderColor: Number(currentLine.lineDiscount||0)>0 ? T.accent+"88" : T.border }} type="number" min="0" max={currentLine.lineDiscountType==="Percentage"?100:undefined} value={currentLine.lineDiscount||""} onChange={e=>setCurrentLine(l=>({ ...l, lineDiscount:Number(e.target.value) }))} disabled={!currentLine.color} placeholder="0" />
                      </div>
                      {Number(currentLine.lineDiscount||0)>0 && currentLine.rate>0 && (
                        <div style={{ fontSize:10, color:T.accent, marginTop:2, fontWeight:600 }}>
                          → {fmtBDT(currentLine.lineDiscountType==="Percentage" ? Math.max(0, currentLine.rate - currentLine.rate*(currentLine.lineDiscount/100)) : Math.max(0, currentLine.rate - currentLine.lineDiscount))}
                        </div>
                      )}
                    </div>
                    <button style={{ ...btn(T.primary), alignSelf:"flex-end" }} onClick={addLines}
                      disabled={!currentLine.productId||!currentLine.color||availSizes.every(sz=>!Number(currentLine.sizeQtys[sz]||0))}>
                      + Add
                    </button>
                  </div>

                  {/* Size Qty Grid — shown once color is selected */}
                  {currentLine.color && availSizes.length > 0 && (
                    <div style={{ background:T.card, borderRadius:8, padding:14, border:`1px solid ${T.border}` }}>
                      <div style={{ fontSize:11, fontWeight:700, color:T.muted, marginBottom:10, display:"flex", alignItems:"center", gap:8 }}>
                        <span style={{ width:10, height:10, borderRadius:"50%", background:currentLine.colorHex||"#888", display:"inline-block", border:"1px solid #ffffff22" }} />
                        <span>Size Qty — {currentLine.color}</span>
                        <span style={{ fontSize:10, color:T.dim, marginLeft:4 }}>Enter qty for each size</span>
                      </div>
                      <div style={{ display:"flex", gap:12, flexWrap:"wrap" }}>
                        {availSizes.map(sz => {
                          const stockQty = selectedColor?.sizeQtys?.[sz]||0;
                          const enteredQty = Number(currentLine.sizeQtys[sz]||0);
                          return (
                            <div key={sz} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:3 }}>
                              <div style={{ fontSize:11, fontWeight:800, color:T.text, background:T.surface, borderRadius:5, padding:"2px 10px", border:`1px solid ${enteredQty>0?T.primary+"66":T.border}` }}>{sz}</div>
                              <input
                                style={{ ...inp(), width:58, textAlign:"center", padding:"6px 4px", borderColor: enteredQty>0 ? T.success+"99" : T.border, fontSize:13, fontWeight:700 }}
                                type="number" min="0"
                                placeholder="0"
                                value={currentLine.sizeQtys[sz]||""}
                                onChange={e=>setCurrentLine(l=>({ ...l, sizeQtys:{ ...l.sizeQtys, [sz]:e.target.value } }))}
                              />
                              <div style={{ fontSize:10, color: stockQty===0?T.danger:T.dim }}>Stk: {stockQty}</div>
                            </div>
                          );
                        })}
                      </div>
                      {(() => {
                        const totalQty = availSizes.reduce((s,sz)=>s+Number(currentLine.sizeQtys[sz]||0),0);
                        return totalQty > 0 ? (
                          <div style={{ marginTop:10, padding:"7px 12px", background:T.primary+"12", borderRadius:7, fontSize:12, color:T.primary, fontWeight:700, display:"flex", gap:16 }}>
                            <span>Total Qty: {totalQty}</span>
                            <span>Rate: ৳{Number(currentLine.rate||0).toLocaleString()}</span>
                            {Number(currentLine.lineDiscount||0)>0 && <span style={{ color:T.accent }}>Disc: {currentLine.lineDiscountType==="Percentage"?currentLine.lineDiscount+"%":"৳"+currentLine.lineDiscount}</span>}
                            <span style={{ color:T.success }}>Net: ৳{(currentLine.lineDiscountType==="Percentage" ? Math.max(0,Number(currentLine.rate||0)-Number(currentLine.rate||0)*(Number(currentLine.lineDiscount||0)/100)) : Math.max(0,Number(currentLine.rate||0)-Number(currentLine.lineDiscount||0))).toLocaleString()}</span>
                            <span>Amount: ৳{(totalQty*(currentLine.lineDiscountType==="Percentage"?Math.max(0,Number(currentLine.rate||0)-Number(currentLine.rate||0)*(Number(currentLine.lineDiscount||0)/100)):Math.max(0,Number(currentLine.rate||0)-Number(currentLine.lineDiscount||0)))).toLocaleString()}</span>
                          </div>
                        ) : null;
                      })()}
                    </div>
                  )}
                </div>

                {/* Items table — Product ID | Color | Size Wise Qty (merged rows) | Total Qty | Rate | Amount */}
                {form.items.length > 0 ? (() => {
                  // Group by product+color for size-wise display
                  const groups = [];
                  form.items.forEach((item, idx) => {
                    const key = `${item.name}||${item.color}`;
                    const g = groups.find(g=>g.key===key);
                    if (g) { g.sizes.push({size:item.size, qty:item.qty, idx}); g.totalQty+=item.qty; }
                    else groups.push({ key, name:item.name, productId:item.productId, color:item.color, colorHex:item.colorHex, rate:item.rate, rateType:item.rateType, sizes:[{size:item.size, qty:item.qty, idx}], totalQty:item.qty, firstIdx:idx });
                  });
                  return (
                    <div className="table-wrap" style={{ overflowX:"auto" }}>
                      <table style={{ width:"100%", borderCollapse:"collapse" }}>
                        <thead>
                          <tr style={{ background:T.surface }}>
                            {["#","Product ID","Product","Color","Size Wise Qty","Total Qty","Rate","Amount",""].map((h,i)=>(
                              <th key={h+i} style={{ padding:"7px 10px", fontSize:10, color:T.muted, textAlign:["Total Qty","Rate","Amount"].includes(h)?"right":"left", borderBottom:`1px solid ${T.border}`, fontWeight:700, textTransform:"uppercase", letterSpacing:0.7, whiteSpace:"nowrap" }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {groups.map((g, gi)=>(
                            <tr key={g.key+gi} style={{ borderBottom:`1px solid ${T.border}` }}
                              onMouseEnter={e=>e.currentTarget.style.background=T.cardHover}
                              onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                              <td style={{ padding:"9px 10px", fontSize:12, color:T.dim }}>{gi+1}</td>
                              <td style={{ padding:"9px 10px", fontSize:11, color:T.muted, fontFamily:T.mono, whiteSpace:"nowrap" }}>{g.productId||"—"}</td>
                              <td style={{ padding:"9px 10px", fontSize:13, color:T.text, fontWeight:600, maxWidth:180 }}>{g.name}</td>
                              <td style={{ padding:"9px 10px", fontSize:13 }}>
                                <span style={{ display:"inline-flex", alignItems:"center", gap:6 }}>
                                  <span style={{ width:11, height:11, borderRadius:"50%", background:g.colorHex||"#888", border:`1px solid ${T.border}`, display:"inline-block", flexShrink:0 }} />
                                  <span style={{ color:T.muted, fontSize:12 }}>{g.color}</span>
                                </span>
                              </td>
                              {/* Size wise qty chips */}
                              <td style={{ padding:"9px 10px" }}>
                                <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                                  {g.sizes.map(s=>(
                                    <div key={s.size} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:1 }}>
                                      <span style={{ fontSize:9, color:T.dim, fontWeight:700 }}>{s.size}</span>
                                      <span style={{ fontSize:12, fontWeight:800, color:T.text, background:T.surface, borderRadius:4, padding:"1px 7px", border:`1px solid ${T.border}` }}>{s.qty}</span>
                                    </div>
                                  ))}
                                </div>
                              </td>
                              <td style={{ padding:"9px 10px", fontSize:14, textAlign:"right", fontWeight:800, color:T.primary }}>{g.totalQty}</td>
                              <td style={{ padding:"9px 10px", fontSize:12, textAlign:"right", color:T.muted }}>
                                <span style={{ fontSize:10, color:T.dim, display:"block" }}>{g.rateType}</span>
                                {fmtBDT(g.rate)}
                              </td>
                              <td style={{ padding:"9px 10px", fontSize:13, textAlign:"right", fontWeight:800, color:T.text, fontFamily:T.mono }}>{fmtBDT(g.totalQty*g.rate)}</td>
                              <td style={{ padding:"9px 10px" }}>
                                <button style={btn(T.danger,true,true)} onClick={()=>{
                                  const idxsToRemove = new Set(g.sizes.map(s=>s.idx));
                                  setForm(f=>({...f, items:f.items.filter((_,j)=>!idxsToRemove.has(j))}));
                                }}>✕</button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <div style={{ display:"flex", justifyContent:"flex-end", gap:20, padding:"10px 10px 0", fontSize:13, fontWeight:700, color:T.muted, borderTop:`1px solid ${T.border}`, marginTop:2 }}>
                        <span>Groups: <span style={{ color:T.text }}>{groups.length}</span></span>
                        <span>Total Qty: <span style={{ color:T.primary }}>{form.items.reduce((s,i)=>s+i.qty,0)}</span></span>
                        <span>Subtotal: <span style={{ color:T.success, fontFamily:T.mono }}>{fmtBDT(subtotal)}</span></span>
                      </div>
                    </div>
                  );
                })() : (
                  <div style={{ textAlign:"center", padding:"24px 0", color:T.dim, fontSize:13 }}>No items added. Select Product ID, Color, enter Qty per Size, then click Add.</div>
                )}
              </div>

              {/* SECTION 3: Payment Info */}
              <div style={{ ...glassCard(), padding:20 }}>
                <div style={{ fontSize:13, fontWeight:800, color:T.success, textTransform:"uppercase", letterSpacing:1.5, marginBottom:14 }}>③ Payment Info</div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20 }}>
                  {/* Left: inputs */}
                  <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
                    <div>
                      <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Delivery Charge ৳</label>
                      <input style={inp()} type="number" min="0" value={form.deliveryCharge} onChange={e=>setForm(f=>({...f,deliveryCharge:e.target.value}))} placeholder="0" />
                    </div>

                    {/* Advance Payment */}
                    <div style={{ background:T.success+"0d", border:`1px solid ${T.success}33`, borderRadius:10, padding:12 }}>
                      <div style={{ fontSize:11, fontWeight:700, color:T.success, marginBottom:8, textTransform:"uppercase", letterSpacing:0.8 }}>Advance Payment</div>
                      <div style={{ position:"relative" }}>
                        <span style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:T.success, fontWeight:800, fontSize:13 }}>৳</span>
                        <input style={{ ...inp(), paddingLeft:26 }} type="number" min="0"
                          value={form.advancePayment||""} onChange={e=>setForm(f=>({...f,advancePayment:e.target.value}))}
                          placeholder="Enter advance amount" />
                      </div>
                      {Number(form.advancePayment||0)>0 && (
                        <div style={{ marginTop:8, fontSize:12, color:T.success, fontWeight:600 }}>
                          Advance: −{fmtBDT(Number(form.advancePayment))}
                        </div>
                      )}
                    </div>

                    {/* Overall Discount - always visible */}
                    <div style={{ background:T.accent+"0d", border:`1px solid ${T.accent}33`, borderRadius:10, padding:12 }}>
                      <div style={{ fontSize:11, fontWeight:700, color:T.accent, marginBottom:8, textTransform:"uppercase", letterSpacing:0.8 }}>Overall Discount</div>
                      <div style={{ display:"flex", gap:8, marginBottom:10 }}>
                        {["Flat","Percentage"].map(type=>(
                          <button key={type} style={{ ...pill(form.discountType===type, T.accent), flex:1, textAlign:"center", fontSize:12 }}
                            onClick={()=>setForm(f=>({...f,discountType:type,discountValue:0}))}>
                            {type==="Flat"?"৳ Flat Amount":"% Percentage"}
                          </button>
                        ))}
                      </div>
                      <div style={{ position:"relative" }}>
                        <span style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:T.accent, fontWeight:800, fontSize:13 }}>{form.discountType==="Percentage"?"%":"৳"}</span>
                        <input style={{ ...inp(), paddingLeft:26 }} type="number" min="0"
                          max={form.discountType==="Percentage"?100:undefined}
                          value={form.discountValue||""} onChange={e=>setForm(f=>({...f,discountValue:e.target.value}))}
                          placeholder={form.discountType==="Percentage"?"Enter % (e.g. 10)":"Enter discount amount"} />
                      </div>
                      {Number(form.discountValue||0)>0 && (
                        <div style={{ marginTop:8, fontSize:12, color:T.accent, fontWeight:600 }}>
                          Discount: −{fmtBDT(discountAmt)}
                          {form.discountType==="Percentage" && ` (${form.discountValue}% of ${fmtBDT(subtotal)})`}
                        </div>
                      )}
                    </div>

                    <div>
                      <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Payment Option</label>
                      <div style={{ display:"flex", gap:8 }}>
                        {["Full","Partial"].map(opt=>(
                          <button key={opt} style={{ ...pill(form.paymentType===opt, opt==="Full"?T.success:T.accent), flex:1, textAlign:"center" }}
                            onClick={()=>setForm(f=>({...f,paymentType:opt}))}>
                            {opt} Payment
                          </button>
                        ))}
                      </div>
                    </div>
                    {form.paymentType==="Partial" && (
                      <div>
                        <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Partial Amount ৳</label>
                        <input style={inp()} type="number" min="0" value={form.partialAmount||""} onChange={e=>setForm(f=>({...f,partialAmount:e.target.value}))} placeholder="Enter paid amount" />
                      </div>
                    )}
                    <div>
                      <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Payment Method</label>
                      <select style={{ ...sel(), width:"100%" }} value={form.paymentMethod} onChange={e=>setForm(f=>({...f,paymentMethod:e.target.value}))}>
                        {["COD","Bank Transfer","Cash","Credit"].map(m=><option key={m}>{m}</option>)}
                      </select>
                    </div>
                  </div>

                  {/* Right: summary */}
                  <div style={{ background:T.surface, borderRadius:12, padding:18 }}>
                    <div style={{ fontSize:11, fontWeight:800, color:T.muted, textTransform:"uppercase", letterSpacing:1.5, marginBottom:14 }}>Invoice Summary</div>
                    {[
                      { label:"Subtotal", val:fmtBDT(subtotal), color:T.text },
                      discountAmt>0 && { label:`Discount (${form.discountType==="Percentage"?form.discountValue+"%":"Flat"})`, val:"−"+fmtBDT(discountAmt), color:T.accent, note:"" },
                      { label:"Previous Due", val:fmtBDT(prevDue), color:prevDue>0?T.danger:T.dim, note:"" },
                      (advance>0||formAdvance>0) && { label:"Advance Payment", val:"−"+fmtBDT(advance+formAdvance), color:T.success, note:"" },
                      { label:"Delivery Charge", val:fmtBDT(Number(form.deliveryCharge||0)), color:T.muted },
                    ].filter(Boolean).map(row=>(
                      <div key={row.label} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"6px 0", borderBottom:`1px solid ${T.border}`, fontSize:13 }}>
                        <span style={{ color:T.muted }}>
                          {row.label}
                          {row.note && <span style={{ fontSize:10, color:T.dim, marginLeft:6 }}>({row.note})</span>}
                        </span>
                        <span style={{ fontFamily:T.mono, fontWeight:600, color:row.color }}>{row.val}</span>
                      </div>
                    ))}
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"10px 0", fontSize:17, fontWeight:900, color:T.text, borderTop:`2px solid ${T.primary}44`, marginTop:6 }}>
                      <span>Grand Total</span>
                      <span style={{ fontFamily:T.mono, color:T.primary }}>{fmtBDT(grandTotal)}</span>
                    </div>
                    {form.paymentType==="Partial" && (
                      <>
                        <div style={{ display:"flex", justifyContent:"space-between", fontSize:13, color:T.success, padding:"5px 0" }}>
                          <span>Partial Payment</span>
                          <span style={{ fontFamily:T.mono, fontWeight:700 }}>{fmtBDT(Number(form.partialAmount||0))}</span>
                        </div>
                        <div style={{ display:"flex", justifyContent:"space-between", fontSize:14, fontWeight:800, color:T.danger, padding:"5px 0" }}>
                          <span>Remaining Due</span>
                          <span style={{ fontFamily:T.mono }}>{fmtBDT(Math.max(0,remainingDue))}</span>
                        </div>
                      </>
                    )}
                    <div style={{ marginTop:12, padding:"8px 12px", background:T.primary+"12", borderRadius:8, fontSize:11, color:T.primary, fontWeight:600, lineHeight:1.5 }}>
                      In Words: {numberToWords(grandTotal)}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer actions */}
            <div style={{ padding:"16px 24px", borderTop:`1px solid ${T.border}`, background:T.surface, display:"flex", gap:10, justifyContent:"flex-end", flexShrink:0 }}>
              <button style={btn(T.dim,true)} onClick={()=>setShow(false)}>Cancel</button>
              <button style={btn(T.success)} onClick={save} disabled={!form.shopName||form.items.length===0}>
                {form.invoiceId && data.salesInvoices.find(i=>i.id===form.invoiceId) ? "✓ Update Invoice" : "✓ Complete Invoice"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// POS TERMINAL
// ═══════════════════════════════════════════════════════════════════════════════

function POSTerminal({ data, setData }) {
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState("");
  const [isWalkIn, setIsWalkIn] = useState(true);
  const [clientName, setClientName] = useState("");
  const [clientAddress, setClientAddress] = useState("");
  const [clientContact, setClientContact] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [payment, setPayment] = useState("Cash");
  const [channel, setChannel] = useState("In-Store");
  const [done, setDone] = useState(null);
  const [printInv, setPrintInv] = useState(null);
  const [selectedProd, setSelectedProd] = useState(null);
  const [selColor, setSelColor] = useState("");
  const [selSize, setSelSize] = useState("");
  const [selQty, setSelQty] = useState(1);
  const [selPrice, setSelPrice] = useState(0);
  const [selPriceType, setSelPriceType] = useState("MRP");
  const [discountEnabled, setDiscountEnabled] = useState(false);
  const [discountType, setDiscountType] = useState("Flat");
  const [discountValue, setDiscountValue] = useState(0);

  const filtered = data.inventory.filter(p=>p.title.toLowerCase().includes(search.toLowerCase())&&getProductQty(p)>0);
  const subtotal = cart.reduce((s,i)=>s+i.qty*i.price,0);
  const discountAmt = discountEnabled
    ? (discountType==="Percentage" ? subtotal*(Number(discountValue||0)/100) : Number(discountValue||0))
    : 0;
  const total = subtotal - discountAmt;

  const openProduct = prod => {
    setSelectedProd(prod);
    setSelColor("");
    setSelSize("");
    setSelQty(1);
    setSelPrice(getProductMRP(prod));
    setSelPriceType("MRP");
  };

  const availColors = selectedProd ? selectedProd.colors : [];
  const colorObj = availColors.find(c=>c.name===selColor);
  const availSizes = selectedProd ? selectedProd.selectedSizes : [];

  const addToCart = () => {
    if (!selectedProd || !selColor || !selSize) return;
    const cartKey = `${selectedProd.id}||${selColor}||${selSize}`;
    setCart(c=>{
      const ex = c.find(i=>i._key===cartKey);
      if (ex) return c.map(i=>i._key===cartKey?{...i,qty:i.qty+Number(selQty)}:i);
      return [...c,{
        _key:cartKey, id:selectedProd.id, title:selectedProd.title,
        color:selColor, colorHex:colorObj?.hex||"#888", size:selSize,
        qty:Number(selQty), price:Number(selPrice), priceType:selPriceType
      }];
    });
    setSelectedProd(null);
  };

  const checkout = () => {
    const discountLabel = discountEnabled && discountAmt>0
      ? (discountType==="Percentage" ? `${discountValue}%` : `Flat ৳${discountValue}`)
      : "";
    const displayClient = isWalkIn ? "Walk-in Customer" : (clientName||"Walk-in Customer");
    const inv = {
      id:uid("POS"), date:today,
      client:displayClient, clientPhone:isWalkIn?"":clientContact,
      clientAddress:isWalkIn?"":clientAddress,
      shopOwner:isWalkIn?"":clientName,
      channel,
      items:cart.map(i=>({name:i.title, color:i.color, colorHex:i.colorHex, size:i.size, qty:i.qty, price:i.price, rate:i.price})),
      subtotal, discountAmount:discountAmt, discountLabel,
      grandTotal:total, total, status:"Paid",
      paymentMethod:payment,
    };
    const cf = { id:Date.now(), refId:inv.id, date:today, type:"Inflow", category:"POS Sale", description:`POS ${inv.id}`, amount:total };
    setData(d=>({ ...d, salesInvoices:[...d.salesInvoices, inv], cashflows:[...d.cashflows, cf] }));
    setDone(inv);
    setPrintInv(inv);
    setCart([]);
    setClientName(""); setClientAddress(""); setClientContact(""); setClientEmail("");
    setIsWalkIn(true);
    setDiscountEnabled(false);
    setDiscountValue(0);
  };

  return (
    <div>
      <div style={{ fontSize:20, fontWeight:900, color:T.text, marginBottom:16 }}>🖥 POS Terminal</div>
      {done && (
        <div style={{ ...glassCard(), border:`1px solid ${T.success}44`, background:T.success+"08", marginBottom:16, padding:16 }}>
          <div style={{ color:T.success, fontWeight:700, marginBottom:4 }}>✅ Sale Complete — {done.id}</div>
          <div style={{ fontSize:13, color:T.muted, marginBottom:8 }}>Total: {fmtBDT(done.total)} · {payment}</div>
          <div style={{ display:"flex", gap:8 }}>
            <button style={{ ...btn(T.primary,true,true) }} onClick={()=>setPrintInv(done)}>🖨 Print Invoice</button>
            <button style={{ ...btn(T.success,true,true) }} onClick={()=>{setDone(null);setPrintInv(null);}}>New Sale</button>
          </div>
        </div>
      )}
      {printInv && <InvoicePrintModal inv={printInv} onClose={()=>setPrintInv(null)} />}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 360px", gap:16 }}>
        {/* Product Grid */}
        <div>
          <input style={{ ...inp(), marginBottom:14 }} placeholder="🔍 Search products..." value={search} onChange={e=>setSearch(e.target.value)} />
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(165px,1fr))", gap:10 }}>
            {filtered.map(p=>(
              <div key={p.id} onClick={()=>openProduct(p)}
                style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:12, padding:14, cursor:"pointer", transition:"all 0.15s" }}
                onMouseEnter={e=>{e.currentTarget.style.borderColor=T.primary;e.currentTarget.style.background=T.cardHover;}}
                onMouseLeave={e=>{e.currentTarget.style.borderColor=T.border;e.currentTarget.style.background=T.card;}}>
                <div style={{ display:"flex", gap:4, flexWrap:"wrap", marginBottom:6 }}>
                  {p.colors.slice(0,4).map(c=><div key={c.hex} style={{ width:12, height:12, borderRadius:"50%", background:c.hex, border:"1px solid #ffffff22" }} />)}
                </div>
                <div style={{ fontSize:13, fontWeight:700, color:T.text, marginBottom:2, lineHeight:1.3 }}>{p.title}</div>
                <div style={{ fontSize:10, color:T.muted, marginBottom:1 }}>{p.brandName} · {p.styleCode}</div>
                <div style={{ fontSize:10, color:T.dim, marginBottom:5 }}>Sizes: {p.selectedSizes.join(", ")}</div>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                  <div style={{ fontSize:14, fontWeight:800, color:T.primary, fontFamily:T.mono }}>৳{Number(p.mrp).toLocaleString()}</div>
                  <div style={{ fontSize:10, color:T.dim }}>Stk:{getProductQty(p)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Cart Panel */}
        <div style={{ ...glassCard(), padding:20, display:"flex", flexDirection:"column", maxHeight:"calc(100vh - 200px)", overflowY:"auto" }}>
          <div style={{ fontSize:15, fontWeight:700, color:T.text, marginBottom:12 }}>🛒 Cart & Client</div>

          {/* Client Info Section */}
          <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:10, padding:14, marginBottom:12 }}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:10 }}>
              <div style={{ fontSize:12, fontWeight:700, color:T.primary, textTransform:"uppercase", letterSpacing:1 }}>👤 Client Info</div>
              {/* Walk-In Toggle */}
              <div style={{ display:"flex", alignItems:"center", gap:7, cursor:"pointer" }} onClick={()=>setIsWalkIn(w=>!w)}>
                <div style={{ width:32, height:18, borderRadius:9, background:isWalkIn?T.accent:T.border, position:"relative", transition:"background 0.2s", flexShrink:0 }}>
                  <div style={{ position:"absolute", top:2, left:isWalkIn?16:2, width:14, height:14, borderRadius:"50%", background:"#fff", transition:"left 0.2s" }} />
                </div>
                <span style={{ fontSize:11, fontWeight:700, color:isWalkIn?T.accent:T.muted }}>Walk-In Client</span>
              </div>
            </div>

            {isWalkIn ? (
              <div style={{ fontSize:12, color:T.dim, padding:"6px 0", fontStyle:"italic" }}>
                Walk-in sale — no client info required
              </div>
            ) : (
              <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                <div>
                  <label style={{ fontSize:10, color:T.muted, display:"block", marginBottom:3, fontWeight:700, textTransform:"uppercase", letterSpacing:0.8 }}>Client Name *</label>
                  <select style={{ ...sel(), width:"100%", fontSize:12 }} value={clientName} onChange={e=>{
                    const c = data.clients.find(cl=>cl.name===e.target.value);
                    setClientName(e.target.value);
                    if (c) { setClientAddress(c.address||""); setClientContact(c.phone||""); setClientEmail(c.email||""); }
                  }}>
                    <option value="">Select or type client...</option>
                    {data.clients.map(c=><option key={c.id}>{c.name}</option>)}
                  </select>
                  <input style={{ ...inp(), fontSize:12, marginTop:4 }} placeholder="Or type name manually" value={clientName} onChange={e=>setClientName(e.target.value)} />
                </div>
                <div>
                  <label style={{ fontSize:10, color:T.muted, display:"block", marginBottom:3, fontWeight:700, textTransform:"uppercase", letterSpacing:0.8 }}>Address</label>
                  <input style={{ ...inp(), fontSize:12 }} placeholder="Client address" value={clientAddress} onChange={e=>setClientAddress(e.target.value)} />
                </div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                  <div>
                    <label style={{ fontSize:10, color:T.muted, display:"block", marginBottom:3, fontWeight:700, textTransform:"uppercase", letterSpacing:0.8 }}>Contact No</label>
                    <input style={{ ...inp(), fontSize:12 }} placeholder="Phone" value={clientContact} onChange={e=>setClientContact(e.target.value)} />
                  </div>
                  <div>
                    <label style={{ fontSize:10, color:T.muted, display:"block", marginBottom:3, fontWeight:700, textTransform:"uppercase", letterSpacing:0.8 }}>Email</label>
                    <input style={{ ...inp(), fontSize:12 }} placeholder="Email" value={clientEmail} onChange={e=>setClientEmail(e.target.value)} />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:10 }}>
            <div>
              <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Channel</label>
              <select style={{ ...sel(), width:"100%" }} value={channel} onChange={e=>setChannel(e.target.value)}>
                {["In-Store","Daraz","Website","Bulk"].map(c=><option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Payment Method</label>
              <select style={{ ...sel(), width:"100%" }} value={payment} onChange={e=>setPayment(e.target.value)}>
                {["Cash","COD","Bank Transfer","Credit"].map(m=><option key={m}>{m}</option>)}
              </select>
            </div>
          </div>
          {cart.length===0
            ? <div style={{ color:T.dim, fontSize:13, textAlign:"center", padding:"20px 0", flex:1, display:"flex", alignItems:"center", justifyContent:"center" }}>Tap a product to add</div>
            : cart.map(item=>(
              <div key={item._key} style={{ padding:"9px 0", borderBottom:`1px solid ${T.border}`, fontSize:13 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                  <div>
                    <div style={{ color:T.text, fontWeight:600, fontSize:12 }}>{item.title}</div>
                    <div style={{ display:"flex", alignItems:"center", gap:5, marginTop:2 }}>
                      <div style={{ width:10, height:10, borderRadius:"50%", background:item.colorHex, border:`1px solid ${T.border}` }} />
                      <span style={{ color:T.dim, fontSize:11 }}>{item.color} / {item.size}</span>
                      <Badge color={T.dim} style={{ fontSize:9 }}>{item.priceType}</Badge>
                    </div>
                    <div style={{ color:T.muted, fontSize:11, marginTop:1 }}>{fmtBDT(item.price)} × {item.qty}</div>
                  </div>
                  <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:3 }}>
                    <div style={{ fontWeight:700, fontFamily:T.mono, color:T.text, fontSize:13 }}>{fmtBDT(item.price*item.qty)}</div>
                    <div style={{ display:"flex", gap:3 }}>
                      <button style={btn(T.dim,true,true)} onClick={()=>setCart(c=>c.map(i=>i._key===item._key?{...i,qty:Math.max(1,i.qty-1)}:i))}>−</button>
                      <button style={btn(T.dim,true,true)} onClick={()=>setCart(c=>c.map(i=>i._key===item._key?{...i,qty:i.qty+1}:i))}>+</button>
                      <button style={btn(T.danger,true,true)} onClick={()=>setCart(c=>c.filter(i=>i._key!==item._key))}>✕</button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          <div style={{ marginTop:14, paddingTop:10, borderTop:`1px solid ${T.border}` }}>
            {/* Subtotal */}
            {discountEnabled && discountAmt>0 && (
              <div style={{ display:"flex", justifyContent:"space-between", fontSize:13, color:T.muted, marginBottom:4 }}>
                <span>Subtotal</span>
                <span style={{ fontFamily:T.mono }}>{fmtBDT(subtotal)}</span>
              </div>
            )}
            {/* Discount Toggle */}
            <div style={{ marginBottom:10 }}>
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:discountEnabled?8:0 }}>
                <div onClick={()=>{setDiscountEnabled(d=>!d);setDiscountValue(0);}}
                  style={{ width:32, height:18, borderRadius:9, background:discountEnabled?T.accent:T.border, position:"relative", cursor:"pointer", transition:"background 0.2s", flexShrink:0 }}>
                  <div style={{ position:"absolute", top:2, left:discountEnabled?16:2, width:14, height:14, borderRadius:"50%", background:"#fff", transition:"left 0.2s" }} />
                </div>
                <span style={{ fontSize:12, fontWeight:700, color:discountEnabled?T.accent:T.muted, cursor:"pointer" }} onClick={()=>{setDiscountEnabled(d=>!d);setDiscountValue(0);}}>
                  Sales Discount
                </span>
              </div>
              {discountEnabled && (
                <div style={{ background:T.accent+"0d", border:`1px solid ${T.accent}33`, borderRadius:8, padding:10 }}>
                  <div style={{ display:"flex", gap:6, marginBottom:8 }}>
                    {["Flat","Percentage"].map(t=>(
                      <button key={t} style={{ ...pill(discountType===t,T.accent), flex:1, fontSize:11, textAlign:"center" }}
                        onClick={()=>{setDiscountType(t);setDiscountValue(0);}}>
                        {t==="Flat"?"৳ Flat":"%"}
                      </button>
                    ))}
                  </div>
                  <div style={{ position:"relative" }}>
                    <span style={{ position:"absolute", left:9, top:"50%", transform:"translateY(-50%)", color:T.accent, fontWeight:800, fontSize:12 }}>{discountType==="Percentage"?"%":"৳"}</span>
                    <input style={{ ...inp(), paddingLeft:22, fontSize:13 }} type="number" min="0"
                      max={discountType==="Percentage"?100:undefined}
                      value={discountValue||""} onChange={e=>setDiscountValue(e.target.value)}
                      placeholder={discountType==="Percentage"?"e.g. 10":"Amount"} />
                  </div>
                  {discountAmt>0 && <div style={{ fontSize:11, color:T.accent, fontWeight:600, marginTop:5 }}>−{fmtBDT(discountAmt)}</div>}
                </div>
              )}
            </div>
            <div style={{ display:"flex", justifyContent:"space-between", fontSize:15, fontWeight:800, color:T.text, marginBottom:12, fontFamily:T.mono }}>
              <span>Total</span>
              <span style={{ color:T.success }}>{fmtBDT(total)}</span>
            </div>
            <button style={{ ...btn(T.success), width:"100%", justifyContent:"center" }} onClick={checkout} disabled={cart.length===0}>
              ✓ Complete Sale & Print Invoice
            </button>
          </div>
        </div>
      </div>

      {/* Product Selection Modal */}
      {selectedProd && (
        <div style={{ position:"fixed", inset:0, background:"#000000bb", display:"flex", alignItems:"center", justifyContent:"center", zIndex:999 }}
          onClick={e=>e.target===e.currentTarget&&setSelectedProd(null)}>
          <div style={{ ...glassCard(), padding:28, width:"min(480px,95vw)" }}>
            <div style={{ fontSize:16, fontWeight:800, color:T.text, marginBottom:4 }}>{selectedProd.title}</div>
            <div style={{ fontSize:12, color:T.muted, marginBottom:18 }}>{selectedProd.brandName} · {selectedProd.styleCode}</div>

            <div style={{ marginBottom:14 }}>
              <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:8, fontWeight:700, textTransform:"uppercase", letterSpacing:1 }}>Select Color</label>
              <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                {availColors.map(c=>(
                  <div key={c.hex} onClick={()=>{ setSelColor(c.name); setSelSize(""); }}
                    style={{ display:"flex", alignItems:"center", gap:6, padding:"6px 12px", borderRadius:8, border:`2px solid ${selColor===c.name?c.hex:T.border}`, cursor:"pointer", background:selColor===c.name?c.hex+"18":T.surface, transition:"all 0.12s" }}>
                    <div style={{ width:16, height:16, borderRadius:"50%", background:c.hex, border:"1px solid #ffffff22" }} />
                    <span style={{ fontSize:12, fontWeight:600, color:selColor===c.name?T.text:T.muted }}>{c.name}</span>
                  </div>
                ))}
              </div>
            </div>

            {selColor && (
              <div style={{ marginBottom:14 }}>
                <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:8, fontWeight:700, textTransform:"uppercase", letterSpacing:1 }}>Select Size</label>
                <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                  {availSizes.map(s=>{
                    const stock = colorObj?.sizeQtys?.[s]||0;
                    return (
                      <div key={s} onClick={()=>stock>0&&setSelSize(s)}
                        style={{ padding:"8px 14px", borderRadius:8, border:`2px solid ${selSize===s?T.primary:stock>0?T.border:T.danger+"44"}`, cursor:stock>0?"pointer":"not-allowed", background:selSize===s?T.primary+"18":T.surface, opacity:stock>0?1:0.4, transition:"all 0.12s" }}>
                        <div style={{ fontSize:13, fontWeight:800, color:selSize===s?T.primary:T.text }}>{s}</div>
                        <div style={{ fontSize:10, color:T.dim }}>{stock} pcs</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {selSize && (
              <div style={{ marginBottom:18 }}>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:10 }}>
                  <div>
                    <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Qty</label>
                    <input style={inp()} type="number" min="1" value={selQty} onChange={e=>setSelQty(Number(e.target.value))} />
                  </div>
                  <div>
                    <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Price ৳</label>
                    <input style={{ ...inp(), borderColor:T.success+"66", fontWeight:700, color:T.success }} type="number" value={selPrice} onChange={e=>setSelPrice(Number(e.target.value))} />
                  </div>
                </div>
                <div>
                  <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:6, fontWeight:700 }}>Select Price Type</label>
                  <div style={{ display:"flex", gap:8 }}>
                    <button style={{ ...pill(selPriceType==="MRP", T.primary), flex:1, textAlign:"center", fontSize:12 }}
                      onClick={()=>{ setSelPriceType("MRP"); setSelPrice(getProductMRP(selectedProd)); }}>
                      MRP — ৳{Number(selectedProd.mrp||0).toLocaleString()}
                    </button>
                    <button style={{ ...pill(selPriceType==="DP", T.accent), flex:1, textAlign:"center", fontSize:12 }}
                      onClick={()=>{ setSelPriceType("DP"); setSelPrice(getProductDP(selectedProd)); }}>
                      DP — ৳{Number(selectedProd.dealerPrice||0).toLocaleString()}
                    </button>
                  </div>
                </div>
                <div style={{ marginTop:10, padding:"8px 12px", background:T.primary+"10", borderRadius:8, fontSize:12, color:T.primary, fontWeight:600 }}>
                  💰 {selPriceType}: ৳{selPrice.toLocaleString()} × {selQty} = ৳{(selPrice*selQty).toLocaleString()}
                </div>
              </div>
            )}

            <div style={{ display:"flex", gap:10, justifyContent:"flex-end" }}>
              <button style={btn(T.dim,true)} onClick={()=>setSelectedProd(null)}>Cancel</button>
              <button style={btn(T.primary)} onClick={addToCart} disabled={!selColor||!selSize}>
                + Add to Cart
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ACCOUNTS RECEIVABLE
// ═══════════════════════════════════════════════════════════════════════════════

// ─── CASH MEMO PRINT ──────────────────────────────────────────────────────────
function CashMemoPrint({ memo, client, onClose }) {
  if (!memo || !client) return null;
  const doPrint = () => {
    const w = window.open("","_blank","width=520,height=600");
    w.document.write(`<!DOCTYPE html><html><head><title>Cash Memo ${memo.id}</title>
    <style>*{box-sizing:border-box;margin:0;padding:0;}body{font-family:Arial,sans-serif;font-size:11px;color:#111;background:#fff;}
    .wrap{max-width:420px;margin:0 auto;padding:20px;}
    .hdr{text-align:center;border-bottom:2px solid #000;padding-bottom:10px;margin-bottom:12px;}
    .hdr h1{font-size:20px;font-weight:900;}
    .hdr p{font-size:10px;color:#555;margin-top:2px;}
    .memo-id{font-size:13px;font-weight:800;color:#000;margin-bottom:8px;}
    .info-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:12px;font-size:10px;}
    .info-label{color:#777;font-weight:700;text-transform:uppercase;letter-spacing:.5px;}
    .info-val{color:#000;font-weight:600;}
    .divider{border:none;border-top:1px dashed #999;margin:10px 0;}
    .row{display:flex;justify-content:space-between;padding:4px 0;font-size:11px;}
    .row.total{font-size:13px;font-weight:900;border-top:2px solid #000;padding-top:8px;margin-top:4px;}
    .row.due{color:#c00;font-weight:800;}
    .sig{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:30px;}
    .sig div{text-align:center;border-top:1px solid #888;padding-top:4px;font-size:9px;color:#555;}
    @media print{body{-webkit-print-color-adjust:exact;}}</style></head>
    <body><div class="wrap">
    <div class="hdr"><h1>💳 Payment Receipt</h1><p>UniPOS Pro Business Suite</p></div>
    <div class="memo-id">Memo ID: ${memo.id}</div>
    <div class="info-grid">
      <div><div class="info-label">Date</div><div class="info-val">${memo.date}</div></div>
      <div><div class="info-label">Client</div><div class="info-val">${client.shopName}</div></div>
      <div><div class="info-label">Proprietor</div><div class="info-val">${client.proprietor||"-"}</div></div>
      <div><div class="info-label">Contact</div><div class="info-val">${client.phone}</div></div>
    </div>
    <hr class="divider"/>
    <div class="row"><span>Payment Method</span><span><b>${memo.method}</b></span></div>
    <div class="row"><span>Amount Collected</span><span><b>৳${Number(memo.amount).toLocaleString("en-BD",{minimumFractionDigits:2})}</b></span></div>
    <div class="row total"><span>Total Paid</span><span>৳${Number(memo.amount).toLocaleString("en-BD",{minimumFractionDigits:2})}</span></div>
    ${memo.nextPaymentDate?`<div class="row due"><span>Next Payment Due</span><span>${memo.nextPaymentDate}</span></div>`:""}
    <hr class="divider"/>
    <div style="font-size:9px;color:#777;text-align:center;margin-top:10px;">Thank you for your payment. This is a computer-generated receipt.</div>
    <div class="sig"><div>Customer Signature</div><div>Authorized By</div></div>
    </div></body></html>`);
    w.document.close(); w.focus(); w.print();
  };
  return (
    <div style={{ position:"fixed", inset:0, background:"#000000cc", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1100 }} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{ ...glassCard(), padding:28, width:"min(420px,95vw)" }}>
        <div style={{ fontSize:16, fontWeight:800, color:T.success, marginBottom:4 }}>✅ Payment Recorded!</div>
        <div style={{ fontSize:13, color:T.muted, marginBottom:20 }}>Memo <span style={{ color:T.accent, fontFamily:T.mono, fontWeight:700 }}>{memo.id}</span> — {fmtBDT(memo.amount)} from <strong style={{ color:T.text }}>{client.shopName}</strong></div>
        <div style={{ background:T.surface, borderRadius:10, padding:"14px 16px", marginBottom:18, fontSize:13 }}>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}><span style={{ color:T.muted }}>Date</span><span style={{ color:T.text }}>{memo.date}</span></div>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}><span style={{ color:T.muted }}>Method</span><span style={{ color:T.text }}>{memo.method}</span></div>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}><span style={{ color:T.muted }}>Amount</span><span style={{ color:T.success, fontWeight:700, fontFamily:T.mono }}>{fmtBDT(memo.amount)}</span></div>
          {memo.nextPaymentDate && <div style={{ display:"flex", justifyContent:"space-between" }}><span style={{ color:T.muted }}>Next Due</span><span style={{ color:T.accent }}>{memo.nextPaymentDate}</span></div>}
        </div>
        <div style={{ display:"flex", gap:10, justifyContent:"flex-end" }}>
          <button style={btn(T.dim,true)} onClick={onClose}>Close</button>
          <button style={btn(T.success)} onClick={doPrint}>🖨 Print Cash Memo</button>
        </div>
      </div>
    </div>
  );
}

// ─── AR LEDGER MODAL ──────────────────────────────────────────────────────────
function ARLedgerModal({ client, onClose }) {
  if (!client) return null;
  const ledger = client.ledger || [];
  let running = 0;
  const rows = ledger.map(entry => {
    running += (entry.debit||0) - (entry.credit||0);
    return { ...entry, balance: running };
  });
  return (
    <div style={{ position:"fixed", inset:0, background:"#000000cc", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1050, padding:16 }} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{ ...glassCard(), width:"min(760px,98vw)", maxHeight:"90vh", display:"flex", flexDirection:"column" }}>
        <div style={{ padding:"18px 24px", borderBottom:`1px solid ${T.border}`, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div>
            <div style={{ fontSize:17, fontWeight:800, color:T.text }}>📒 Client Ledger</div>
            <div style={{ fontSize:13, color:T.muted, marginTop:2 }}>{client.shopName} · {client.proprietor}</div>
          </div>
          <button style={btn(T.dim,true,true)} onClick={onClose}>✕ Close</button>
        </div>
        <div style={{ overflowY:"auto", flex:1 }}>
          <table style={{ width:"100%", borderCollapse:"collapse" }}>
            <thead style={{ position:"sticky", top:0, zIndex:2 }}>
              <tr>{["Date","Description","Reference","Debit (৳)","Credit (৳)","Balance (৳)"].map(h=><th key={h} style={{ padding:"10px 14px", fontSize:10, color:T.muted, textAlign:h.includes("৳")?"right":"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface, whiteSpace:"nowrap" }}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.length===0 && <tr><td colSpan={6} style={{ padding:"20px", textAlign:"center", color:T.dim, fontSize:13 }}>No ledger entries yet</td></tr>}
              {rows.map((r,i)=>(
                <tr key={i} style={{ borderBottom:`1px solid ${T.border}` }} onMouseEnter={e=>e.currentTarget.style.background=T.cardHover} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                  <td style={{ padding:"10px 14px", color:T.muted, fontSize:12 }}>{r.date}</td>
                  <td style={{ padding:"10px 14px", fontSize:13 }}>
                    <Badge color={r.desc==="Sales"?T.primary:r.desc==="Payment"?T.success:T.warning}>{r.desc}</Badge>
                  </td>
                  <td style={{ padding:"10px 14px", color:T.accent, fontFamily:T.mono, fontSize:12 }}>{r.ref}</td>
                  <td style={{ padding:"10px 14px", textAlign:"right", color:r.debit>0?T.danger:T.dim, fontFamily:T.mono, fontWeight:r.debit>0?700:400 }}>{r.debit>0?fmtBDT(r.debit):"—"}</td>
                  <td style={{ padding:"10px 14px", textAlign:"right", color:r.credit>0?T.success:T.dim, fontFamily:T.mono, fontWeight:r.credit>0?700:400 }}>{r.credit>0?fmtBDT(r.credit):"—"}</td>
                  <td style={{ padding:"10px 14px", textAlign:"right", color:r.balance>0?T.danger:T.success, fontFamily:T.mono, fontWeight:700 }}>{fmtBDT(r.balance)}</td>
                </tr>
              ))}
            </tbody>
            {rows.length>0 && (
              <tfoot>
                <tr style={{ background:T.surface }}>
                  <td colSpan={3} style={{ padding:"10px 14px", fontWeight:800, color:T.text, fontSize:13 }}>Closing Balance</td>
                  <td style={{ padding:"10px 14px", textAlign:"right", fontFamily:T.mono, fontWeight:700, color:T.danger }}>{fmtBDT(rows.reduce((s,r)=>s+(r.debit||0),0))}</td>
                  <td style={{ padding:"10px 14px", textAlign:"right", fontFamily:T.mono, fontWeight:700, color:T.success }}>{fmtBDT(rows.reduce((s,r)=>s+(r.credit||0),0))}</td>
                  <td style={{ padding:"10px 14px", textAlign:"right", fontFamily:T.mono, fontWeight:900, color:(rows[rows.length-1]?.balance||0)>0?T.danger:T.success, fontSize:14 }}>{fmtBDT(rows[rows.length-1]?.balance||0)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── AR EDIT CLIENT MODAL ─────────────────────────────────────────────────────
function AREditClientModal({ client, onSave, onClose }) {
  const [form, setForm] = useState({ ...client });
  const set = (k,v) => setForm(f=>({...f,[k]:v}));
  return (
    <div style={{ position:"fixed", inset:0, background:"#000000cc", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1050, padding:16 }} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{ ...glassCard(), padding:28, width:"min(580px,96vw)", maxHeight:"90vh", overflowY:"auto" }}>
        <div style={{ fontSize:17, fontWeight:800, color:T.text, marginBottom:20 }}>✏️ Edit Client</div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14, marginBottom:14 }}>
          <Field label="Shop Name" required><input style={inp()} value={form.shopName||""} onChange={e=>{set("shopName",e.target.value);set("name",e.target.value);}} /></Field>
          <Field label="Proprietor"><input style={inp()} value={form.proprietor||""} onChange={e=>set("proprietor",e.target.value)} /></Field>
          <Field label="Contact Name"><input style={inp()} value={form.contactName||""} onChange={e=>set("contactName",e.target.value)} /></Field>
          <Field label="Phone"><input style={inp()} value={form.phone||""} onChange={e=>set("phone",e.target.value)} /></Field>
          <Field label="Email"><input style={inp()} value={form.email||""} onChange={e=>set("email",e.target.value)} /></Field>
          <Field label="Credit Limit ৳"><input style={inp()} type="number" value={form.credit||0} onChange={e=>set("credit",Number(e.target.value))} /></Field>
        </div>
        <Field label="Address"><input style={{...inp(), marginBottom:14}} value={form.address||""} onChange={e=>set("address",e.target.value)} /></Field>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:14, marginBottom:20 }}>
          <Field label="Last Payment Date"><input style={inp()} type="date" value={form.lastPaymentDate||""} onChange={e=>set("lastPaymentDate",e.target.value)} /></Field>
          <Field label="Last Sales Date"><input style={inp()} type="date" value={form.lastSalesDate||""} onChange={e=>set("lastSalesDate",e.target.value)} /></Field>
          <Field label="Next Payment Date"><input style={inp()} type="date" value={form.nextPaymentDate||""} onChange={e=>set("nextPaymentDate",e.target.value)} /></Field>
        </div>
        <div style={{ display:"flex", gap:10, justifyContent:"flex-end" }}>
          <button style={btn(T.dim,true)} onClick={onClose}>Cancel</button>
          <button style={btn(T.primary)} onClick={()=>onSave(form)}>Save Changes</button>
        </div>
      </div>
    </div>
  );
}

// ─── AR PAYMENT COLLECTION MODAL ─────────────────────────────────────────────
function ARPaymentModal({ client, onCollect, onClose }) {
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("Cash");
  const [nextDate, setNextDate] = useState(client.nextPaymentDate||"");

  const handleCollect = () => {
    const amt = Number(amount);
    if (!amt || amt <= 0) return;
    onCollect({ amount:amt, method, nextPaymentDate:nextDate });
  };

  const balance = client.balance || 0;
  const availCredit = Math.max(0, client.credit - balance);

  return (
    <div style={{ position:"fixed", inset:0, background:"#000000cc", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1050, padding:16 }} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{ ...glassCard(), padding:28, width:"min(480px,96vw)" }}>
        <div style={{ fontSize:17, fontWeight:800, color:T.text, marginBottom:4 }}>💰 Payment Collection</div>
        <div style={{ fontSize:13, color:T.muted, marginBottom:18 }}>{client.shopName} · {client.proprietor}</div>

        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:18 }}>
          {[
            { label:"Balance Due", val:fmtBDT(balance), color:balance>0?T.danger:T.success },
            { label:"Credit Limit", val:fmtBDT(client.credit), color:T.purple },
            { label:"Total Invoiced", val:fmtBDT(client.totalInvoiced||0), color:T.text },
            { label:"Available Credit", val:fmtBDT(availCredit), color:T.success },
          ].map(k=>(
            <div key={k.label} style={{ background:T.surface, borderRadius:8, padding:"10px 12px" }}>
              <div style={{ fontSize:10, color:T.dim, fontWeight:700, textTransform:"uppercase", letterSpacing:1 }}>{k.label}</div>
              <div style={{ fontSize:15, fontWeight:800, color:k.color, fontFamily:T.mono, marginTop:3 }}>{k.val}</div>
            </div>
          ))}
        </div>

        <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
          <Field label="Amount *">
            <div style={{ position:"relative" }}>
              <span style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:T.accent, fontWeight:700 }}>৳</span>
              <input style={{ ...inp(), paddingLeft:22 }} type="number" min="0" placeholder="0.00" value={amount} onChange={e=>setAmount(e.target.value)} />
            </div>
          </Field>
          <Field label="Payment Method">
            <select style={sel()} value={method} onChange={e=>setMethod(e.target.value)}>
              {["Cash","Bank Transfer","bKash","Nagad","Rocket","Cheque","Card"].map(m=><option key={m}>{m}</option>)}
            </select>
          </Field>
          <Field label="Next Payment Date">
            <input style={inp()} type="date" value={nextDate} onChange={e=>setNextDate(e.target.value)} />
          </Field>
        </div>

        <div style={{ display:"flex", gap:10, justifyContent:"flex-end", marginTop:20 }}>
          <button style={btn(T.dim,true)} onClick={onClose}>Cancel</button>
          <button style={btn(T.success)} onClick={handleCollect} disabled={!amount||Number(amount)<=0}>
            ✓ Collect & Print
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── ACCOUNTS RECEIVABLE MAIN ─────────────────────────────────────────────────
function AccountsReceivable({ data, setData }) {
  const [editClient, setEditClient] = useState(null);
  const [payClient, setPayClient] = useState(null);
  const [ledgerClient, setLedgerClient] = useState(null);
  const [printMemo, setPrintMemo] = useState(null);
  const [printMemoClient, setPrintMemoClient] = useState(null);
  const [search, setSearch] = useState("");
  const [arSortField, setArSortField] = useState("shopName");
  const [arSortDir, setArSortDir] = useState("asc");
  const [filterBalance, setFilterBalance] = useState(""); // "all","due","clear","overlimit"
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");

  const totalBalance = data.clients.reduce((s,c)=>s+c.balance,0);
  const totalInvoiced = data.clients.reduce((s,c)=>s+(c.totalInvoiced||0),0);
  const totalPaid = data.clients.reduce((s,c)=>s+(c.totalPaid||0),0);
  const totalCreditLimit = data.clients.reduce((s,c)=>s+c.credit,0);

  const toggleArSort = field => {
    if (arSortField===field) setArSortDir(d=>d==="asc"?"desc":"asc");
    else { setArSortField(field); setArSortDir("asc"); }
  };

  const filtered = data.clients.filter(c => {
    const q = search.toLowerCase();
    const matchSearch = !q || (c.shopName||"").toLowerCase().includes(q) || (c.proprietor||"").toLowerCase().includes(q) || (c.contactName||"").toLowerCase().includes(q) || (c.phone||"").includes(q) || (c.email||"").toLowerCase().includes(q) || (c.address||"").toLowerCase().includes(q) || String(c.id).includes(q);
    const matchBalance = !filterBalance || (filterBalance==="due"&&c.balance>0) || (filterBalance==="clear"&&c.balance<=0) || (filterBalance==="overlimit"&&c.balance>c.credit*0.9);
    const matchDateFrom = !filterDateFrom || (c.lastPaymentDate||"")>=filterDateFrom || (c.lastSalesDate||"")>=filterDateFrom;
    const matchDateTo = !filterDateTo || (c.lastPaymentDate||"")<=filterDateTo || (c.lastSalesDate||"")<=filterDateTo;
    return matchSearch && matchBalance && matchDateFrom && matchDateTo;
  }).sort((a,b)=>{
    let av, bv;
    if (arSortField==="id") { av=a.id; bv=b.id; }
    else if (arSortField==="shopName") { av=(a.shopName||""); bv=(b.shopName||""); }
    else if (arSortField==="proprietor") { av=(a.proprietor||""); bv=(b.proprietor||""); }
    else if (arSortField==="contactName") { av=(a.contactName||""); bv=(b.contactName||""); }
    else if (arSortField==="email") { av=(a.email||""); bv=(b.email||""); }
    else if (arSortField==="totalInvoiced") { av=a.totalInvoiced||0; bv=b.totalInvoiced||0; }
    else if (arSortField==="totalPaid") { av=a.totalPaid||0; bv=b.totalPaid||0; }
    else if (arSortField==="balance") { av=a.balance||0; bv=b.balance||0; }
    else if (arSortField==="credit") { av=a.credit||0; bv=b.credit||0; }
    else if (arSortField==="lastPaymentDate") { av=a.lastPaymentDate||""; bv=b.lastPaymentDate||""; }
    else if (arSortField==="lastSalesDate") { av=a.lastSalesDate||""; bv=b.lastSalesDate||""; }
    else if (arSortField==="nextPaymentDate") { av=a.nextPaymentDate||""; bv=b.nextPaymentDate||""; }
    else { av=a[arSortField]||""; bv=b[arSortField]||""; }
    if (typeof av==="string") return arSortDir==="asc"?av.localeCompare(bv):bv.localeCompare(av);
    return arSortDir==="asc"?av-bv:bv-av;
  });

  const handleDelete = id => {
    if (!window.confirm("Delete this client?")) return;
    setData(d=>({...d, clients:d.clients.filter(c=>c.id!==id)}));
  };

  const handleEdit = (updated) => {
    setData(d=>({...d, clients:d.clients.map(c=>c.id===updated.id?updated:c)}));
    setEditClient(null);
  };

  const handleCollect = (clientId, { amount, method, nextPaymentDate }) => {
    const memoId = uid("CM");
    const client = data.clients.find(c=>c.id===clientId);
    const newBalance = Math.max(0, (client.balance||0) - amount);
    const newEntry = { date:today, desc:"Payment", ref:memoId, debit:0, credit:amount };
    const updatedClient = {
      ...client,
      balance: newBalance,
      totalPaid: (client.totalPaid||0) + amount,
      lastPaymentDate: today,
      nextPaymentDate: nextPaymentDate || client.nextPaymentDate,
      ledger: [...(client.ledger||[]), newEntry],
    };
    const cf = { id:Date.now(), date:today, type:"Inflow", category:"AR Collection", description:`Payment from ${client.shopName}`, amount };
    setData(d=>({...d, clients:d.data?.clients ? d.data.clients.map(c=>c.id===clientId?updatedClient:c) : d.clients.map(c=>c.id===clientId?updatedClient:c), cashflows:[...d.cashflows, cf]}));
    setPayClient(null);
    const memo = { id:memoId, date:today, amount, method, nextPaymentDate };
    setPrintMemo(memo);
    setPrintMemoClient(updatedClient);
  };

  // Fix handleCollect setData call
  const doCollect = (clientId, opts) => {
    const { amount, method, nextPaymentDate } = opts;
    const memoId = uid("CM");
    const client = data.clients.find(c=>c.id===clientId);
    const newBalance = Math.max(0, (client.balance||0) - amount);
    const newEntry = { date:today, desc:"Payment", ref:memoId, debit:0, credit:amount };
    const updatedClient = {
      ...client,
      balance: newBalance,
      totalPaid: (client.totalPaid||0) + amount,
      lastPaymentDate: today,
      nextPaymentDate: nextPaymentDate || client.nextPaymentDate || "",
      ledger: [...(client.ledger||[]), newEntry],
    };
    const cf = { id:Date.now(), refId:memoId, date:today, type:"Inflow", category:"AR Collection", description:`Payment from ${client.shopName}`, amount };
    setData(d=>({...d, clients:d.clients.map(c=>c.id===clientId?updatedClient:c), cashflows:[...d.cashflows, cf]}));
    setPayClient(null);
    setPrintMemo({ id:memoId, date:today, amount, method, nextPaymentDate });
    setPrintMemoClient(updatedClient);
  };

  const thStyle = { padding:"10px 12px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface, whiteSpace:"nowrap" };
  const tdStyle = { padding:"10px 12px", fontSize:12, verticalAlign:"middle" };

  return (
    <div>
      {/* Header */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:16 }}>
        <div>
          <div style={{ fontSize:22, fontWeight:900, color:T.text }}>📥 Accounts Receivable</div>
          <div style={{ fontSize:13, color:T.muted, marginTop:2 }}>Client credit management & payment tracking</div>
        </div>
      </div>
      {/* Filter Bar */}
      <div style={{ ...glassCard(), padding:"12px 16px", marginBottom:16, display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
        <input style={{ ...inp(), width:230 }} placeholder="🔍 Search ID, name, email, phone, address..." value={search} onChange={e=>setSearch(e.target.value)} />
        <select style={{ ...sel(), width:150 }} value={filterBalance} onChange={e=>setFilterBalance(e.target.value)}>
          <option value="">All Balances</option>
          <option value="due">Has Balance Due</option>
          <option value="clear">Cleared</option>
          <option value="overlimit">Over Limit</option>
        </select>
        <input style={{ ...inp(), width:130 }} type="date" title="Last Activity From" value={filterDateFrom} onChange={e=>setFilterDateFrom(e.target.value)} />
        <input style={{ ...inp(), width:130 }} type="date" title="Last Activity To" value={filterDateTo} onChange={e=>setFilterDateTo(e.target.value)} />
        {(search||filterBalance||filterDateFrom||filterDateTo) && <button style={btn(T.danger,true,true)} onClick={()=>{setSearch("");setFilterBalance("");setFilterDateFrom("");setFilterDateTo("");}}>✕ Clear</button>}
        <span style={{ fontSize:12, color:T.dim, marginLeft:"auto" }}>{filtered.length} of {data.clients.length} client{data.clients.length!==1?"s":""}</span>
      </div>

      {/* KPI Summary */}
      <div className="stat-grid-4" style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12, marginBottom:20 }}>
        {[
          { label:"Total Balance Due", val:fmtBDT(totalBalance), color:totalBalance>0?T.danger:T.success, glow:T.dangerGlow },
          { label:"Total Invoiced", val:fmtBDT(totalInvoiced), color:T.primary, glow:T.primaryGlow },
          { label:"Total Collected", val:fmtBDT(totalPaid), color:T.success, glow:T.successGlow },
          { label:"Total Credit Limit", val:fmtBDT(totalCreditLimit), color:T.purple, glow:T.purple+"20" },
        ].map(k=><StatCard key={k.label} label={k.label} value={k.val} color={k.color} glow={k.glow} />)}
      </div>

      {/* Main Table */}
      <div style={glassCard()}>
        <div className="table-wrap" style={{ overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse", minWidth:1100 }}>
            <thead>
              <tr>
                {[
                  {field:"id",label:"Client ID"},
                  {field:"shopName",label:"Shop Name"},
                  {field:"proprietor",label:"Proprietor"},
                  {field:"contactName",label:"Contact Name"},
                  {field:"email",label:"Email"},
                  {field:null,label:"Address"},
                  {field:"totalInvoiced",label:"Total Invoice"},
                  {field:"totalPaid",label:"Total Paid"},
                  {field:"balance",label:"Balance / Advance"},
                  {field:"lastPaymentDate",label:"Last Payment"},
                  {field:"lastSalesDate",label:"Last Sale"},
                  {field:"nextPaymentDate",label:"Next Payment"},
                  {field:"credit",label:"Credit Limit"},
                  {field:null,label:"Actions"},
                ].map(({field,label})=>(
                  <th key={label} onClick={field?()=>toggleArSort(field):undefined} style={{ ...thStyle, cursor:field?"pointer":"default", color:field&&arSortField===field?T.primary:T.muted, userSelect:"none" }}>
                    <span style={{ display:"inline-flex", alignItems:"center", gap:4 }}>{label}{field&&<SortIcon dir={arSortField===field?arSortDir:null}/>}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length===0 && (
                <tr><td colSpan={14} style={{ padding:24, textAlign:"center", color:T.dim, fontSize:13 }}>No clients found</td></tr>
              )}
              {filtered.map(c => {
                const balance = c.balance || 0;
                const isAdvance = balance < 0;
                const creditUsedPct = c.credit > 0 ? Math.min(100, (balance/c.credit)*100) : 0;
                const overLimit = balance > c.credit * 0.9;
                return (
                  <tr key={c.id} style={{ borderBottom:`1px solid ${T.border}` }}
                    onMouseEnter={e=>e.currentTarget.style.background=T.cardHover}
                    onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                    <td style={tdStyle}><span style={{ fontFamily:T.mono, fontSize:11, color:T.dim }}>#{c.id}</span></td>
                    <td style={tdStyle}>
                      <div style={{ fontWeight:700, color:T.text }}>{c.shopName}</div>
                      {overLimit && <div style={{ fontSize:10, color:T.danger, fontWeight:700 }}>⚠ Over Limit</div>}
                    </td>
                    <td style={tdStyle}><span style={{ color:T.muted }}>{c.proprietor||"—"}</span></td>
                    <td style={tdStyle}><span style={{ color:T.muted }}>{c.contactName||"—"}</span></td>
                    <td style={tdStyle}><span style={{ color:T.dim, fontSize:11 }}>{c.email}</span></td>
                    <td style={tdStyle}><span style={{ color:T.dim, fontSize:11, maxWidth:140, display:"block", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{c.address}</span></td>
                    <td style={tdStyle}><span style={{ fontFamily:T.mono, fontWeight:700, color:T.text }}>{fmtBDT(c.totalInvoiced||0)}</span></td>
                    <td style={tdStyle}><span style={{ fontFamily:T.mono, fontWeight:700, color:T.success }}>{fmtBDT(c.totalPaid||0)}</span></td>
                    <td style={tdStyle}>
                      <div style={{ fontFamily:T.mono, fontWeight:800, color:isAdvance?T.success:balance>0?T.danger:T.success, fontSize:13 }}>
                        {isAdvance ? "ADV "+fmtBDT(Math.abs(balance)) : fmtBDT(balance)}
                      </div>
                      {!isAdvance && c.credit > 0 && (
                        <div style={{ marginTop:3, height:3, background:T.border, borderRadius:2, width:80 }}>
                          <div style={{ height:"100%", width:creditUsedPct+"%", background:overLimit?T.danger:T.accent, borderRadius:2, transition:"width 0.4s" }} />
                        </div>
                      )}
                    </td>
                    <td style={tdStyle}><span style={{ color:T.muted, fontSize:11 }}>{c.lastPaymentDate||"—"}</span></td>
                    <td style={tdStyle}><span style={{ color:T.muted, fontSize:11 }}>{c.lastSalesDate||"—"}</span></td>
                    <td style={tdStyle}>
                      {c.nextPaymentDate
                        ? <span style={{ color:c.nextPaymentDate<=today?T.danger:T.accent, fontWeight:700, fontSize:11 }}>{c.nextPaymentDate}</span>
                        : <span style={{ color:T.dim, fontSize:11 }}>—</span>}
                    </td>
                    <td style={tdStyle}>
                      <div style={{ fontFamily:T.mono, fontWeight:700, color:T.purple }}>{fmtBDT(c.credit)}</div>
                      <div style={{ fontSize:10, color:T.dim }}>Avail: {fmtBDT(Math.max(0,c.credit-balance))}</div>
                    </td>
                    <td style={tdStyle}>
                      <div style={{ display:"flex", gap:5, flexWrap:"nowrap" }}>
                        <button style={btn(T.accent,true,true)} onClick={()=>setEditClient(c)} title="Edit">✏</button>
                        <button style={btn(T.primary,true,true)} onClick={()=>setLedgerClient(c)} title="View Ledger">📒</button>
                        <button style={btn(T.success,true,true)} onClick={()=>setPayClient(c)} title="Collect Payment">💰</button>
                        <button style={btn(T.danger,true,true)} onClick={()=>handleDelete(c.id)} title="Delete">🗑</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div style={{ padding:"10px 16px", fontSize:12, color:T.dim, borderTop:`1px solid ${T.border}` }}>
          {filtered.length} client{filtered.length!==1?"s":""}{filtered.length!==data.clients.length&&` (filtered from ${data.clients.length})`}
        </div>
      </div>

      {/* Modals */}
      {editClient && <AREditClientModal client={editClient} onSave={handleEdit} onClose={()=>setEditClient(null)} />}
      {ledgerClient && <ARLedgerModal client={data.clients.find(c=>c.id===ledgerClient.id)||ledgerClient} onClose={()=>setLedgerClient(null)} />}
      {payClient && <ARPaymentModal client={payClient} onCollect={(opts)=>doCollect(payClient.id,opts)} onClose={()=>setPayClient(null)} />}
      {printMemo && printMemoClient && <CashMemoPrint memo={printMemo} client={printMemoClient} onClose={()=>{setPrintMemo(null);setPrintMemoClient(null);}} />}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// PURCHASE INVOICES
// ═══════════════════════════════════════════════════════════════════════════════

function PurchaseInvoices({ data, setData }) {
  const [filterStatus, setFilterStatus] = useState("");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [filterSupplier, setFilterSupplier] = useState("");
  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState("date");
  const [sortDir, setSortDir] = useState("desc");
  const [show, setShow] = useState(false);
  const [printInv, setPrintInv] = useState(null);

  const emptyForm = { supplier:"", supplierPhone:"", supplierAddress:"", supplierEmail:"", invoiceId:"", items:[{ name:"", qty:1, cost:0 }], notes:"", paymentMethod:"Bank Transfer", paymentType:"Full", partialAmount:"" };
  const [form, setForm] = useState(emptyForm);

  const formTotal = form.items.reduce((s,i)=>s+i.qty*i.cost,0);
  const partialPayment = form.paymentType==="Full" ? formTotal : Number(form.partialAmount||0);
  const remainingDue = formTotal - partialPayment;

  const save = () => {
    const editingInv = form.invoiceId ? data.purchaseInvoices.find(i=>i.id===form.invoiceId) : null;
    const invId = form.invoiceId || uid("PINV");
    const inv = {
      id:invId, date:editingInv?editingInv.date:today, time:editingInv?editingInv.time:new Date().toLocaleTimeString("en-BD",{hour:"2-digit",minute:"2-digit"}),
      supplier:form.supplier, supplierPhone:form.supplierPhone, supplierAddress:form.supplierAddress, supplierEmail:form.supplierEmail,
      items:form.items, total:formTotal, grandTotal:formTotal,
      subtotal:formTotal, paymentMethod:form.paymentMethod,
      partialPayment, remainingDue,
      status:remainingDue<=0?"Paid":"Unpaid", notes:form.notes,
    };
    let suppliers = data.suppliers;
    if (editingInv) {
      // reverse old invoice's effect on supplier balance first
      const oldAmt = editingInv.remainingDue>0?editingInv.remainingDue:0;
      suppliers = suppliers.map(s=>s.name===editingInv.supplier
        ? { ...s, balance:Math.max(0,s.balance-oldAmt),
            ledger:[...(s.ledger||[]), { date:today, desc:"Invoice Edited (Reversal)", ref:invId, debit:oldAmt, credit:0 }] }
        : s
      );
    }
    const newAmt = remainingDue>0?remainingDue:0;
    suppliers = suppliers.map(s=>s.name===form.supplier
      ? { ...s, balance:s.balance+newAmt,
          ledger:[...(s.ledger||[]), { date:today, desc: editingInv?"Invoice Edited":"Purchase", ref:invId, debit:0, credit:newAmt }] }
      : s
    );
    const purchaseInvoices = editingInv
      ? data.purchaseInvoices.map(i=>i.id===invId?inv:i)
      : [...data.purchaseInvoices, inv];
    // Adjust inventory: reverse old invoice's stock effect (if editing), then add new items
    const inventory = editingInv
      ? adjustInventoryStock(inv.items, +1)(adjustInventoryStock(editingInv.items||[], -1)(data.inventory))
      : adjustInventoryStock(inv.items, +1)(data.inventory);
    if (editingInv) {
      setData(d=>({...d, purchaseInvoices, suppliers, inventory}));
    } else {
      const cf = { id:Date.now(), refId:invId, date:today, type:"Outflow", category:"Supplier Payment", description:`Purchase Invoice ${invId}`, amount:partialPayment };
      setData(d=>({...d, purchaseInvoices, suppliers, inventory, cashflows:[...d.cashflows, cf]}));
    }
    setShow(false); setForm(emptyForm);
  };

  const editInv = inv => {
    setForm({
      supplier:inv.supplier||"", supplierPhone:inv.supplierPhone||"", supplierAddress:inv.supplierAddress||"", supplierEmail:inv.supplierEmail||"",
      invoiceId:inv.id, items:inv.items&&inv.items.length?inv.items:[{ name:"", qty:1, cost:0 }],
      notes:inv.notes||"", paymentMethod:inv.paymentMethod||"Bank Transfer",
      paymentType: inv.remainingDue>0 ? "Partial" : "Full",
      partialAmount: inv.partialPayment||"",
    });
    setShow(true);
  };

  const markPaid = id => {
    const inv = data.purchaseInvoices.find(i=>i.id===id);
    const amt = inv.remainingDue||inv.total;
    const suppliers = data.suppliers.map(s=>s.name===inv.supplier
      ? { ...s, balance:Math.max(0,s.balance-amt),
          ledger:[...(s.ledger||[]), { date:today, desc:"Payment", ref:id, debit:amt, credit:0 }] }
      : s
    );
    const cf = { id:Date.now(), refId:id, date:today, type:"Outflow", category:"Supplier Payment", description:`Payment for ${id}`, amount:amt };
    setData(d=>({...d, purchaseInvoices:d.purchaseInvoices.map(i=>i.id===id?{...i,status:"Paid",remainingDue:0,partialPayment:i.grandTotal||i.total}:i), suppliers, cashflows:[...d.cashflows,cf]}));
  };

  const deleteInv = id => {
    if (!window.confirm("Delete this invoice? Inventory & supplier balance will be reversed.")) return;
    const inv = data.purchaseInvoices.find(i=>i.id===id);
    const revAmt = inv && inv.remainingDue>0 ? inv.remainingDue : 0;
    const suppliers = inv ? data.suppliers.map(s=>s.name===inv.supplier
      ? { ...s, balance: Math.max(0, s.balance - revAmt),
          ledger:[...(s.ledger||[]), { date:today, desc:"Invoice Deleted (Reversal)", ref:id, debit:revAmt, credit:0 }] }
      : s
    ) : data.suppliers;
    const inventory = inv ? adjustInventoryStock(inv.items||[], -1)(data.inventory) : data.inventory;
    setData(d=>({...d, purchaseInvoices:d.purchaseInvoices.filter(i=>i.id!==id), suppliers, inventory, cashflows:d.cashflows.filter(c=>c.refId!==id)}));
  };

  const toggleSort = field => {
    if (sortField===field) setSortDir(d=>d==="asc"?"desc":"asc");
    else { setSortField(field); setSortDir("asc"); }
  };

  const uniqueSuppliers = [...new Set(data.purchaseInvoices.map(i=>i.supplier).filter(Boolean))];

  const invoices = [...data.purchaseInvoices].filter(inv=>{
    if (search) { const s=search.toLowerCase(); if (!inv.id.toLowerCase().includes(s)&&!(inv.supplier||"").toLowerCase().includes(s)) return false; }
    if (filterStatus && inv.status!==filterStatus) return false;
    if (filterSupplier && inv.supplier!==filterSupplier) return false;
    if (filterDateFrom && inv.date<filterDateFrom) return false;
    if (filterDateTo && inv.date>filterDateTo) return false;
    return true;
  }).sort((a,b)=>{
    let av=a[sortField]||"", bv=b[sortField]||"";
    if (sortField==="total"||sortField==="grandTotal") { av=Number(a.grandTotal||a.total||0); bv=Number(b.grandTotal||b.total||0); }
    if (av<bv) return sortDir==="asc"?-1:1;
    if (av>bv) return sortDir==="asc"?1:-1;
    return 0;
  });

  const totalPurchased = invoices.reduce((s,i)=>s+(i.grandTotal||i.total||0),0);
  const totalPaid = invoices.filter(i=>i.status==="Paid").reduce((s,i)=>s+(i.grandTotal||i.total||0),0);
  const totalUnpaid = invoices.filter(i=>i.status==="Unpaid").reduce((s,i)=>s+(i.remainingDue||i.total||0),0);

  const SortTh = ({ field, label }) => (
    <th onClick={()=>toggleSort(field)} style={{ padding:"11px 14px", fontSize:10, color:sortField===field?T.primary:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface, cursor:"pointer", whiteSpace:"nowrap", userSelect:"none" }}>
      {label} <SortIcon dir={sortField===field?sortDir:null} />
    </th>
  );
  const PlainTh = ({ label }) => (
    <th style={{ padding:"11px 14px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface, whiteSpace:"nowrap" }}>{label}</th>
  );

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:16 }}>
        <div>
          <div style={{ fontSize:20, fontWeight:900, color:T.text }}>📋 Purchase Invoices</div>
          <div style={{ fontSize:12, color:T.muted }}>Track all purchases from suppliers</div>
        </div>
        <button style={btn()} onClick={()=>{ setForm(emptyForm); setShow(true); }}>+ New Purchase Invoice</button>
      </div>

      {/* KPI */}
      <div className="stat-grid-3" style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:12, marginBottom:16 }}>
        <StatCard label="Total Purchased" value={fmtBDT(totalPurchased)} color={T.primary} glow={T.primaryGlow} icon="📋" />
        <StatCard label="Total Paid" value={fmtBDT(totalPaid)} color={T.success} glow={T.successGlow} icon="✅" />
        <StatCard label="Outstanding Due" value={fmtBDT(totalUnpaid)} color={T.danger} glow={T.dangerGlow} icon="⏳" />
      </div>

      {/* Filter Bar */}
      <div style={{ ...glassCard(), padding:"12px 16px", marginBottom:14, display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
        <input style={{ ...inp(), maxWidth:260, flex:"1 1 180px" }} placeholder="🔍 Search Invoice ID or Supplier..." value={search} onChange={e=>setSearch(e.target.value)} />
        <input style={{ ...inp(), width:130 }} type="date" title="From Date" value={filterDateFrom} onChange={e=>setFilterDateFrom(e.target.value)} />
        <input style={{ ...inp(), width:130 }} type="date" title="To Date" value={filterDateTo} onChange={e=>setFilterDateTo(e.target.value)} />
        <select style={{ ...sel(), width:140 }} value={filterSupplier} onChange={e=>setFilterSupplier(e.target.value)}>
          <option value="">All Suppliers</option>
          {uniqueSuppliers.map(s=><option key={s}>{s}</option>)}
        </select>
        <select style={{ ...sel(), width:130 }} value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}>
          <option value="">All Status</option>
          <option value="Paid">Paid</option>
          <option value="Unpaid">Unpaid</option>
          <option value="Partial">Partial</option>
        </select>
        {(search||filterStatus||filterSupplier||filterDateFrom||filterDateTo) && <button style={btn(T.danger,true,true)} onClick={()=>{setSearch("");setFilterStatus("");setFilterSupplier("");setFilterDateFrom("");setFilterDateTo("");}}>✕ Clear</button>}
        <span style={{ fontSize:12, color:T.dim, marginLeft:"auto" }}>{invoices.length} result{invoices.length!==1?"s":""}</span>
      </div>

      <div style={glassCard()}>
        <div className="table-wrap" style={{ overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse", minWidth:1000 }}>
            <thead>
              <tr>
                <SortTh field="id" label="Invoice #" />
                <SortTh field="date" label="Date / Time" />
                <SortTh field="supplier" label="Supplier" />
                <PlainTh label="Contact" />
                <PlainTh label="Items" />
                <SortTh field="total" label="Amount" />
                <PlainTh label="Payment Status" />
                <PlainTh label="Actions" />
              </tr>
            </thead>
            <tbody>
              {invoices.length===0 && <tr><td colSpan={8} style={{ padding:24, textAlign:"center", color:T.dim }}>No purchase invoices found</td></tr>}
              {invoices.map(inv=>(
                <tr key={inv.id} style={{ borderBottom:`1px solid ${T.border}` }} onMouseEnter={e=>e.currentTarget.style.background=T.cardHover} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                  <td style={{ padding:"11px 14px", whiteSpace:"nowrap" }}>
                    <div style={{ color:T.accent, fontWeight:700, fontFamily:T.mono, fontSize:12 }}>{inv.id}</div>
                  </td>
                  <td style={{ padding:"11px 14px", whiteSpace:"nowrap" }}>
                    <div style={{ color:T.text, fontSize:12, fontWeight:600 }}>{inv.date}</div>
                    <div style={{ color:T.dim, fontSize:10 }}>{inv.time||"—"}</div>
                  </td>
                  <td style={{ padding:"11px 14px", minWidth:140 }}>
                    <div style={{ fontWeight:700, color:T.text }}>{inv.supplier||"—"}</div>
                    {inv.supplierEmail&&<div style={{ fontSize:11, color:T.dim }}>{inv.supplierEmail}</div>}
                  </td>
                  <td style={{ padding:"11px 14px", color:T.muted, fontSize:12, whiteSpace:"nowrap" }}>
                    <div>{inv.supplierPhone||"—"}</div>
                    {inv.supplierAddress&&<div style={{ fontSize:10, color:T.dim, maxWidth:120, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{inv.supplierAddress}</div>}
                  </td>
                  <td style={{ padding:"11px 14px", color:T.muted, fontSize:12 }}>
                    <div style={{ display:"flex", flexDirection:"column", gap:2 }}>
                      {(inv.items||[]).slice(0,2).map((item,i)=>(
                        <div key={i} style={{ background:T.surface, borderRadius:6, padding:"3px 7px", fontSize:11, border:`1px solid ${T.border}` }}>
                          <span style={{ color:T.text, fontWeight:600 }}>{item.name}</span>
                          <span style={{ color:T.dim }}> × {item.qty} @ {fmtBDT(item.cost)}</span>
                        </div>
                      ))}
                      {(inv.items||[]).length>2&&<div style={{ fontSize:10, color:T.dim }}>+{inv.items.length-2} more</div>}
                    </div>
                  </td>
                  <td style={{ padding:"11px 14px", whiteSpace:"nowrap" }}>
                    <div style={{ fontWeight:800, fontFamily:T.mono, color:T.text }}>{fmtBDT(inv.grandTotal||inv.total)}</div>
                    {inv.remainingDue>0&&<div style={{ fontSize:10, color:T.danger, fontWeight:700 }}>Due: {fmtBDT(inv.remainingDue)}</div>}
                  </td>
                  <td style={{ padding:"11px 14px" }}><StatusBadge status={inv.status} /></td>
                  <td style={{ padding:"11px 14px" }}>
                    <div style={{ display:"flex", gap:5 }}>
                      <button style={btn(T.primary,true,true)} onClick={()=>setPrintInv(inv)} title="View">👁</button>
                      <button style={btn(T.accent,true,true)} onClick={()=>editInv(inv)} title="Edit">✏️</button>
                      {inv.status!=="Paid"&&<button style={btn(T.success,true,true)} onClick={()=>markPaid(inv.id)}>✓ Mark Paid</button>}
                      <button style={btn(T.danger,true,true)} onClick={()=>deleteInv(inv.id)} title="Delete">🗑</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ padding:"10px 16px", fontSize:12, color:T.dim, borderTop:`1px solid ${T.border}` }}>
          {invoices.length} invoice{invoices.length!==1?"s":""}{invoices.length!==data.purchaseInvoices.length&&` (filtered from ${data.purchaseInvoices.length})`}
        </div>
      </div>

      {/* View Modal */}
      {printInv && (
        <div style={{ position:"fixed", inset:0, background:"#000000cc", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1100, padding:24 }} onClick={e=>e.target===e.currentTarget&&setPrintInv(null)}>
          <div style={{ ...glassCard(), padding:28, width:"min(560px,96vw)", maxHeight:"85vh", overflowY:"auto" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
              <div style={{ fontSize:18, fontWeight:800, color:T.text }}>📋 {printInv.id}</div>
              <button style={btn(T.dim,true,true)} onClick={()=>setPrintInv(null)}>✕ Close</button>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:16 }}>
              {[
                {label:"Supplier",val:printInv.supplier},
                {label:"Date",val:printInv.date},
                {label:"Phone",val:printInv.supplierPhone||"—"},
                {label:"Email",val:printInv.supplierEmail||"—"},
                {label:"Address",val:printInv.supplierAddress||"—"},
                {label:"Status",val:printInv.status},
              ].map(r=>(
                <div key={r.label} style={{ background:T.surface, borderRadius:8, padding:"9px 12px" }}>
                  <div style={{ fontSize:10, color:T.dim, fontWeight:700, textTransform:"uppercase", letterSpacing:1 }}>{r.label}</div>
                  <div style={{ fontSize:13, fontWeight:700, color:T.text, marginTop:2 }}>{r.val}</div>
                </div>
              ))}
            </div>
            <table style={{ width:"100%", borderCollapse:"collapse", marginBottom:14 }}>
              <thead><tr>{["Item","Qty","Unit Cost","Total"].map(h=><th key={h} style={{ padding:"7px 10px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, fontWeight:700, textTransform:"uppercase" }}>{h}</th>)}</tr></thead>
              <tbody>
                {(printInv.items||[]).map((item,i)=>(
                  <tr key={i} style={{ borderBottom:`1px solid ${T.border}` }}>
                    <td style={{ padding:"8px 10px", color:T.text, fontWeight:600 }}>{item.name}</td>
                    <td style={{ padding:"8px 10px", color:T.muted }}>{item.qty}</td>
                    <td style={{ padding:"8px 10px", color:T.muted, fontFamily:T.mono }}>{fmtBDT(item.cost)}</td>
                    <td style={{ padding:"8px 10px", color:T.text, fontWeight:700, fontFamily:T.mono }}>{fmtBDT(item.qty*item.cost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ display:"flex", justifyContent:"flex-end" }}>
              <div style={{ background:T.surface, borderRadius:10, padding:"12px 18px", minWidth:200 }}>
                <div style={{ display:"flex", justifyContent:"space-between", fontSize:13, color:T.muted, marginBottom:6 }}><span>Grand Total</span><span style={{ fontFamily:T.mono, fontWeight:800, color:T.text }}>{fmtBDT(printInv.grandTotal||printInv.total)}</span></div>
                {(printInv.partialPayment>0)&&<div style={{ display:"flex", justifyContent:"space-between", fontSize:12, color:T.success }}><span>Paid</span><span style={{ fontFamily:T.mono }}>{fmtBDT(printInv.partialPayment)}</span></div>}
                {(printInv.remainingDue>0)&&<div style={{ display:"flex", justifyContent:"space-between", fontSize:12, color:T.danger, fontWeight:700 }}><span>Remaining Due</span><span style={{ fontFamily:T.mono }}>{fmtBDT(printInv.remainingDue)}</span></div>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Purchase Invoice Modal */}
      {show && (
        <div style={{ position:"fixed", inset:0, background:"#000000bb", display:"flex", alignItems:"center", justifyContent:"center", zIndex:999 }} onClick={e=>e.target===e.currentTarget&&setShow(false)}>
          <div style={{ ...glassCard(), padding:28, width:"min(600px,95vw)", maxHeight:"92vh", overflowY:"auto" }}>
            <div style={{ fontSize:18, fontWeight:700, color:T.text, marginBottom:18 }}>{form.invoiceId && data.purchaseInvoices.find(i=>i.id===form.invoiceId) ? "✏️ Edit Purchase Invoice" : "📋 New Purchase Invoice"}</div>

            {/* Supplier Info */}
            <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:10, padding:14, marginBottom:14 }}>
              <div style={{ fontSize:12, fontWeight:700, color:T.accent, textTransform:"uppercase", letterSpacing:1, marginBottom:10 }}>🏭 Supplier Info</div>
              <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                <div>
                  <label style={{ fontSize:10, color:T.muted, display:"block", marginBottom:3, fontWeight:700, textTransform:"uppercase" }}>Supplier Name *</label>
                  <select style={{ ...sel(), width:"100%", fontSize:12 }} value={form.supplier} onChange={e=>{
                    const s=data.suppliers.find(sp=>sp.name===e.target.value);
                    setForm(f=>({...f,supplier:e.target.value,supplierPhone:s?.phone||"",supplierEmail:s?.email||"",supplierAddress:s?.address||""}));
                  }}>
                    <option value="">Select supplier...</option>
                    {data.suppliers.map(s=><option key={s.id}>{s.name}</option>)}
                  </select>
                  <input style={{ ...inp(), fontSize:12, marginTop:4 }} placeholder="Or type name manually" value={form.supplier} onChange={e=>setForm(f=>({...f,supplier:e.target.value}))} />
                </div>
                <div>
                  <label style={{ fontSize:10, color:T.muted, display:"block", marginBottom:3, fontWeight:700, textTransform:"uppercase" }}>Address</label>
                  <input style={{ ...inp(), fontSize:12 }} placeholder="Supplier address" value={form.supplierAddress} onChange={e=>setForm(f=>({...f,supplierAddress:e.target.value}))} />
                </div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                  <div>
                    <label style={{ fontSize:10, color:T.muted, display:"block", marginBottom:3, fontWeight:700, textTransform:"uppercase" }}>Phone</label>
                    <input style={{ ...inp(), fontSize:12 }} placeholder="Phone" value={form.supplierPhone} onChange={e=>setForm(f=>({...f,supplierPhone:e.target.value}))} />
                  </div>
                  <div>
                    <label style={{ fontSize:10, color:T.muted, display:"block", marginBottom:3, fontWeight:700, textTransform:"uppercase" }}>Email</label>
                    <input style={{ ...inp(), fontSize:12 }} placeholder="Email" value={form.supplierEmail} onChange={e=>setForm(f=>({...f,supplierEmail:e.target.value}))} />
                  </div>
                </div>
              </div>
            </div>

            {/* Invoice ID & Payment Method */}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:12 }}>
              <div>
                <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Invoice ID (optional)</label>
                <input style={inp()} placeholder="Auto-generated" value={form.invoiceId} onChange={e=>setForm(f=>({...f,invoiceId:e.target.value}))} />
              </div>
              <div>
                <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Payment Method</label>
                <select style={sel()} value={form.paymentMethod} onChange={e=>setForm(f=>({...f,paymentMethod:e.target.value}))}>
                  {["Bank Transfer","Cash","bKash","Cheque","Credit","COD"].map(m=><option key={m}>{m}</option>)}
                </select>
              </div>
            </div>

            {/* Items */}
            <div style={{ marginBottom:12 }}>
              <div style={{ fontSize:12, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1, marginBottom:8 }}>Items</div>
              {form.items.map((item,idx)=>(
                <div key={idx} style={{ display:"flex", gap:8, marginBottom:8, alignItems:"flex-end" }}>
                  <div style={{ flex:3 }}>{idx===0&&<label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Item Name</label>}<input style={inp()} placeholder="Product / item name" value={item.name} onChange={e=>{const it=[...form.items];it[idx]={...it[idx],name:e.target.value};setForm(f=>({...f,items:it}));}} /></div>
                  <div style={{ flex:1 }}>{idx===0&&<label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Qty</label>}<input style={inp()} type="number" min="0" value={item.qty} onChange={e=>{const it=[...form.items];it[idx]={...it[idx],qty:Number(e.target.value)};setForm(f=>({...f,items:it}));}} /></div>
                  <div style={{ flex:1 }}>{idx===0&&<label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Cost ৳</label>}<input style={inp()} type="number" min="0" value={item.cost} onChange={e=>{const it=[...form.items];it[idx]={...it[idx],cost:Number(e.target.value)};setForm(f=>({...f,items:it}));}} /></div>
                  <div style={{ fontSize:12, fontWeight:700, color:T.text, fontFamily:T.mono, paddingBottom:10, whiteSpace:"nowrap" }}>{fmtBDT(item.qty*item.cost)}</div>
                  {form.items.length>1&&<button style={{ ...btn(T.danger,true,true), paddingBottom:10 }} onClick={()=>setForm(f=>({...f,items:f.items.filter((_,i)=>i!==idx)}))}>✕</button>}
                </div>
              ))}
              <button style={{ ...btn(T.dim,true,true), marginTop:4 }} onClick={()=>setForm(f=>({...f,items:[...f.items,{name:"",qty:1,cost:0}]}))}>+ Add Item</button>
            </div>

            {/* Totals & Payment */}
            <div style={{ background:T.surface, borderRadius:10, padding:14, marginBottom:14 }}>
              <div style={{ display:"flex", justifyContent:"space-between", fontSize:14, fontWeight:800, color:T.text, marginBottom:12, fontFamily:T.mono }}>
                <span>Grand Total</span><span>{fmtBDT(formTotal)}</span>
              </div>
              <div style={{ display:"flex", gap:8, marginBottom:8 }}>
                {["Full","Partial"].map(t=>(
                  <button key={t} style={{ ...pill(form.paymentType===t,T.accent), flex:1, textAlign:"center" }} onClick={()=>setForm(f=>({...f,paymentType:t}))}>
                    {t==="Full"?"Pay in Full":"Partial Payment"}
                  </button>
                ))}
              </div>
              {form.paymentType==="Partial"&&(
                <div style={{ marginTop:8 }}>
                  <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Amount Paid Now</label>
                  <div style={{ position:"relative" }}>
                    <span style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:T.accent, fontWeight:700 }}>৳</span>
                    <input style={{ ...inp(), paddingLeft:22 }} type="number" min="0" placeholder="0.00" value={form.partialAmount} onChange={e=>setForm(f=>({...f,partialAmount:e.target.value}))} />
                  </div>
                  {remainingDue>0&&<div style={{ fontSize:12, color:T.danger, marginTop:6, fontWeight:700 }}>Remaining Due: {fmtBDT(remainingDue)}</div>}
                </div>
              )}
            </div>

            <div style={{ display:"flex", gap:10, justifyContent:"flex-end" }}>
              <button style={btn(T.dim,true)} onClick={()=>setShow(false)}>Cancel</button>
              <button style={btn(T.accent)} onClick={save} disabled={!form.supplier||form.items.every(i=>!i.name)}>{form.invoiceId && data.purchaseInvoices.find(i=>i.id===form.invoiceId) ? "✓ Update Invoice" : "Save Invoice"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// PURCHASE ORDER PRINT MODAL
// ═══════════════════════════════════════════════════════════════════════════════

function POPrintModal({ po, onClose }) {
  if (!po) return null;
  const grandTotal = po.grandTotal || po.total || 0;

  const printPO = () => {
    const printContent = document.getElementById("po-print-area").innerHTML;
    const w = window.open("","_blank","width=780,height=700");
    w.document.write(`<!DOCTYPE html><html><head><title>PO ${po.id}</title>
    <style>
      *{box-sizing:border-box;margin:0;padding:0;}
      body{font-family:'Arial',sans-serif;font-size:10px;color:#111;background:#fff;}
      .wrap{max-width:680px;margin:0 auto;padding:20px 24px;}
      .hdr{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1.5px solid #000;padding-bottom:10px;margin-bottom:12px;}
      .hdr-left h1{font-size:18px;font-weight:900;letter-spacing:-0.5px;color:#000;margin-bottom:2px;}
      .hdr-left p{font-size:9px;color:#555;}
      .hdr-right{text-align:right;font-size:9px;color:#333;line-height:1.8;}
      .hdr-right strong{font-size:13px;font-weight:900;color:#000;display:block;}
      .bill{display:inline-block;border:1px solid #ccc;border-radius:3px;padding:7px 10px;margin-bottom:10px;min-width:200px;}
      .bill-lbl{font-size:7.5px;font-weight:800;text-transform:uppercase;letter-spacing:1.5px;color:#777;margin-bottom:3px;}
      .bill-name{font-size:11px;font-weight:800;color:#000;}
      .bill-detail{font-size:9px;color:#555;margin-top:1px;line-height:1.6;}
      table{width:100%;border-collapse:collapse;margin-top:8px;}
      thead tr{background:#111;}
      thead th{padding:5px 7px;font-size:8px;font-weight:700;color:#fff;text-align:left;letter-spacing:0.4px;white-space:nowrap;}
      thead th.r{text-align:right;}
      tbody tr:nth-child(even){background:#f8f8f8;}
      tbody td{padding:4px 7px;font-size:9px;color:#222;border-bottom:1px solid #e8e8e8;vertical-align:top;}
      tbody td.r{text-align:right;font-weight:700;}
      .size-chips{display:flex;flex-wrap:wrap;gap:3px;}
      .chip{background:#eee;border-radius:3px;padding:1px 5px;font-size:8px;font-weight:600;white-space:nowrap;}
      .chip span{color:#555;font-weight:400;margin-right:2px;}
      .totals{display:flex;justify-content:flex-end;margin-top:8px;}
      .totals-tbl{width:220px;border-collapse:collapse;}
      .totals-tbl td{padding:3px 8px;font-size:9px;color:#444;}
      .totals-tbl td:last-child{text-align:right;font-weight:600;}
      .totals-tbl .grand td{font-size:12px!important;font-weight:900!important;color:#000!important;border-top:1.5px solid #000;padding-top:6px!important;}
      .words{border:1px solid #ccc;border-radius:3px;padding:6px 9px;margin-top:10px;font-size:8.5px;color:#222;font-weight:600;}
      .words-lbl{font-size:7px;font-weight:700;color:#888;text-transform:uppercase;letter-spacing:1px;margin-bottom:1px;}
      .sigs{display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px;margin-top:36px;}
      .sig{text-align:center;}
      .sig-line{border-top:1px solid #888;margin:0 8px 4px;}
      .sig-lbl{font-size:8px;color:#555;font-weight:600;}
      @media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact;}}
    </style></head><body><div class="wrap">${printContent}</div></body></html>`);
    w.document.close();
    setTimeout(()=>{ w.focus(); w.print(); },400);
  };

  // Group items by product+color for compact print
  const itemRows = Array.isArray(po.items) ? po.items : [];
  const printGroups = [];
  itemRows.forEach(item => {
    const key = `${item.name||item.title}||${item.color||""}`;
    const g = printGroups.find(g=>g.key===key);
    if (g) {
      if (item.size) g.sizes.push({size:item.size, qty:item.qty});
      else g.sizes.push({size:"—", qty:item.qty});
      g.totalQty += item.qty;
    } else {
      printGroups.push({
        key,
        name: item.name||item.title||"",
        productId: item.productId||"",
        color: item.color||"—",
        colorHex: item.colorHex||"#888",
        rate: item.cost||item.price||item.rate||0,
        sizes: item.size ? [{size:item.size, qty:item.qty}] : [{size:"—", qty:item.qty}],
        totalQty: item.qty
      });
    }
  });

  return (
    <div style={{ position:"fixed", inset:0, background:"#000000cc", display:"flex", alignItems:"flex-start", justifyContent:"center", zIndex:1200, overflowY:"auto", padding:"24px 0" }}
      onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{ width:"min(720px,98vw)", background:"#fff", borderRadius:12, overflow:"hidden", boxShadow:"0 30px 80px #00000066" }}>
        <div style={{ background:"#111", padding:"10px 18px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div style={{ color:"#fff", fontWeight:700, fontSize:13 }}>📦 {po.id}</div>
          <div style={{ display:"flex", gap:8 }}>
            <button style={{ background:"#fff", border:"none", borderRadius:6, padding:"6px 14px", color:"#111", fontWeight:700, fontSize:12, cursor:"pointer" }} onClick={printPO}>🖨 Print</button>
            <button style={{ background:"transparent", border:"1px solid #ffffff44", borderRadius:6, padding:"6px 12px", color:"#fff", fontWeight:700, fontSize:12, cursor:"pointer" }} onClick={onClose}>✕</button>
          </div>
        </div>

        <div id="po-print-area" style={{ padding:"20px 24px", fontFamily:"Arial,sans-serif", fontSize:10, color:"#111" }}>
          {/* Header */}
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", borderBottom:"1.5px solid #000", paddingBottom:10, marginBottom:12 }}>
            <div>
              <div style={{ fontSize:20, fontWeight:900, letterSpacing:-0.5, color:"#000" }}>PURCHASE ORDER</div>
              <div style={{ fontSize:9, color:"#555", marginTop:2 }}>
                Status: <strong style={{ color: po.status==="Received"?"#1a7a1a":po.status==="Cancelled"?"#aa0000":"#b06000" }}>{po.status}</strong>
              </div>
            </div>
            <div style={{ textAlign:"right", fontSize:9, color:"#333", lineHeight:1.8 }}>
              <div style={{ fontSize:14, fontWeight:900, color:"#000" }}>{po.id}</div>
              <div>Date: <strong>{po.date}</strong></div>
              {po.time && <div>Time: <strong>{po.time}</strong></div>}
            </div>
          </div>

          {/* Supplier Info */}
          {(po.supplier||po.supplierAddress||po.supplierPhone||po.supplierEmail) && (
            <div style={{ display:"inline-block", border:"1px solid #ccc", borderRadius:3, padding:"7px 10px", marginBottom:10, minWidth:200 }}>
              <div style={{ fontSize:7.5, fontWeight:800, textTransform:"uppercase", letterSpacing:1.5, color:"#777", marginBottom:3 }}>Supplier</div>
              {po.supplier && <div style={{ fontSize:12, fontWeight:800, color:"#000" }}>{po.supplier}</div>}
              {po.supplierAddress && <div style={{ fontSize:9, color:"#555", marginTop:1 }}>{po.supplierAddress}</div>}
              {po.supplierPhone && <div style={{ fontSize:9, color:"#555", marginTop:1 }}>{po.supplierPhone}</div>}
              {po.supplierEmail && <div style={{ fontSize:9, color:"#555" }}>{po.supplierEmail}</div>}
            </div>
          )}

          {/* Items Table */}
          <table style={{ width:"100%", borderCollapse:"collapse", marginTop:6 }}>
            <thead>
              <tr style={{ background:"#111" }}>
                {[["#",""],["Product ID",""],["Product",""],["Color",""],["Size Wise Qty",""],["Total Qty","r"],["Unit Cost","r"],["Amount","r"]].map(([h,align])=>(
                  <th key={h} style={{ padding:"5px 7px", fontSize:8, fontWeight:700, color:"#fff", textAlign:align==="r"?"right":"left", letterSpacing:0.4, whiteSpace:"nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {printGroups.map((g,i)=>(
                <tr key={g.key} style={{ background:i%2===0?"#fff":"#f8f8f8" }}>
                  <td style={{ padding:"4px 7px", fontSize:9, color:"#888", borderBottom:"1px solid #e8e8e8" }}>{i+1}</td>
                  <td style={{ padding:"4px 7px", fontSize:8.5, color:"#666", borderBottom:"1px solid #e8e8e8", fontFamily:"monospace", whiteSpace:"nowrap" }}>{g.productId||"—"}</td>
                  <td style={{ padding:"4px 7px", fontSize:9, fontWeight:700, color:"#000", borderBottom:"1px solid #e8e8e8" }}>{g.name}</td>
                  <td style={{ padding:"4px 7px", fontSize:9, color:"#444", borderBottom:"1px solid #e8e8e8" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:4 }}>
                      <span style={{ width:10, height:10, borderRadius:"50%", background:g.colorHex, display:"inline-block", border:"1px solid #ccc", flexShrink:0 }} />
                      {g.color}
                    </div>
                  </td>
                  <td style={{ padding:"4px 7px", borderBottom:"1px solid #e8e8e8" }}>
                    <div style={{ display:"flex", flexWrap:"wrap", gap:3 }}>
                      {g.sizes.map(s=>(
                        <span key={s.size} style={{ background:"#eee", borderRadius:3, padding:"1px 5px", fontSize:8, fontWeight:600, whiteSpace:"nowrap" }}>
                          <span style={{ color:"#888", fontWeight:400 }}>{s.size}: </span>{s.qty}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td style={{ padding:"4px 7px", fontSize:10, textAlign:"right", fontWeight:800, color:"#000", borderBottom:"1px solid #e8e8e8" }}>{g.totalQty}</td>
                  <td style={{ padding:"4px 7px", fontSize:9, textAlign:"right", color:"#555", borderBottom:"1px solid #e8e8e8" }}>৳{Number(g.rate).toLocaleString()}</td>
                  <td style={{ padding:"4px 7px", fontSize:10, textAlign:"right", fontWeight:700, color:"#000", borderBottom:"1px solid #e8e8e8" }}>৳{(g.totalQty*g.rate).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div style={{ display:"flex", justifyContent:"flex-end", marginTop:6 }}>
            <table style={{ width:210, borderCollapse:"collapse" }}>
              <tbody>
                <tr>
                  <td style={{ padding:"3px 8px", fontSize:9, color:"#555", borderBottom:"1px solid #eee" }}>Subtotal</td>
                  <td style={{ padding:"3px 8px", fontSize:9, textAlign:"right", fontWeight:600, color:"#333", borderBottom:"1px solid #eee" }}>৳{grandTotal.toLocaleString()}</td>
                </tr>
                <tr>
                  <td style={{ padding:"7px 8px", fontSize:13, fontWeight:900, color:"#000", borderTop:"1.5px solid #000" }}>Grand Total</td>
                  <td style={{ padding:"7px 8px", fontSize:13, fontWeight:900, textAlign:"right", color:"#000", borderTop:"1.5px solid #000" }}>৳{grandTotal.toLocaleString()}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* In Words */}
          <div style={{ border:"1px solid #ccc", borderRadius:3, padding:"6px 9px", marginTop:10 }}>
            <div style={{ fontSize:7, fontWeight:700, color:"#888", textTransform:"uppercase", letterSpacing:1, marginBottom:1 }}>Amount in Words</div>
            <div style={{ fontSize:9, color:"#111", fontWeight:600 }}>{numberToWords(grandTotal)}</div>
          </div>

          {/* Notes */}
          {po.notes && (
            <div style={{ border:"1px solid #ccc", borderRadius:3, padding:"6px 9px", marginTop:8 }}>
              <div style={{ fontSize:7, fontWeight:700, color:"#888", textTransform:"uppercase", letterSpacing:1, marginBottom:1 }}>Notes</div>
              <div style={{ fontSize:9, color:"#333" }}>{po.notes}</div>
            </div>
          )}

          {/* Signatures */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:16, marginTop:36 }}>
            {["Prepared By","Authorized Signatory","Supplier Acknowledgment"].map(sig=>(
              <div key={sig} style={{ textAlign:"center" }}>
                <div style={{ borderTop:"1px solid #888", marginBottom:4 }} />
                <div style={{ fontSize:8, color:"#555", fontWeight:600 }}>{sig}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// PURCHASE ORDERS
// ═══════════════════════════════════════════════════════════════════════════════

function PurchaseOrders({ data, setData }) {
  const [show, setShow] = useState(false);
  const [viewPO, setViewPO] = useState(null);
  const [printPO, setPrintPO] = useState(null);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterSupplier, setFilterSupplier] = useState("");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [sortField, setSortField] = useState("date");
  const [sortDir, setSortDir] = useState("desc");

  // Product line builder state (like SalesInvoices)
  const emptyLine = { productId:"", color:"", colorHex:"", rate:0, sizeQtys:{} };
  const [currentLine, setCurrentLine] = useState(emptyLine);

  const emptyForm = {
    supplier:"", supplierPhone:"", supplierAddress:"", supplierEmail:"", poId:"",
    items:[], notes:""
  };
  const [form, setForm] = useState(emptyForm);

  const selectedProduct = data.inventory.find(p=>p.title===currentLine.productId);
  const availColors = selectedProduct ? selectedProduct.colors : [];
  const availSizes = selectedProduct ? selectedProduct.selectedSizes : [];
  const selectedColorObj = availColors.find(c=>c.name===currentLine.color);

  const addLines = () => {
    if (!currentLine.productId || !currentLine.color) return;
    const prod = selectedProduct;
    const col = selectedColorObj;
    const rate = Number(currentLine.rate)||0;
    const newItems = availSizes
      .filter(sz => Number(currentLine.sizeQtys[sz]||0) > 0)
      .map(sz => ({
        name: prod?.title||"",
        productId: prod?.skuId||String(prod?.id)||"",
        color: currentLine.color,
        colorHex: col?.hex||"#888",
        size: sz,
        qty: Number(currentLine.sizeQtys[sz]),
        cost: rate,
        rate,
        price: rate,
      }));
    if (newItems.length === 0) return;
    setForm(f=>({ ...f, items:[...f.items, ...newItems] }));
    setCurrentLine(emptyLine);
  };

  const formTotal = form.items.reduce((s,i)=>s+i.qty*(i.cost||i.rate||0), 0);

  const save = () => {
    const po = {
      id:form.poId||uid("PO"), date:today, time:new Date().toLocaleTimeString("en-BD",{hour:"2-digit",minute:"2-digit"}),
      supplier:form.supplier, supplierPhone:form.supplierPhone, supplierAddress:form.supplierAddress, supplierEmail:form.supplierEmail,
      items:form.items, total:formTotal, grandTotal:formTotal, status:"Pending", notes:form.notes,
    };
    // Update supplier ledger
    const suppliers = data.suppliers.map(s=>s.name===form.supplier
      ? { ...s, balance:(s.balance||0)+formTotal, ledger:[...(s.ledger||[]),{date:today,desc:"Purchase",ref:po.id,debit:0,credit:formTotal}] }
      : s
    );
    setData(d=>({...d, purchaseOrders:[...d.purchaseOrders, po], suppliers}));
    setShow(false); setForm(emptyForm); setCurrentLine(emptyLine);
  };

  const updateStatus = (id, status) => setData(d=>({...d, purchaseOrders:d.purchaseOrders.map(p=>p.id===id?{...p,status}:p)}));
  const deleteOrder = id => { if (!window.confirm("Delete this PO?")) return; setData(d=>({...d, purchaseOrders:d.purchaseOrders.filter(p=>p.id!==id)})); };

  const toggleSort = field => {
    if (sortField===field) setSortDir(d=>d==="asc"?"desc":"asc");
    else { setSortField(field); setSortDir("asc"); }
  };

  const uniqueSuppliers = [...new Set(data.purchaseOrders.map(p=>p.supplier).filter(Boolean))];

  const orders = [...data.purchaseOrders].filter(po=>{
    if (search) { const s=search.toLowerCase(); if (!po.id.toLowerCase().includes(s)&&!(po.supplier||"").toLowerCase().includes(s)) return false; }
    if (filterStatus && po.status!==filterStatus) return false;
    if (filterSupplier && po.supplier!==filterSupplier) return false;
    if (filterDateFrom && po.date<filterDateFrom) return false;
    if (filterDateTo && po.date>filterDateTo) return false;
    return true;
  }).sort((a,b)=>{
    let av=a[sortField]||"", bv=b[sortField]||"";
    if (sortField==="total"||sortField==="grandTotal") { av=Number(a.grandTotal||a.total||0); bv=Number(b.grandTotal||b.total||0); }
    if (av<bv) return sortDir==="asc"?-1:1;
    if (av>bv) return sortDir==="asc"?1:-1;
    return 0;
  });

  const totalValue = orders.reduce((s,p)=>s+(p.grandTotal||p.total||0),0);
  const pendingCount = orders.filter(p=>p.status==="Pending").length;
  const approvedCount = orders.filter(p=>p.status==="Approved").length;

  const SortTh = ({ field, label }) => (
    <th onClick={()=>toggleSort(field)} style={{ padding:"11px 14px", fontSize:10, color:sortField===field?T.primary:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface, cursor:"pointer", whiteSpace:"nowrap", userSelect:"none" }}>
      {label} <SortIcon dir={sortField===field?sortDir:null} />
    </th>
  );
  const PlainTh = ({ label }) => (
    <th style={{ padding:"11px 14px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface, whiteSpace:"nowrap" }}>{label}</th>
  );

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:16 }}>
        <div>
          <div style={{ fontSize:20, fontWeight:900, color:T.text }}>📦 Purchase Orders</div>
          <div style={{ fontSize:12, color:T.muted }}>Manage orders sent to suppliers</div>
        </div>
        <button style={btn()} onClick={()=>setShow(true)}>+ New PO</button>
      </div>

      {/* KPI */}
      <div className="stat-grid-3" style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:12, marginBottom:16 }}>
        <StatCard label="Total PO Value" value={fmtBDT(totalValue)} color={T.purple} glow={T.purple+"20"} icon="📦" />
        <StatCard label="Pending" value={pendingCount} color={T.accent} glow={T.accentGlow} icon="⏳" />
        <StatCard label="Approved" value={approvedCount} color={T.success} glow={T.successGlow} icon="✅" />
      </div>

      {/* Filter Bar */}
      <div style={{ ...glassCard(), padding:"12px 16px", marginBottom:14, display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
        <input style={{ ...inp(), maxWidth:260, flex:"1 1 180px" }} placeholder="🔍 Search PO # or Supplier..." value={search} onChange={e=>setSearch(e.target.value)} />
        <input style={{ ...inp(), width:130 }} type="date" title="From Date" value={filterDateFrom} onChange={e=>setFilterDateFrom(e.target.value)} />
        <input style={{ ...inp(), width:130 }} type="date" title="To Date" value={filterDateTo} onChange={e=>setFilterDateTo(e.target.value)} />
        <select style={{ ...sel(), width:140 }} value={filterSupplier} onChange={e=>setFilterSupplier(e.target.value)}>
          <option value="">All Suppliers</option>
          {uniqueSuppliers.map(s=><option key={s}>{s}</option>)}
        </select>
        <select style={{ ...sel(), width:130 }} value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}>
          <option value="">All Status</option>
          {["Pending","Approved","Received","Cancelled"].map(s=><option key={s}>{s}</option>)}
        </select>
        {(search||filterStatus||filterSupplier||filterDateFrom||filterDateTo) && <button style={btn(T.danger,true,true)} onClick={()=>{setSearch("");setFilterStatus("");setFilterSupplier("");setFilterDateFrom("");setFilterDateTo("");}}>✕ Clear</button>}
        <span style={{ fontSize:12, color:T.dim, marginLeft:"auto" }}>{orders.length} result{orders.length!==1?"s":""}</span>
      </div>

      <div style={glassCard()}>
        <div className="table-wrap" style={{ overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse", minWidth:980 }}>
            <thead>
              <tr>
                <SortTh field="id" label="PO #" />
                <SortTh field="date" label="Date / Time" />
                <SortTh field="supplier" label="Supplier" />
                <PlainTh label="Contact" />
                <PlainTh label="Items" />
                <SortTh field="total" label="Total Value" />
                <SortTh field="status" label="Status" />
                <PlainTh label="Actions" />
              </tr>
            </thead>
            <tbody>
              {orders.length===0 && <tr><td colSpan={8} style={{ padding:24, textAlign:"center", color:T.dim }}>No purchase orders found</td></tr>}
              {orders.map(po=>(
                <tr key={po.id} style={{ borderBottom:`1px solid ${T.border}` }} onMouseEnter={e=>e.currentTarget.style.background=T.cardHover} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                  <td style={{ padding:"11px 14px" }}>
                    <div style={{ color:T.purple, fontWeight:700, fontFamily:T.mono, fontSize:12 }}>{po.id}</div>
                  </td>
                  <td style={{ padding:"11px 14px", whiteSpace:"nowrap" }}>
                    <div style={{ color:T.text, fontSize:12, fontWeight:600 }}>{po.date}</div>
                    <div style={{ color:T.dim, fontSize:10 }}>{po.time||"—"}</div>
                  </td>
                  <td style={{ padding:"11px 14px", minWidth:130 }}>
                    <div style={{ fontWeight:700, color:T.text }}>{po.supplier||"—"}</div>
                    {po.supplierEmail&&<div style={{ fontSize:11, color:T.dim }}>{po.supplierEmail}</div>}
                  </td>
                  <td style={{ padding:"11px 14px", color:T.muted, fontSize:12, whiteSpace:"nowrap" }}>
                    <div>{po.supplierPhone||"—"}</div>
                    {po.supplierAddress&&<div style={{ fontSize:10, color:T.dim, maxWidth:120, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{po.supplierAddress}</div>}
                  </td>
                  <td style={{ padding:"11px 14px" }}>
                    {(() => {
                      const groups = [];
                      (po.items||[]).forEach(item=>{
                        const key=`${item.name}||${item.color||""}`;
                        const g=groups.find(g=>g.key===key);
                        if(g){g.totalQty+=item.qty;}
                        else groups.push({key,name:item.name,color:item.color||"",colorHex:item.colorHex||"#888",totalQty:item.qty,cost:item.cost||item.rate||0});
                      });
                      return (
                        <div style={{ display:"flex", flexDirection:"column", gap:2 }}>
                          {groups.slice(0,2).map((g,i)=>(
                            <div key={i} style={{ background:T.surface, borderRadius:6, padding:"3px 7px", fontSize:11, border:`1px solid ${T.border}`, display:"flex", alignItems:"center", gap:5 }}>
                              {g.colorHex&&<span style={{ width:8,height:8,borderRadius:"50%",background:g.colorHex,display:"inline-block",border:"1px solid #ffffff22",flexShrink:0 }}/>}
                              <span style={{ color:T.text, fontWeight:600 }}>{g.name}</span>
                              <span style={{ color:T.dim }}> ×{g.totalQty} @{fmtBDT(g.cost)}</span>
                            </div>
                          ))}
                          {groups.length>2&&<div style={{ fontSize:10, color:T.dim }}>+{groups.length-2} more</div>}
                        </div>
                      );
                    })()}
                  </td>
                  <td style={{ padding:"11px 14px", fontWeight:800, fontFamily:T.mono, color:T.text, whiteSpace:"nowrap" }}>{fmtBDT(po.grandTotal||po.total)}</td>
                  <td style={{ padding:"11px 14px" }}><StatusBadge status={po.status} /></td>
                  <td style={{ padding:"11px 14px" }}>
                    <div style={{ display:"flex", gap:5 }}>
                      <button style={btn(T.primary,true,true)} onClick={()=>setViewPO(po)} title="View">👁</button>
                      <button style={btn(T.purple,true,true)} onClick={()=>setPrintPO(po)} title="Print">🖨</button>
                      {po.status==="Pending"&&<button style={btn(T.success,true,true)} onClick={()=>updateStatus(po.id,"Approved")}>Approve</button>}
                      {po.status==="Approved"&&<button style={btn(T.primary,true,true)} onClick={()=>updateStatus(po.id,"Received")}>Receive</button>}
                      {po.status==="Pending"&&<button style={btn(T.danger,true,true)} onClick={()=>updateStatus(po.id,"Cancelled")}>Cancel</button>}
                      <button style={btn(T.danger,true,true)} onClick={()=>deleteOrder(po.id)} title="Delete">🗑</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ padding:"10px 16px", fontSize:12, color:T.dim, borderTop:`1px solid ${T.border}` }}>
          {orders.length} order{orders.length!==1?"s":""}{orders.length!==data.purchaseOrders.length&&` (filtered from ${data.purchaseOrders.length})`}
        </div>
      </div>

      {/* Print PO Modal */}
      {printPO && <POPrintModal po={printPO} onClose={()=>setPrintPO(null)} />}

      {/* View PO Modal */}
      {viewPO && (
        <div style={{ position:"fixed", inset:0, background:"#000000cc", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1100, padding:24 }} onClick={e=>e.target===e.currentTarget&&setViewPO(null)}>
          <div style={{ ...glassCard(), padding:28, width:"min(680px,96vw)", maxHeight:"88vh", overflowY:"auto" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
              <div style={{ fontSize:18, fontWeight:800, color:T.text }}>📦 {viewPO.id}</div>
              <div style={{ display:"flex", gap:8 }}>
                <button style={btn(T.purple,true,true)} onClick={()=>{setPrintPO(viewPO);setViewPO(null);}}>🖨 Print</button>
                <button style={btn(T.dim,true,true)} onClick={()=>setViewPO(null)}>✕ Close</button>
              </div>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10, marginBottom:16 }}>
              {[
                {label:"Supplier",val:viewPO.supplier},
                {label:"Date",val:viewPO.date},
                {label:"Status",val:<StatusBadge status={viewPO.status}/>},
                {label:"Phone",val:viewPO.supplierPhone||"—"},
                {label:"Email",val:viewPO.supplierEmail||"—"},
                {label:"Address",val:viewPO.supplierAddress||"—"},
              ].map(r=>(
                <div key={r.label} style={{ background:T.surface, borderRadius:8, padding:"9px 12px" }}>
                  <div style={{ fontSize:10, color:T.dim, fontWeight:700, textTransform:"uppercase", letterSpacing:1 }}>{r.label}</div>
                  <div style={{ fontSize:13, fontWeight:700, color:T.text, marginTop:2 }}>{r.val}</div>
                </div>
              ))}
            </div>
            {/* Grouped items by product+color */}
            {(() => {
              const groups = [];
              (viewPO.items||[]).forEach(item=>{
                const key=`${item.name}||${item.color||""}`;
                const g=groups.find(g=>g.key===key);
                if(g){g.sizes.push({size:item.size||"—",qty:item.qty});g.totalQty+=item.qty;}
                else groups.push({key,name:item.name,productId:item.productId||"",color:item.color||"—",colorHex:item.colorHex||"#888",cost:item.cost||item.rate||0,sizes:[{size:item.size||"—",qty:item.qty}],totalQty:item.qty});
              });
              return (
                <table style={{ width:"100%", borderCollapse:"collapse", marginBottom:14 }}>
                  <thead><tr>{["#","Product ID","Product","Color","Size × Qty","Total Qty","Unit Cost","Amount"].map(h=><th key={h} style={{ padding:"7px 10px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, fontWeight:700, textTransform:"uppercase", whiteSpace:"nowrap" }}>{h}</th>)}</tr></thead>
                  <tbody>
                    {groups.map((g,i)=>(
                      <tr key={g.key} style={{ borderBottom:`1px solid ${T.border}` }}>
                        <td style={{ padding:"8px 10px", color:T.dim, fontSize:11 }}>{i+1}</td>
                        <td style={{ padding:"8px 10px", color:T.dim, fontSize:11, fontFamily:T.mono }}>{g.productId||"—"}</td>
                        <td style={{ padding:"8px 10px", color:T.text, fontWeight:700 }}>{g.name}</td>
                        <td style={{ padding:"8px 10px" }}>
                          <div style={{ display:"flex", alignItems:"center", gap:5 }}>
                            <span style={{ width:10,height:10,borderRadius:"50%",background:g.colorHex,border:"1px solid #ffffff22",flexShrink:0 }}/>
                            <span style={{ color:T.muted, fontSize:12 }}>{g.color}</span>
                          </div>
                        </td>
                        <td style={{ padding:"8px 10px" }}>
                          <div style={{ display:"flex", flexWrap:"wrap", gap:4 }}>
                            {g.sizes.map(s=>(
                              <span key={s.size} style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:5, padding:"2px 7px", fontSize:11, fontWeight:600 }}>
                                <span style={{ color:T.dim }}>{s.size}: </span><span style={{ color:T.text }}>{s.qty}</span>
                              </span>
                            ))}
                          </div>
                        </td>
                        <td style={{ padding:"8px 10px", fontWeight:800, color:T.text, fontFamily:T.mono }}>{g.totalQty}</td>
                        <td style={{ padding:"8px 10px", color:T.muted, fontFamily:T.mono }}>{fmtBDT(g.cost)}</td>
                        <td style={{ padding:"8px 10px", color:T.accent, fontWeight:700, fontFamily:T.mono }}>{fmtBDT(g.totalQty*g.cost)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              );
            })()}
            <div style={{ display:"flex", justifyContent:"flex-end" }}>
              <div style={{ background:T.surface, borderRadius:10, padding:"14px 20px", minWidth:200 }}>
                <div style={{ display:"flex", justifyContent:"space-between", gap:32, fontSize:16, fontWeight:900, color:T.text, fontFamily:T.mono }}><span>Grand Total</span><span style={{ color:T.purple }}>{fmtBDT(viewPO.grandTotal||viewPO.total)}</span></div>
                <div style={{ fontSize:11, color:T.dim, marginTop:6 }}>{numberToWords(viewPO.grandTotal||viewPO.total||0)}</div>
              </div>
            </div>
            {viewPO.notes && <div style={{ marginTop:12, padding:"10px 14px", background:T.surface, borderRadius:8, fontSize:12, color:T.muted }}><strong style={{ color:T.dim }}>Notes:</strong> {viewPO.notes}</div>}
          </div>
        </div>
      )}

      {/* New PO Modal — full product picker like Sales Invoice */}
      {show && (
        <div style={{ position:"fixed", inset:0, background:"#000000cc", display:"flex", alignItems:"flex-start", justifyContent:"center", zIndex:999, overflowY:"auto", padding:"20px 0" }}
          onClick={e=>e.target===e.currentTarget&&setShow(false)}>
          <div style={{ ...glassCard(), padding:0, width:"min(900px,97vw)", maxHeight:"calc(100vh - 40px)", overflow:"hidden", display:"flex", flexDirection:"column" }}>
            <div style={{ padding:"18px 24px", borderBottom:`1px solid ${T.border}`, background:T.surface, display:"flex", justifyContent:"space-between", alignItems:"center", flexShrink:0 }}>
              <div style={{ fontSize:18, fontWeight:800, color:T.text }}>📦 New Purchase Order</div>
              <button style={btn(T.dim,true,true)} onClick={()=>setShow(false)}>✕ Close</button>
            </div>
            <div style={{ overflowY:"auto", padding:24, display:"flex", flexDirection:"column", gap:18 }}>

              {/* ① Supplier Info */}
              <div style={{ ...glassCard(), padding:20 }}>
                <div style={{ fontSize:13, fontWeight:800, color:T.purple, textTransform:"uppercase", letterSpacing:1.5, marginBottom:14 }}>① Supplier Info</div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr 1fr", gap:12, marginBottom:12 }}>
                  <div>
                    <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Supplier *</label>
                    <select style={{ ...sel(), width:"100%" }} value={form.supplier} onChange={e=>{
                      const s=data.suppliers.find(sp=>sp.name===e.target.value);
                      setForm(f=>({...f,supplier:e.target.value,supplierPhone:s?.phone||"",supplierEmail:s?.email||"",supplierAddress:s?.address||""}));
                    }}>
                      <option value="">Select supplier...</option>
                      {data.suppliers.map(s=><option key={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Phone</label>
                    <input style={inp()} placeholder="Phone" value={form.supplierPhone} onChange={e=>setForm(f=>({...f,supplierPhone:e.target.value}))} />
                  </div>
                  <div>
                    <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Email</label>
                    <input style={inp()} placeholder="Email" value={form.supplierEmail} onChange={e=>setForm(f=>({...f,supplierEmail:e.target.value}))} />
                  </div>
                  <div>
                    <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>PO ID</label>
                    <input style={inp()} placeholder="Auto-generated" value={form.poId} onChange={e=>setForm(f=>({...f,poId:e.target.value}))} />
                  </div>
                </div>
                <div>
                  <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Address</label>
                  <input style={inp()} placeholder="Supplier address" value={form.supplierAddress} onChange={e=>setForm(f=>({...f,supplierAddress:e.target.value}))} />
                </div>
              </div>

              {/* ② Product Info — size-wise picker */}
              <div style={{ ...glassCard(), padding:20 }}>
                <div style={{ fontSize:13, fontWeight:800, color:T.accent, textTransform:"uppercase", letterSpacing:1.5, marginBottom:14 }}>② Product Info</div>
                <div style={{ background:T.surface, borderRadius:10, padding:16, marginBottom:14 }}>
                  <div style={{ fontSize:12, fontWeight:700, color:T.muted, marginBottom:10 }}>Select Product → Color → Enter Qty per Size → Unit Cost → Add</div>
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1.6fr 1.1fr 0.9fr auto", gap:10, alignItems:"flex-end", marginBottom:10 }}>
                    {/* Product ID */}
                    <div>
                      <label style={{ fontSize:10, color:T.dim, display:"block", marginBottom:3, fontWeight:700 }}>Product ID (SKU)</label>
                      <select style={{ ...sel(), width:"100%" }} value={currentLine.productId} onChange={e=>{
                        const prod=data.inventory.find(p=>p.title===e.target.value);
                        setCurrentLine(()=>({ ...emptyLine, productId:e.target.value, rate:prod?getProductPV(prod):0 }));
                      }}>
                        <option value="">Select ID</option>
                        {data.inventory.map(p=><option key={p.id} value={p.title}>{p.skuId||p.id}</option>)}
                      </select>
                    </div>
                    {/* Product Name auto-fill */}
                    <div>
                      <label style={{ fontSize:10, color:T.dim, display:"block", marginBottom:3, fontWeight:700 }}>Product Name</label>
                      <div style={{ ...inp(), background:"#060910", color:currentLine.productId?T.text:T.dim, fontSize:12, display:"flex", alignItems:"center" }}>
                        {currentLine.productId ? (data.inventory.find(p=>p.title===currentLine.productId)?.title||currentLine.productId)
                          : <span style={{ color:T.dim }}>Auto-filled</span>}
                      </div>
                    </div>
                    {/* Color */}
                    <div>
                      <label style={{ fontSize:10, color:T.dim, display:"block", marginBottom:3, fontWeight:700 }}>Color</label>
                      <select style={{ ...sel(), width:"100%" }} value={currentLine.color} onChange={e=>{
                        const col=availColors.find(c=>c.name===e.target.value);
                        setCurrentLine(l=>({ ...l, color:e.target.value, colorHex:col?.hex||"#888", sizeQtys:{} }));
                      }} disabled={!currentLine.productId}>
                        <option value="">Select Color</option>
                        {availColors.map(c=><option key={c.name}>{c.name}</option>)}
                      </select>
                    </div>
                    {/* Purchase Cost */}
                    <div>
                      <label style={{ fontSize:10, color:T.dim, display:"block", marginBottom:3, fontWeight:700 }}>Unit Cost ৳</label>
                      <input style={{ ...inp(), borderColor:currentLine.color?T.accent+"88":T.border }} type="number" value={currentLine.rate||""} onChange={e=>setCurrentLine(l=>({...l,rate:Number(e.target.value)}))} disabled={!currentLine.color} placeholder="0" />
                    </div>
                    <button style={{ ...btn(T.accent), alignSelf:"flex-end" }} onClick={addLines}
                      disabled={!currentLine.productId||!currentLine.color||availSizes.every(sz=>!Number(currentLine.sizeQtys[sz]||0))}>
                      + Add
                    </button>
                  </div>

                  {/* Size Qty Grid */}
                  {currentLine.color && availSizes.length > 0 && (
                    <div style={{ background:T.card, borderRadius:8, padding:14, border:`1px solid ${T.border}` }}>
                      <div style={{ fontSize:11, fontWeight:700, color:T.muted, marginBottom:10, display:"flex", alignItems:"center", gap:8 }}>
                        <span style={{ width:10,height:10,borderRadius:"50%",background:currentLine.colorHex||"#888",display:"inline-block",border:"1px solid #ffffff22" }}/>
                        <span>Qty per Size — {currentLine.color}</span>
                      </div>
                      <div style={{ display:"flex", flexWrap:"wrap", gap:10 }}>
                        {availSizes.map(sz=>{
                          const stockQty = selectedColorObj?.sizeQtys?.[sz]||0;
                          return (
                            <div key={sz} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:4 }}>
                              <div style={{ fontSize:10, color:T.muted, fontWeight:700 }}>{sz}</div>
                              <div style={{ fontSize:9, color:T.dim }}>Stock: {stockQty}</div>
                              <input style={{ ...inp(), width:60, textAlign:"center", padding:"6px 4px", fontSize:13, fontWeight:700 }}
                                type="number" min="0" value={currentLine.sizeQtys[sz]||""}
                                onChange={e=>setCurrentLine(l=>({...l,sizeQtys:{...l.sizeQtys,[sz]:Number(e.target.value)}}))}
                                placeholder="0" />
                            </div>
                          );
                        })}
                      </div>
                      {availSizes.some(sz=>Number(currentLine.sizeQtys[sz]||0)>0) && (
                        <div style={{ marginTop:10, fontSize:12, color:T.accent, fontWeight:700, fontFamily:T.mono }}>
                          Line Total: {fmtBDT(availSizes.reduce((s,sz)=>s+Number(currentLine.sizeQtys[sz]||0),0) * (currentLine.rate||0))}
                          &nbsp;({availSizes.reduce((s,sz)=>s+Number(currentLine.sizeQtys[sz]||0),0)} pcs × {fmtBDT(currentLine.rate||0)})
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Items Table */}
                {form.items.length > 0 && (
                  <div>
                    <div style={{ fontSize:12, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1, marginBottom:10 }}>Order Lines</div>
                    {(() => {
                      const groups = [];
                      form.items.forEach((item,origIdx)=>{
                        const key=`${item.name}||${item.color}`;
                        const g=groups.find(g=>g.key===key);
                        if(g){g.sizes.push({size:item.size,qty:item.qty,origIdx});g.totalQty+=item.qty;}
                        else groups.push({key,name:item.name,productId:item.productId||"",color:item.color,colorHex:item.colorHex||"#888",cost:item.cost||item.rate||0,sizes:[{size:item.size,qty:item.qty,origIdx}],totalQty:item.qty});
                      });
                      return (
                        <table style={{ width:"100%", borderCollapse:"collapse", marginBottom:10 }}>
                          <thead><tr>{["Product ID","Product","Color","Size × Qty","Total Qty","Unit Cost","Amount",""].map(h=><th key={h} style={{ padding:"7px 10px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, fontWeight:700, textTransform:"uppercase" }}>{h}</th>)}</tr></thead>
                          <tbody>
                            {groups.map((g,i)=>(
                              <tr key={g.key} style={{ borderBottom:`1px solid ${T.border}` }}>
                                <td style={{ padding:"8px 10px", fontSize:11, color:T.dim, fontFamily:T.mono }}>{g.productId||"—"}</td>
                                <td style={{ padding:"8px 10px", color:T.text, fontWeight:700 }}>{g.name}</td>
                                <td style={{ padding:"8px 10px" }}>
                                  <div style={{ display:"flex", alignItems:"center", gap:5 }}>
                                    <span style={{ width:10,height:10,borderRadius:"50%",background:g.colorHex,border:"1px solid #ffffff22" }}/>
                                    <span style={{ color:T.muted, fontSize:12 }}>{g.color}</span>
                                  </div>
                                </td>
                                <td style={{ padding:"8px 10px" }}>
                                  <div style={{ display:"flex", flexWrap:"wrap", gap:3 }}>
                                    {g.sizes.map(s=>(
                                      <span key={s.size} style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:5, padding:"2px 7px", fontSize:11, fontWeight:600 }}>
                                        <span style={{ color:T.dim }}>{s.size}: </span><span style={{ color:T.text }}>{s.qty}</span>
                                      </span>
                                    ))}
                                  </div>
                                </td>
                                <td style={{ padding:"8px 10px", fontWeight:800, color:T.text, fontFamily:T.mono }}>{g.totalQty}</td>
                                <td style={{ padding:"8px 10px", color:T.muted, fontFamily:T.mono }}>{fmtBDT(g.cost)}</td>
                                <td style={{ padding:"8px 10px", color:T.accent, fontWeight:700, fontFamily:T.mono }}>{fmtBDT(g.totalQty*g.cost)}</td>
                                <td style={{ padding:"8px 10px" }}>
                                  <button style={btn(T.danger,true,true)} onClick={()=>{
                                    const idxToRemove = g.sizes.map(s=>s.origIdx);
                                    setForm(f=>({...f, items:f.items.filter((_,i)=>!idxToRemove.includes(i))}));
                                  }}>✕</button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      );
                    })()}
                  </div>
                )}
              </div>

              {/* ③ Notes & Total */}
              <div style={{ ...glassCard(), padding:20 }}>
                <div style={{ fontSize:13, fontWeight:800, color:T.success, textTransform:"uppercase", letterSpacing:1.5, marginBottom:14 }}>③ Summary & Notes</div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
                  <div>
                    <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Notes / Instructions</label>
                    <textarea style={{ ...txta(), minHeight:70 }} placeholder="Delivery instructions, terms, etc." value={form.notes} onChange={e=>setForm(f=>({...f,notes:e.target.value}))} />
                  </div>
                  <div style={{ background:T.surface, borderRadius:10, padding:16 }}>
                    <div style={{ fontSize:11, color:T.dim, fontWeight:700, marginBottom:8, textTransform:"uppercase" }}>Order Summary</div>
                    <div style={{ display:"flex", justifyContent:"space-between", fontSize:13, color:T.muted, marginBottom:6 }}>
                      <span>Total Lines</span><span style={{ fontWeight:700, color:T.text }}>{form.items.length}</span>
                    </div>
                    <div style={{ display:"flex", justifyContent:"space-between", fontSize:13, color:T.muted, marginBottom:6 }}>
                      <span>Total Qty</span><span style={{ fontWeight:700, color:T.text }}>{form.items.reduce((s,i)=>s+i.qty,0)} pcs</span>
                    </div>
                    <div style={{ display:"flex", justifyContent:"space-between", fontSize:16, fontWeight:900, color:T.accent, borderTop:`1px solid ${T.border}`, paddingTop:10, fontFamily:T.mono }}>
                      <span>Grand Total</span><span>{fmtBDT(formTotal)}</span>
                    </div>
                    <div style={{ fontSize:11, color:T.dim, marginTop:6 }}>{numberToWords(formTotal)}</div>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ padding:"16px 24px", borderTop:`1px solid ${T.border}`, background:T.surface, display:"flex", gap:10, justifyContent:"flex-end", flexShrink:0 }}>
              <button style={btn(T.dim,true)} onClick={()=>setShow(false)}>Cancel</button>
              <button style={btn(T.accent)} onClick={save} disabled={!form.supplier||form.items.length===0}>
                ✓ Create Purchase Order
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ACCOUNTS PAYABLE
// ═══════════════════════════════════════════════════════════════════════════════

function AccountsPayable({ data, setData }) {
  const [search, setSearch] = useState("");
  const [filterBalance, setFilterBalance] = useState("");
  const [apSortField, setApSortField] = useState("name");
  const [apSortDir, setApSortDir] = useState("asc");
  const [selected, setSelected] = useState(null);
  const [payment, setPayment] = useState("");
  const [payMethod, setPayMethod] = useState("Bank Transfer");
  const [ledgerSupplier, setLedgerSupplier] = useState(null);
  const [editSupplier, setEditSupplier] = useState(null);

  const totalOutstanding = data.suppliers.reduce((s,sp)=>s+sp.balance,0);
  const totalSuppliers = data.suppliers.length;
  const withBalance = data.suppliers.filter(s=>s.balance>0).length;
  const cleared = data.suppliers.filter(s=>s.balance<=0).length;

  const toggleApSort = field => {
    if (apSortField===field) setApSortDir(d=>d==="asc"?"desc":"asc");
    else { setApSortField(field); setApSortDir("asc"); }
  };

  const filtered = data.suppliers.filter(s=>{
    const q = search.toLowerCase();
    const matchSearch = !q || (s.name||"").toLowerCase().includes(q) || (s.email||"").toLowerCase().includes(q) || (s.phone||"").includes(q) || (s.terms||"").toLowerCase().includes(q) || String(s.id).includes(q);
    const matchBalance = !filterBalance || (filterBalance==="due"&&s.balance>0) || (filterBalance==="clear"&&s.balance<=0);
    return matchSearch && matchBalance;
  }).sort((a,b)=>{
    let av, bv;
    if (apSortField==="id") { av=a.id; bv=b.id; }
    else if (apSortField==="name") { av=(a.name||""); bv=(b.name||""); }
    else if (apSortField==="email") { av=(a.email||""); bv=(b.email||""); }
    else if (apSortField==="phone") { av=(a.phone||""); bv=(b.phone||""); }
    else if (apSortField==="terms") { av=(a.terms||""); bv=(b.terms||""); }
    else if (apSortField==="balance") { av=a.balance||0; bv=b.balance||0; }
    else { av=a[apSortField]||""; bv=b[apSortField]||""; }
    if (typeof av==="string") return apSortDir==="asc"?av.localeCompare(bv):bv.localeCompare(av);
    return apSortDir==="asc"?av-bv:bv-av;
  });

  const pay = supplierId => {
    const amt = Number(payment); if (!amt) return;
    const payId = uid("PM");
    const supplier = data.suppliers.find(s=>s.id===supplierId);
    const newBalance = Math.max(0, supplier.balance - amt);
    const newEntry = { date:today, desc:"Payment", ref:payId, debit:amt, credit:0 };
    const updatedSupplier = { ...supplier, balance:newBalance, lastPaymentDate:today, ledger:[...(supplier.ledger||[]), newEntry] };
    const suppliers = data.suppliers.map(s=>s.id===supplierId?updatedSupplier:s);
    const cf = { id:Date.now(), refId:payId, date:today, type:"Outflow", category:"Supplier Payment", description:`Payment to ${supplier.name}`, amount:amt };
    setData(d=>({...d, suppliers, cashflows:[...d.cashflows, cf]}));
    setSelected(null); setPayment("");
  };

  const handleEditSave = updated => {
    setData(d=>({...d, suppliers:d.suppliers.map(s=>s.id===updated.id?updated:s)}));
    setEditSupplier(null);
  };

  const deleteSupplier = id => {
    const s = data.suppliers.find(x=>x.id===id);
    if (s && s.balance > 0) {
      if (!window.confirm(`This supplier has ৳${s.balance} outstanding balance. Delete anyway?`)) return;
    } else if (!window.confirm("Delete this supplier?")) return;
    setData(d=>({...d, suppliers: d.suppliers.filter(x=>x.id!==id)}));
  };

  const thStyle = { padding:"10px 12px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface, whiteSpace:"nowrap" };
  const tdStyle = { padding:"10px 12px", fontSize:12, verticalAlign:"middle" };

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:16 }}>
        <div>
          <div style={{ fontSize:22, fontWeight:900, color:T.text }}>📤 Accounts Payable</div>
          <div style={{ fontSize:13, color:T.muted, marginTop:2 }}>Supplier balance management & payment tracking</div>
        </div>
      </div>

      {/* KPI */}
      <div className="stat-grid-4" style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12, marginBottom:16 }}>
        <StatCard label="Total Outstanding" value={fmtBDT(totalOutstanding)} color={totalOutstanding>0?T.accent:T.success} glow={T.accentGlow} icon="⏳" />
        <StatCard label="Total Suppliers" value={totalSuppliers} color={T.primary} glow={T.primaryGlow} icon="🏭" />
        <StatCard label="With Balance Due" value={withBalance} color={T.danger} glow={T.dangerGlow} icon="🔴" />
        <StatCard label="Cleared" value={cleared} color={T.success} glow={T.successGlow} icon="✅" />
      </div>

      {/* Filter Bar */}
      <div style={{ ...glassCard(), padding:"12px 16px", marginBottom:16, display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
        <input style={{ ...inp(), width:260 }} placeholder="🔍 Search supplier, email, phone, terms..." value={search} onChange={e=>setSearch(e.target.value)} />
        <select style={{ ...sel(), width:160 }} value={filterBalance} onChange={e=>setFilterBalance(e.target.value)}>
          <option value="">All Balances</option>
          <option value="due">Has Balance Due</option>
          <option value="clear">Cleared</option>
        </select>
        {(search||filterBalance) && <button style={btn(T.danger,true,true)} onClick={()=>{setSearch("");setFilterBalance("");}}>✕ Clear</button>}
        <span style={{ fontSize:12, color:T.dim, marginLeft:"auto" }}>{filtered.length} of {data.suppliers.length} supplier{data.suppliers.length!==1?"s":""}</span>
      </div>

      {/* Table */}
      <div style={glassCard()}>
        <div className="table-wrap" style={{ overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse", minWidth:900 }}>
            <thead>
              <tr>
                {[
                  {field:"id",label:"Supplier ID"},
                  {field:"name",label:"Supplier Name"},
                  {field:"email",label:"Email"},
                  {field:"phone",label:"Phone"},
                  {field:"terms",label:"Terms"},
                  {field:"balance",label:"Balance Due"},
                  {field:null,label:"Actions"},
                ].map(({field,label})=>(
                  <th key={label} onClick={field?()=>toggleApSort(field):undefined} style={{ ...thStyle, cursor:field?"pointer":"default", color:field&&apSortField===field?T.primary:T.muted, userSelect:"none" }}>
                    <span style={{ display:"inline-flex", alignItems:"center", gap:4 }}>{label}{field&&<SortIcon dir={apSortField===field?apSortDir:null}/>}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length===0 && <tr><td colSpan={7} style={{ padding:24, textAlign:"center", color:T.dim }}>No suppliers found</td></tr>}
              {filtered.map(s=>(
                <tr key={s.id} style={{ borderBottom:`1px solid ${T.border}` }}
                  onMouseEnter={e=>e.currentTarget.style.background=T.cardHover}
                  onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                  <td style={tdStyle}><span style={{ fontFamily:T.mono, fontSize:11, color:T.dim }}>#{s.id}</span></td>
                  <td style={tdStyle}><div style={{ fontWeight:700, color:T.text }}>{s.name}</div></td>
                  <td style={tdStyle}><span style={{ color:T.dim, fontSize:11 }}>{s.email||"—"}</span></td>
                  <td style={tdStyle}><span style={{ color:T.muted }}>{s.phone||"—"}</span></td>
                  <td style={tdStyle}><Badge color={T.purple}>{s.terms||"—"}</Badge></td>
                  <td style={tdStyle}>
                    <div style={{ fontFamily:T.mono, fontWeight:800, color:s.balance>0?T.accent:T.success, fontSize:13 }}>
                      {fmtBDT(s.balance)}
                    </div>
                    {s.balance<=0 && <div style={{ fontSize:10, color:T.success }}>Cleared ✓</div>}
                  </td>
                  <td style={tdStyle}>
                    <div style={{ display:"flex", gap:5, flexWrap:"nowrap" }}>
                      {s.ledger&&s.ledger.length>0&&<button style={btn(T.primary,true,true)} onClick={()=>setLedgerSupplier(s)} title="View Ledger">📒</button>}
                      <button style={btn(T.dim,true,true)} onClick={()=>setEditSupplier(s)} title="Edit">✏</button>
                      {s.balance>0&&<button style={btn(T.accent,true,true)} onClick={()=>{setSelected(s);setPayment("");}}>💳 Pay</button>}
                      <button style={btn(T.danger,true,true)} onClick={()=>deleteSupplier(s.id)} title="Delete">🗑</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ padding:"10px 16px", fontSize:12, color:T.dim, borderTop:`1px solid ${T.border}` }}>
          {filtered.length} supplier{filtered.length!==1?"s":""}{filtered.length!==data.suppliers.length&&` (filtered from ${data.suppliers.length})`}
        </div>
      </div>

      {/* Pay Modal */}
      {selected && (
        <div style={{ position:"fixed", inset:0, background:"#000000cc", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1050, padding:16 }} onClick={e=>e.target===e.currentTarget&&setSelected(null)}>
          <div style={{ ...glassCard(), padding:28, width:"min(440px,96vw)" }}>
            <div style={{ fontSize:17, fontWeight:800, color:T.text, marginBottom:4 }}>💳 Pay Supplier</div>
            <div style={{ fontSize:13, color:T.muted, marginBottom:18 }}>{selected.name}</div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:18 }}>
              {[
                {label:"Balance Due",val:fmtBDT(selected.balance),color:selected.balance>0?T.accent:T.success},
                {label:"Terms",val:selected.terms||"—",color:T.purple},
              ].map(k=>(
                <div key={k.label} style={{ background:T.surface, borderRadius:8, padding:"10px 12px" }}>
                  <div style={{ fontSize:10, color:T.dim, fontWeight:700, textTransform:"uppercase", letterSpacing:1 }}>{k.label}</div>
                  <div style={{ fontSize:15, fontWeight:800, color:k.color, fontFamily:T.mono, marginTop:3 }}>{k.val}</div>
                </div>
              ))}
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
              <Field label="Amount *">
                <div style={{ position:"relative" }}>
                  <span style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:T.accent, fontWeight:700 }}>৳</span>
                  <input style={{ ...inp(), paddingLeft:22 }} type="number" min="0" placeholder="0.00" value={payment} onChange={e=>setPayment(e.target.value)} />
                </div>
              </Field>
              <Field label="Payment Method">
                <select style={sel()} value={payMethod} onChange={e=>setPayMethod(e.target.value)}>
                  {["Bank Transfer","Cash","bKash","Nagad","Cheque","Card"].map(m=><option key={m}>{m}</option>)}
                </select>
              </Field>
            </div>
            <div style={{ display:"flex", gap:10, justifyContent:"flex-end", marginTop:20 }}>
              <button style={btn(T.dim,true)} onClick={()=>setSelected(null)}>Cancel</button>
              <button style={btn(T.accent)} onClick={()=>pay(selected.id)} disabled={!payment||Number(payment)<=0}>
                ✓ Record Payment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ledger Modal (full — includes purchase history) */}
      {ledgerSupplier && (() => {
        const sumAmt = arr => arr.reduce((s,i)=>s+Number(i.grandTotal||i.total||0),0);
        const sInvoices = (data.purchaseInvoices||[]).filter(p=>p.supplier===ledgerSupplier.name);
        const sPOs = (data.purchaseOrders||[]).filter(p=>p.supplier===ledgerSupplier.name);
        const totalPurchased = sumAmt([...sInvoices,...sPOs]);
        const totalPaid = totalPurchased - (ledgerSupplier.balance||0);
        let running = 0;
        const entries = ledgerSupplier.ledger||[];
        return (
        <div style={{ position:"fixed", inset:0, background:"#000000cc", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1060, padding:16 }} onClick={e=>e.target===e.currentTarget&&setLedgerSupplier(null)}>
          <div style={{ ...glassCard(), padding:28, width:"min(720px,96vw)", maxHeight:"82vh", overflowY:"auto" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
              <div>
                <div style={{ fontSize:17, fontWeight:800, color:T.text }}>📒 Supplier Ledger — {ledgerSupplier.name}</div>
                <div style={{ fontSize:12, color:T.dim, marginTop:2 }}>{ledgerSupplier.email||""} · {ledgerSupplier.phone||""}</div>
              </div>
              <button style={btn(T.dim,true,true)} onClick={()=>setLedgerSupplier(null)}>✕</button>
            </div>

            {/* Balance summary */}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10, marginBottom:18 }}>
              {[
                { label:"Total Purchased", val:fmtBDT(totalPurchased), color:T.primary },
                { label:"Total Paid", val:fmtBDT(totalPaid), color:T.success },
                { label:"Balance Due", val:fmtBDT(ledgerSupplier.balance||0), color:ledgerSupplier.balance>0?T.accent:T.success },
              ].map(k=>(
                <div key={k.label} style={{ background:T.surface, borderRadius:10, padding:"12px 16px" }}>
                  <div style={{ fontSize:10, color:T.dim, fontWeight:700, textTransform:"uppercase", letterSpacing:1 }}>{k.label}</div>
                  <div style={{ fontSize:16, fontWeight:800, color:k.color, fontFamily:T.mono, marginTop:4 }}>{k.val}</div>
                </div>
              ))}
            </div>

            {/* Ledger Entries */}
            <table style={{ width:"100%", borderCollapse:"collapse" }}>
              <thead>
                <tr>
                  {["Date","Description","Reference","Purchase (৳)","Payment (৳)","Balance (৳)"].map(h=>(
                    <th key={h} style={{ padding:"8px 10px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, fontWeight:700, textTransform:"uppercase" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {entries.length===0
                  ? <tr><td colSpan={6} style={{ padding:20, textAlign:"center", color:T.dim }}>No ledger entries yet</td></tr>
                  : entries.map((e,i)=>{
                      running += (e.credit||0) - (e.debit||0);
                      return (
                        <tr key={i} style={{ borderBottom:`1px solid ${T.border}` }}>
                          <td style={{ padding:"9px 10px", color:T.muted, fontSize:12 }}>{e.date}</td>
                          <td style={{ padding:"9px 10px", color:T.text, fontSize:12 }}>{e.desc}</td>
                          <td style={{ padding:"9px 10px", fontFamily:T.mono, fontSize:11, color:T.dim }}>{e.ref}</td>
                          <td style={{ padding:"9px 10px", fontFamily:T.mono, color:e.credit>0?T.accent:T.dim, fontWeight:e.credit>0?700:400 }}>{e.credit>0?fmtBDT(e.credit):"—"}</td>
                          <td style={{ padding:"9px 10px", fontFamily:T.mono, color:e.debit>0?T.success:T.dim, fontWeight:e.debit>0?700:400 }}>{e.debit>0?fmtBDT(e.debit):"—"}</td>
                          <td style={{ padding:"9px 10px", fontFamily:T.mono, fontWeight:700, color:running>0?T.accent:T.success }}>{fmtBDT(Math.abs(running))}{running>0?" Dr":" Cr"}</td>
                        </tr>
                      );
                    })}
              </tbody>
            </table>

            {/* Purchase history */}
            {(sPOs.length>0||sInvoices.length>0) && (
              <div style={{ marginTop:20 }}>
                <div style={{ fontSize:13, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1, marginBottom:10 }}>Purchase History</div>
                {[...sInvoices.map(p=>({...p,type:"Invoice"})),...sPOs.map(p=>({...p,type:"PO"}))].sort((a,b)=>a.date>b.date?-1:1).map((p,i)=>(
                  <div key={i} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"8px 12px", borderRadius:8, background:T.surface, border:`1px solid ${T.border}`, marginBottom:6 }}>
                    <div>
                      <span style={{ color:T.dim, fontSize:10, fontFamily:T.mono }}>{p.type} · </span>
                      <span style={{ color:T.text, fontWeight:700, fontFamily:T.mono }}>{p.id}</span>
                      <span style={{ color:T.dim, fontSize:12 }}> · {p.date}</span>
                    </div>
                    <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                      <StatusBadge status={p.status} />
                      <span style={{ fontFamily:T.mono, fontWeight:700, color:T.accent }}>{fmtBDT(p.grandTotal||p.total)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        );
      })()}

      {/* Edit Supplier Modal */}
      {editSupplier && (
        <div style={{ position:"fixed", inset:0, background:"#000000cc", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1060, padding:16 }} onClick={e=>e.target===e.currentTarget&&setEditSupplier(null)}>
          <div style={{ ...glassCard(), padding:28, width:"min(440px,96vw)" }}>
            <div style={{ fontSize:17, fontWeight:800, color:T.text, marginBottom:18 }}>✏ Edit Supplier</div>
            <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
              {[
                {label:"Name",key:"name",placeholder:"Supplier name"},
                {label:"Email",key:"email",placeholder:"Email"},
                {label:"Phone",key:"phone",placeholder:"Phone"},
                {label:"Terms",key:"terms",placeholder:"e.g. Net 30"},
                {label:"Address",key:"address",placeholder:"Address"},
              ].map(f=>(
                <Field key={f.key} label={f.label}>
                  <input style={inp()} placeholder={f.placeholder} value={editSupplier[f.key]||""} onChange={e=>setEditSupplier(s=>({...s,[f.key]:e.target.value}))} />
                </Field>
              ))}
              <Field label="Credit Limit ৳">
                <input style={inp()} type="number" value={editSupplier.creditLimit||0} onChange={e=>setEditSupplier(s=>({...s,creditLimit:Number(e.target.value)}))} />
              </Field>
            </div>
            <div style={{ display:"flex", gap:10, justifyContent:"flex-end", marginTop:20 }}>
              <button style={btn(T.dim,true)} onClick={()=>setEditSupplier(null)}>Cancel</button>
              <button style={btn(T.success)} onClick={()=>handleEditSave(editSupplier)}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// INVENTORY — FULL PRODUCT CATALOGUE (from Inventory_POS)
// ═══════════════════════════════════════════════════════════════════════════════

function ThumbnailUpload({ value, onChange }) {
  const ref = useRef();
  const handle = file => { if(!file||!file.type.startsWith("image/")) return; const r=new FileReader(); r.onload=e=>onChange(e.target.result); r.readAsDataURL(file); };
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
      <div onClick={()=>ref.current.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();handle(e.dataTransfer.files[0]);}}
        style={{ width:120, height:120, border:`2px dashed ${T.border}`, borderRadius:12, cursor:"pointer", background:T.surface, display:"flex", alignItems:"center", justifyContent:"center", overflow:"hidden" }}>
        {value ? <img src={value} alt="thumb" style={{ width:"100%", height:"100%", objectFit:"cover" }} />
          : <div style={{ textAlign:"center", color:T.dim }}><div style={{ fontSize:28 }}>🖼️</div><div style={{ fontSize:10, marginTop:4 }}>Upload</div></div>}
        <input ref={ref} type="file" accept="image/*" style={{ display:"none" }} onChange={e=>handle(e.target.files[0])} />
      </div>
      {value && <button style={btn(T.danger,true,true)} onClick={()=>onChange(null)}>✕ Remove</button>}
    </div>
  );
}

function ColorPickerModal({ onAdd, onClose, existingColors }) {
  const [tab, setTab] = useState("preset");
  const [custom, setCustom] = useState({ name:"", hex:"#3b82f6" });
  const addPreset = c => { if(!existingColors.find(e=>e.hex===c.hex)) onAdd(c); onClose(); };
  const addCustom = () => { if(!custom.name.trim()) return; onAdd({ name:custom.name.trim(), hex:custom.hex }); onClose(); };
  return (
    <div style={{ position:"fixed", inset:0, background:"#00000099", display:"flex", alignItems:"center", justifyContent:"center", zIndex:300 }} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{ ...glassCard(), padding:28, width:"min(480px,95vw)", maxHeight:"85vh", overflowY:"auto" }}>
        <div style={{ fontSize:16, fontWeight:800, color:T.text, marginBottom:18 }}>Add Color Variation</div>
        <div style={{ display:"flex", gap:8, marginBottom:20 }}>
          {["preset","custom"].map(t=><button key={t} style={pill(tab===t)} onClick={()=>setTab(t)}>{t==="preset"?"Preset Colors":"Custom Color"}</button>)}
        </div>
        {tab==="preset" ? (
          <div className="stat-grid-4" style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10 }}>
            {PRESET_COLORS.map(c=>{ const exists=existingColors.find(e=>e.hex===c.hex); return (
              <div key={c.hex} onClick={()=>!exists&&addPreset(c)} style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:10, padding:"10px 8px", textAlign:"center", cursor:exists?"not-allowed":"pointer", opacity:exists?0.4:1 }}>
                <div style={{ width:30, height:30, borderRadius:"50%", background:c.hex, margin:"0 auto 6px", border:"2px solid #ffffff22" }} />
                <div style={{ fontSize:11, color:T.muted, fontWeight:600 }}>{c.name}</div>
                {exists && <div style={{ fontSize:10, color:T.dim }}>Added</div>}
              </div>
            );})}
          </div>
        ) : (
          <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
            <Field label="Color Name"><input style={inp()} placeholder="e.g. Ocean Breeze" value={custom.name} onChange={e=>setCustom(c=>({...c,name:e.target.value}))} /></Field>
            <div style={{ display:"flex", gap:10, alignItems:"center" }}>
              <div style={{ width:44, height:44, borderRadius:8, background:custom.hex, border:`2px solid ${T.border}`, flexShrink:0 }} />
              <input type="color" value={custom.hex} onChange={e=>setCustom(c=>({...c,hex:e.target.value}))} style={{ width:60, height:44, border:"none", background:"none", cursor:"pointer" }} />
              <input style={inp()} value={custom.hex} onChange={e=>setCustom(c=>({...c,hex:e.target.value}))} placeholder="#3b82f6" />
            </div>
            <button style={btn()} onClick={addCustom}>Add Color</button>
          </div>
        )}
        <div style={{ textAlign:"right", marginTop:16 }}><button style={btn(T.dim,true)} onClick={onClose}>Close</button></div>
      </div>
    </div>
  );
}

function ImageUploadZone({ images, onChange, colorHex }) {
  const inputRef = useRef();
  const [dragging, setDragging] = useState(false);
  const processFiles = files => { Array.from(files).filter(f=>f.type.startsWith("image/")).forEach(f=>{ const r=new FileReader(); r.onload=e=>onChange(prev=>[...prev,{url:e.target.result,name:f.name,primary:prev.length===0}]); r.readAsDataURL(f); }); };
  return (
    <div>
      <div style={{ border:`2px dashed ${dragging?colorHex:T.border}`, borderRadius:10, padding:"16px", textAlign:"center", cursor:"pointer", background:dragging?colorHex+"08":T.surface, marginBottom:10 }}
        onClick={()=>inputRef.current.click()} onDragOver={e=>{e.preventDefault();setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);processFiles(e.dataTransfer.files);}}>
        <div style={{ fontSize:22, marginBottom:4 }}>📸</div>
        <div style={{ fontSize:12, color:T.muted }}>Drop or click to upload product images</div>
        <input ref={inputRef} type="file" accept="image/*" multiple style={{ display:"none" }} onChange={e=>processFiles(e.target.files)} />
      </div>
      {images.length>0 && (
        <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
          {images.map((img,i)=>(
            <div key={i} style={{ position:"relative", width:72, height:72 }} onMouseEnter={e=>e.currentTarget.querySelector(".ov").style.opacity="1"} onMouseLeave={e=>e.currentTarget.querySelector(".ov").style.opacity="0"}>
              <img src={img.url} alt="" style={{ width:72, height:72, objectFit:"cover", borderRadius:8, border:img.primary?`2px solid ${colorHex}`:`1px solid ${T.border}` }} />
              {img.primary && <div style={{ position:"absolute", top:2, right:2, background:colorHex, borderRadius:3, fontSize:8, padding:"1px 4px", color:"#fff", fontWeight:700 }}>★</div>}
              <div className="ov" style={{ position:"absolute", inset:0, background:"#000000cc", borderRadius:8, opacity:0, transition:"opacity 0.15s", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:3 }}>
                {!img.primary && <button style={{ fontSize:9, background:colorHex, border:"none", borderRadius:4, padding:"3px 6px", color:"#fff", cursor:"pointer" }} onClick={()=>onChange(imgs=>imgs.map((im,j)=>({...im,primary:j===i})))}>Main</button>}
                <button style={{ fontSize:9, background:T.danger, border:"none", borderRadius:4, padding:"3px 6px", color:"#fff", cursor:"pointer" }} onClick={()=>onChange(imgs=>imgs.filter((_,j)=>j!==i))}>Del</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SizeQtyTable({ selectedSizes, sizeQtys, onChange, qtyUnit }) {
  if(!selectedSizes.length) return <div style={{ color:T.dim, fontSize:13, fontStyle:"italic" }}>Select sizes first</div>;
  return (
    <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
      {selectedSizes.map(size=>(
        <div key={size} style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:10, padding:"10px 12px", textAlign:"center", minWidth:75 }}>
          <div style={{ fontSize:11, fontWeight:800, color:T.primary, marginBottom:4 }}>{size}</div>
          <input type="number" min="0" value={sizeQtys[size]||0} onChange={e=>onChange(prev=>({...prev,[size]:Number(e.target.value)}))}
            style={{ ...inp(), textAlign:"center", padding:"5px 6px", fontSize:14, fontWeight:700, width:65 }} />
          <div style={{ fontSize:9, color:T.dim, marginTop:3, fontWeight:700 }}>{qtyUnit||"PCS"}</div>
        </div>
      ))}
      <div style={{ background:T.primary+"12", border:`1px solid ${T.primary}30`, borderRadius:10, padding:"10px 12px", textAlign:"center", minWidth:75, display:"flex", flexDirection:"column", justifyContent:"center" }}>
        <div style={{ fontSize:10, fontWeight:700, color:T.primary }}>TOTAL</div>
        <div style={{ fontSize:20, fontWeight:900, color:T.text }}>{selectedSizes.reduce((s,sz)=>s+(Number(sizeQtys[sz])||0),0)}</div>
        <div style={{ fontSize:9, color:T.primary, fontWeight:700 }}>{qtyUnit||"PCS"}</div>
      </div>
    </div>
  );
}

function ColorVariationCard({ variation, index, selectedSizes, onUpdate, onRemove, totalColors, qtyUnit }) {
  const [open, setOpen] = useState(true);
  return (
    <div style={{ background:T.surface, border:`1px solid ${variation.hex}33`, borderRadius:12, overflow:"hidden", marginBottom:10 }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"12px 18px", borderBottom:open?`1px solid ${T.border}`:"none", background:variation.hex+"0a", cursor:"pointer" }} onClick={()=>setOpen(o=>!o)}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:28, height:28, borderRadius:"50%", background:variation.hex, border:"2px solid #ffffff22" }} />
          <div>
            <div style={{ fontSize:13, fontWeight:700, color:T.text }}>{variation.name}</div>
            <div style={{ fontSize:11, color:T.dim }}>{variation.hex} · {variation.images.length} images · {selectedSizes.reduce((s,sz)=>s+(Number(variation.sizeQtys[sz])||0),0)} {qtyUnit||"PCS"}</div>
          </div>
        </div>
        <div style={{ display:"flex", gap:6 }}>
          {totalColors>1 && <button style={btn(T.danger,true,true)} onClick={e=>{e.stopPropagation();onRemove();}}>Remove</button>}
          <span style={{ color:T.muted, fontSize:16 }}>{open?"^":"v"}</span>
        </div>
      </div>
      {open && (
        <div style={{ padding:"18px" }}>
          <div style={{ marginBottom:16 }}>
            <div style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1, marginBottom:8 }}>Product Images — {variation.name}</div>
            <ImageUploadZone images={variation.images} colorHex={variation.hex} onChange={updater=>onUpdate({ images:typeof updater==="function"?updater(variation.images):updater })} />
          </div>
          <div>
            <div style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1, marginBottom:10 }}>Stock Per Size</div>
            <SizeQtyTable selectedSizes={selectedSizes} sizeQtys={variation.sizeQtys} qtyUnit={qtyUnit}
              onChange={updater=>onUpdate({ sizeQtys:typeof updater==="function"?updater(variation.sizeQtys):updater })} />
          </div>
        </div>
      )}
    </div>
  );
}

function ProductFormModal({ product, onSave, onClose }) {
  const freshForm = () => ({ title:"", brandName:"", styleCode:"", category:"", subcategory:"", department:"Unisex", supplier:"", skuId:"", purchaseValue:"", dealerPrice:"", mrp:"", packagingCost:"", mainMaterial:"", otherMaterial:"", description:"", additionalNotes:"", selectedSizes:["M","L","XL"], colors:[], qtyUnit:"PCS", minimumStock:0, thumbnail:null });
  const [form, setForm] = useState(product?{...freshForm(),...product}:freshForm());
  const [tab, setTab] = useState("info");
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [customUnit, setCustomUnit] = useState("");
  const set = (k,v) => setForm(f=>({...f,[k]:v}));
  const subcats = CATEGORIES[form.category]||[];
  const allUnits = [...QTY_UNITS,...(customUnit&&!QTY_UNITS.includes(customUnit)?[customUnit]:[])];
  const genSKU = () => { const p=(form.brandName.slice(0,3)||"PRD").toUpperCase(); const m=(form.category.slice(0,2)||"XX").toUpperCase(); set("skuId",`${p}-${m}-${Math.floor(Math.random()*9000+1000)}`); };
  const handleSubmit = () => { if(!form.title||!form.category||form.colors.length===0){ alert("Fill in Title, Category & at least one Color."); return; } onSave({...form,id:product?.id||Date.now()}); };
  const tabs = [{ id:"info", label:"① Info" },{ id:"variations", label:"② Variations" },{ id:"pricing", label:"③ Pricing" },{ id:"description", label:"④ Details" }];

  return (
    <div style={{ position:"fixed", inset:0, background:"#00000099", display:"flex", alignItems:"flex-start", justifyContent:"center", zIndex:200, overflowY:"auto", padding:"20px 16px" }} onClick={e=>e.target===e.currentTarget&&onClose()}>
      {showColorPicker && <ColorPickerModal existingColors={form.colors} onAdd={c=>set("colors",[...form.colors,{...c,images:[],sizeQtys:{}}])} onClose={()=>setShowColorPicker(false)} />}
      <div style={{ ...glassCard(), width:"min(920px,100%)", overflow:"hidden" }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"20px 28px", borderBottom:`1px solid ${T.border}`, background:"linear-gradient(135deg,#101520,#141b2a)" }}>
          <div>
            <div style={{ fontSize:17, fontWeight:900, color:T.text }}>{product?"Edit Product":"Add New Product"}</div>
            <div style={{ fontSize:12, color:T.dim, marginTop:2 }}>Complete all tabs before saving</div>
          </div>
          <button style={btn(T.dim,true)} onClick={onClose}>Close</button>
        </div>
        <div style={{ display:"flex", gap:6, padding:"14px 28px", borderBottom:`1px solid ${T.border}`, flexWrap:"wrap" }}>
          {tabs.map(t=><button key={t.id} style={pill(tab===t.id)} onClick={()=>setTab(t.id)}>{t.label}</button>)}
        </div>
        <div style={{ padding:"24px 28px", maxHeight:"70vh", overflowY:"auto" }}>
          {tab==="info" && (
            <div style={{ display:"flex", flexDirection:"column", gap:20 }}>
              <div style={{ display:"flex", gap:20, alignItems:"flex-start" }}>
                <div><div style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1, marginBottom:8 }}>Thumbnail</div><ThumbnailUpload value={form.thumbnail} onChange={v=>set("thumbnail",v)} /></div>
                <div style={{ flex:1, display:"flex", flexDirection:"column", gap:14 }}>
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
                    <Field label="Product Title" required><input style={inp()} placeholder="e.g. Premium Cotton Polo" value={form.title} onChange={e=>set("title",e.target.value)} /></Field>
                    <Field label="Brand Name" required><input style={inp()} placeholder="e.g. Ralph & Co." value={form.brandName} onChange={e=>set("brandName",e.target.value)} /></Field>
                  </div>
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr 1fr", gap:14 }}>
                    <Field label="Category" required><select style={sel()} value={form.category} onChange={e=>{set("category",e.target.value);set("subcategory","");}}><option value="">Select...</option>{Object.keys(CATEGORIES).map(c=><option key={c}>{c}</option>)}</select></Field>
                    <Field label="Subcategory"><select style={sel()} value={form.subcategory} onChange={e=>set("subcategory",e.target.value)} disabled={!form.category}><option value="">Select...</option>{subcats.map(s=><option key={s}>{s}</option>)}</select></Field>
                    <Field label="Department"><select style={sel()} value={form.department} onChange={e=>set("department",e.target.value)}>{DEPARTMENTS.map(d=><option key={d}>{d}</option>)}</select></Field>
                    <Field label="Supplier"><select style={sel()} value={form.supplier} onChange={e=>set("supplier",e.target.value)}><option value="">Select...</option>{SUPPLIERS_LIST.map(s=><option key={s}>{s}</option>)}</select></Field>
                  </div>
                </div>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:14 }}>
                <Field label="SKU ID" required><div style={{ display:"flex", gap:6 }}><input style={{ ...inp(), flex:1 }} placeholder="AUTO-GEN" value={form.skuId} onChange={e=>set("skuId",e.target.value)} /><button style={btn(T.accent,true,true)} onClick={genSKU}>Gen</button></div></Field>
                <Field label="Style Code"><input style={inp()} placeholder="e.g. RC-POLO-001" value={form.styleCode} onChange={e=>set("styleCode",e.target.value)} /></Field>
                <Field label="Quantity Unit">
                  <div style={{ display:"flex", gap:6 }}>
                    <select style={{ ...sel(), flex:1 }} value={form.qtyUnit} onChange={e=>set("qtyUnit",e.target.value)}>{allUnits.map(u=><option key={u}>{u}</option>)}</select>
                    <input style={{ ...inp(), width:110 }} placeholder="New unit..." value={customUnit} onChange={e=>setCustomUnit(e.target.value.toUpperCase())} onKeyDown={e=>{if(e.key==="Enter"&&customUnit.trim())set("qtyUnit",customUnit.trim());}} />
                  </div>
                </Field>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
                <Field label="Main Material"><select style={sel()} value={form.mainMaterial} onChange={e=>set("mainMaterial",e.target.value)}><option value="">Select...</option>{MAIN_MATERIALS.map(m=><option key={m}>{m}</option>)}</select></Field>
                <Field label="Other Material"><input style={inp()} placeholder="e.g. Metal Zips, Rubber Sole..." value={form.otherMaterial} onChange={e=>set("otherMaterial",e.target.value)} /></Field>
              </div>
              <div style={{ background:T.warning+"10", border:`1px solid ${T.warning}30`, borderRadius:12, padding:"16px 18px", display:"flex", gap:16, alignItems:"center" }}>
                <div style={{ fontSize:24 }}>🔒</div>
                <div style={{ flex:1 }}><div style={{ fontSize:12, fontWeight:800, color:T.warning, marginBottom:4 }}>STOCK SECURITY — Minimum Stock Level</div><div style={{ fontSize:11, color:T.dim }}>Flags product as "Below Min" when stock drops to this level</div></div>
                <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                  <input type="number" min="0" style={{ ...inp(), width:90, textAlign:"center", fontWeight:700, fontSize:16, borderColor:T.warning+"60" }} value={form.minimumStock} onChange={e=>set("minimumStock",Number(e.target.value))} />
                  <span style={{ fontSize:12, color:T.muted }}>{form.qtyUnit||"PCS"}</span>
                </div>
              </div>
              <div style={{ display:"flex", justifyContent:"flex-end" }}><button style={btn()} onClick={()=>setTab("variations")}>Next: Variations →</button></div>
            </div>
          )}
          {tab==="variations" && (
            <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
              <div>
                <div style={{ fontSize:12, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1.5, marginBottom:10 }}>Select Sizes</div>
                <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                  {SIZES.map(sz=>{ const active=form.selectedSizes.includes(sz); return <button key={sz} style={{ ...pill(active,T.primary), padding:"6px 14px" }} onClick={()=>set("selectedSizes",active?form.selectedSizes.filter(s=>s!==sz):[...form.selectedSizes,sz])}>{sz}</button>; })}
                </div>
              </div>
              <div>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
                  <div style={{ fontSize:12, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1.5 }}>Color Variations ({form.colors.length})</div>
                  <button style={btn(T.primary,true,true)} onClick={()=>setShowColorPicker(true)}>+ Add Color</button>
                </div>
                {form.colors.length===0 ? <div style={{ textAlign:"center", padding:"30px", color:T.dim, border:`2px dashed ${T.border}`, borderRadius:12 }}>No colors yet — add at least one</div>
                  : form.colors.map((v,i)=><ColorVariationCard key={i} variation={v} index={i} selectedSizes={form.selectedSizes} qtyUnit={form.qtyUnit} onUpdate={patch=>set("colors",form.colors.map((c,j)=>j===i?{...c,...patch}:c))} onRemove={()=>set("colors",form.colors.filter((_,j)=>j!==i))} totalColors={form.colors.length} />)}
              </div>
              <div style={{ display:"flex", justifyContent:"space-between" }}>
                <button style={btn(T.dim,true)} onClick={()=>setTab("info")}>← Back: Info</button>
                <button style={btn()} onClick={()=>setTab("pricing")}>Next: Pricing →</button>
              </div>
            </div>
          )}
          {tab==="pricing" && (
            <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:14 }}>
                <Field label="Purchase Value (PV)" required><div style={{ position:"relative" }}><span style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:T.danger, fontWeight:700 }}>৳</span><input style={{ ...inp(), paddingLeft:22 }} type="number" step="0.01" min="0" placeholder="0.00" value={form.purchaseValue} onChange={e=>set("purchaseValue",e.target.value)} /></div></Field>
                <Field label="Dealer Price (DP)" required><div style={{ position:"relative" }}><span style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:T.accent, fontWeight:700 }}>৳</span><input style={{ ...inp(), paddingLeft:22 }} type="number" step="0.01" min="0" placeholder="0.00" value={form.dealerPrice} onChange={e=>set("dealerPrice",e.target.value)} /></div></Field>
                <Field label="MRP (Retail Price)" required><div style={{ position:"relative" }}><span style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:T.success, fontWeight:700 }}>৳</span><input style={{ ...inp(), paddingLeft:22 }} type="number" step="0.01" min="0" placeholder="0.00" value={form.mrp} onChange={e=>set("mrp",e.target.value)} /></div></Field>
              </div>
              <Field label="Packaging Cost"><div style={{ position:"relative" }}><span style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:T.muted, fontWeight:700 }}>৳</span><input style={{ ...inp(), paddingLeft:22, maxWidth:200 }} type="number" step="0.01" min="0" placeholder="0.00" value={form.packagingCost} onChange={e=>set("packagingCost",e.target.value)} /></div></Field>
              {(form.purchaseValue&&form.mrp) && (
                <div style={{ background:T.success+"10", border:`1px solid ${T.success}30`, borderRadius:10, padding:"14px 18px", display:"flex", gap:24 }}>
                  <div><div style={{ fontSize:10, color:T.dim }}>Margin (BDT)</div><div style={{ fontSize:16, fontWeight:900, color:T.success, fontFamily:T.mono }}>{fmtBDT(Number(form.mrp)-Number(form.purchaseValue))}</div></div>
                  <div><div style={{ fontSize:10, color:T.dim }}>Margin %</div><div style={{ fontSize:16, fontWeight:900, color:T.success }}>{form.purchaseValue>0?(((form.mrp-form.purchaseValue)/form.purchaseValue)*100).toFixed(1):0}%</div></div>
                </div>
              )}
              <div style={{ display:"flex", justifyContent:"space-between" }}>
                <button style={btn(T.dim,true)} onClick={()=>setTab("variations")}>← Back: Variations</button>
                <button style={btn()} onClick={()=>setTab("description")}>Next: Details →</button>
              </div>
            </div>
          )}
          {tab==="description" && (
            <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
              <Field label="Product Description"><textarea style={txta()} placeholder="Describe features, fit, style, care instructions..." value={form.description} onChange={e=>set("description",e.target.value)} /></Field>
              <Field label="Additional Notes / Care Instructions"><textarea style={{ ...txta(), minHeight:70 }} placeholder="Internal notes, care instructions..." value={form.additionalNotes} onChange={e=>set("additionalNotes",e.target.value)} /></Field>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <button style={btn(T.dim,true)} onClick={()=>setTab("pricing")}>← Back: Pricing</button>
                <div style={{ display:"flex", gap:8 }}>
                  <button style={btn(T.danger,true)} onClick={()=>{setForm(freshForm());setTab("info");}}>Reset</button>
                  <button style={{ ...btn(T.success), padding:"10px 28px" }} onClick={handleSubmit}>{product?"Save Changes":"Add Product"}</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ProductViewModal({ product, onClose }) {
  const [activeColor, setActiveColor] = useState(0);
  const [activeImg, setActiveImg] = useState(0);
  const color = product.colors[activeColor];
  const allImgs = color?.images||[];
  const mainImg = allImgs[activeImg]||allImgs.find(i=>i.primary)||allImgs[0];
  const qty = getProductQty(product);
  const stock = getStockLevel(qty, product.minimumStock);

  return (
    <div style={{ position:"fixed", inset:0, background:"#00000099", display:"flex", alignItems:"center", justifyContent:"center", zIndex:200, padding:16 }} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{ ...glassCard(), width:"min(760px,100%)", maxHeight:"92vh", overflowY:"auto" }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"18px 24px", borderBottom:`1px solid ${T.border}` }}>
          <div><div style={{ fontSize:18, fontWeight:900, color:T.text }}>{product.title}</div><div style={{ fontSize:13, color:T.muted }}>{product.brandName} · {product.category} › {product.subcategory}</div></div>
          <button style={btn(T.dim,true)} onClick={onClose}>Close</button>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"260px 1fr", minHeight:240 }}>
          <div style={{ background:T.surface, display:"flex", flexDirection:"column" }}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:220, overflow:"hidden" }}>
              {mainImg ? <img src={mainImg.url} style={{ width:"100%", height:220, objectFit:"cover" }} alt="" />
                : product.thumbnail ? <img src={product.thumbnail} style={{ width:"100%", height:220, objectFit:"cover" }} alt="" />
                : <div style={{ fontSize:60, opacity:0.3 }}>📦</div>}
            </div>
            {allImgs.length>1 && <div style={{ display:"flex", gap:4, padding:"8px", flexWrap:"wrap", background:T.card }}>{allImgs.map((img,i)=><div key={i} onClick={()=>setActiveImg(i)} style={{ width:36, height:36, borderRadius:6, overflow:"hidden", cursor:"pointer", border:`2px solid ${i===activeImg?color.hex:T.border}` }}><img src={img.url} style={{ width:"100%", height:"100%", objectFit:"cover" }} alt="" /></div>)}</div>}
          </div>
          <div style={{ padding:"20px 24px" }}>
            <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:14 }}>
              <Badge color={T.primary}>{product.department}</Badge>
              <Badge color={T.muted}>SKU: {product.skuId}</Badge>
              {product.styleCode && <Badge color={T.accent}>Style: {product.styleCode}</Badge>}
              <Badge color={stock.color}>{stock.label}</Badge>
              <Badge color={T.purple}>{product.qtyUnit||"PCS"}</Badge>
            </div>
            <div style={{ marginBottom:12 }}>
              <div style={{ fontSize:10, color:T.dim, fontWeight:700, marginBottom:6 }}>COLOR VARIATIONS</div>
              <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                {product.colors.map((c,i)=>{ const cImg=c.images.find(img=>img.primary)||c.images[0]; return (
                  <div key={i} onClick={()=>{setActiveColor(i);setActiveImg(0);}} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:3, cursor:"pointer" }}>
                    <div style={{ width:34, height:34, borderRadius:7, overflow:"hidden", border:`2px solid ${activeColor===i?T.text:"#ffffff22"}`, transition:"border 0.15s" }}>
                      {cImg ? <img src={cImg.url} style={{ width:"100%", height:"100%", objectFit:"cover" }} alt="" /> : <div style={{ width:"100%", height:"100%", background:c.hex }} />}
                    </div>
                    <span style={{ fontSize:9, color:activeColor===i?T.text:T.dim }}>{c.name}</span>
                  </div>
                );})}
              </div>
            </div>
            <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:12 }}>
              {product.selectedSizes.map(sz=>(
                <div key={sz} style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:6, padding:"3px 10px", fontSize:12 }}>
                  <span style={{ color:T.muted }}>{sz}: </span>
                  <span style={{ color:T.text, fontWeight:700 }}>{color?.sizeQtys[sz]||0}</span>
                  <span style={{ color:T.dim, fontSize:10 }}> {product.qtyUnit||"PCS"}</span>
                </div>
              ))}
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10 }}>
              {[{ label:"Purchase Value", val:fmtBDT(product.purchaseValue), color:T.danger },{ label:"Dealer Price", val:fmtBDT(product.dealerPrice), color:T.accent },{ label:"MRP", val:fmtBDT(product.mrp), color:T.success }].map(p=>(
                <div key={p.label} style={{ background:T.surface, borderRadius:8, padding:"10px 12px" }}>
                  <div style={{ fontSize:10, color:T.dim, fontWeight:700, textTransform:"uppercase" }}>{p.label}</div>
                  <div style={{ fontSize:15, fontWeight:900, color:p.color, marginTop:4, fontFamily:T.mono }}>{p.val}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        {product.description && <div style={{ padding:"18px 24px", borderTop:`1px solid ${T.border}` }}><div style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1, marginBottom:8 }}>Description</div><div style={{ fontSize:13, color:T.muted, lineHeight:1.7 }}>{product.description}</div></div>}
      </div>
    </div>
  );
}

function InlineEditCell({ value, onSave }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(value);
  if(editing) return <input autoFocus type="number" value={val} onChange={e=>setVal(e.target.value)} onBlur={()=>{onSave(val);setEditing(false);}} onKeyDown={e=>{if(e.key==="Enter"){onSave(val);setEditing(false);}if(e.key==="Escape")setEditing(false);}} style={{ ...inp(), width:70, padding:"3px 7px", fontSize:12, textAlign:"right" }} />;
  return <span onClick={()=>{setVal(value);setEditing(true);}} style={{ cursor:"pointer", borderBottom:`1px dashed ${T.dim}`, paddingBottom:1, fontSize:13 }} title="Click to edit">{value}</span>;
}

function VariationExpander({ product, onQuickEdit }) {
  return (
    <tr>
      <td colSpan={15} style={{ padding:"0 0 0 60px", background:T.bg }}>
        <div style={{ padding:"16px 20px", borderLeft:`3px solid ${T.primary}`, margin:"0 12px 0 0", background:T.surface, borderRadius:"0 0 10px 10px" }}>
          <div style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1.5, marginBottom:12 }}>
            Color × Size Stock Breakdown <span style={{ color:T.dim, fontWeight:400, textTransform:"none" }}>(click qty to quick-edit · unit: {product.qtyUnit||"PCS"})</span>
          </div>
          <div style={{ display:"flex", gap:12, marginBottom:14, flexWrap:"wrap" }}>
            {product.colors.map((color,ci)=>{ const cImg=color.images.find(i=>i.primary)||color.images[0]; return (
              <div key={ci} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:4 }}>
                <div style={{ width:56, height:56, borderRadius:8, background:T.card, border:`2px solid ${color.hex}55`, overflow:"hidden", display:"flex", alignItems:"center", justifyContent:"center" }}>
                  {cImg ? <img src={cImg.url} style={{ width:"100%", height:"100%", objectFit:"cover" }} alt="" /> : <div style={{ width:30, height:30, borderRadius:"50%", background:color.hex, border:"1px solid #ffffff22" }} />}
                </div>
                <span style={{ fontSize:10, color:T.muted, fontWeight:600 }}>{color.name}</span>
              </div>
            );})}
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {product.colors.map((color,ci)=>(
              <div key={ci} style={{ display:"flex", alignItems:"center", gap:10 }}>
                <div style={{ display:"flex", alignItems:"center", gap:8, width:130, flexShrink:0 }}>
                  <div style={{ width:20, height:20, borderRadius:"50%", background:color.hex, border:"2px solid #ffffff22", flexShrink:0 }} />
                  <span style={{ fontSize:12, fontWeight:700, color:T.text }}>{color.name}</span>
                </div>
                <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                  {product.selectedSizes.map(sz=>(
                    <div key={sz} style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:8, padding:"5px 10px", minWidth:65, textAlign:"center" }}>
                      <div style={{ fontSize:10, color:T.dim, fontWeight:700 }}>{sz}</div>
                      <InlineEditCell value={color.sizeQtys[sz]||0} onSave={newVal=>onQuickEdit(product.id,ci,sz,Number(newVal))} />
                      <div style={{ fontSize:9, color:T.dim }}>{product.qtyUnit||"PCS"}</div>
                    </div>
                  ))}
                  <div style={{ background:T.primary+"12", border:`1px solid ${T.primary}30`, borderRadius:8, padding:"5px 10px", minWidth:65, textAlign:"center" }}>
                    <div style={{ fontSize:10, color:T.primary, fontWeight:700 }}>TOTAL</div>
                    <div style={{ fontSize:13, fontWeight:900, color:T.text }}>{product.selectedSizes.reduce((s,sz)=>s+(Number(color.sizeQtys[sz])||0),0)}</div>
                    <div style={{ fontSize:9, color:T.primary }}>{product.qtyUnit||"PCS"}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </td>
    </tr>
  );
}

function ChartsSection({ products }) {
  const [calYear, setCalYear] = useState(new Date().getFullYear());
  const catData = useMemo(()=>{ const map={}; products.forEach(p=>{map[p.category]=(map[p.category]||0)+getProductQty(p);}); return Object.entries(map).map(([name,qty])=>({name,qty})).sort((a,b)=>b.qty-a.qty); },[products]);
  const titleData = useMemo(()=>products.map(p=>({name:p.title.slice(0,16),qty:getProductQty(p)})).sort((a,b)=>b.qty-a.qty).slice(0,8),[products]);
  const sizeData = useMemo(()=>{ const map={}; products.forEach(p=>p.selectedSizes.forEach(sz=>{p.colors.forEach(c=>{map[sz]=(map[sz]||0)+(Number(c.sizeQtys[sz])||0);});})); return Object.entries(map).map(([size,qty])=>({size,qty})).sort((a,b)=>b.qty-a.qty); },[products]);
  const PIE_COLORS = [T.primary,T.accent,T.success,T.danger,T.purple,"#06b6d4","#f97316","#84cc16"];
  const tooltipStyle = { contentStyle:{ background:T.card, border:`1px solid ${T.border}`, borderRadius:8, fontSize:12, fontFamily:T.font }, labelStyle:{ color:T.text, fontWeight:700 }, itemStyle:{ color:T.muted } };
  if(!products.length) return null;
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:16, marginBottom:24 }}>
      <div style={{ ...glassCard(), padding:"20px 18px" }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:14 }}>
          <div style={{ fontSize:12, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1.5 }}>Monthly Stock In / Stock Out — {calYear}</div>
          <div style={{ display:"flex", gap:6, alignItems:"center" }}>
            <button style={btn(T.dim,true,true)} onClick={()=>setCalYear(y=>y-1)}>‹ {calYear-1}</button>
            <span style={{ fontSize:13, fontWeight:700, color:T.text, padding:"0 8px" }}>{calYear}</span>
            <button style={btn(T.dim,true,true)} onClick={()=>setCalYear(y=>y+1)}>{calYear+1} ›</button>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={STOCK_HISTORY} margin={{ top:0, right:0, left:-24, bottom:0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={T.border} />
            <XAxis dataKey="month" tick={{ fill:T.dim, fontSize:11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill:T.dim, fontSize:10 }} axisLine={false} tickLine={false} />
            <Tooltip {...tooltipStyle} />
            <Legend iconSize={8} wrapperStyle={{ fontSize:11, color:T.muted }} />
            <Bar dataKey="stockIn" name="Stock In" fill={T.success} radius={[4,4,0,0]} />
            <Bar dataKey="stockOut" name="Stock Out" fill={T.danger} radius={[4,4,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
        <div style={{ ...glassCard(), padding:"20px 18px" }}>
          <div style={{ fontSize:12, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1.5, marginBottom:14 }}>Stock by Product Title</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={titleData} layout="vertical" margin={{ top:0, right:10, left:70, bottom:0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={T.border} horizontal={false} />
              <XAxis type="number" tick={{ fill:T.dim, fontSize:10 }} axisLine={false} tickLine={false} />
              <YAxis dataKey="name" type="category" tick={{ fill:T.dim, fontSize:10 }} axisLine={false} tickLine={false} width={70} />
              <Tooltip {...tooltipStyle} />
              <Bar dataKey="qty" name="Qty" fill={T.primary} radius={[0,4,4,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div style={{ ...glassCard(), padding:"20px 18px" }}>
          <div style={{ fontSize:12, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1.5, marginBottom:14 }}>Stock by Sizes</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={sizeData} margin={{ top:0, right:0, left:-24, bottom:0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={T.border} />
              <XAxis dataKey="size" tick={{ fill:T.dim, fontSize:11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill:T.dim, fontSize:10 }} axisLine={false} tickLine={false} />
              <Tooltip {...tooltipStyle} />
              <Bar dataKey="qty" name="Qty" radius={[4,4,0,0]}>{sizeData.map((_,i)=><Cell key={i} fill={PIE_COLORS[i%PIE_COLORS.length]} />)}</Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function Inventory({ data, setData }) {
  const products = data.inventory;
  const setProducts = fn => setData(d => ({ ...d, inventory: typeof fn === "function" ? fn(d.inventory) : fn }));

  const [showForm, setShowForm] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [viewProduct, setViewProduct] = useState(null);
  const [expandedRows, setExpandedRows] = useState({});
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("");
  const [filterStock, setFilterStock] = useState("");
  const [filterPriceMin, setFilterPriceMin] = useState("");
  const [filterPriceMax, setFilterPriceMax] = useState("");
  const [sortField, setSortField] = useState("title");
  const [sortDir, setSortDir] = useState("asc");
  const [page, setPage] = useState(0);
  const [activeSection, setActiveSection] = useState("catalogue");
  const PER_PAGE = 10;

  const stats = useMemo(()=>{ const totalQty=products.reduce((s,p)=>s+getProductQty(p),0); const totalPV=products.reduce((s,p)=>s+getProductPV(p)*getProductQty(p),0); const totalDP=products.reduce((s,p)=>s+getProductDP(p)*getProductQty(p),0); const totalMRP=products.reduce((s,p)=>s+getProductMRP(p)*getProductQty(p),0); const belowMin=products.filter(p=>p.minimumStock>0&&getProductQty(p)<=p.minimumStock).length; return {totalQty,totalPV,totalDP,totalMRP,belowMin}; },[products]);

  const filtered = useMemo(()=>{
    let list=[...products];
    if(search){ const q=search.toLowerCase(); list=list.filter(p=>p.title.toLowerCase().includes(q)||p.brandName.toLowerCase().includes(q)||p.styleCode?.toLowerCase().includes(q)||p.skuId?.toLowerCase().includes(q)); }
    if(filterCat) list=list.filter(p=>p.category===filterCat);
    if(filterStock){ list=list.filter(p=>{ const qty=getProductQty(p); if(filterStock==="out") return qty===0; if(filterStock==="low") return qty>0&&qty<20; if(filterStock==="ok") return qty>=20; if(filterStock==="belowmin") return p.minimumStock>0&&qty<=p.minimumStock; return true; }); }
    if(filterPriceMin) list=list.filter(p=>getProductMRP(p)>=Number(filterPriceMin));
    if(filterPriceMax) list=list.filter(p=>getProductMRP(p)<=Number(filterPriceMax));
    list.sort((a,b)=>{ let av,bv; if(sortField==="title"){av=a.title;bv=b.title;} else if(sortField==="brand"){av=a.brandName;bv=b.brandName;} else if(sortField==="category"){av=a.category;bv=b.category;} else if(sortField==="styleCode"){av=a.styleCode;bv=b.styleCode;} else if(sortField==="qty"){av=getProductQty(a);bv=getProductQty(b);} else if(sortField==="pv"){av=getProductPV(a);bv=getProductPV(b);} else if(sortField==="dp"){av=getProductDP(a);bv=getProductDP(b);} else if(sortField==="mrp"){av=getProductMRP(a);bv=getProductMRP(b);} else{av=a[sortField]||"";bv=b[sortField]||"";} if(typeof av==="string") return sortDir==="asc"?av.localeCompare(bv):bv.localeCompare(av); return sortDir==="asc"?av-bv:bv-av; });
    return list;
  },[products,search,filterCat,filterStock,filterPriceMin,filterPriceMax,sortField,sortDir]);

  const totalPages = Math.ceil(filtered.length/PER_PAGE);
  const paged = filtered.slice(page*PER_PAGE, page*PER_PAGE+PER_PAGE);
  const toggleSort = field => { if(sortField===field) setSortDir(d=>d==="asc"?"desc":"asc"); else{setSortField(field);setSortDir("asc");} setPage(0); };
  const handleSave = product => { setProducts(ps=>{ const exists=ps.find(p=>p.id===product.id); return exists?ps.map(p=>p.id===product.id?product:p):[...ps,product]; }); setShowForm(false); setEditProduct(null); };
  const handleDelete = id => { if(window.confirm("Delete this product?")) setProducts(ps=>ps.filter(p=>p.id!==id)); };
  const handleQuickEdit = (productId,colorIdx,size,qty) => { setProducts(ps=>ps.map(p=>{ if(p.id!==productId) return p; const colors=p.colors.map((c,ci)=>ci===colorIdx?{...c,sizeQtys:{...c.sizeQtys,[size]:qty}}:c); return {...p,colors}; })); };

  const TH = ({ field, label, style={} }) => (
    <th onClick={()=>field&&toggleSort(field)} style={{ padding:"11px 14px", textAlign:"left", fontSize:10, fontWeight:800, color:T.muted, textTransform:"uppercase", letterSpacing:1.5, cursor:field?"pointer":"default", whiteSpace:"nowrap", background:T.surface, borderBottom:`1px solid ${T.border}`, userSelect:"none", ...style }}>
      <span style={{ display:"inline-flex", alignItems:"center", gap:5 }}>{label} {field&&<SortIcon dir={sortField===field?sortDir:null} />}</span>
    </th>
  );

  return (
    <div>
      {(showForm||editProduct) && <ProductFormModal product={editProduct} onSave={handleSave} onClose={()=>{setShowForm(false);setEditProduct(null);}} />}
      {viewProduct && <ProductViewModal product={viewProduct} onClose={()=>setViewProduct(null)} />}

      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
        <div>
          <div style={{ fontSize:20, fontWeight:900, color:T.text }}>🗃 Product Catalogue</div>
          <div style={{ fontSize:12, color:T.muted }}>Inventory management with size & color variations · BDT (৳)</div>
        </div>
        <div style={{ display:"flex", gap:8, alignItems:"center" }}>
          {stats.belowMin>0 && <span style={{ fontSize:12, color:T.warning, background:T.warning+"18", border:`1px solid ${T.warning}40`, borderRadius:8, padding:"5px 12px", fontWeight:700 }}>⚠️ {stats.belowMin} below min stock</span>}
          <span style={{ fontSize:12, color:T.dim, background:T.card, border:`1px solid ${T.border}`, borderRadius:8, padding:"5px 12px" }}>{products.length} products</span>
          <button style={btn()} onClick={()=>{setEditProduct(null);setShowForm(true);}}>+ Add Product</button>
        </div>
      </div>

      <div className="stat-grid-4" style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:14, marginBottom:20 }}>
        <StatCard icon="📦" label="Total Products Qty" value={stats.totalQty.toLocaleString()} sub={`across ${products.length} SKUs`} color={T.primary} glow={T.primaryGlow} />
        <StatCard icon="💸" label="Total Purchase Value" value={`${(stats.totalPV/1000).toFixed(1)}K ৳`} sub="Cost of goods in stock" color={T.danger} glow={T.dangerGlow} />
        <StatCard icon="🏷️" label="Total Dealer Price" value={`${(stats.totalDP/1000).toFixed(1)}K ৳`} sub="Wholesale valuation" color={T.accent} glow={T.accentGlow} />
        <StatCard icon="💰" label="Total MRP Value" value={`${(stats.totalMRP/1000).toFixed(1)}K ৳`} sub="Retail market value" color={T.success} glow={T.successGlow} />
      </div>

      <div style={{ ...glassCard(), padding:"14px 18px", marginBottom:16, display:"flex", gap:10, alignItems:"center", flexWrap:"wrap" }}>
        <input style={{ ...inp(), width:220 }} placeholder="Search title, brand, SKU, style..." value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}} />
        <select style={{ ...sel(), width:150 }} value={filterCat} onChange={e=>{setFilterCat(e.target.value);setPage(0);}}>
          <option value="">All Categories</option>
          {Object.keys(CATEGORIES).map(c=><option key={c}>{c}</option>)}
        </select>
        <select style={{ ...sel(), width:170 }} value={filterStock} onChange={e=>{setFilterStock(e.target.value);setPage(0);}}>
          <option value="">All Stock Levels</option>
          <option value="out">Out of Stock</option>
          <option value="low">Low Stock</option>
          <option value="ok">In Stock</option>
          <option value="belowmin">Below Min Stock</option>
        </select>
        <div style={{ display:"flex", alignItems:"center", gap:6 }}>
          <span style={{ fontSize:11, color:T.dim, whiteSpace:"nowrap" }}>MRP ৳</span>
          <input style={{ ...inp(), width:80 }} type="number" placeholder="Min" value={filterPriceMin} onChange={e=>{setFilterPriceMin(e.target.value);setPage(0);}} />
          <span style={{ color:T.dim }}>-</span>
          <input style={{ ...inp(), width:80 }} type="number" placeholder="Max" value={filterPriceMax} onChange={e=>{setFilterPriceMax(e.target.value);setPage(0);}} />
        </div>
        {(search||filterCat||filterStock||filterPriceMin||filterPriceMax) && <button style={btn(T.dim,true,true)} onClick={()=>{setSearch("");setFilterCat("");setFilterStock("");setFilterPriceMin("");setFilterPriceMax("");setPage(0);}}>Clear</button>}
        <div style={{ marginLeft:"auto", display:"flex", gap:6 }}>
          <button style={pill(activeSection==="catalogue")} onClick={()=>setActiveSection("catalogue")}>Catalogue</button>
          <button style={pill(activeSection==="charts")} onClick={()=>setActiveSection("charts")}>Charts</button>
        </div>
      </div>

      {activeSection==="charts" && <ChartsSection products={products} />}

      {activeSection==="catalogue" && (
        <>
          <div style={{ ...glassCard(), overflow:"hidden", marginBottom:12 }}>
            <div className="table-wrap" style={{ overflowX:"auto" }}>
              <table style={{ width:"100%", borderCollapse:"collapse", minWidth:1260 }}>
                <thead>
                  <tr>
                    <TH label="" style={{ width:42 }} />
                    <TH label="Thumbnail" style={{ width:70 }} />
                    <TH field="styleCode" label="Style Code" />
                    <TH field="title" label="Title" />
                    <TH field="brand" label="Brand" />
                    <TH field="category" label="Category" />
                    <TH label="Subcategory" />
                    <TH field="qty" label="Qty" />
                    <TH label="Unit" />
                    <TH label="Min Stock" />
                    <TH field="pv" label="PV ৳" />
                    <TH field="dp" label="DP ৳" />
                    <TH field="mrp" label="MRP ৳" />
                    <TH label="Stock" />
                    <TH label="Actions" style={{ textAlign:"center" }} />
                  </tr>
                </thead>
                <tbody>
                  {paged.length===0 ? (
                    <tr><td colSpan={15} style={{ textAlign:"center", padding:"60px 20px", color:T.dim, fontSize:14 }}>No products match your filters</td></tr>
                  ) : paged.map(p=>{
                    const qty = getProductQty(p);
                    const stock = getStockLevel(qty, p.minimumStock);
                    const isExpanded = expandedRows[p.id];
                    const mainColor = p.colors[0];
                    const mainColorImg = mainColor?.images.find(i=>i.primary)||mainColor?.images[0];
                    const thumbSrc = p.thumbnail||mainColorImg?.url||null;
                    return [
                      <tr key={p.id} style={{ borderBottom:`1px solid ${T.border}`, transition:"background 0.15s" }} onMouseEnter={e=>e.currentTarget.style.background=T.cardHover} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                        <td style={{ padding:"12px 8px 12px 16px", textAlign:"center" }}>
                          <button onClick={()=>setExpandedRows(r=>({...r,[p.id]:!r[p.id]}))} style={{ background:"transparent", border:`1px solid ${T.border}`, borderRadius:6, width:26, height:26, cursor:"pointer", color:T.muted, fontSize:13, display:"flex", alignItems:"center", justifyContent:"center" }}>{isExpanded?"-":"+"}</button>
                        </td>
                        <td style={{ padding:"10px 8px" }}>
                          <div style={{ width:52, height:52, background:T.surface, borderRadius:8, overflow:"hidden", display:"flex", alignItems:"center", justifyContent:"center", border:`1px solid ${T.border}` }}>
                            {thumbSrc ? <img src={thumbSrc} style={{ width:"100%", height:"100%", objectFit:"cover" }} alt="" /> : <span style={{ fontSize:22, opacity:0.3 }}>📦</span>}
                          </div>
                        </td>
                        <td style={{ padding:"12px 14px" }}><span style={{ fontFamily:T.mono, fontSize:12, color:T.accent, fontWeight:700 }}>{p.styleCode||"-"}</span></td>
                        <td style={{ padding:"12px 14px" }}>
                          <div style={{ fontSize:13, fontWeight:700, color:T.text, maxWidth:160, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{p.title}</div>
                          <div style={{ fontSize:11, color:T.dim, marginTop:2, fontFamily:T.mono }}>{p.skuId}</div>
                        </td>
                        <td style={{ padding:"12px 14px" }}><span style={{ fontSize:13, color:T.muted }}>{p.brandName}</span></td>
                        <td style={{ padding:"12px 14px" }}><Badge color={T.primary}>{p.category}</Badge></td>
                        <td style={{ padding:"12px 14px" }}><span style={{ fontSize:12, color:T.muted }}>{p.subcategory||"-"}</span></td>
                        <td style={{ padding:"12px 14px" }}>
                          <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                            <div style={{ display:"flex", gap:3 }}>
                              {p.colors.slice(0,4).map((c,ci)=><div key={ci} title={c.name} style={{ width:16, height:16, borderRadius:"50%", overflow:"hidden", border:"1px solid #ffffff22", background:c.hex, flexShrink:0 }} />)}
                              {p.colors.length>4 && <span style={{ fontSize:10, color:T.dim }}>+{p.colors.length-4}</span>}
                            </div>
                            <span style={{ fontFamily:T.mono, fontSize:13, fontWeight:700, color:T.text }}>{qty}</span>
                          </div>
                        </td>
                        <td style={{ padding:"12px 14px" }}><Badge color={T.purple}>{p.qtyUnit||"PCS"}</Badge></td>
                        <td style={{ padding:"12px 14px" }}>{p.minimumStock>0 ? <span style={{ fontFamily:T.mono, fontSize:12, color:qty<=p.minimumStock?T.warning:T.dim, fontWeight:700 }}>🔒 {p.minimumStock}</span> : <span style={{ color:T.dim, fontSize:12 }}>-</span>}</td>
                        <td style={{ padding:"12px 14px", fontFamily:T.mono, fontSize:12, color:T.danger, fontWeight:700 }}>{fmtBDT(p.purchaseValue)}</td>
                        <td style={{ padding:"12px 14px", fontFamily:T.mono, fontSize:12, color:T.accent, fontWeight:700 }}>{fmtBDT(p.dealerPrice)}</td>
                        <td style={{ padding:"12px 14px", fontFamily:T.mono, fontSize:12, color:T.success, fontWeight:700 }}>{fmtBDT(p.mrp)}</td>
                        <td style={{ padding:"12px 14px" }}><Badge color={stock.color} bg={stock.bg}>{stock.label}</Badge></td>
                        <td style={{ padding:"12px 14px", textAlign:"center" }}>
                          <div style={{ display:"flex", gap:5, justifyContent:"center" }}>
                            <button style={btn(T.primary,true,true)} onClick={()=>setViewProduct(p)}>View</button>
                            <button style={btn(T.accent,true,true)} onClick={()=>setEditProduct(p)}>Edit</button>
                            <button style={btn(T.danger,true,true)} onClick={()=>handleDelete(p.id)}>Del</button>
                          </div>
                        </td>
                      </tr>,
                      isExpanded && <VariationExpander key={`exp-${p.id}`} product={p} onQuickEdit={handleQuickEdit} />
                    ];
                  })}
                </tbody>
              </table>
            </div>
          </div>
          {totalPages>1 && (
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"10px 4px" }}>
              <span style={{ fontSize:12, color:T.dim }}>Showing {page*PER_PAGE+1}-{Math.min((page+1)*PER_PAGE,filtered.length)} of {filtered.length}</span>
              <div style={{ display:"flex", gap:6 }}>
                <button style={btn(T.dim,true,true)} onClick={()=>setPage(0)} disabled={page===0}>First</button>
                <button style={btn(T.dim,true,true)} onClick={()=>setPage(p=>p-1)} disabled={page===0}>Prev</button>
                {Array.from({length:totalPages},(_,i)=><button key={i} style={pill(page===i,T.primary)} onClick={()=>setPage(i)}>{i+1}</button>)}
                <button style={btn(T.dim,true,true)} onClick={()=>setPage(p=>p+1)} disabled={page>=totalPages-1}>Next</button>
                <button style={btn(T.dim,true,true)} onClick={()=>setPage(totalPages-1)} disabled={page>=totalPages-1}>Last</button>
              </div>
            </div>
          )}
          <div style={{ textAlign:"center", padding:"8px", fontSize:12, color:T.dim }}>{filtered.length} product{filtered.length!==1?"s":""} {filtered.length!==products.length&&`(filtered from ${products.length})`}</div>
        </>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// SUPPLIES
// ═══════════════════════════════════════════════════════════════════════════════

function Supplies({ data, setData }) {
  const [activeTab, setActiveTab] = useState("stock");
  const [showItemForm, setShowItemForm] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [showUsageForm, setShowUsageForm] = useState(false);
  const [editUsage, setEditUsage] = useState(null);
  const emptyItem = { name:"", qty:0, unit:"pcs", cost:0, reorder:10 };
  const [itemForm, setItemForm] = useState(emptyItem);
  const setI = (k,v) => setItemForm(f=>({...f,[k]:v}));
  const emptyUsage = { supplyId:"", qty:"", note:"", date:today };
  const [usageForm, setUsageForm] = useState(emptyUsage);
  const setU = (k,v) => setUsageForm(f=>({...f,[k]:v}));

  const openItemForm = (item=null) => { setItemForm(item?{...item}:emptyItem); setEditItem(item); setShowItemForm(true); };

  const saveItem = () => {
    if (!itemForm.name) return;
    const item = { ...itemForm, qty:Number(itemForm.qty), cost:Number(itemForm.cost), reorder:Number(itemForm.reorder) };
    if (editItem) {
      setData(d=>({...d, supplies:d.supplies.map(s=>s.id===editItem.id?{...item,id:editItem.id}:s)}));
    } else {
      setData(d=>({...d, supplies:[...d.supplies,{...item,id:Date.now()}]}));
    }
    setShowItemForm(false); setEditItem(null); setItemForm(emptyItem);
  };

  const deleteItem = id => {
    if (!window.confirm("Delete this supply item?")) return;
    setData(d=>({...d, supplies:d.supplies.filter(s=>s.id!==id), supplyUsages:(d.supplyUsages||[]).filter(u=>u.supplyId!==id)}));
  };

  const openUsageForm = (usage=null) => { setUsageForm(usage?{...usage}:emptyUsage); setEditUsage(usage); setShowUsageForm(true); };

  const saveUsage = () => {
    const qty = Number(usageForm.qty);
    if (!usageForm.supplyId || !qty || qty<=0) return;
    const supply = data.supplies.find(s=>String(s.id)===String(usageForm.supplyId));
    if (!supply) return;
    if (editUsage) {
      const oldQty = Number(editUsage.qty);
      setData(d=>({
        ...d,
        supplies: d.supplies.map(s=>s.id===supply.id?{...s,qty:Math.max(0,s.qty+oldQty-qty)}:s),
        supplyUsages: (d.supplyUsages||[]).map(u=>u.id===editUsage.id?{...usageForm,id:editUsage.id,qty,supplyName:supply.name,unit:supply.unit,cost:supply.cost,totalCost:qty*supply.cost}:u),
      }));
    } else {
      const id = `SU-${Date.now()}`;
      const cf = { id:Date.now(), refId:id, date:usageForm.date||today, type:"Outflow", category:"Supplies Usage", description:`${supply.name} x${qty} ${supply.unit}`, amount:qty*supply.cost };
      setData(d=>({
        ...d,
        supplies: d.supplies.map(s=>s.id===supply.id?{...s,qty:Math.max(0,s.qty-qty)}:s),
        supplyUsages: [...(d.supplyUsages||[]),{id,date:usageForm.date||today,supplyId:supply.id,supplyName:supply.name,qty,unit:supply.unit,cost:supply.cost,totalCost:qty*supply.cost,note:usageForm.note}],
        cashflows: [...d.cashflows, cf],
      }));
    }
    setShowUsageForm(false); setEditUsage(null); setUsageForm(emptyUsage);
  };

  const deleteUsage = u => {
    if (!window.confirm("Delete this usage entry? Stock will be restored.")) return;
    setData(d=>({
      ...d,
      supplies: d.supplies.map(s=>s.id===u.supplyId?{...s,qty:s.qty+Number(u.qty)}:s),
      supplyUsages: (d.supplyUsages||[]).filter(x=>x.id!==u.id),
      cashflows: d.cashflows.filter(c=>c.refId!==u.id),
    }));
  };

  const usages = [...(data.supplyUsages||[])].sort((a,b)=>b.date.localeCompare(a.date));
  const totalUsageCost = usages.reduce((s,u)=>s+(u.totalCost||0),0);

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20, flexWrap:"wrap", gap:10 }}>
        <div>
          <div style={{ fontSize:20, fontWeight:900, color:T.text }}>🔧 Supplies Management</div>
          <div style={{ fontSize:12, color:T.muted }}>Stock items · Usage tracking · Cost analysis</div>
        </div>
        <div style={{ display:"flex", gap:8 }}>
          {activeTab==="stock"
            ? <button style={btn()} onClick={()=>openItemForm()}>+ Add Supply</button>
            : <button style={btn(T.warning)} onClick={()=>openUsageForm()}>+ Log Usage</button>}
        </div>
      </div>

      <div style={{ display:"flex", gap:8, marginBottom:18 }}>
        <button style={pill(activeTab==="stock")} onClick={()=>setActiveTab("stock")}>📦 Stock Items</button>
        <button style={pill(activeTab==="usage",T.warning)} onClick={()=>setActiveTab("usage")}>📋 Usage Log</button>
      </div>

      {activeTab==="stock" && (
        <div style={glassCard()}>
          <div className="table-wrap" style={{ overflowX:"auto" }}>
            <table style={{ width:"100%", borderCollapse:"collapse", minWidth:520 }}>
              <thead><tr>{["Item","Qty","Unit","Unit Cost ৳","Total Value ৳","Reorder","Status","Actions"].map(h=>(
                <th key={h} style={{ padding:"11px 14px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface, whiteSpace:"nowrap" }}>{h}</th>
              ))}</tr></thead>
              <tbody>
                {data.supplies.length===0 && <tr><td colSpan={8} style={{ padding:"40px", textAlign:"center", color:T.dim }}>No supply items yet</td></tr>}
                {data.supplies.map(s=>{ const low=s.qty<=s.reorder; return (
                  <tr key={s.id} style={{ borderBottom:`1px solid ${T.border}` }} onMouseEnter={e=>e.currentTarget.style.background=T.cardHover} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                    <td style={{ padding:"11px 14px", fontWeight:600, color:T.text }}>{s.name}</td>
                    <td style={{ padding:"11px 14px", color:low?T.danger:T.success, fontWeight:700, fontFamily:T.mono }}>{s.qty}</td>
                    <td style={{ padding:"11px 14px", color:T.muted, fontSize:13 }}>{s.unit}</td>
                    <td style={{ padding:"11px 14px", fontFamily:T.mono, fontSize:13 }}>{fmtBDT(s.cost)}</td>
                    <td style={{ padding:"11px 14px", fontFamily:T.mono, fontSize:13, fontWeight:700 }}>{fmtBDT(s.qty*s.cost)}</td>
                    <td style={{ padding:"11px 14px", color:T.muted, fontSize:13 }}>{s.reorder}</td>
                    <td style={{ padding:"11px 14px" }}><StatusBadge status={s.qty===0?"Out of Stock":low?"Low Stock":"OK"} /></td>
                    <td style={{ padding:"11px 14px" }}>
                      <div style={{ display:"flex", gap:5 }}>
                        <button style={btn(T.warning,true,true)} onClick={()=>{setUsageForm({...emptyUsage,supplyId:s.id});setShowUsageForm(true);}} title="Log Usage">📋</button>
                        <button style={btn(T.accent,true,true)} onClick={()=>openItemForm(s)} title="Edit">✏️</button>
                        <button style={btn(T.danger,true,true)} onClick={()=>deleteItem(s.id)} title="Delete">🗑</button>
                      </div>
                    </td>
                  </tr>
                );})}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab==="usage" && (
        <>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))", gap:12, marginBottom:16 }}>
            <StatCard icon="📋" label="Total Usage Entries" value={usages.length.toString()} sub="all time" color={T.primary} glow={T.primaryGlow} />
            <StatCard icon="💸" label="Total Usage Cost" value={`${(totalUsageCost/1000).toFixed(1)}K ৳`} sub="consumption value" color={T.danger} glow={T.dangerGlow} />
          </div>
          <div style={glassCard()}>
            <div className="table-wrap" style={{ overflowX:"auto" }}>
              <table style={{ width:"100%", borderCollapse:"collapse", minWidth:560 }}>
                <thead><tr>{["Date","Supply Item","Qty Used","Unit","Cost/Unit ৳","Total Cost ৳","Note","Actions"].map(h=>(
                  <th key={h} style={{ padding:"11px 14px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface, whiteSpace:"nowrap" }}>{h}</th>
                ))}</tr></thead>
                <tbody>
                  {usages.length===0 && <tr><td colSpan={8} style={{ padding:"40px", textAlign:"center", color:T.dim }}>No usage entries yet. Click "+ Log Usage" to record consumption.</td></tr>}
                  {usages.map(u=>(
                    <tr key={u.id} style={{ borderBottom:`1px solid ${T.border}` }} onMouseEnter={e=>e.currentTarget.style.background=T.cardHover} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                      <td style={{ padding:"11px 14px", color:T.muted, fontSize:13, whiteSpace:"nowrap" }}>{u.date}</td>
                      <td style={{ padding:"11px 14px", fontWeight:600, color:T.text }}>{u.supplyName}</td>
                      <td style={{ padding:"11px 14px", fontFamily:T.mono, fontWeight:700, color:T.danger }}>{u.qty}</td>
                      <td style={{ padding:"11px 14px", color:T.muted, fontSize:13 }}>{u.unit}</td>
                      <td style={{ padding:"11px 14px", fontFamily:T.mono, fontSize:13 }}>{fmtBDT(u.cost)}</td>
                      <td style={{ padding:"11px 14px", fontFamily:T.mono, fontWeight:700 }}>{fmtBDT(u.totalCost||0)}</td>
                      <td style={{ padding:"11px 14px", color:T.dim, fontSize:12 }}>{u.note||"—"}</td>
                      <td style={{ padding:"11px 14px" }}>
                        <div style={{ display:"flex", gap:5 }}>
                          <button style={btn(T.accent,true,true)} onClick={()=>openUsageForm(u)} title="Edit">✏️</button>
                          <button style={btn(T.danger,true,true)} onClick={()=>deleteUsage(u)} title="Delete">🗑</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                {usages.length>0&&<tfoot><tr style={{ background:T.surface }}>
                  <td colSpan={5} style={{ padding:"11px 14px", fontWeight:800, color:T.text }}>Total</td>
                  <td style={{ padding:"11px 14px", fontFamily:T.mono, fontWeight:800, color:T.danger }}>{fmtBDT(totalUsageCost)}</td>
                  <td colSpan={2}/>
                </tr></tfoot>}
              </table>
            </div>
          </div>
        </>
      )}

      {showItemForm && (
        <div style={{ position:"fixed", inset:0, background:"#000000bb", display:"flex", alignItems:"center", justifyContent:"center", zIndex:999, padding:16 }} onClick={e=>e.target===e.currentTarget&&setShowItemForm(false)}>
          <div style={{ ...glassCard(), padding:28, width:"min(480px,95vw)" }}>
            <div style={{ fontSize:18, fontWeight:700, color:T.text, marginBottom:18 }}>{editItem?"✏️ Edit Supply Item":"➕ Add Supply Item"}</div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:12 }}>
              <div style={{ gridColumn:"1/-1" }}><Field label="Item Name *"><input style={inp()} value={itemForm.name} onChange={e=>setI("name",e.target.value)} placeholder="e.g. Thermal Paper Rolls" /></Field></div>
              <Field label="Qty"><input style={inp()} type="number" min="0" value={itemForm.qty} onChange={e=>setI("qty",e.target.value)} /></Field>
              <Field label="Unit"><input style={inp()} value={itemForm.unit} onChange={e=>setI("unit",e.target.value)} placeholder="pcs, rolls…" /></Field>
              <Field label="Unit Cost ৳"><input style={inp()} type="number" min="0" value={itemForm.cost} onChange={e=>setI("cost",e.target.value)} /></Field>
              <Field label="Reorder Point"><input style={inp()} type="number" min="0" value={itemForm.reorder} onChange={e=>setI("reorder",e.target.value)} /></Field>
            </div>
            <div style={{ display:"flex", gap:10, justifyContent:"flex-end", marginTop:8 }}>
              <button style={btn(T.dim,true)} onClick={()=>setShowItemForm(false)}>Cancel</button>
              <button style={btn()} onClick={saveItem} disabled={!itemForm.name}>{editItem?"✓ Update Item":"✓ Add Supply"}</button>
            </div>
          </div>
        </div>
      )}

      {showUsageForm && (
        <div style={{ position:"fixed", inset:0, background:"#000000bb", display:"flex", alignItems:"center", justifyContent:"center", zIndex:999, padding:16 }} onClick={e=>e.target===e.currentTarget&&setShowUsageForm(false)}>
          <div style={{ ...glassCard(), padding:28, width:"min(460px,95vw)" }}>
            <div style={{ fontSize:18, fontWeight:700, color:T.text, marginBottom:4 }}>{editUsage?"✏️ Edit Usage Entry":"📋 Log Supply Usage"}</div>
            <div style={{ fontSize:12, color:T.muted, marginBottom:18 }}>Records consumption and deducts from stock</div>
            <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
              <Field label="Supply Item *">
                <select style={sel()} value={usageForm.supplyId} onChange={e=>setU("supplyId",e.target.value)}>
                  <option value="">— Select item —</option>
                  {data.supplies.map(s=><option key={s.id} value={s.id}>{s.name} (Stock: {s.qty} {s.unit})</option>)}
                </select>
              </Field>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
                <Field label="Qty Used *"><input style={inp()} type="number" min="1" value={usageForm.qty} onChange={e=>setU("qty",e.target.value)} placeholder="0" /></Field>
                <Field label="Date"><input style={inp()} type="date" value={usageForm.date} onChange={e=>setU("date",e.target.value)} /></Field>
              </div>
              <Field label="Note / Purpose"><input style={inp()} value={usageForm.note} onChange={e=>setU("note",e.target.value)} placeholder="e.g. Used for daily printing" /></Field>
              {usageForm.supplyId&&usageForm.qty&&(()=>{
                const s=data.supplies.find(x=>String(x.id)===String(usageForm.supplyId));
                if(!s) return null;
                const cost=Number(usageForm.qty)*s.cost;
                const rem=s.qty-Number(usageForm.qty);
                return <div style={{ background:T.surface, borderRadius:8, padding:"10px 14px", fontSize:13, color:T.muted }}>
                  Cost: <strong style={{ color:T.text }}>{fmtBDT(cost)}</strong> · Remaining after: <strong style={{ color:rem<0?T.danger:T.success }}>{rem} {s.unit}</strong>
                </div>;
              })()}
            </div>
            <div style={{ display:"flex", gap:10, justifyContent:"flex-end", marginTop:20 }}>
              <button style={btn(T.dim,true)} onClick={()=>setShowUsageForm(false)}>Cancel</button>
              <button style={btn(T.warning)} onClick={saveUsage} disabled={!usageForm.supplyId||!usageForm.qty||Number(usageForm.qty)<=0}>{editUsage?"✓ Update Entry":"✓ Log Usage"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// REORDER FORECAST
// ═══════════════════════════════════════════════════════════════════════════════

function ReorderForecast({ data }) {
  const critical = data.inventory.filter(p=>{ const qty=getProductQty(p); return qty<=p.minimumStock; });
  const upcoming = data.inventory.filter(p=>{ const qty=getProductQty(p); return qty>p.minimumStock&&qty<=p.minimumStock*2; });

  return (
    <div>
      <div style={{ fontSize:20, fontWeight:900, color:T.text, marginBottom:4 }}>📊 Reorder & Production Forecast</div>
      <div style={{ fontSize:13, color:T.muted, marginBottom:20 }}>Stock level analysis and reorder suggestions</div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16, marginBottom:16 }}>
        <div style={{ ...glassCard(), padding:20, border:`1px solid ${T.danger}33` }}>
          <div style={{ fontSize:14, fontWeight:700, color:T.danger, marginBottom:12 }}>🚨 Critical — Reorder Now ({critical.length})</div>
          {critical.length===0 ? <div style={{ color:T.dim, fontSize:13 }}>No critical items</div>
            : critical.map(p=>{ const qty=getProductQty(p); return (
              <div key={p.id} style={{ padding:"10px 0", borderBottom:`1px solid ${T.border}` }}>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
                  <div><span style={{ color:T.text, fontWeight:600 }}>{p.title}</span><span style={{ color:T.muted, fontSize:11, marginLeft:8 }}>{p.brandName}</span></div>
                  <span style={{ color:T.danger, fontWeight:800, fontFamily:T.mono }}>{qty} / {p.minimumStock} min</span>
                </div>
                <div style={{ fontSize:12, color:T.dim }}>Supplier: {p.supplier} · Suggest: {p.minimumStock*3} units ({fmtBDT(getProductPV(p)*p.minimumStock*3)})</div>
              </div>
            );})}
        </div>
        <div style={{ ...glassCard(), padding:20, border:`1px solid ${T.accent}33` }}>
          <div style={{ fontSize:14, fontWeight:700, color:T.accent, marginBottom:12 }}>⚠️ Plan Ahead — Low Stock ({upcoming.length})</div>
          {upcoming.length===0 ? <div style={{ color:T.dim, fontSize:13 }}>No upcoming reorders needed</div>
            : upcoming.map(p=>{ const qty=getProductQty(p); return (
              <div key={p.id} style={{ padding:"10px 0", borderBottom:`1px solid ${T.border}` }}>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
                  <span style={{ color:T.text, fontWeight:600 }}>{p.title}</span>
                  <span style={{ color:T.accent, fontWeight:800, fontFamily:T.mono }}>{qty} units left</span>
                </div>
                <div style={{ fontSize:12, color:T.dim }}>Suggest ordering in ~7 days · {p.minimumStock*2} units recommended</div>
              </div>
            );})}
        </div>
      </div>
      <div style={glassCard()}>
        <div style={{ padding:"16px 20px", fontSize:14, fontWeight:700, color:T.text, borderBottom:`1px solid ${T.border}` }}>📦 Full Inventory Status</div>
        <div className="table-wrap" style={{ overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse" }}>
            <thead><tr>{["Product","Brand","Current Stock","Min Stock","Status","Recommended Order"].map(h=><th key={h} style={{ padding:"11px 14px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface }}>{h}</th>)}</tr></thead>
            <tbody>
              {data.inventory.map(p=>{ const qty=getProductQty(p); const status=qty===0?"Out of Stock":qty<=p.minimumStock?"Critical":qty<=p.minimumStock*2?"Low":"Healthy"; const colors={Critical:T.danger,Low:T.accent,Healthy:T.success,"Out of Stock":T.danger}; return (
                <tr key={p.id} style={{ borderBottom:`1px solid ${T.border}` }} onMouseEnter={e=>e.currentTarget.style.background=T.cardHover} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                  <td style={{ padding:"11px 14px", fontWeight:600, color:T.text }}>{p.title}</td>
                  <td style={{ padding:"11px 14px", color:T.muted, fontSize:13 }}>{p.brandName}</td>
                  <td style={{ padding:"11px 14px", fontWeight:700, fontFamily:T.mono, color:colors[status] }}>{qty}</td>
                  <td style={{ padding:"11px 14px", color:T.dim, fontSize:13 }}>{p.minimumStock}</td>
                  <td style={{ padding:"11px 14px" }}><Badge color={colors[status]}>{status}</Badge></td>
                  <td style={{ padding:"11px 14px" }}>{status!=="Healthy"?<span style={{ color:T.primary, fontFamily:T.mono, fontSize:13 }}>{p.minimumStock*3} units ({fmtBDT(getProductPV(p)*p.minimumStock*3)})</span>:"—"}</td>
                </tr>
              );})}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// EXPENSES
// ═══════════════════════════════════════════════════════════════════════════════

function Expenses({ data, setData }) {
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ category:"Rent", description:"", amount:"", paymentMethod:"Cash" });
  const cats = ["Rent","Utilities","Marketing","Salaries","Supplies","Insurance","Maintenance","Other"];
  const byCategory = cats.map(cat=>({ cat, total:data.expenses.filter(e=>e.category===cat).reduce((s,e)=>s+e.amount,0) })).filter(c=>c.total>0);
  const totalExp = data.expenses.reduce((s,e)=>s+e.amount,0);

  const save = () => {
    const exp = { id:Date.now(), date:today, ...form, amount:Number(form.amount) };
    const cf = { id:Date.now()+1, refId:exp.id, date:today, type:"Outflow", category:"Expense", description:form.description, amount:Number(form.amount) };
    setData(d=>({...d, expenses:[...d.expenses, exp], cashflows:[...d.cashflows, cf]}));
    setShow(false);
  };

  const deleteExpense = id => {
    if (!window.confirm("Delete this expense?")) return;
    setData(d=>({...d, expenses:d.expenses.filter(e=>e.id!==id), cashflows:d.cashflows.filter(c=>c.refId!==id)}));
  };

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
        <div style={{ fontSize:20, fontWeight:900, color:T.text }}>💸 Expenses</div>
        <button style={btn(T.danger)} onClick={()=>setShow(true)}>+ Add Expense</button>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 300px", gap:16, marginBottom:16 }}>
        <div style={glassCard()}>
          <div className="table-wrap" style={{ overflowX:"auto" }}>
            <table style={{ width:"100%", borderCollapse:"collapse" }}>
              <thead><tr>{["Date","Category","Description","Amount","Method",""].map(h=><th key={h} style={{ padding:"11px 14px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface }}>{h}</th>)}</tr></thead>
              <tbody>
                {data.expenses.map(e=>(
                  <tr key={e.id} style={{ borderBottom:`1px solid ${T.border}` }} onMouseEnter={ev=>ev.currentTarget.style.background=T.cardHover} onMouseLeave={ev=>ev.currentTarget.style.background="transparent"}>
                    <td style={{ padding:"11px 14px", color:T.muted, fontSize:13 }}>{e.date}</td>
                    <td style={{ padding:"11px 14px" }}><Badge color={T.danger}>{e.category}</Badge></td>
                    <td style={{ padding:"11px 14px", color:T.muted, fontSize:13 }}>{e.description}</td>
                    <td style={{ padding:"11px 14px", color:T.danger, fontWeight:700, fontFamily:T.mono }}>{fmtBDT(e.amount)}</td>
                    <td style={{ padding:"11px 14px", color:T.muted, fontSize:13 }}>{e.paymentMethod}</td>
                    <td style={{ padding:"11px 14px" }}><button style={btn(T.danger,true,true)} onClick={()=>deleteExpense(e.id)} title="Delete">🗑</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div style={{ ...glassCard(), padding:20 }}>
          <div style={{ fontSize:14, fontWeight:700, color:T.text, marginBottom:14 }}>By Category</div>
          <div style={{ marginBottom:12 }}>
            <div style={{ fontSize:24, fontWeight:900, color:T.danger, fontFamily:T.mono }}>{fmtBDT(totalExp)}</div>
            <div style={{ fontSize:12, color:T.dim }}>Total Expenses</div>
          </div>
          {byCategory.map(({ cat, total })=>(
            <div key={cat} style={{ marginBottom:10 }}>
              <div style={{ display:"flex", justifyContent:"space-between", fontSize:13, marginBottom:3 }}>
                <span style={{ color:T.muted }}>{cat}</span>
                <span style={{ color:T.danger, fontWeight:700, fontFamily:T.mono }}>{fmtBDT(total)}</span>
              </div>
              <div style={{ height:4, background:T.surface, borderRadius:2 }}>
                <div style={{ height:"100%", width:(total/totalExp*100)+"%", background:T.danger, borderRadius:2 }} />
              </div>
            </div>
          ))}
        </div>
      </div>
      {show && (
        <div style={{ position:"fixed", inset:0, background:"#000000bb", display:"flex", alignItems:"center", justifyContent:"center", zIndex:999 }} onClick={e=>e.target===e.currentTarget&&setShow(false)}>
          <div style={{ ...glassCard(), padding:28, width:"min(480px,95vw)" }}>
            <div style={{ fontSize:18, fontWeight:700, color:T.text, marginBottom:18 }}>Add Expense</div>
            <div style={{ display:"flex", gap:12, marginBottom:12 }}>
              <div style={{ flex:1 }}>
                <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Category</label>
                <select style={{ ...sel(), width:"100%" }} value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))}>
                  {cats.map(c=><option key={c}>{c}</option>)}
                </select>
              </div>
              <div style={{ flex:1 }}>
                <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Amount ৳</label>
                <input style={inp()} type="number" value={form.amount} onChange={e=>setForm(f=>({...f,amount:e.target.value}))} />
              </div>
            </div>
            <div style={{ marginBottom:12 }}><label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Description</label><input style={inp()} value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))} /></div>
            <div style={{ marginBottom:16 }}>
              <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Payment Method</label>
              <select style={{ ...sel(), width:"100%" }} value={form.paymentMethod} onChange={e=>setForm(f=>({...f,paymentMethod:e.target.value}))}>
                {["Cash","Bank Transfer","Credit Card","Auto-debit"].map(m=><option key={m}>{m}</option>)}
              </select>
            </div>
            <div style={{ display:"flex", gap:10, justifyContent:"flex-end" }}>
              <button style={btn(T.dim,true)} onClick={()=>setShow(false)}>Cancel</button>
              <button style={btn(T.danger)} onClick={save}>Add Expense</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// CASH FLOW
// ═══════════════════════════════════════════════════════════════════════════════

function CashFlow({ data, setData }) {
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ date:today, type:"Inflow", category:"Other", description:"", amount:"" });

  // ── Derive all cash events from connected data sources ──────────────────────
  // Operating: Sales collections + Expense payments + Supplier payments
  const salesCF = (data.salesInvoices||[]).flatMap(inv => {
    const paid = inv.grandTotal||inv.total||0;
    const due  = inv.remainingDue||0;
    const collected = Math.max(0, paid - due);
    if (collected<=0) return [];
    return [{ id:`SI-${inv.id}`, date:inv.date||today, type:"Inflow", category:"Sales Collections", description:`Invoice ${inv.id} — ${inv.client||"Walk-in"}`, amount:collected, source:"auto" }];
  });
  const expenseCF = (data.expenses||[]).map(e=>({ id:`EX-${e.id}`, date:e.date||today, type:"Outflow", category:"Operating Expenses", description:e.description||e.category, amount:e.amount, source:"auto" }));
  const supplierCF = (data.purchaseInvoices||[]).flatMap(inv=>{
    if (inv.status==="Unpaid") return [];
    return [{ id:`PI-${inv.id}`, date:inv.date||today, type:"Outflow", category:"Supplier Payments", description:`${inv.id} — ${inv.supplier}`, amount:inv.total||0, source:"auto" }];
  });

  // Investing: Fixed Assets purchases & sales
  const fasPurchaseCF = (data.fixedAssets||[]).map(fa=>({ id:`FA-P-${fa.id}`, date:fa.purchaseDate||today, type:"Outflow", category:"Fixed Asset Purchase", description:`${fa.name} (${fa.category})`, amount:fa.purchaseCost||0, source:"auto" }));
  const fasSaleCF = (data.fixedAssets||[]).filter(fa=>fa.saleDate&&fa.salePrice>0).map(fa=>({ id:`FA-S-${fa.id}`, date:fa.saleDate, type:"Inflow", category:"Fixed Asset Sale", description:`${fa.name} sold`, amount:fa.salePrice||0, source:"auto" }));

  // Financing: Loans received (inflow) & repaid (outflow), Investments received
  const loanCF = (data.loans||[]).map(l=>({ id:`LN-${l.id}`, date:l.date||today, type:"Inflow", category:"Loan Received", description:`${l.party} — Loan`, amount:l.amount||0, source:"auto" }));
  const investCF = (data.investments||[]).map(inv=>({ id:`IV-${inv.id}`, date:inv.date||today, type:"Inflow", category:"Investment", description:`${inv.party} — Investment`, amount:inv.amount||0, source:"auto" }));

  // Stored cashflow records: entries tagged with refId are driven by another record
  // (POS sale, AR collection, supplier payment, supplies usage, returns, etc.) — shown as "auto"
  // since they're cleaned up automatically when that source record is deleted.
  // Entries WITHOUT a refId are genuinely free-standing manual entries the user can delete here.
  const manualCF = (data.cashflows||[]).map(c=>({...c, source:c.refId?"auto":"manual"}));

  // Merge all — deduplicate by id
  const allCF = [...salesCF, ...expenseCF, ...supplierCF, ...fasPurchaseCF, ...fasSaleCF, ...loanCF, ...investCF, ...manualCF];

  const saveManual = () => {
    const amt = Number(form.amount);
    if (!amt || amt<=0 || !form.description.trim()) return;
    const cf = { id:Date.now(), date:form.date||today, type:form.type, category:form.category, description:form.description.trim(), amount:amt, source:"manual" };
    setData(d=>({...d, cashflows:[...d.cashflows, cf]}));
    setShowAdd(false);
    setForm({ date:today, type:"Inflow", category:"Other", description:"", amount:"" });
  };

  const deleteManual = id => {
    if (!window.confirm("Delete this manual cash flow entry?")) return;
    setData(d=>({...d, cashflows:d.cashflows.filter(c=>c.id!==id)}));
  };

  // Date filter
  const filtered = allCF.filter(c=>{
    if (filterFrom && c.date < filterFrom) return false;
    if (filterTo   && c.date > filterTo)   return false;
    return true;
  }).sort((a,b)=>(b.date||"").localeCompare(a.date||""));

  // ── Section grouping ─────────────────────────────────────────────────────────
  const OPERATING_CATS  = new Set(["Sales Collections","POS Sale","AR Collection","Sales","Operating Expenses","Expense","Supplier Payments","Supplies Usage"]);
  const INVESTING_CATS  = new Set(["Fixed Asset Purchase","Fixed Asset Sale"]);
  const FINANCING_CATS  = new Set(["Loan Received","Investment","Loan Repayment"]);

  const catSection = (cat) =>
    INVESTING_CATS.has(cat) ? "investing" :
    FINANCING_CATS.has(cat) ? "financing" : "operating";

  const operating  = filtered.filter(c=>catSection(c.category)==="operating");
  const investing  = filtered.filter(c=>catSection(c.category)==="investing");
  const financing  = filtered.filter(c=>catSection(c.category)==="financing");

  const netSection = (items) =>
    items.reduce((s,c)=>s+(c.type==="Inflow"?c.amount:-c.amount),0);

  const netOperating  = netSection(operating);
  const netInvesting  = netSection(investing);
  const netFinancing  = netSection(financing);
  const netCash = netOperating + netInvesting + netFinancing;

  const SectionTable = ({ title, items, color, netAmt }) => {
    const inflow  = items.filter(c=>c.type==="Inflow").reduce((s,c)=>s+c.amount,0);
    const outflow = items.filter(c=>c.type==="Outflow").reduce((s,c)=>s+c.amount,0);
    return (
      <div style={{ ...glassCard(), marginBottom:16 }}>
        <div style={{ padding:"14px 20px", borderBottom:`1px solid ${T.border}`, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div style={{ fontSize:14, fontWeight:800, color }}>{title}</div>
          <div style={{ display:"flex", gap:20, fontSize:12 }}>
            <span style={{ color:T.success }}>In: {fmtBDT(inflow)}</span>
            <span style={{ color:T.danger }}>Out: {fmtBDT(outflow)}</span>
            <span style={{ fontWeight:800, color:netAmt>=0?T.success:T.danger }}>Net: {fmtBDT(netAmt)}</span>
          </div>
        </div>
        {items.length===0
          ? <div style={{ padding:"16px 20px", color:T.dim, fontSize:13 }}>No transactions in this period</div>
          : (
            <div className="table-wrap" style={{ overflowX:"auto" }}>
              <table style={{ width:"100%", borderCollapse:"collapse" }}>
                <thead><tr>{["Date","Category","Description","Amount","Source",""].map(h=><th key={h} style={{ padding:"9px 14px", fontSize:10, color:T.muted, textAlign:h==="Amount"?"right":"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface }}>{h}</th>)}</tr></thead>
                <tbody>
                  {items.map((c,i)=>(
                    <tr key={c.id||i} style={{ borderBottom:`1px solid ${T.border}` }} onMouseEnter={e=>e.currentTarget.style.background=T.cardHover} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                      <td style={{ padding:"9px 14px", color:T.muted, fontSize:12 }}>{c.date}</td>
                      <td style={{ padding:"9px 14px" }}><Badge color={c.type==="Inflow"?T.success:T.danger}>{c.category}</Badge></td>
                      <td style={{ padding:"9px 14px", color:T.muted, fontSize:12 }}>{c.description}</td>
                      <td style={{ padding:"9px 14px", textAlign:"right", fontWeight:700, fontFamily:T.mono, color:c.type==="Inflow"?T.success:T.danger }}>{c.type==="Inflow"?"+":"−"}{fmtBDT(c.amount)}</td>
                      <td style={{ padding:"9px 14px" }}><Badge color={c.source==="manual"?T.purple:T.dim}>{c.source==="manual"?"Manual":"Auto"}</Badge></td>
                      <td style={{ padding:"9px 14px" }}>{c.source==="manual"&&<button style={btn(T.danger,true,true)} onClick={()=>deleteManual(c.id)} title="Delete entry">🗑</button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </div>
    );
  };

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:16, flexWrap:"wrap", gap:10 }}>
        <div>
          <div style={{ fontSize:20, fontWeight:900, color:T.text }}>💹 Cash Flow Statement</div>
          <div style={{ fontSize:12, color:T.muted, marginTop:2 }}>Auto-connected from Sales · Purchases · Expenses · Fixed Assets · Loans</div>
        </div>
        <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
          <input style={{ ...inp(), width:130, padding:"6px 10px", fontSize:12 }} type="date" value={filterFrom} onChange={e=>setFilterFrom(e.target.value)} placeholder="From" />
          <span style={{ color:T.dim, fontSize:12 }}>to</span>
          <input style={{ ...inp(), width:130, padding:"6px 10px", fontSize:12 }} type="date" value={filterTo} onChange={e=>setFilterTo(e.target.value)} placeholder="To" />
          {(filterFrom||filterTo)&&<button style={btn(T.danger,true,true)} onClick={()=>{setFilterFrom("");setFilterTo("");}}>✕</button>}
          <button style={btn()} onClick={()=>setShowAdd(true)}>+ Add Manual Entry</button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="stat-grid-4" style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12, marginBottom:20 }}>
        <StatCard label="Operating Cash" value={fmtBDT(netOperating)} color={netOperating>=0?T.success:T.danger} glow={netOperating>=0?T.successGlow:T.dangerGlow} icon="⚙️" />
        <StatCard label="Investing Cash" value={fmtBDT(netInvesting)} color={netInvesting>=0?T.success:T.danger} glow={netInvesting>=0?T.successGlow:T.dangerGlow} icon="🏗" />
        <StatCard label="Financing Cash" value={fmtBDT(netFinancing)} color={netFinancing>=0?T.success:T.danger} glow={netFinancing>=0?T.successGlow:T.dangerGlow} icon="🏦" />
        <StatCard label="Net Cash Position" value={fmtBDT(netCash)} color={netCash>=0?T.success:T.danger} glow={netCash>=0?T.successGlow:T.dangerGlow} icon="💰" />
      </div>

      <SectionTable title="① Operating Activities" items={operating} color={T.primary} netAmt={netOperating} />
      <SectionTable title="② Investing Activities" items={investing} color={T.accent} netAmt={netInvesting} />
      <SectionTable title="③ Financing Activities" items={financing} color={T.purple} netAmt={netFinancing} />

      {/* Net Summary */}
      <div style={{ ...glassCard(), padding:20, border:`2px solid ${netCash>=0?T.success:T.danger}44` }}>
        <div style={{ fontSize:13, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1.5, marginBottom:14 }}>Cash Flow Summary</div>
        {[
          { label:"Net Cash from Operating Activities", val:netOperating, color:T.primary },
          { label:"Net Cash from Investing Activities", val:netInvesting, color:T.accent },
          { label:"Net Cash from Financing Activities", val:netFinancing, color:T.purple },
        ].map(r=>(
          <div key={r.label} style={{ display:"flex", justifyContent:"space-between", padding:"8px 0", borderBottom:`1px solid ${T.border}`, fontSize:13 }}>
            <span style={{ color:T.muted }}>{r.label}</span>
            <span style={{ fontFamily:T.mono, fontWeight:700, color:r.val>=0?r.color:T.danger }}>{r.val>=0?"+":""}{fmtBDT(r.val)}</span>
          </div>
        ))}
        <div style={{ display:"flex", justifyContent:"space-between", padding:"12px 0 0", fontSize:16, fontWeight:900 }}>
          <span style={{ color:T.text }}>NET CHANGE IN CASH</span>
          <span style={{ fontFamily:T.mono, color:netCash>=0?T.success:T.danger }}>{netCash>=0?"+":""}{fmtBDT(netCash)}</span>
        </div>
      </div>

      {/* Add Manual Entry Modal */}
      {showAdd && (
        <div style={{ position:"fixed", inset:0, background:"#000000bb", display:"flex", alignItems:"center", justifyContent:"center", zIndex:999 }} onClick={e=>e.target===e.currentTarget&&setShowAdd(false)}>
          <div style={{ ...glassCard(), padding:28, width:"min(440px,95vw)" }}>
            <div style={{ fontSize:18, fontWeight:700, color:T.text, marginBottom:18 }}>+ Add Manual Cash Flow Entry</div>
            <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
              <Field label="Date">
                <input style={inp()} type="date" value={form.date} onChange={e=>setForm(f=>({...f,date:e.target.value}))} />
              </Field>
              <Field label="Type">
                <select style={sel()} value={form.type} onChange={e=>setForm(f=>({...f,type:e.target.value}))}>
                  <option value="Inflow">Inflow (money in)</option>
                  <option value="Outflow">Outflow (money out)</option>
                </select>
              </Field>
              <Field label="Category">
                <select style={sel()} value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))}>
                  {["Other","Bank Interest","Bank Charges","Owner Drawing","Owner Contribution","Misc Income","Misc Expense"].map(c=><option key={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="Description *">
                <input style={inp()} value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))} placeholder="What is this for?" />
              </Field>
              <Field label="Amount ৳ *">
                <input style={inp()} type="number" min="0" value={form.amount} onChange={e=>setForm(f=>({...f,amount:e.target.value}))} placeholder="0.00" />
              </Field>
            </div>
            <div style={{ display:"flex", gap:10, justifyContent:"flex-end", marginTop:20 }}>
              <button style={btn(T.dim,true)} onClick={()=>setShowAdd(false)}>Cancel</button>
              <button style={btn()} onClick={saveManual} disabled={!form.amount||Number(form.amount)<=0||!form.description.trim()}>Add Entry</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// INCOME STATEMENT
// ═══════════════════════════════════════════════════════════════════════════════

function IncomeStatement({ data }) {
  const [taxRatePct, setTaxRatePct] = React.useState<number>(21.5);
  const [editingTax, setEditingTax] = React.useState(false);
  const [taxInput, setTaxInput] = React.useState("21.5");

  // ── Revenue: use grandTotal (actual billed) ──────────────────────────────────
  const grossSales = (data.salesInvoices||[]).reduce((s,i)=>s+(i.grandTotal||i.total||0),0);

  // Sales Returns reduce revenue
  const salesReturnsTotal = (data.salesReturns||[]).filter(r=>r.type==="Sales").reduce((s,r)=>s+(r.amount||r.total||0),0);
  const netRevenue = Math.max(0, grossSales - salesReturnsTotal);

  // ── COGS ─────────────────────────────────────────────────────────────────────
  // Opening Stock value (inventory at cost × qty)
  const inventoryValue = (data.inventory||[]).reduce((s,p)=>s+getProductPV(p)*getProductQty(p),0);
  // Purchases (paid purchase invoices)
  const purchases = (data.purchaseInvoices||[]).reduce((s,i)=>s+(i.total||0),0);
  // Purchase Returns
  const purchaseReturnsTotal = (data.purchaseReturns||[]).filter(r=>r.type==="Purchase").reduce((s,r)=>s+(r.amount||r.total||0),0);
  const netPurchases = Math.max(0, purchases - purchaseReturnsTotal);
  // Simple COGS: Net Purchases (closing stock already in inventory value, so COGS ≈ netPurchases for a trading co.)
  const cogs = netPurchases;
  const grossProfit = netRevenue - cogs;
  const grossMarginPct = netRevenue>0?((grossProfit/netRevenue)*100).toFixed(1):0;

  // ── Operating Expenses (by category) ─────────────────────────────────────────
  const expCats = {};
  (data.expenses||[]).forEach(e=>{ expCats[e.category]=(expCats[e.category]||0)+e.amount; });
  // Depreciation from Fixed Assets
  const depreciationTotal = (data.fixedAssets||[]).reduce((s,fa)=>s+(fa.annualDepreciation||0),0);
  if (depreciationTotal>0) expCats["Depreciation"]=(expCats["Depreciation"]||0)+depreciationTotal;

  const totalOpEx = Object.values(expCats).reduce((s,v)=>s+v,0);
  const operatingIncome = grossProfit - totalOpEx; // EBIT

  // ── Other Income / Expense ───────────────────────────────────────────────────
  // Interest on loans (simple: sum loan amount × interest rate)
  const interestExpense = (data.loans||[]).reduce((s,l)=>s+(l.amount||0)*(Number(l.interest||0)/100),0);
  const ebt = operatingIncome - interestExpense; // Earnings Before Tax

  // ── Tax ──────────────────────────────────────────────────────────────────────
  const taxRate = taxRatePct / 100;
  const tax = Math.max(0, ebt * taxRate);
  const netIncome = ebt - tax;

  const Row = ({ label, val, indent, highlight, subtotal, section, negative }) => (
    <tr style={{ background:subtotal?T.surface:"transparent" }}>
      <td style={{ padding:"9px 14px", paddingLeft:indent?32:14, color:highlight?T.text:T.muted, fontWeight:subtotal?700:400, fontSize:subtotal?14:13 }}>{label}</td>
      <td style={{ padding:"9px 14px", textAlign:"right", fontWeight:subtotal?800:400,
        color: negative ? T.danger : (val>=0?(highlight||subtotal?T.success:T.muted):T.danger),
        fontSize:subtotal?14:13, fontFamily:T.mono }}>
        {negative ? `(${fmtBDT(Math.abs(val))})` : fmtBDT(Math.abs(val))}{val<0&&!negative?" (loss)":""}
      </td>
    </tr>
  );

  return (
    <div>
      <div style={{ fontSize:20, fontWeight:900, color:T.text, marginBottom:4 }}>📈 Income Statement</div>
      <div style={{ fontSize:12, color:T.muted, marginBottom:20 }}>For period ending {today} · All amounts in BDT (৳)</div>

      {/* KPIs */}
      <div className="stat-grid-4" style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12, marginBottom:20 }}>
        <StatCard icon="📊" label="Gross Revenue" value={fmtBDT(grossSales)} color={T.primary} glow={T.primaryGlow} />
        <StatCard icon="💚" label="Gross Profit" value={fmtBDT(grossProfit)} color={grossProfit>=0?T.success:T.danger} glow={grossProfit>=0?T.successGlow:T.dangerGlow} sub={`Margin: ${grossMarginPct}%`} />
        <StatCard icon="⚙️" label="Operating Income" value={fmtBDT(operatingIncome)} color={operatingIncome>=0?T.success:T.danger} glow={operatingIncome>=0?T.successGlow:T.dangerGlow} />
        <StatCard icon="💰" label="Net Income" value={fmtBDT(netIncome)} color={netIncome>=0?T.success:T.danger} glow={netIncome>=0?T.successGlow:T.dangerGlow} />
      </div>

      <div style={glassCard()}>
        <table style={{ width:"100%", borderCollapse:"collapse" }}>
          <thead>
            <tr>
              <th style={{ padding:"11px 14px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface }}>Description</th>
              <th style={{ padding:"11px 14px", fontSize:10, color:T.muted, textAlign:"right", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface }}>Amount (৳)</th>
            </tr>
          </thead>
          <tbody>
            {/* REVENUE */}
            <tr><td colSpan={2} style={{ padding:"10px 14px 4px", color:T.primary, fontWeight:800, fontSize:11, letterSpacing:1.5, textTransform:"uppercase" }}>REVENUE</td></tr>
            <Row label="Gross Sales" val={grossSales} indent />
            {salesReturnsTotal>0&&<Row label="Less: Sales Returns" val={salesReturnsTotal} indent negative />}
            <Row label="Net Revenue" val={netRevenue} highlight subtotal />

            {/* COGS */}
            <tr><td colSpan={2} style={{ padding:"12px 14px 4px", color:T.accent, fontWeight:800, fontSize:11, letterSpacing:1.5, textTransform:"uppercase" }}>COST OF GOODS SOLD</td></tr>
            <Row label="Total Purchases" val={purchases} indent />
            {purchaseReturnsTotal>0&&<Row label="Less: Purchase Returns" val={purchaseReturnsTotal} indent negative />}
            <Row label="Net Purchases (COGS)" val={cogs} indent negative />
            <Row label={`GROSS PROFIT  (Margin: ${grossMarginPct}%)`} val={grossProfit} highlight subtotal />

            {/* OPERATING EXPENSES */}
            <tr><td colSpan={2} style={{ padding:"12px 14px 4px", color:T.danger, fontWeight:800, fontSize:11, letterSpacing:1.5, textTransform:"uppercase" }}>OPERATING EXPENSES</td></tr>
            {Object.entries(expCats).map(([cat,amt])=>(
              <Row key={cat} label={cat} val={amt} indent negative />
            ))}
            <Row label="Total Operating Expenses" val={totalOpEx} negative subtotal />
            <Row label="OPERATING INCOME (EBIT)" val={operatingIncome} highlight subtotal />

            {/* OTHER INCOME/EXPENSES */}
            {interestExpense>0&&(<>
              <tr><td colSpan={2} style={{ padding:"12px 14px 4px", color:T.muted, fontWeight:800, fontSize:11, letterSpacing:1.5, textTransform:"uppercase" }}>OTHER INCOME / EXPENSE</td></tr>
              <Row label="Interest Expense (Loans)" val={interestExpense} indent negative />
              <Row label="EBT (Earnings Before Tax)" val={ebt} highlight subtotal />
            </>)}

            {/* TAX */}
            <tr>
              <td colSpan={2} style={{ padding:"12px 14px 4px" }}>
                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <span style={{ color:T.muted, fontWeight:800, fontSize:11, letterSpacing:1.5, textTransform:"uppercase" }}>INCOME TAX</span>
                  {editingTax ? (
                    <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                      <input
                        type="number" min={0} max={100} step={0.1}
                        value={taxInput}
                        onChange={e=>setTaxInput(e.target.value)}
                        style={{ width:70, background:T.surface, border:`1px solid ${T.primary}`, borderRadius:6, padding:"2px 7px", color:T.text, fontSize:12, outline:"none", fontFamily:T.mono }}
                        onKeyDown={e=>{ if(e.key==="Enter"){ const v=parseFloat(taxInput); if(!isNaN(v)&&v>=0&&v<=100){setTaxRatePct(v);} setEditingTax(false); } if(e.key==="Escape") setEditingTax(false); }}
                      />
                      <span style={{ color:T.muted, fontSize:12 }}>%</span>
                      <button onClick={()=>{ const v=parseFloat(taxInput); if(!isNaN(v)&&v>=0&&v<=100){setTaxRatePct(v);} setEditingTax(false); }} style={{ background:T.success+"22", border:`1px solid ${T.success}44`, borderRadius:6, padding:"2px 8px", fontSize:11, color:T.success, cursor:"pointer", fontWeight:700 }}>✓</button>
                      <button onClick={()=>setEditingTax(false)} style={{ background:"transparent", border:"none", color:T.dim, cursor:"pointer", fontSize:11 }}>✕</button>
                    </div>
                  ) : (
                    <button onClick={()=>{ setTaxInput(taxRatePct.toString()); setEditingTax(true); }} title="Click to edit tax rate" style={{ background:T.primary+"18", border:`1px solid ${T.primary}33`, borderRadius:6, padding:"2px 9px", fontSize:11, color:T.primary, cursor:"pointer", fontWeight:700 }}>
                      {taxRatePct.toFixed(1)}% ✏️
                    </button>
                  )}
                </div>
              </td>
            </tr>
            <Row label={`Income Tax (${taxRatePct.toFixed(1)}%)`} val={tax} indent negative />

            {/* NET INCOME */}
            <tr><td colSpan={2} style={{ padding:"6px 0", borderTop:`2px solid ${T.primary}44` }} /></tr>
            <tr style={{ background:T.surface }}>
              <td style={{ padding:"14px 16px", fontWeight:900, fontSize:17, color:T.text }}>NET INCOME</td>
              <td style={{ padding:"14px 16px", fontWeight:900, fontSize:20, textAlign:"right", color:netIncome>=0?T.success:T.danger, fontFamily:T.mono }}>{netIncome>=0?"":"-"}{fmtBDT(Math.abs(netIncome))}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// FINANCIAL STATEMENT
// ═══════════════════════════════════════════════════════════════════════════════

function FinancialStatement({ data }) {
  // ═══ ASSETS ══════════════════════════════════════════════════════════════════

  // Current Assets
  const cashInflow = (data.cashflows||[]).filter(c=>c.type==="Inflow").reduce((s,c)=>s+c.amount,0);
  const cashOutflow = (data.cashflows||[]).filter(c=>c.type==="Outflow").reduce((s,c)=>s+c.amount,0);
  const cashAndEquivalents = Math.max(0, cashInflow - cashOutflow);
  const accountsReceivable = (data.clients||[]).reduce((s,c)=>s+c.balance,0);
  const inventoryValue = (data.inventory||[]).reduce((s,p)=>s+getProductPV(p)*getProductQty(p),0);
  const totalCurrentAssets = cashAndEquivalents + accountsReceivable + inventoryValue;

  // Non-Current Assets (Fixed Assets net of depreciation)
  const faAssets = (data.fixedAssets||[]).filter(fa=>!fa.saleDate); // unsold assets
  const fixedAssetCost    = faAssets.reduce((s,fa)=>s+(fa.purchaseCost||0),0);
  const accumulatedDeprec = faAssets.reduce((s,fa)=>s+(fa.accumulatedDepreciation||0),0);
  const netFixedAssets    = fixedAssetCost - accumulatedDeprec;
  const totalNonCurrentAssets = Math.max(0, netFixedAssets);

  const totalAssets = totalCurrentAssets + totalNonCurrentAssets;

  // ═══ LIABILITIES ══════════════════════════════════════════════════════════════

  // Current Liabilities
  const accountsPayable = (data.suppliers||[]).reduce((s,sp)=>s+sp.balance,0);
  // Unearned or short-term items could go here; using AP for now
  const totalCurrentLiabilities = accountsPayable;

  // Non-Current Liabilities (Long-term loans)
  const longTermLoans = (data.loans||[]).filter(l=>l.status!=="Paid").reduce((s,l)=>s+(l.amount||0),0);
  const totalNonCurrentLiabilities = longTermLoans;

  const totalLiabilities = totalCurrentLiabilities + totalNonCurrentLiabilities;

  // ═══ EQUITY ══════════════════════════════════════════════════════════════════
  // Investments received
  const investmentsIn = (data.investments||[]).reduce((s,inv)=>s+(inv.amount||0),0);
  // Retained earnings = Net Income (from income statement logic)
  const grossSales = (data.salesInvoices||[]).reduce((s,i)=>s+(i.grandTotal||i.total||0),0);
  const cogs = (data.purchaseInvoices||[]).reduce((s,i)=>s+(i.total||0),0);
  const totalOpEx = (data.expenses||[]).reduce((s,e)=>s+e.amount,0) + (data.fixedAssets||[]).reduce((s,fa)=>s+(fa.annualDepreciation||0),0);
  const retainedEarnings = grossSales - cogs - totalOpEx;
  const ownerEquity = investmentsIn + Math.max(0, retainedEarnings);
  const totalEquity = ownerEquity;

  // Accounting equation check: Assets = Liabilities + Equity
  const liabPlusEquity = totalLiabilities + totalEquity;
  const isBalanced = Math.abs(totalAssets - liabPlusEquity) < 1;

  const SecHead = ({ label, color }) => (
    <tr style={{ background:T.surface }}>
      <td colSpan={2} style={{ padding:"10px 14px 5px 14px", color, fontWeight:800, fontSize:11, letterSpacing:1.5, textTransform:"uppercase" }}>{label}</td>
    </tr>
  );
  const Row = ({ label, val, bold, indent, color }) => (
    <tr>
      <td style={{ padding:"8px 14px", paddingLeft:indent||bold?14:30, color:bold?T.text:T.muted, fontWeight:bold?700:400, fontSize:13 }}>{label}</td>
      <td style={{ padding:"8px 14px", textAlign:"right", fontWeight:bold?800:400, color:color||(val>=0?T.muted:T.danger), fontFamily:T.mono, fontSize:bold?14:13 }}>{fmtBDT(val)}</td>
    </tr>
  );
  const Divider = () => <tr><td colSpan={2} style={{ padding:0, borderBottom:`1px solid ${T.border}` }} /></tr>;
  const TotalRow = ({ label, val, color }) => (
    <tr style={{ background:T.surface, borderTop:`2px solid ${color}44` }}>
      <td style={{ padding:"11px 14px", fontWeight:900, fontSize:14, color:T.text }}>{label}</td>
      <td style={{ padding:"11px 14px", textAlign:"right", fontWeight:900, fontSize:15, color, fontFamily:T.mono }}>{fmtBDT(val)}</td>
    </tr>
  );

  return (
    <div>
      <div style={{ fontSize:20, fontWeight:900, color:T.text, marginBottom:4 }}>🏦 Balance Sheet</div>
      <div style={{ fontSize:12, color:T.muted, marginBottom:16 }}>As of {today} · Assets = Liabilities + Equity</div>

      {/* Equation check banner */}
      <div style={{ ...glassCard(), padding:"10px 20px", marginBottom:18, display:"flex", justifyContent:"space-between", alignItems:"center", border:`1px solid ${isBalanced?T.success+"44":T.danger+"44"}`, background:isBalanced?T.success+"08":T.danger+"08" }}>
        <span style={{ fontSize:13, color:isBalanced?T.success:T.danger, fontWeight:700 }}>
          {isBalanced?"✅ Balance Sheet is Balanced":"⚠️ Out of Balance — check data"}
        </span>
        <span style={{ fontFamily:T.mono, fontSize:12, color:T.muted }}>
          Assets {fmtBDT(totalAssets)} = Liabilities {fmtBDT(totalLiabilities)} + Equity {fmtBDT(totalEquity)}
        </span>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
        {/* ASSETS */}
        <div style={glassCard()}>
          <div style={{ padding:"14px 20px", fontSize:14, fontWeight:800, color:T.primary, borderBottom:`1px solid ${T.border}` }}>ASSETS</div>
          <table style={{ width:"100%", borderCollapse:"collapse" }}>
            <tbody>
              <SecHead label="Current Assets" color={T.primary} />
              <Row label="Cash & Equivalents" val={cashAndEquivalents} />
              <Row label="Accounts Receivable (AR)" val={accountsReceivable} />
              <Row label="Inventory (at cost)" val={inventoryValue} />
              <Row label="Total Current Assets" val={totalCurrentAssets} bold color={T.primary} />
              <Divider />
              <SecHead label="Non-Current Assets" color={T.primary+"aa"} />
              {fixedAssetCost>0&&<Row label="Fixed Assets (at cost)" val={fixedAssetCost} />}
              {accumulatedDeprec>0&&<Row label="Less: Accumulated Depreciation" val={-accumulatedDeprec} color={T.danger} />}
              <Row label="Net Fixed Assets" val={netFixedAssets} bold color={netFixedAssets>=0?T.muted:T.danger} />
              <Row label="Total Non-Current Assets" val={totalNonCurrentAssets} bold color={T.primary+"aa"} />
              <Divider />
              <TotalRow label="TOTAL ASSETS" val={totalAssets} color={T.primary} />
            </tbody>
          </table>
        </div>

        {/* LIABILITIES & EQUITY */}
        <div style={glassCard()}>
          <div style={{ padding:"14px 20px", fontSize:14, fontWeight:800, color:T.accent, borderBottom:`1px solid ${T.border}` }}>LIABILITIES & EQUITY</div>
          <table style={{ width:"100%", borderCollapse:"collapse" }}>
            <tbody>
              <SecHead label="Current Liabilities" color={T.accent} />
              <Row label="Accounts Payable (AP)" val={accountsPayable} />
              <Row label="Total Current Liabilities" val={totalCurrentLiabilities} bold color={T.accent} />
              <Divider />
              <SecHead label="Non-Current Liabilities" color={T.accent+"aa"} />
              <Row label="Long-Term Loans" val={longTermLoans} />
              <Row label="Total Non-Current Liabilities" val={totalNonCurrentLiabilities} bold color={T.accent+"aa"} />
              <Row label="TOTAL LIABILITIES" val={totalLiabilities} bold color={T.danger} />
              <Divider />
              <SecHead label="Owner's Equity" color={T.purple} />
              <Row label="Investments Received" val={investmentsIn} />
              <Row label="Retained Earnings" val={retainedEarnings} color={retainedEarnings>=0?T.muted:T.danger} />
              <Row label="Total Equity" val={totalEquity} bold color={T.purple} />
              <Divider />
              <TotalRow label="TOTAL LIABILITIES + EQUITY" val={liabPlusEquity} color={isBalanced?T.success:T.danger} />
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Ratios */}
      <div style={{ ...glassCard(), padding:20, marginTop:16 }}>
        <div style={{ fontSize:13, fontWeight:800, color:T.text, marginBottom:14 }}>📊 Key Financial Ratios</div>
        <div className="stat-grid-4" style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12 }}>
          {[
            { label:"Current Ratio", val:totalCurrentLiabilities>0?(totalCurrentAssets/totalCurrentLiabilities).toFixed(2):"∞", sub:"Current Assets / Current Liab.", color:totalCurrentLiabilities>0&&totalCurrentAssets/totalCurrentLiabilities>=1?T.success:T.danger },
            { label:"Debt-to-Equity", val:totalEquity>0?(totalLiabilities/totalEquity).toFixed(2):"∞", sub:"Total Debt / Total Equity", color:T.accent },
            { label:"Gross Margin", val:grossSales>0?(((grossSales-cogs)/grossSales)*100).toFixed(1)+"%":"N/A", sub:"(Revenue - COGS) / Revenue", color:T.primary },
            { label:"Net Equity", val:fmtBDT(totalEquity), sub:"Assets − Liabilities", color:totalEquity>=0?T.success:T.danger },
          ].map(r=>(
            <div key={r.label} style={{ ...glassCard(), padding:14 }}>
              <div style={{ fontSize:10, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1.5, marginBottom:6 }}>{r.label}</div>
              <div style={{ fontSize:20, fontWeight:900, color:r.color, fontFamily:T.mono }}>{r.val}</div>
              <div style={{ fontSize:10, color:T.dim, marginTop:4 }}>{r.sub}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// FIXED ASSETS (Purchase · Sales · Depreciation)
// ═══════════════════════════════════════════════════════════════════════════════

const FA_CATEGORIES = ["Land & Building","Machinery & Equipment","Furniture & Fixtures","Vehicles","Computer & IT","Office Equipment","Other"];
const DEPR_METHODS  = ["Straight-Line (SLM)","Written Down Value (WDV)","Units of Production"];

function FixedAssets({ data, setData }) {
  const [activeTab, setActiveTab]   = useState("list");  // list | add | depreciation
  const [editAsset, setEditAsset]   = useState(null);

  const blankForm = {
    name:"", category:"Machinery & Equipment", purchaseDate:today,
    purchaseCost:"", usefulLifeYears:"5", salvageValue:"0",
    depreciationMethod:"Straight-Line (SLM)",
    saleDate:"", salePrice:"",
    notes:"",
  };
  const [form, setForm] = useState(blankForm);
  const setF = (k,v) => setForm(f=>({...f,[k]:v}));

  const assets = data.fixedAssets||[];

  // Compute depreciation for a given asset
  const computeDepr = (fa) => {
    const cost      = Number(fa.purchaseCost||0);
    const salvage   = Number(fa.salvageValue||0);
    const life      = Math.max(1, Number(fa.usefulLifeYears||5));
    if (fa.depreciationMethod==="Written Down Value (WDV)") {
      // rate = 1 - (salvage/cost)^(1/life)
      const rate = cost>salvage&&cost>0 ? 1 - Math.pow(salvage/cost, 1/life) : 0;
      return { annual: cost * rate, rate:(rate*100).toFixed(2), nbv: Math.max(salvage, cost - (fa.accumulatedDepreciation||0)) };
    }
    // SLM default
    const annual = (cost - salvage) / life;
    const nbv    = Math.max(salvage, cost - (fa.accumulatedDepreciation||0));
    return { annual, rate:((annual/cost)*100||0).toFixed(2), nbv };
  };

  const saveAsset = () => {
    if (!form.name||!form.purchaseCost) return;
    const cost    = Number(form.purchaseCost);
    const salvage = Number(form.salvageValue||0);
    const life    = Math.max(1,Number(form.usefulLifeYears||5));
    const annual  = form.depreciationMethod==="Straight-Line (SLM)"
      ? (cost-salvage)/life
      : cost*(1-Math.pow(salvage/Math.max(salvage,cost),1/life));
    const asset = {
      ...form,
      purchaseCost: cost, salvageValue: salvage, usefulLifeYears: life,
      salePrice: Number(form.salePrice||0),
      saleDate: form.saleDate||null,
      annualDepreciation: annual,
      accumulatedDepreciation: editAsset?.accumulatedDepreciation||0,
      id: editAsset?.id||Date.now(),
    };

    // Add cash flow entry for purchase (only on new asset)
    if (!editAsset) {
      const cf = { id:Date.now()+1, refId:asset.id, date:form.purchaseDate||today, type:"Outflow", category:"Fixed Asset Purchase", description:`${form.name} (${form.category})`, amount:cost };
      setData(d=>({...d, fixedAssets:[...(d.fixedAssets||[]), asset], cashflows:[...d.cashflows, cf]}));
    } else {
      setData(d=>({...d, fixedAssets:(d.fixedAssets||[]).map(fa=>fa.id===editAsset.id?asset:fa)}));
      setEditAsset(null);
    }
    setForm(blankForm);
    setActiveTab("list");
  };

  const recordSale = (faId) => {
    const fa = assets.find(a=>a.id===faId);
    if (!fa) return;
    const salePrice = Number(window.prompt(`Enter sale price for "${fa.name}":`, fa.purchaseCost||0));
    if (!salePrice&&salePrice!==0) return;
    const saleDate  = window.prompt("Enter sale date (YYYY-MM-DD):", today)||today;
    const nbv       = Math.max(0, fa.purchaseCost - (fa.accumulatedDepreciation||0));
    const gainLoss  = salePrice - nbv;
    const saleRefId = `FA-SALE-${faId}`;
    const cf = { id:Date.now(), refId:saleRefId, date:saleDate, type:"Inflow", category:"Fixed Asset Sale", description:`${fa.name} sold (G/L: ${fmtBDT(gainLoss)})`, amount:salePrice };
    setData(d=>({
      ...d,
      fixedAssets:(d.fixedAssets||[]).map(a=>a.id===faId?{...a,saleDate,salePrice,gainLoss}:a),
      // Remove any prior sale entry for this asset (re-selling/correcting) before adding the new one
      cashflows:[...d.cashflows.filter(c=>c.refId!==saleRefId),cf],
    }));
  };

  const runDepreciation = (faId) => {
    setData(d=>({
      ...d,
      fixedAssets:(d.fixedAssets||[]).map(fa=>{
        if (fa.id!==faId||fa.saleDate) return fa;
        const { annual } = computeDepr(fa);
        const newAcc = Math.min(fa.purchaseCost-fa.salvageValue, (fa.accumulatedDepreciation||0)+annual);
        return {...fa, accumulatedDepreciation:newAcc};
      }),
    }));
  };

  const deleteAsset = (id) => {
    if (!window.confirm("Delete this fixed asset?")) return;
    setData(d=>({
      ...d,
      fixedAssets:(d.fixedAssets||[]).filter(fa=>fa.id!==id),
      cashflows:d.cashflows.filter(c=>c.refId!==id && c.refId!==`FA-SALE-${id}`),
    }));
  };

  const totalCost  = assets.reduce((s,fa)=>s+(fa.purchaseCost||0),0);
  const totalDeprec= assets.reduce((s,fa)=>s+(fa.accumulatedDepreciation||0),0);
  const totalNBV   = Math.max(0, totalCost - totalDeprec);
  const totalAnnualDeprec = assets.filter(fa=>!fa.saleDate).reduce((s,fa)=>s+(fa.annualDepreciation||0),0);

  const thStyle = { padding:"10px 14px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface, whiteSpace:"nowrap" };

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:20, flexWrap:"wrap", gap:10 }}>
        <div>
          <div style={{ fontSize:22, fontWeight:900, color:T.text }}>🏗 Fixed Assets Register</div>
          <div style={{ fontSize:12, color:T.muted, marginTop:2 }}>Purchase · Depreciation · Sales · NBV Tracking</div>
        </div>
        <button style={btn(T.primary)} onClick={()=>{setForm(blankForm);setEditAsset(null);setActiveTab("add");}}>+ Add Fixed Asset</button>
      </div>

      {/* KPIs */}
      <div className="stat-grid-4" style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12, marginBottom:20 }}>
        <StatCard icon="🏗" label="Total Assets (Cost)" value={fmtBDT(totalCost)} color={T.primary} glow={T.primaryGlow} sub={`${assets.length} assets`} />
        <StatCard icon="📉" label="Accumulated Depreciation" value={fmtBDT(totalDeprec)} color={T.danger} glow={T.dangerGlow} />
        <StatCard icon="💎" label="Net Book Value (NBV)" value={fmtBDT(totalNBV)} color={T.success} glow={T.successGlow} />
        <StatCard icon="⏬" label="Annual Depreciation" value={fmtBDT(totalAnnualDeprec)} color={T.accent} glow={T.accentGlow} sub="charged per year" />
      </div>

      {/* Tabs */}
      <div style={{ display:"flex", gap:8, marginBottom:16 }}>
        <button style={pill(activeTab==="list")} onClick={()=>setActiveTab("list")}>📋 Asset Register</button>
        <button style={pill(activeTab==="depreciation",T.accent)} onClick={()=>setActiveTab("depreciation")}>📉 Depreciation Schedule</button>
        {activeTab==="add"&&<button style={pill(true,T.success)}>➕ {editAsset?"Edit":"New"} Asset</button>}
      </div>

      {/* ── ADD / EDIT FORM ── */}
      {activeTab==="add" && (
        <div style={{ ...glassCard(), padding:24, marginBottom:16 }}>
          <div style={{ fontSize:15, fontWeight:800, color:T.text, marginBottom:16 }}>{editAsset?"✏️ Edit":"➕ New"} Fixed Asset</div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:12 }}>
            <Field label="Asset Name *"><input style={inp()} value={form.name} onChange={e=>setF("name",e.target.value)} placeholder="e.g. Sewing Machine A1" /></Field>
            <Field label="Category">
              <select style={sel()} value={form.category} onChange={e=>setF("category",e.target.value)}>
                {FA_CATEGORIES.map(c=><option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Purchase Date"><input style={inp()} type="date" value={form.purchaseDate} onChange={e=>setF("purchaseDate",e.target.value)} /></Field>
            <Field label="Purchase Cost ৳ *"><input style={inp()} type="number" value={form.purchaseCost} onChange={e=>setF("purchaseCost",e.target.value)} placeholder="0" /></Field>
            <Field label="Salvage Value ৳"><input style={inp()} type="number" value={form.salvageValue} onChange={e=>setF("salvageValue",e.target.value)} placeholder="0" /></Field>
            <Field label="Useful Life (Years)"><input style={inp()} type="number" value={form.usefulLifeYears} onChange={e=>setF("usefulLifeYears",e.target.value)} min="1" /></Field>
            <Field label="Depreciation Method">
              <select style={sel()} value={form.depreciationMethod} onChange={e=>setF("depreciationMethod",e.target.value)}>
                {DEPR_METHODS.map(m=><option key={m}>{m}</option>)}
              </select>
            </Field>
            <Field label="Notes"><input style={inp()} value={form.notes} onChange={e=>setF("notes",e.target.value)} placeholder="Optional..." /></Field>
          </div>
          {/* Preview */}
          {Number(form.purchaseCost)>0&&(
            <div style={{ marginTop:14, padding:"10px 16px", background:T.primary+"10", borderRadius:8, border:`1px solid ${T.primary}30`, fontSize:12, color:T.muted, display:"flex", gap:24 }}>
              <span>Cost: <b style={{ color:T.text }}>{fmtBDT(Number(form.purchaseCost))}</b></span>
              <span>Annual Depreciation: <b style={{ color:T.accent }}>{fmtBDT((Number(form.purchaseCost)-Number(form.salvageValue||0))/Math.max(1,Number(form.usefulLifeYears||5)))}</b></span>
              <span>Method: <b style={{ color:T.primary }}>{form.depreciationMethod}</b></span>
            </div>
          )}
          <div style={{ display:"flex", gap:10, marginTop:16 }}>
            <button style={btn(T.success)} onClick={saveAsset} disabled={!form.name||!form.purchaseCost}>💾 Save Asset</button>
            <button style={btn(T.dim,true)} onClick={()=>{setActiveTab("list");setEditAsset(null);}}>Cancel</button>
          </div>
        </div>
      )}

      {/* ── ASSET REGISTER ── */}
      {activeTab==="list" && (
        <div style={glassCard()}>
          <div className="table-wrap" style={{ overflowX:"auto" }}>
            <table style={{ width:"100%", borderCollapse:"collapse", minWidth:950 }}>
              <thead>
                <tr>
                  {["Asset Name","Category","Purchase Date","Cost","Salvage","Acc. Depr.","NBV","Status","Actions"].map(h=>(
                    <th key={h} style={thStyle}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {assets.length===0&&<tr><td colSpan={9} style={{ padding:24, textAlign:"center", color:T.dim }}>No fixed assets recorded yet. Click "Add Fixed Asset" to begin.</td></tr>}
                {assets.map(fa=>{
                  const { nbv } = computeDepr(fa);
                  const accDepr = fa.accumulatedDepreciation||0;
                  const isSold  = !!fa.saleDate;
                  const fullyDepr = !isSold && accDepr>=(fa.purchaseCost-fa.salvageValue-1);
                  return (
                    <tr key={fa.id} style={{ borderBottom:`1px solid ${T.border}` }}
                      onMouseEnter={e=>e.currentTarget.style.background=T.cardHover}
                      onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                      <td style={{ padding:"11px 14px" }}>
                        <div style={{ fontWeight:700, color:T.text }}>{fa.name}</div>
                        <div style={{ fontSize:10, color:T.dim }}>{fa.notes||""}</div>
                      </td>
                      <td style={{ padding:"11px 14px" }}><Badge color={T.primary}>{fa.category}</Badge></td>
                      <td style={{ padding:"11px 14px", color:T.muted, fontSize:12 }}>{fa.purchaseDate}</td>
                      <td style={{ padding:"11px 14px", fontFamily:T.mono, fontWeight:700, color:T.text }}>{fmtBDT(fa.purchaseCost)}</td>
                      <td style={{ padding:"11px 14px", fontFamily:T.mono, color:T.dim }}>{fmtBDT(fa.salvageValue)}</td>
                      <td style={{ padding:"11px 14px", fontFamily:T.mono, color:T.danger }}>{fmtBDT(accDepr)}</td>
                      <td style={{ padding:"11px 14px", fontFamily:T.mono, fontWeight:700, color:nbv>0?T.success:T.dim }}>{fmtBDT(nbv)}</td>
                      <td style={{ padding:"11px 14px" }}>
                        {isSold
                          ? <Badge color={T.muted}>Sold</Badge>
                          : fullyDepr
                            ? <Badge color={T.dim}>Fully Depr.</Badge>
                            : <Badge color={T.success}>Active</Badge>}
                      </td>
                      <td style={{ padding:"11px 14px" }}>
                        <div style={{ display:"flex", gap:5, flexWrap:"wrap" }}>
                          {!isSold&&<button style={btn(T.accent,true,true)} onClick={()=>runDepreciation(fa.id)} title="Run 1-year depreciation">📉</button>}
                          {!isSold&&<button style={btn(T.success,true,true)} onClick={()=>recordSale(fa.id)} title="Record sale">💰</button>}
                          <button style={btn(T.primary,true,true)} onClick={()=>{setForm({...fa,purchaseCost:String(fa.purchaseCost),salvageValue:String(fa.salvageValue||0),usefulLifeYears:String(fa.usefulLifeYears||5)});setEditAsset(fa);setActiveTab("add");}}>✏</button>
                          <button style={btn(T.danger,true,true)} onClick={()=>deleteAsset(fa.id)}>🗑</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── DEPRECIATION SCHEDULE ── */}
      {activeTab==="depreciation" && (
        <div style={glassCard()}>
          <div style={{ padding:"14px 20px", borderBottom:`1px solid ${T.border}`, fontSize:14, fontWeight:800, color:T.accent }}>📉 Depreciation Schedule</div>
          <div className="table-wrap" style={{ overflowX:"auto" }}>
            <table style={{ width:"100%", borderCollapse:"collapse", minWidth:800 }}>
              <thead>
                <tr>
                  {["Asset","Category","Method","Cost","Salvage","Life","Annual Depr.","Acc. Depr.","NBV","Rate %"].map(h=>(
                    <th key={h} style={thStyle}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {assets.filter(fa=>!fa.saleDate).length===0&&<tr><td colSpan={10} style={{ padding:20, textAlign:"center", color:T.dim }}>No active assets</td></tr>}
                {assets.filter(fa=>!fa.saleDate).map(fa=>{
                  const { annual, rate, nbv } = computeDepr(fa);
                  const acc = fa.accumulatedDepreciation||0;
                  return (
                    <tr key={fa.id} style={{ borderBottom:`1px solid ${T.border}` }} onMouseEnter={e=>e.currentTarget.style.background=T.cardHover} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                      <td style={{ padding:"10px 14px", fontWeight:700, color:T.text }}>{fa.name}</td>
                      <td style={{ padding:"10px 14px" }}><Badge color={T.primary}>{fa.category}</Badge></td>
                      <td style={{ padding:"10px 14px", color:T.muted, fontSize:11 }}>{fa.depreciationMethod}</td>
                      <td style={{ padding:"10px 14px", fontFamily:T.mono, color:T.text }}>{fmtBDT(fa.purchaseCost)}</td>
                      <td style={{ padding:"10px 14px", fontFamily:T.mono, color:T.dim }}>{fmtBDT(fa.salvageValue)}</td>
                      <td style={{ padding:"10px 14px", color:T.muted }}>{fa.usefulLifeYears} yrs</td>
                      <td style={{ padding:"10px 14px", fontFamily:T.mono, fontWeight:700, color:T.accent }}>{fmtBDT(annual)}</td>
                      <td style={{ padding:"10px 14px", fontFamily:T.mono, color:T.danger }}>{fmtBDT(acc)}</td>
                      <td style={{ padding:"10px 14px", fontFamily:T.mono, fontWeight:700, color:nbv>0?T.success:T.dim }}>{fmtBDT(nbv)}</td>
                      <td style={{ padding:"10px 14px", color:T.accent, fontFamily:T.mono }}>{rate}%</td>
                    </tr>
                  );
                })}
                {/* Total row */}
                {assets.filter(fa=>!fa.saleDate).length>0&&(
                  <tr style={{ background:T.surface, borderTop:`2px solid ${T.accent}44` }}>
                    <td colSpan={6} style={{ padding:"11px 14px", fontWeight:800, color:T.text }}>TOTAL</td>
                    <td style={{ padding:"11px 14px", fontFamily:T.mono, fontWeight:900, color:T.accent }}>{fmtBDT(totalAnnualDeprec)}</td>
                    <td style={{ padding:"11px 14px", fontFamily:T.mono, fontWeight:900, color:T.danger }}>{fmtBDT(totalDeprec)}</td>
                    <td style={{ padding:"11px 14px", fontFamily:T.mono, fontWeight:900, color:T.success }}>{fmtBDT(totalNBV)}</td>
                    <td></td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div style={{ padding:"12px 20px", fontSize:12, color:T.dim, borderTop:`1px solid ${T.border}` }}>
            💡 Click 📉 on an asset in the Register tab to record 1 year of depreciation. Annual Depreciation flows into Income Statement as an operating expense.
          </div>
        </div>
      )}
    </div>
  );
}



function Clients({ data, setData }) {
  const [show, setShow] = useState(false);
  const [editClient, setEditClient] = useState(null);
  const SUPPLIES_TYPES = ["Product","Accessories","Tech","Others"];
  const PRODUCT_CATS = Object.keys(CATEGORIES);
  const blankForm = { shopName:"", supplierName:"", suppliesType:"Product", productCategory:"Apparel", proprietor:"", contactNo:"", email:"", address:"", creditLimit:5000 };
  const [form, setForm] = useState(blankForm);

  const save = () => {
    const newClient = { ...form, id:Date.now(), name:form.shopName, balance:0, credit:Number(form.creditLimit), totalInvoiced:0, totalPaid:0, lastPaymentDate:"", lastSalesDate:"", nextPaymentDate:"", ledger:[] };
    setData(d=>({...d, clients:[...d.clients, newClient]}));
    setShow(false);
    setForm(blankForm);
  };

  const saveEdit = () => {
    setData(d=>({...d, clients:d.clients.map(c=>c.id===editClient.id?{...editClient,name:editClient.shopName,credit:Number(editClient.creditLimit)}:c)}));
    setEditClient(null);
  };

  const ClientFormFields = ({ vals, setVals }) => (
    <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
        <Field label="Shop Name *"><input style={inp()} value={vals.shopName} onChange={e=>setVals(v=>({...v,shopName:e.target.value}))} placeholder="Shop/Company Name" /></Field>
        <Field label="Supplier Name"><input style={inp()} value={vals.supplierName||""} onChange={e=>setVals(v=>({...v,supplierName:e.target.value}))} placeholder="Supplier (optional)" /></Field>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
        <Field label="Supplies Type">
          <select style={sel()} value={vals.suppliesType} onChange={e=>setVals(v=>({...v,suppliesType:e.target.value}))}>
            {SUPPLIES_TYPES.map(t=><option key={t}>{t}</option>)}
          </select>
        </Field>
        <Field label="Product Categories">
          <select style={sel()} value={vals.productCategory} onChange={e=>setVals(v=>({...v,productCategory:e.target.value}))}>
            {PRODUCT_CATS.map(c=><option key={c}>{c}</option>)}
          </select>
        </Field>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
        <Field label="Proprietor"><input style={inp()} value={vals.proprietor||""} onChange={e=>setVals(v=>({...v,proprietor:e.target.value}))} /></Field>
        <Field label="Contact No"><input style={inp()} value={vals.contactNo||vals.phone||""} onChange={e=>setVals(v=>({...v,contactNo:e.target.value}))} /></Field>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
        <Field label="Email"><input style={inp()} value={vals.email||""} onChange={e=>setVals(v=>({...v,email:e.target.value}))} /></Field>
        <Field label="Credit Limit ৳"><input style={inp()} type="number" value={vals.creditLimit||vals.credit||5000} onChange={e=>setVals(v=>({...v,creditLimit:e.target.value}))} /></Field>
      </div>
      <Field label="Address"><input style={inp()} value={vals.address||""} onChange={e=>setVals(v=>({...v,address:e.target.value}))} /></Field>
    </div>
  );

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
        <div style={{ fontSize:20, fontWeight:900, color:T.text }}>👥 Client Management</div>
        <button style={btn()} onClick={()=>setShow(true)}>+ Add Client</button>
      </div>
      <div style={glassCard()}>
        <div className="table-wrap" style={{ overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse" }}>
            <thead><tr>{["ID","Shop Name","Supplier Name","Supplies Type","Category","Proprietor","Contact","Email","Address","Balance","Credit Limit","Status"].map(h=><th key={h} style={{ padding:"11px 14px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface, whiteSpace:"nowrap" }}>{h}</th>)}</tr></thead>
            <tbody>
              {data.clients.map(c=>(
                <tr key={c.id} style={{ borderBottom:`1px solid ${T.border}` }} onMouseEnter={e=>e.currentTarget.style.background=T.cardHover} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                  <td style={{ padding:"11px 14px" }}><span style={{ fontFamily:T.mono, fontSize:11, color:T.dim }}>#{c.id}</span></td>
                  <td style={{ padding:"11px 14px", fontWeight:700, color:T.text }}>{c.shopName||c.name}</td>
                  <td style={{ padding:"11px 14px", color:T.muted, fontSize:13 }}>{c.supplierName||"—"}</td>
                  <td style={{ padding:"11px 14px" }}><Badge color={T.primary}>{c.suppliesType||"—"}</Badge></td>
                  <td style={{ padding:"11px 14px", color:T.muted, fontSize:13 }}>{c.productCategory||"—"}</td>
                  <td style={{ padding:"11px 14px", color:T.muted, fontSize:13 }}>{c.proprietor||"—"}</td>
                  <td style={{ padding:"11px 14px", color:T.muted, fontSize:13 }}>{c.contactNo||c.phone||"—"}</td>
                  <td style={{ padding:"11px 14px", color:T.muted, fontSize:12 }}>{c.email||"—"}</td>
                  <td style={{ padding:"11px 14px", color:T.dim, fontSize:12, maxWidth:120, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{c.address||"—"}</td>
                  <td style={{ padding:"11px 14px", color:c.balance>0?T.danger:T.success, fontWeight:700, fontFamily:T.mono }}>{fmtBDT(c.balance)}</td>
                  <td style={{ padding:"11px 14px", fontFamily:T.mono, fontSize:13 }}>{fmtBDT(c.creditLimit||c.credit)}</td>
                  <td style={{ padding:"11px 14px" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:5 }}>
                      <StatusBadge status={c.balance>(c.creditLimit||c.credit||0)*0.8?"Over Limit":"Active"} />
                      <button style={btn(T.dim,true,true)} onClick={()=>setEditClient({...c,creditLimit:c.creditLimit||c.credit||5000})}>✏</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Client Modal */}
      {show && (
        <div style={{ position:"fixed", inset:0, background:"#000000bb", display:"flex", alignItems:"center", justifyContent:"center", zIndex:999 }} onClick={e=>e.target===e.currentTarget&&setShow(false)}>
          <div style={{ ...glassCard(), padding:28, width:"min(620px,95vw)", maxHeight:"90vh", overflowY:"auto" }}>
            <div style={{ fontSize:18, fontWeight:700, color:T.text, marginBottom:18 }}>👥 Add Client</div>
            <ClientFormFields vals={form} setVals={setForm} />
            <div style={{ display:"flex", gap:10, justifyContent:"flex-end", marginTop:20 }}>
              <button style={btn(T.dim,true)} onClick={()=>setShow(false)}>Cancel</button>
              <button style={btn()} onClick={save} disabled={!form.shopName}>Add Client</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Client Modal */}
      {editClient && (
        <div style={{ position:"fixed", inset:0, background:"#000000cc", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1060, padding:16 }} onClick={e=>e.target===e.currentTarget&&setEditClient(null)}>
          <div style={{ ...glassCard(), padding:28, width:"min(620px,95vw)", maxHeight:"90vh", overflowY:"auto" }}>
            <div style={{ fontSize:17, fontWeight:800, color:T.text, marginBottom:18 }}>✏ Edit Client</div>
            <ClientFormFields vals={editClient} setVals={setEditClient} />
            <div style={{ display:"flex", gap:10, justifyContent:"flex-end", marginTop:20 }}>
              <button style={btn(T.dim,true)} onClick={()=>setEditClient(null)}>Cancel</button>
              <button style={btn(T.success)} onClick={saveEdit}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// SUPPLIERS — with Purchase Summary + Ledger
// ═══════════════════════════════════════════════════════════════════════════════

function SuppliersView({ data, setData }) {
  const [activeTab, setActiveTab] = useState("list"); // "list" | "summary"
  const [show, setShow] = useState(false);
  const [editSupplier, setEditSupplier] = useState(null);
  const [search, setSearch] = useState("");
  const [filterBalance, setFilterBalance] = useState("");
  const [sortField, setSortField] = useState("name");
  const [sortDir, setSortDir] = useState("asc");
  const [form, setForm] = useState({ shopName:"", proprietor:"", contactNo:"", email:"", address:"", creditLimit:0, terms:"Net 30" });

  const todayStr = new Date().toISOString().split("T")[0];
  const weekStart = new Date(); weekStart.setDate(weekStart.getDate()-6);
  const weekStartStr = weekStart.toISOString().split("T")[0];
  const monthStart = new Date(); monthStart.setDate(1);
  const monthStartStr = monthStart.toISOString().split("T")[0];
  const yearStart = new Date(); yearStart.setMonth(0,1);
  const yearStartStr = yearStart.toISOString().split("T")[0];

  // Purchase summary stats from purchaseInvoices and purchaseOrders
  const allPurchases = [...(data.purchaseInvoices||[]), ...(data.purchaseOrders||[])];
  const sumAmt = arr => arr.reduce((s,i)=>s+Number(i.grandTotal||i.total||0),0);
  const dailyPurchase = sumAmt(allPurchases.filter(i=>i.date===todayStr));
  const weeklyPurchase = sumAmt(allPurchases.filter(i=>i.date>=weekStartStr));
  const monthlyPurchase = sumAmt(allPurchases.filter(i=>i.date>=monthStartStr));
  const yearlyPurchase = sumAmt(allPurchases.filter(i=>i.date>=yearStartStr));

  // Monthly chart data (last 6 months)
  const last6Months = Array.from({length:6},(_,i)=>{ const d=new Date(); d.setMonth(d.getMonth()-5+i); return { key:`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`, label:d.toLocaleString("default",{month:"short"})+" "+d.getFullYear().toString().slice(2) }; });
  const monthlyChartData = last6Months.map(m=>({ month:m.label, amount:sumAmt(allPurchases.filter(i=>(i.date||"").startsWith(m.key))) }));

  // By supplier chart
  const supplierMap = {};
  allPurchases.forEach(p=>{ const k=p.supplier||"Other"; supplierMap[k]=(supplierMap[k]||0)+Number(p.grandTotal||p.total||0); });
  const supplierChartData = Object.entries(supplierMap).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([name,amount])=>({name,amount}));
  const CHART_COLORS = [T.accent, T.primary, T.success, T.purple, T.warning];

  const save = () => {
    setData(d=>({...d, suppliers:[...d.suppliers,{...form,id:Date.now(),balance:0,ledger:[]}]}));
    setShow(false);
    setForm({ shopName:"", proprietor:"", contactNo:"", email:"", address:"", creditLimit:0, terms:"Net 30" });
  };

  const handleEditSave = updated => {
    setData(d=>({...d, suppliers:d.suppliers.map(s=>s.id===updated.id?updated:s)}));
    setEditSupplier(null);
  };

  const toggleSort = field => {
    if (sortField===field) setSortDir(d=>d==="asc"?"desc":"asc");
    else { setSortField(field); setSortDir("asc"); }
  };

  const filtered = data.suppliers.filter(s=>{
    const q=search.toLowerCase();
    const matchS=!q||(s.name||"").toLowerCase().includes(q)||(s.email||"").toLowerCase().includes(q)||(s.phone||"").includes(q);
    const matchB=!filterBalance||(filterBalance==="due"&&s.balance>0)||(filterBalance==="clear"&&s.balance<=0);
    return matchS&&matchB;
  }).sort((a,b)=>{
    let av,bv;
    if (sortField==="name"){av=a.name||"";bv=b.name||"";}
    else if (sortField==="balance"){av=a.balance||0;bv=b.balance||0;}
    else {av=a[sortField]||"";bv=b[sortField]||"";}
    if (typeof av==="string") return sortDir==="asc"?av.localeCompare(bv):bv.localeCompare(av);
    return sortDir==="asc"?av-bv:bv-av;
  });

  const totalBalance = data.suppliers.reduce((s,sp)=>s+sp.balance,0);
  const totalPurchasedAll = sumAmt(allPurchases);

  const thStyle = { padding:"11px 14px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface, whiteSpace:"nowrap", cursor:"pointer", userSelect:"none" };

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:16 }}>
        <div>
          <div style={{ fontSize:22, fontWeight:900, color:T.text }}>🏭 Supplier Management</div>
          <div style={{ fontSize:13, color:T.muted, marginTop:2 }}>Supplier directory & purchase summary · See Accounts Payable for ledger & payments</div>
        </div>
        <div style={{ display:"flex", gap:8 }}>
          {["list","summary"].map(tab=>(
            <button key={tab} style={pill(activeTab===tab, T.primary)} onClick={()=>setActiveTab(tab)}>
              {tab==="list"?"📋 Supplier List":"📊 Purchase Summary"}
            </button>
          ))}
          <button style={btn()} onClick={()=>setShow(true)}>+ Add Supplier</button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="stat-grid-4" style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12, marginBottom:16 }}>
        <StatCard label="Total Payable" value={fmtBDT(totalBalance)} color={totalBalance>0?T.accent:T.success} glow={T.accentGlow} icon="⏳" />
        <StatCard label="Total Purchased" value={fmtBDT(totalPurchasedAll)} color={T.primary} glow={T.primaryGlow} icon="📦" />
        <StatCard label="Total Suppliers" value={data.suppliers.length} color={T.purple} glow={T.purple+"20"} icon="🏭" />
        <StatCard label="With Balance Due" value={data.suppliers.filter(s=>s.balance>0).length} color={T.danger} glow={T.dangerGlow} icon="🔴" />
      </div>

      {/* ── TAB: SUPPLIER LIST ─────────────────────────────────────────── */}
      {activeTab==="list" && (
        <>
          <div style={{ ...glassCard(), padding:"12px 16px", marginBottom:14, display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
            <input style={{ ...inp(), width:240 }} placeholder="🔍 Search supplier, email, phone..." value={search} onChange={e=>setSearch(e.target.value)} />
            <select style={{ ...sel(), width:160 }} value={filterBalance} onChange={e=>setFilterBalance(e.target.value)}>
              <option value="">All Balances</option>
              <option value="due">Has Balance Due</option>
              <option value="clear">Cleared</option>
            </select>
            {(search||filterBalance)&&<button style={btn(T.danger,true,true)} onClick={()=>{setSearch("");setFilterBalance("");}}>✕ Clear</button>}
            <span style={{ fontSize:12, color:T.dim, marginLeft:"auto" }}>{filtered.length} of {data.suppliers.length} supplier{data.suppliers.length!==1?"s":""}</span>
          </div>

          <div style={glassCard()}>
            <div className="table-wrap" style={{ overflowX:"auto" }}>
              <table style={{ width:"100%", borderCollapse:"collapse", minWidth:900 }}>
                <thead>
                  <tr>
                    {[
                      {field:"id",label:"Supplier ID"},
                      {field:"shopName",label:"Shop Name"},
                      {field:"proprietor",label:"Proprietor"},
                      {field:"contactNo",label:"Contact No"},
                      {field:"email",label:"Email"},
                      {field:"address",label:"Address"},
                      {field:"balance",label:"Balance Due"},
                      {field:null,label:"Actions"},
                    ].map(({field,label})=>(
                      <th key={label} onClick={field?()=>toggleSort(field):undefined} style={{ ...thStyle, cursor:field?"pointer":"default", color:field&&sortField===field?T.primary:T.muted }}>
                        <span style={{ display:"inline-flex", alignItems:"center", gap:4 }}>{label}{field&&<SortIcon dir={sortField===field?sortDir:null}/>}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.length===0&&<tr><td colSpan={8} style={{ padding:24, textAlign:"center", color:T.dim }}>No suppliers found</td></tr>}
                  {filtered.map(s=>{
                    // Get purchase totals for this supplier
                    const supplierPurchases = allPurchases.filter(p=>p.supplier===s.name);
                    const totalPurchased = sumAmt(supplierPurchases);
                    return (
                      <tr key={s.id} style={{ borderBottom:`1px solid ${T.border}` }}
                        onMouseEnter={e=>e.currentTarget.style.background=T.cardHover}
                        onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                        <td style={{ padding:"11px 14px" }}><span style={{ fontFamily:T.mono, fontSize:11, color:T.dim }}>#{s.id}</span></td>
                        <td style={{ padding:"11px 14px" }}>
                          <div style={{ fontWeight:700, color:T.text }}>{s.shopName||s.name}</div>
                          {totalPurchased>0&&<div style={{ fontSize:11, color:T.dim }}>Purchased: {fmtBDT(totalPurchased)}</div>}
                        </td>
                        <td style={{ padding:"11px 14px" }}><span style={{ color:T.muted, fontSize:13 }}>{s.proprietor||"—"}</span></td>
                        <td style={{ padding:"11px 14px" }}><span style={{ color:T.muted }}>{s.contactNo||s.phone||"—"}</span></td>
                        <td style={{ padding:"11px 14px" }}><span style={{ color:T.dim, fontSize:11 }}>{s.email||"—"}</span></td>
                        <td style={{ padding:"11px 14px", color:T.dim, fontSize:12, maxWidth:150, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{s.address||"—"}</td>
                        <td style={{ padding:"11px 14px" }}>
                          <div style={{ fontFamily:T.mono, fontWeight:800, color:s.balance>0?T.accent:T.success, fontSize:13 }}>{fmtBDT(s.balance)}</div>
                          {s.balance<=0&&<div style={{ fontSize:10, color:T.success }}>Cleared ✓</div>}
                        </td>
                        <td style={{ padding:"11px 14px" }}>
                          <div style={{ display:"flex", gap:5 }}>
                            <button style={btn(T.dim,true,true)} onClick={()=>setEditSupplier({...s})} title="Edit">✏</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ── TAB: PURCHASE SUMMARY ─────────────────────────────────────── */}
      {activeTab==="summary" && (
        <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
          {/* Period KPIs */}
          <div className="stat-grid-4" style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12 }}>
            {[
              { label:"Today's Purchase", val:fmtBDT(dailyPurchase), color:T.primary, glow:T.primaryGlow, icon:"📅" },
              { label:"Weekly Purchase", val:fmtBDT(weeklyPurchase), color:T.success, glow:T.successGlow, icon:"📆" },
              { label:"Monthly Purchase", val:fmtBDT(monthlyPurchase), color:T.accent, glow:T.accentGlow, icon:"🗓" },
              { label:"Yearly Purchase", val:fmtBDT(yearlyPurchase), color:T.purple, glow:T.purple+"20", icon:"📊" },
            ].map(k=><StatCard key={k.label} icon={k.icon} label={k.label} value={k.val} color={k.color} glow={k.glow} />)}
          </div>

          {/* Charts */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
            <div style={{ ...glassCard(), padding:20 }}>
              <div style={{ fontSize:14, fontWeight:800, color:T.text, marginBottom:14 }}>📆 Monthly Purchase (Last 6 Months)</div>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={monthlyChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={T.border} />
                  <XAxis dataKey="month" tick={{ fill:T.muted, fontSize:10 }} />
                  <YAxis tick={{ fill:T.muted, fontSize:10 }} tickFormatter={v=>"৳"+v.toLocaleString()} width={65} />
                  <Tooltip contentStyle={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:8, fontSize:12 }} formatter={v=>[fmtBDT(v),"Purchase"]} />
                  <Bar dataKey="amount" fill={T.accent} radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div style={{ ...glassCard(), padding:20 }}>
              <div style={{ fontSize:14, fontWeight:800, color:T.text, marginBottom:14 }}>🏭 Purchase by Supplier (Top 5)</div>
              {supplierChartData.length>0?(
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={supplierChartData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke={T.border} />
                    <XAxis type="number" tick={{ fill:T.muted, fontSize:9 }} tickFormatter={v=>"৳"+v.toLocaleString()} />
                    <YAxis type="category" dataKey="name" tick={{ fill:T.muted, fontSize:9 }} width={110} />
                    <Tooltip contentStyle={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:8, fontSize:12 }} formatter={v=>[fmtBDT(v),"Purchase"]} />
                    <Bar dataKey="amount" fill={T.accent} radius={[0,4,4,0]} />
                  </BarChart>
                </ResponsiveContainer>
              ):<div style={{ color:T.dim, fontSize:13 }}>No purchase data yet</div>}
            </div>
          </div>

          {/* Supplier-wise Purchase Table */}
          <div style={{ ...glassCard() }}>
            <div style={{ padding:"16px 20px", borderBottom:`1px solid ${T.border}`, fontSize:14, fontWeight:700, color:T.text }}>📋 Supplier-wise Purchase Summary</div>
            <div className="table-wrap" style={{ overflowX:"auto" }}>
              <table style={{ width:"100%", borderCollapse:"collapse" }}>
                <thead>
                  <tr>
                    {["Supplier","Email","Phone","Terms","Total Purchased","Total POs","Balance Due","Status"].map(h=>(
                      <th key={h} style={{ padding:"10px 14px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, fontWeight:700, textTransform:"uppercase", letterSpacing:1, background:T.surface, whiteSpace:"nowrap" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.suppliers.map(s=>{
                    const sInvoices = (data.purchaseInvoices||[]).filter(p=>p.supplier===s.name);
                    const sPOs = (data.purchaseOrders||[]).filter(p=>p.supplier===s.name);
                    const totalPurchased = sumAmt([...sInvoices,...sPOs]);
                    const totalPaid = totalPurchased - (s.balance||0);
                    return (
                      <tr key={s.id} style={{ borderBottom:`1px solid ${T.border}` }}
                        onMouseEnter={e=>e.currentTarget.style.background=T.cardHover}
                        onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                        <td style={{ padding:"11px 14px", fontWeight:700, color:T.text }}>
                          {s.name}
                          {totalPaid>0&&<div style={{ fontSize:10, color:T.success }}>Paid: {fmtBDT(totalPaid)}</div>}
                        </td>
                        <td style={{ padding:"11px 14px", color:T.dim, fontSize:12 }}>{s.email||"—"}</td>
                        <td style={{ padding:"11px 14px", color:T.muted, fontSize:12 }}>{s.phone||"—"}</td>
                        <td style={{ padding:"11px 14px" }}><Badge color={T.purple}>{s.terms||"—"}</Badge></td>
                        <td style={{ padding:"11px 14px", fontFamily:T.mono, fontWeight:700, color:T.primary }}>{fmtBDT(totalPurchased)}</td>
                        <td style={{ padding:"11px 14px", color:T.muted }}>{sInvoices.length+sPOs.length}</td>
                        <td style={{ padding:"11px 14px", fontFamily:T.mono, fontWeight:800, color:s.balance>0?T.accent:T.success }}>{fmtBDT(s.balance||0)}</td>
                        <td style={{ padding:"11px 14px" }}><StatusBadge status={s.balance>0?"Outstanding":"Clear"} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── EDIT SUPPLIER MODAL ───────────────────────────────────────── */}
      {editSupplier && (
        <div style={{ position:"fixed", inset:0, background:"#000000cc", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1060, padding:16 }} onClick={e=>e.target===e.currentTarget&&setEditSupplier(null)}>
          <div style={{ ...glassCard(), padding:28, width:"min(480px,96vw)" }}>
            <div style={{ fontSize:17, fontWeight:800, color:T.text, marginBottom:18 }}>✏ Edit Supplier</div>
            <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
              {[
                {label:"Shop Name",key:"shopName",placeholder:"Shop/Company name"},
                {label:"Proprietor",key:"proprietor",placeholder:"Owner/Proprietor name"},
                {label:"Contact No",key:"contactNo",placeholder:"Phone number"},
                {label:"Email",key:"email",placeholder:"Email"},
                {label:"Address",key:"address",placeholder:"Address"},
              ].map(f=>(
                <Field key={f.key} label={f.label}>
                  <input style={inp()} placeholder={f.placeholder} value={editSupplier[f.key]||""} onChange={e=>setEditSupplier(s=>({...s,[f.key]:e.target.value}))} />
                </Field>
              ))}
              <Field label="Credit Limit ৳">
                <input style={inp()} type="number" value={editSupplier.creditLimit||0} onChange={e=>setEditSupplier(s=>({...s,creditLimit:Number(e.target.value)}))} />
              </Field>
            </div>
            <div style={{ display:"flex", gap:10, justifyContent:"flex-end", marginTop:20 }}>
              <button style={btn(T.dim,true)} onClick={()=>setEditSupplier(null)}>Cancel</button>
              <button style={btn(T.success)} onClick={()=>handleEditSave(editSupplier)}>Save Changes</button>
            </div>
          </div>
        </div>
      )}

      {/* ── ADD SUPPLIER MODAL ───────────────────────────────────────── */}
      {show && (
        <div style={{ position:"fixed", inset:0, background:"#000000bb", display:"flex", alignItems:"center", justifyContent:"center", zIndex:999 }} onClick={e=>e.target===e.currentTarget&&setShow(false)}>
          <div style={{ ...glassCard(), padding:28, width:"min(500px,95vw)" }}>
            <div style={{ fontSize:18, fontWeight:700, color:T.text, marginBottom:18 }}>🏭 Add Supplier</div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:12 }}>
              <div><label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Shop Name *</label><input style={inp()} value={form.shopName||""} onChange={e=>setForm(f=>({...f,shopName:e.target.value}))} /></div>
              <div><label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Proprietor</label><input style={inp()} value={form.proprietor||""} onChange={e=>setForm(f=>({...f,proprietor:e.target.value}))} /></div>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:12 }}>
              <div><label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Contact No</label><input style={inp()} value={form.contactNo||""} onChange={e=>setForm(f=>({...f,contactNo:e.target.value}))} /></div>
              <div><label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Email</label><input style={inp()} value={form.email||""} onChange={e=>setForm(f=>({...f,email:e.target.value}))} /></div>
            </div>
            <div style={{ marginBottom:12 }}><label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Address</label><input style={inp()} value={form.address||""} onChange={e=>setForm(f=>({...f,address:e.target.value}))} /></div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:16 }}>
              <div><label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Credit Limit ৳</label><input style={inp()} type="number" value={form.creditLimit||0} onChange={e=>setForm(f=>({...f,creditLimit:Number(e.target.value)}))} /></div>
              <div>
                <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Payment Terms</label>
                <select style={{ ...sel(), width:"100%" }} value={form.terms} onChange={e=>setForm(f=>({...f,terms:e.target.value}))}>
                  {["Net 15","Net 30","Net 45","Net 60","COD","Prepaid"].map(t=><option key={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <div style={{ display:"flex", gap:10, justifyContent:"flex-end" }}>
              <button style={btn(T.dim,true)} onClick={()=>setShow(false)}>Cancel</button>
              <button style={btn()} onClick={save} disabled={!form.shopName}>Add Supplier</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// LOAN & INVESTMENT MANAGEMENT
// ═══════════════════════════════════════════════════════════════════════════════

function LoanInvestment({ data, setData }) {
  const [tab, setTab] = useState("loan-given");
  const [show, setShow] = useState(false);
  const [dateFilter, setDateFilter] = useState("all"); // all|daily|weekly|monthly|yearly|range
  const [dateRange, setDateRange] = useState({ from:"", to:"" });
  const blankForm = { date:today, party:"", amount:"", interest:"", dueDate:"", notes:"", status:"Active" };
  const [form, setForm] = useState(blankForm);

  const TABS = [
    { id:"loan-given", label:"Loan Given", icon:"💸", color:T.accent },
    { id:"loan-taken", label:"Loan Taken", icon:"📥", color:T.danger },
    { id:"loan-pay", label:"Loan Pay", icon:"✅", color:T.success },
    { id:"investment-given", label:"Investment Given", icon:"📤", color:T.purple },
    { id:"investment-taken", label:"Investment Taken", icon:"📈", color:T.primary },
  ];

  const now = new Date();
  const todayStr = now.toISOString().split("T")[0];
  const weekStart = new Date(now); weekStart.setDate(now.getDate()-6);
  const monthStart = new Date(now); monthStart.setDate(1);
  const yearStart = new Date(now); yearStart.setMonth(0,1);

  const filterByDate = (items) => {
    if (dateFilter==="daily") return items.filter(i=>i.date===todayStr);
    if (dateFilter==="weekly") return items.filter(i=>i.date>=weekStart.toISOString().split("T")[0]);
    if (dateFilter==="monthly") return items.filter(i=>i.date>=monthStart.toISOString().split("T")[0]);
    if (dateFilter==="yearly") return items.filter(i=>i.date>=yearStart.toISOString().split("T")[0]);
    if (dateFilter==="range") {
      const f=dateRange.from||"0000-00-00", t=dateRange.to||"9999-12-31";
      return items.filter(i=>i.date>=f&&i.date<=t);
    }
    return items;
  };

  const getList = () => {
    const all = data.loans||[];
    const inv = data.investments||[];
    if (tab==="loan-given") return filterByDate(all.filter(l=>l.type==="given"));
    if (tab==="loan-taken") return filterByDate(all.filter(l=>l.type==="taken"));
    if (tab==="loan-pay") return filterByDate(all.filter(l=>l.type==="pay"));
    if (tab==="investment-given") return filterByDate(inv.filter(l=>l.type==="given"));
    if (tab==="investment-taken") return filterByDate(inv.filter(l=>l.type==="taken"));
    return [];
  };

  const save = () => {
    const entry = { ...form, id:Date.now(), amount:Number(form.amount), interest:Number(form.interest||0), type: tab.includes("given")?"given":tab.includes("taken")?"taken":"pay" };
    if (tab.startsWith("loan")) setData(d=>({...d, loans:[...(d.loans||[]), entry]}));
    else setData(d=>({...d, investments:[...(d.investments||[]), entry]}));
    setShow(false); setForm(blankForm);
  };

  const printPDF = () => window.print();

  const list = getList();
  const totalAmt = list.reduce((s,i)=>s+(i.amount||0),0);
  const activeTab = TABS.find(t=>t.id===tab);

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:16 }}>
        <div>
          <div style={{ fontSize:22, fontWeight:900, color:T.text }}>🏧 Loan & Investment Management</div>
          <div style={{ fontSize:13, color:T.muted }}>Track loans given/taken and investments</div>
        </div>
        <div style={{ display:"flex", gap:8 }}>
          <button style={btn(T.dim,true,true)} onClick={printPDF}>🖨 Print PDF</button>
          <button style={btn(activeTab?.color||T.primary)} onClick={()=>setShow(true)}>+ Add {activeTab?.label}</button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display:"flex", gap:6, marginBottom:14, flexWrap:"wrap" }}>
        {TABS.map(t=><button key={t.id} style={pill(tab===t.id,t.color)} onClick={()=>setTab(t.id)}>{t.icon} {t.label}</button>)}
      </div>

      {/* Date Filter */}
      <div style={{ ...glassCard(), padding:"10px 14px", marginBottom:14, display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
        <span style={{ fontSize:12, color:T.muted, fontWeight:700 }}>Filter:</span>
        {[["all","All"],["daily","Daily"],["weekly","Weekly"],["monthly","Monthly"],["yearly","Yearly"],["range","Date Range"]].map(([k,l])=>(
          <button key={k} style={pill(dateFilter===k, T.primary)} onClick={()=>setDateFilter(k)}>{l}</button>
        ))}
        {dateFilter==="range"&&(
          <>
            <input style={{ ...inp(), width:130, padding:"5px 10px", fontSize:12 }} type="date" value={dateRange.from} onChange={e=>setDateRange(d=>({...d,from:e.target.value}))} />
            <span style={{ color:T.dim }}>–</span>
            <input style={{ ...inp(), width:130, padding:"5px 10px", fontSize:12 }} type="date" value={dateRange.to} onChange={e=>setDateRange(d=>({...d,to:e.target.value}))} />
          </>
        )}
        <div style={{ marginLeft:"auto", display:"flex", gap:12 }}>
          <StatCard label={`Total ${activeTab?.label}`} value={fmtBDT(totalAmt)} color={activeTab?.color||T.primary} />
        </div>
      </div>

      {/* Table */}
      <div style={glassCard()}>
        <div className="table-wrap" style={{ overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse" }}>
            <thead><tr>{["Date","Party / Description","Amount","Interest %","Due Date","Notes","Status"].map(h=>(
              <th key={h} style={{ padding:"11px 14px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface }}>{h}</th>
            ))}</tr></thead>
            <tbody>
              {list.length===0&&<tr><td colSpan={7} style={{ padding:24, textAlign:"center", color:T.dim }}>No records found</td></tr>}
              {list.map(item=>(
                <tr key={item.id} style={{ borderBottom:`1px solid ${T.border}` }} onMouseEnter={e=>e.currentTarget.style.background=T.cardHover} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                  <td style={{ padding:"11px 14px", color:T.muted, fontSize:13 }}>{item.date}</td>
                  <td style={{ padding:"11px 14px", fontWeight:700, color:T.text }}>{item.party}</td>
                  <td style={{ padding:"11px 14px", fontWeight:800, fontFamily:T.mono, color:activeTab?.color||T.primary }}>{fmtBDT(item.amount)}</td>
                  <td style={{ padding:"11px 14px", color:T.muted }}>{item.interest?item.interest+"%":"—"}</td>
                  <td style={{ padding:"11px 14px", color:T.dim, fontSize:13 }}>{item.dueDate||"—"}</td>
                  <td style={{ padding:"11px 14px", color:T.dim, fontSize:12 }}>{item.notes||"—"}</td>
                  <td style={{ padding:"11px 14px" }}><StatusBadge status={item.status||"Active"} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {show&&(
        <div style={{ position:"fixed", inset:0, background:"#000000bb", display:"flex", alignItems:"center", justifyContent:"center", zIndex:999 }} onClick={e=>e.target===e.currentTarget&&setShow(false)}>
          <div style={{ ...glassCard(), padding:28, width:"min(520px,95vw)" }}>
            <div style={{ fontSize:18, fontWeight:700, color:T.text, marginBottom:18 }}>{activeTab?.icon} Add {activeTab?.label}</div>
            <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
                <Field label="Date"><input style={inp()} type="date" value={form.date} onChange={e=>setForm(f=>({...f,date:e.target.value}))} /></Field>
                <Field label="Party / Name *"><input style={inp()} value={form.party} onChange={e=>setForm(f=>({...f,party:e.target.value}))} /></Field>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
                <Field label="Amount ৳ *"><input style={inp()} type="number" value={form.amount} onChange={e=>setForm(f=>({...f,amount:e.target.value}))} /></Field>
                <Field label="Interest %"><input style={inp()} type="number" value={form.interest} onChange={e=>setForm(f=>({...f,interest:e.target.value}))} /></Field>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
                <Field label="Due Date"><input style={inp()} type="date" value={form.dueDate} onChange={e=>setForm(f=>({...f,dueDate:e.target.value}))} /></Field>
                <Field label="Status">
                  <select style={sel()} value={form.status} onChange={e=>setForm(f=>({...f,status:e.target.value}))}>
                    {["Active","Paid","Partial","Overdue"].map(s=><option key={s}>{s}</option>)}
                  </select>
                </Field>
              </div>
              <Field label="Notes"><input style={inp()} value={form.notes} onChange={e=>setForm(f=>({...f,notes:e.target.value}))} placeholder="Optional notes..." /></Field>
            </div>
            <div style={{ display:"flex", gap:10, justifyContent:"flex-end", marginTop:20 }}>
              <button style={btn(T.dim,true)} onClick={()=>setShow(false)}>Cancel</button>
              <button style={btn(activeTab?.color||T.primary)} onClick={save} disabled={!form.party||!form.amount}>Add Record</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// EXPENSE CATEGORIES (Master Data)
// ═══════════════════════════════════════════════════════════════════════════════

function ExpenseCategories({ data, setData }) {
  const [show, setShow] = useState(false);
  const [editCat, setEditCat] = useState(null);
  const [form, setForm] = useState({ name:"", subcategories:"" });
  const [subInput, setSubInput] = useState("");

  const save = () => {
    const subs = form.subcategories.split(",").map(s=>s.trim()).filter(Boolean);
    setData(d=>({...d, expenseCategories:[...(d.expenseCategories||[]),{id:Date.now(),name:form.name,subcategories:subs}]}));
    setShow(false); setForm({ name:"", subcategories:"" });
  };

  const saveEdit = () => {
    setData(d=>({...d, expenseCategories:(d.expenseCategories||[]).map(c=>c.id===editCat.id?editCat:c)}));
    setEditCat(null);
  };

  const addSubToEdit = () => {
    if (!subInput.trim()) return;
    setEditCat(c=>({...c, subcategories:[...(c.subcategories||[]),subInput.trim()]}));
    setSubInput("");
  };

  const removeSubFromEdit = (idx) => setEditCat(c=>({...c, subcategories:c.subcategories.filter((_,i)=>i!==idx)}));

  const deleteCat = (id) => setData(d=>({...d, expenseCategories:(d.expenseCategories||[]).filter(c=>c.id!==id)}));

  const cats = data.expenseCategories||[];

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
        <div>
          <div style={{ fontSize:22, fontWeight:900, color:T.text }}>🗂 Expense Categories</div>
          <div style={{ fontSize:13, color:T.muted }}>Manage expense categories and subcategories</div>
        </div>
        <button style={btn()} onClick={()=>setShow(true)}>+ Add Category</button>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))", gap:14 }}>
        {cats.map(cat=>(
          <div key={cat.id} style={{ ...glassCard(), padding:18 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
              <div style={{ fontWeight:800, fontSize:15, color:T.text }}>{cat.name}</div>
              <div style={{ display:"flex", gap:5 }}>
                <button style={btn(T.primary,true,true)} onClick={()=>setEditCat({...cat,subcategories:[...(cat.subcategories||[])]})} title="Edit">✏</button>
                <button style={btn(T.danger,true,true)} onClick={()=>deleteCat(cat.id)} title="Delete">🗑</button>
              </div>
            </div>
            <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
              {(cat.subcategories||[]).map((sub,i)=>(
                <Badge key={i} color={T.primary}>{sub}</Badge>
              ))}
              {(cat.subcategories||[]).length===0&&<span style={{ color:T.dim, fontSize:12 }}>No subcategories</span>}
            </div>
          </div>
        ))}
      </div>

      {show&&(
        <div style={{ position:"fixed", inset:0, background:"#000000bb", display:"flex", alignItems:"center", justifyContent:"center", zIndex:999 }} onClick={e=>e.target===e.currentTarget&&setShow(false)}>
          <div style={{ ...glassCard(), padding:28, width:"min(480px,95vw)" }}>
            <div style={{ fontSize:18, fontWeight:700, color:T.text, marginBottom:18 }}>🗂 Add Category</div>
            <Field label="Category Name *"><input style={inp()} value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="e.g. Transportation" /></Field>
            <div style={{ marginTop:12 }}>
              <Field label="Subcategories (comma separated)"><input style={inp()} value={form.subcategories} onChange={e=>setForm(f=>({...f,subcategories:e.target.value}))} placeholder="e.g. Fuel, Taxi, Parking" /></Field>
            </div>
            <div style={{ display:"flex", gap:10, justifyContent:"flex-end", marginTop:20 }}>
              <button style={btn(T.dim,true)} onClick={()=>setShow(false)}>Cancel</button>
              <button style={btn()} onClick={save} disabled={!form.name}>Add Category</button>
            </div>
          </div>
        </div>
      )}

      {editCat&&(
        <div style={{ position:"fixed", inset:0, background:"#000000cc", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1060, padding:16 }} onClick={e=>e.target===e.currentTarget&&setEditCat(null)}>
          <div style={{ ...glassCard(), padding:28, width:"min(480px,95vw)", maxHeight:"90vh", overflowY:"auto" }}>
            <div style={{ fontSize:17, fontWeight:800, color:T.text, marginBottom:16 }}>✏ Edit Category</div>
            <Field label="Category Name">
              <input style={inp()} value={editCat.name} onChange={e=>setEditCat(c=>({...c,name:e.target.value}))} />
            </Field>
            <div style={{ marginTop:16, marginBottom:8, fontSize:12, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>Subcategories</div>
            <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:10 }}>
              {(editCat.subcategories||[]).map((sub,i)=>(
                <span key={i} style={{ background:T.primary+"18", color:T.primary, border:`1px solid ${T.primary}30`, borderRadius:6, padding:"3px 10px", fontSize:12, display:"inline-flex", alignItems:"center", gap:5 }}>
                  {sub}<span style={{ cursor:"pointer", color:T.danger, fontWeight:700 }} onClick={()=>removeSubFromEdit(i)}>×</span>
                </span>
              ))}
            </div>
            <div style={{ display:"flex", gap:8 }}>
              <input style={{ ...inp(), flex:1 }} value={subInput} onChange={e=>setSubInput(e.target.value)} placeholder="Add subcategory..." onKeyDown={e=>e.key==="Enter"&&addSubToEdit()} />
              <button style={btn(T.primary,true,true)} onClick={addSubToEdit}>+ Add</button>
            </div>
            <div style={{ display:"flex", gap:10, justifyContent:"flex-end", marginTop:20 }}>
              <button style={btn(T.dim,true)} onClick={()=>setEditCat(null)}>Cancel</button>
              <button style={btn(T.success)} onClick={saveEdit}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// BUSINESS INFO (Settings)
// ═══════════════════════════════════════════════════════════════════════════════

function BusinessInfo({ data, setData }) {
  const T = useT();
  const glassCard = { background:T.card, border:`1px solid ${T.border}`, borderRadius:16 };
  const inp: any = { width:"100%", background:T.surface, border:`1.5px solid ${T.border}`, borderRadius:10, padding:"11px 14px", fontSize:13, color:T.text, outline:"none", fontFamily:T.font };
  const btn = (color=T.primary, ghost=false, sm=false) => ({
    background: ghost ? "transparent" : color, border:`1.5px solid ${ghost?T.border:color}`,
    borderRadius:9, padding: sm?"5px 12px":"9px 18px", fontSize: sm?12:13,
    color: ghost ? T.muted : "#fff", cursor:"pointer", fontWeight:700, display:"inline-flex", alignItems:"center", gap:6, transition:"opacity 0.15s",
  });

  const defaultInfo = { companyName:"", slogan:"", logo:null, address:"", contactNo:"", altContactNo:"", email:"", altEmail:"", website:"", facebook:"", instagram:"", youtube:"", tiktok:"", whatsapp:"", darazStore:"", tradeId:"", taxId:"", bankName:"", bankAccount:"", bankBranch:"", deliveryPartner:"", returnPolicy:"", businessHours:"", founded:"" };
  const [form, setForm] = useState({ ...defaultInfo, ...(data.businessInfo||{}) });
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState<"basic"|"social"|"financial"|"operations">("basic");
  const fileRef = React.useRef<any>();

  const handleLogo = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = ev => setForm(fm=>({...fm, logo:(ev.target as any).result}));
    reader.readAsDataURL(f);
  };

  const save = () => {
    setData(d=>({...d, businessInfo:form}));
    setSaved(true);
    setTimeout(()=>setSaved(false), 2000);
  };

  const tabStyle = (active: boolean) => ({
    padding:"8px 16px", borderRadius:9, border:"none", cursor:"pointer", fontSize:13, fontWeight:700,
    background: active ? T.primary : "transparent",
    color: active ? "#fff" : T.muted,
    transition:"all 0.15s",
  });

  const TABS = [
    { id:"basic", label:"🏢 Basic Info" },
    { id:"social", label:"📱 Social & Store" },
    { id:"financial", label:"🏦 Financial" },
    { id:"operations", label:"⚙️ Operations" },
  ];

  return (
    <div>
      <div style={{ fontSize:22, fontWeight:900, color:T.text, marginBottom:4 }}>🏢 Business Information</div>
      <div style={{ fontSize:13, color:T.muted, marginBottom:20 }}>Configure your company details used across invoices and reports</div>

      {/* Tabs */}
      <div style={{ display:"flex", gap:6, marginBottom:20, background:T.surface, borderRadius:11, padding:4, border:`1px solid ${T.border}`, width:"fit-content" }}>
        {TABS.map(t => <button key={t.id} style={tabStyle(activeTab===t.id as any)} onClick={()=>setActiveTab(t.id as any)}>{t.label}</button>)}
      </div>

      <div style={{ ...glassCard(), padding:28, maxWidth:720 }}>

        {/* ─── BASIC INFO ─── */}
        {activeTab==="basic" && (
          <div>
            {/* Logo Upload */}
            <div style={{ marginBottom:20 }}>
              <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1, display:"block", marginBottom:8 }}>Company Logo</label>
              <div style={{ display:"flex", alignItems:"center", gap:16 }}>
                <div style={{ width:80, height:80, borderRadius:12, border:`2px dashed ${T.border}`, background:T.surface, display:"flex", alignItems:"center", justifyContent:"center", overflow:"hidden", cursor:"pointer" }} onClick={()=>fileRef.current.click()}>
                  {form.logo ? <img src={form.logo} alt="logo" style={{ width:"100%", height:"100%", objectFit:"contain" }} /> : <span style={{ fontSize:28 }}>📷</span>}
                </div>
                <div>
                  <button style={btn(T.primary,true,true)} onClick={()=>fileRef.current.click()}>Upload Logo</button>
                  {form.logo&&<button style={{ ...btn(T.danger,true,true), marginLeft:8 }} onClick={()=>setForm(f=>({...f,logo:null}))}>Remove</button>}
                  <div style={{ fontSize:11, color:T.dim, marginTop:4 }}>PNG, JPG recommended</div>
                </div>
                <input ref={fileRef} type="file" accept="image/*" style={{ display:"none" }} onChange={handleLogo} />
              </div>
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
                <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                  <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>Company Name <span style={{ color:T.danger }}>*</span></label>
                  <input style={inp()} value={form.companyName||""} onChange={e=>setForm(f=>({...f,companyName:e.target.value}))} placeholder="Your Business Name" />
                </div>
                <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                  <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>Slogan / Tagline</label>
                  <input style={inp()} value={form.slogan||""} onChange={e=>setForm(f=>({...f,slogan:e.target.value}))} placeholder="e.g. Quality you can trust" />
                </div>
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>Business Address</label>
                <input style={inp()} value={form.address||""} onChange={e=>setForm(f=>({...f,address:e.target.value}))} placeholder="Street, City, Country" />
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
                <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                  <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>Primary Contact No</label>
                  <input style={inp()} value={form.contactNo||""} onChange={e=>setForm(f=>({...f,contactNo:e.target.value}))} placeholder="+880..." />
                </div>
                <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                  <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>Alt. Contact No</label>
                  <input style={inp()} value={form.altContactNo||""} onChange={e=>setForm(f=>({...f,altContactNo:e.target.value}))} placeholder="+880..." />
                </div>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
                <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                  <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>Primary Email</label>
                  <input style={inp()} value={form.email||""} onChange={e=>setForm(f=>({...f,email:e.target.value}))} placeholder="info@company.com" />
                </div>
                <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                  <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>Alt. Email</label>
                  <input style={inp()} value={form.altEmail||""} onChange={e=>setForm(f=>({...f,altEmail:e.target.value}))} placeholder="support@company.com" />
                </div>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
                <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                  <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>Website</label>
                  <input style={inp()} value={form.website||""} onChange={e=>setForm(f=>({...f,website:e.target.value}))} placeholder="https://www.yoursite.com" />
                </div>
                <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                  <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>Founded Year</label>
                  <input style={inp()} value={form.founded||""} onChange={e=>setForm(f=>({...f,founded:e.target.value}))} placeholder="e.g. 2020" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── SOCIAL & STORE ─── */}
        {activeTab==="social" && (
          <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
            <div style={{ fontSize:14, fontWeight:800, color:T.text, marginBottom:4 }}>📱 Social Media Links</div>
            {[
              { key:"facebook", icon:"📘", label:"Facebook Page URL", placeholder:"https://facebook.com/yourpage" },
              { key:"instagram", icon:"📸", label:"Instagram Profile URL", placeholder:"https://instagram.com/yourhandle" },
              { key:"youtube", icon:"▶️", label:"YouTube Channel URL", placeholder:"https://youtube.com/@yourchannel" },
              { key:"tiktok", icon:"🎵", label:"TikTok Profile URL", placeholder:"https://tiktok.com/@yourhandle" },
              { key:"whatsapp", icon:"💬", label:"WhatsApp Business No", placeholder:"+8801XXXXXXXXX" },
            ].map(({ key, icon, label, placeholder }) => (
              <div key={key} style={{ display:"flex", flexDirection:"column", gap:5 }}>
                <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>{icon} {label}</label>
                <input style={inp()} value={(form as any)[key]||""} onChange={e=>setForm(f=>({...f,[key]:e.target.value}))} placeholder={placeholder} />
              </div>
            ))}
            <div style={{ marginTop:8, paddingTop:16, borderTop:`1px solid ${T.border}` }}>
              <div style={{ fontSize:14, fontWeight:800, color:T.text, marginBottom:12 }}>🛒 Online Store Links</div>
              <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
                <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                  <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>🟠 Daraz Store Link</label>
                  <input style={inp()} value={form.darazStore||""} onChange={e=>setForm(f=>({...f,darazStore:e.target.value}))} placeholder="https://www.daraz.com.bd/shop/yourstore" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── FINANCIAL ─── */}
        {activeTab==="financial" && (
          <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
            <div style={{ fontSize:14, fontWeight:800, color:T.text, marginBottom:4 }}>🏦 Financial & Legal Info</div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
              <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>Trade / Business Reg. ID</label>
                <input style={inp()} value={form.tradeId||""} onChange={e=>setForm(f=>({...f,tradeId:e.target.value}))} placeholder="e.g. RJSC-2020-XXXXX" />
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>Tax / VAT / TIN Number</label>
                <input style={inp()} value={form.taxId||""} onChange={e=>setForm(f=>({...f,taxId:e.target.value}))} placeholder="e.g. 123456789-0101" />
              </div>
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
              <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>Bank Name</label>
              <input style={inp()} value={form.bankName||""} onChange={e=>setForm(f=>({...f,bankName:e.target.value}))} placeholder="e.g. Dutch-Bangla Bank, BRAC Bank" />
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
              <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>Bank Account No</label>
                <input style={inp()} value={form.bankAccount||""} onChange={e=>setForm(f=>({...f,bankAccount:e.target.value}))} placeholder="Account number" />
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>Branch Name</label>
                <input style={inp()} value={form.bankBranch||""} onChange={e=>setForm(f=>({...f,bankBranch:e.target.value}))} placeholder="e.g. Dhanmondi Branch" />
              </div>
            </div>
          </div>
        )}

        {/* ─── OPERATIONS ─── */}
        {activeTab==="operations" && (
          <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
            <div style={{ fontSize:14, fontWeight:800, color:T.text, marginBottom:4 }}>⚙️ Operations Info</div>
            <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
              <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>Delivery Partner(s)</label>
              <input style={inp()} value={form.deliveryPartner||""} onChange={e=>setForm(f=>({...f,deliveryPartner:e.target.value}))} placeholder="e.g. Pathao, Steadfast, RedX, SA Paribahan" />
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
              <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>Business Hours</label>
              <input style={inp()} value={form.businessHours||""} onChange={e=>setForm(f=>({...f,businessHours:e.target.value}))} placeholder="e.g. Sat–Thu 10:00 AM – 8:00 PM" />
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
              <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>Return / Refund Policy</label>
              <textarea style={{ ...inp(), minHeight:80, resize:"vertical" } as any} value={form.returnPolicy||""} onChange={e=>setForm(f=>({...f,returnPolicy:e.target.value}))} placeholder="Describe your return/refund policy here..." />
            </div>
          </div>
        )}

        <div style={{ display:"flex", alignItems:"center", gap:12, marginTop:24, paddingTop:16, borderTop:`1px solid ${T.border}` }}>
          <button style={btn(T.success)} onClick={save}>💾 Save Business Info</button>
          {saved&&<span style={{ color:T.success, fontSize:13, fontWeight:700 }}>✓ Saved successfully!</span>}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// USER MANAGEMENT (Settings)
// ═══════════════════════════════════════════════════════════════════════════════

function UserManagement({ data, setData, appUser, onLogout }) {
  const T = useT();
  const glassCard = { background:T.card, border:`1px solid ${T.border}`, borderRadius:16 };
  const inpStyle: any = { width:"100%", background:T.surface, border:`1.5px solid ${T.border}`, borderRadius:10, padding:"11px 14px", fontSize:13, color:T.text, outline:"none", fontFamily:T.font };
  const btnS = (color=T.primary, ghost=false, sm=false) => ({
    background: ghost ? "transparent" : color, border:`1.5px solid ${ghost?T.border:color}`,
    borderRadius:9, padding: sm?"5px 12px":"9px 18px", fontSize: sm?12:13,
    color: ghost ? T.muted : "#fff", cursor:"pointer", fontWeight:700, display:"inline-flex", alignItems:"center", gap:6,
  });

  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState({ name:"", email:"", phone:"", newPass:"", confirmPass:"" });
  const [editErr, setEditErr]   = useState("");
  const [editOk,  setEditOk]   = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearConfirmText, setClearConfirmText] = useState("");

  const openEdit = () => {
    setEditForm({ name: appUser?.name||"", email: appUser?.email||"", phone: appUser?.phone||"", newPass:"", confirmPass:"" });
    setEditErr(""); setEditOk(""); setShowEdit(true);
  };

  const saveEdit = async () => {
    setEditErr(""); setEditOk("");
    if (!editForm.name.trim()) { setEditErr("Name cannot be empty."); return; }
    if (editForm.newPass && editForm.newPass.length < 6) { setEditErr("Password must be at least 6 characters."); return; }
    if (editForm.newPass && editForm.newPass !== editForm.confirmPass) { setEditErr("Passwords do not match."); return; }
    // Update local state (Firebase profile update would go here in real integration)
    setData(d=>({ ...d, currentUser: { ...d.currentUser, name:editForm.name, email:editForm.email, phone:editForm.phone } }));
    setEditOk("Profile updated successfully!");
    setTimeout(()=>{ setEditOk(""); setShowEdit(false); }, 1500);
  };

  const handleLogout = () => { if (onLogout) onLogout(); };

  const clearDemoData = () => {
    setData(d => ({ ...d,
      inventory:[], clients:[], suppliers:[], salesInvoices:[], purchaseInvoices:[],
      purchaseOrders:[], expenses:[], cashflows:[], supplies:[], supplyUsages:[],
      salesReturns:[], purchaseReturns:[], loans:[], investments:[], fixedAssets:[],
      expenseCategories:[],
    }));
    setShowClearConfirm(false);
    setClearConfirmText("");
  };

  const currentUser = appUser;

  return (
    <div>
      <div style={{ fontSize:22, fontWeight:900, color:T.text, marginBottom:4 }}>👤 User Management</div>
      <div style={{ fontSize:13, color:T.muted, marginBottom:24 }}>Manage your profile and account settings</div>

      {/* Current User Card */}
      <div style={{ ...glassCard(), padding:24, marginBottom:20 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:14 }}>
          <div style={{ display:"flex", alignItems:"center", gap:16 }}>
            <div style={{ width:64, height:64, borderRadius:"50%", background:`linear-gradient(135deg, ${T.primary}, ${T.purple})`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:26, overflow:"hidden", flexShrink:0, border:`3px solid ${T.primary}44` }}>
              {currentUser?.picture
                ? <img src={currentUser.picture} alt="" style={{ width:"100%", height:"100%", objectFit:"cover" }} />
                : currentUser?.name?.[0]?.toUpperCase()||"U"}
            </div>
            <div>
              <div style={{ fontWeight:900, fontSize:17, color:T.text }}>{currentUser?.name||"User"}</div>
              <div style={{ fontSize:13, color:T.muted, marginTop:2 }}>{currentUser?.email}</div>
              {(data.currentUser as any)?.phone && <div style={{ fontSize:12, color:T.dim, marginTop:2 }}>📞 {(data.currentUser as any).phone}</div>}
              <div style={{ marginTop:6, display:"flex", gap:6, flexWrap:"wrap" }}>
                <span style={{ background:T.success+"22", color:T.success, border:`1px solid ${T.success}33`, borderRadius:6, padding:"2px 9px", fontSize:11, fontWeight:700 }}>✓ Firebase Authenticated</span>
                <span style={{ background:T.primary+"22", color:T.primary, border:`1px solid ${T.primary}33`, borderRadius:6, padding:"2px 9px", fontSize:11, fontWeight:700 }}>Admin</span>
              </div>
            </div>
          </div>
          <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
            <button style={btnS(T.primary,true,false)} onClick={openEdit}>✏️ Edit Profile</button>
            <button style={btnS(T.danger,true)} onClick={handleLogout}>🚪 Log Out</button>
          </div>
        </div>
      </div>

      {/* Info card */}
      <div style={{ ...glassCard(), padding:20, color:T.muted, fontSize:13, marginBottom:20 }}>
        🔒 User management এ Firebase Authentication ব্যবহার করা হচ্ছে। নতুন user যোগ করতে তাদের Firebase Login page থেকে Register করতে বলুন। Profile এ করা পরিবর্তন locally saved হবে।
      </div>

      {/* Danger Zone */}
      <div style={{ ...glassCard(), padding:20, border:`1.5px solid ${T.danger}44` }}>
        <div style={{ fontSize:15, fontWeight:800, color:T.danger, marginBottom:4 }}>⚠️ Danger Zone</div>
        <div style={{ fontSize:13, color:T.muted, marginBottom:14 }}>
          Permanently erase all inventory, clients, suppliers, invoices, expenses, cash flow, and other business records from this account. Your profile and login stay intact. This cannot be undone.
        </div>
        <button style={btnS(T.danger)} onClick={()=>setShowClearConfirm(true)}>🗑️ Clear All Business Data</button>
      </div>

      {/* Clear Data Confirmation Modal */}
      {showClearConfirm && (
        <div style={{ position:"fixed", inset:0, background:"#000000cc", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1100, padding:16 }} onClick={e=>e.target===e.currentTarget&&setShowClearConfirm(false)}>
          <div style={{ ...glassCard(), padding:28, width:"min(460px,96vw)", border:`1.5px solid ${T.danger}66` }}>
            <div style={{ fontSize:17, fontWeight:800, color:T.danger, marginBottom:8 }}>⚠️ Clear All Business Data</div>
            <div style={{ fontSize:13, color:T.muted, marginBottom:16, lineHeight:1.5 }}>
              This will permanently delete <b>all</b> inventory, clients, suppliers, sales & purchase invoices, expenses, cash flow records, supplies, returns, loans, investments, and fixed assets for this account. This action <b>cannot be undone</b>.
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:6, marginBottom:18 }}>
              <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>Type DELETE to confirm</label>
              <input style={inpStyle} value={clearConfirmText} onChange={e=>setClearConfirmText(e.target.value)} placeholder="DELETE" />
            </div>
            <div style={{ display:"flex", gap:10, justifyContent:"flex-end" }}>
              <button style={btnS(T.dim,true)} onClick={()=>{setShowClearConfirm(false);setClearConfirmText("");}}>Cancel</button>
              <button style={btnS(T.danger)} onClick={clearDemoData} disabled={clearConfirmText!=="DELETE"}>🗑️ Permanently Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {showEdit && (
        <div style={{ position:"fixed", inset:0, background:"#000000cc", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1100, padding:16 }} onClick={e=>e.target===e.currentTarget&&setShowEdit(false)}>
          <div style={{ ...glassCard(), width:"min(480px,96vw)", maxHeight:"90vh", display:"flex", flexDirection:"column" }}>
            {/* Header */}
            <div style={{ padding:"20px 24px", borderBottom:`1px solid ${T.border}`, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <div>
                <div style={{ fontSize:17, fontWeight:800, color:T.text }}>✏️ Edit Profile</div>
                <div style={{ fontSize:12, color:T.muted, marginTop:2 }}>Update your name, email, phone and password</div>
              </div>
              <button style={btnS(T.dim,true,true)} onClick={()=>setShowEdit(false)}>✕</button>
            </div>
            {/* Body */}
            <div style={{ overflowY:"auto", flex:1, padding:"20px 24px", display:"flex", flexDirection:"column", gap:14 }}>
              {/* Avatar preview */}
              <div style={{ display:"flex", justifyContent:"center", marginBottom:4 }}>
                <div style={{ width:72, height:72, borderRadius:"50%", background:`linear-gradient(135deg, ${T.primary}, ${T.purple})`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:30, overflow:"hidden", border:`3px solid ${T.primary}55` }}>
                  {currentUser?.picture ? <img src={currentUser.picture} alt="" style={{ width:"100%", height:"100%", objectFit:"cover" }} /> : (editForm.name?.[0]?.toUpperCase()||"U")}
                </div>
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>Full Name *</label>
                <input style={inpStyle} value={editForm.name} onChange={e=>setEditForm(f=>({...f,name:e.target.value}))} placeholder="Your full name" />
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>Email Address</label>
                <input style={inpStyle} value={editForm.email} onChange={e=>setEditForm(f=>({...f,email:e.target.value}))} placeholder="you@example.com" type="email" />
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>📞 Phone Number</label>
                <input style={inpStyle} value={editForm.phone} onChange={e=>setEditForm(f=>({...f,phone:e.target.value}))} placeholder="+8801XXXXXXXXX" type="tel" />
              </div>
              <div style={{ paddingTop:12, borderTop:`1px solid ${T.border}` }}>
                <div style={{ fontSize:12, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1, marginBottom:10 }}>🔑 Change Password (optional)</div>
                <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
                  <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                    <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>New Password</label>
                    <div style={{ position:"relative" }}>
                      <input style={inpStyle} type={showPass?"text":"password"} value={editForm.newPass} onChange={e=>setEditForm(f=>({...f,newPass:e.target.value}))} placeholder="Min. 6 characters" />
                      <button onClick={()=>setShowPass(v=>!v)} style={{ position:"absolute", right:12, top:"50%", transform:"translateY(-50%)", background:"none", border:"none", color:T.muted, cursor:"pointer", fontSize:15, padding:4 }}>{showPass?"🙈":"👁"}</button>
                    </div>
                    {editForm.newPass.length>0 && (
                      <div style={{ display:"flex", gap:4, marginTop:4 }}>
                        {[1,2,3,4].map(i=>(
                          <div key={i} style={{ flex:1, height:3, borderRadius:4, background: editForm.newPass.length>=i*2 ? (editForm.newPass.length>=8?"#22c55e":"#f59e0b") : T.border }} />
                        ))}
                        <span style={{ fontSize:10, color:editForm.newPass.length>=8?"#22c55e":"#f59e0b", marginLeft:6 }}>{editForm.newPass.length>=8?"Strong":"Weak"}</span>
                      </div>
                    )}
                  </div>
                  <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                    <label style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>Confirm New Password</label>
                    <input style={{ ...inpStyle, borderColor: editForm.confirmPass && editForm.confirmPass!==editForm.newPass ? T.danger : T.border }} type={showPass?"text":"password"} value={editForm.confirmPass} onChange={e=>setEditForm(f=>({...f,confirmPass:e.target.value}))} placeholder="Repeat new password" />
                  </div>
                </div>
              </div>
              {editErr && <div style={{ padding:"10px 14px", background:T.dangerGlow, border:`1px solid ${T.danger}44`, borderRadius:10, fontSize:13, color:T.danger }}>⚠️ {editErr}</div>}
              {editOk  && <div style={{ padding:"10px 14px", background:T.successGlow, border:`1px solid ${T.success}44`, borderRadius:10, fontSize:13, color:T.success }}>✅ {editOk}</div>}
            </div>
            {/* Footer */}
            <div style={{ padding:"14px 24px", borderTop:`1px solid ${T.border}`, display:"flex", gap:10, justifyContent:"flex-end" }}>
              <button style={btnS(T.dim,true)} onClick={()=>setShowEdit(false)}>Cancel</button>
              <button style={btnS(T.success)} onClick={saveEdit}>💾 Save Changes</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ROOT APP
// ═══════════════════════════════════════════════════════════════════════════════

// ── Login Screen Component (Firebase Auth) ───────────────────────────────────
function PendingApprovalScreen({ user, onLogout }: { user: AppUser; onLogout: () => void }) {
  return (
    <div style={{ display:"flex", height:"100vh", alignItems:"center", justifyContent:"center", background:"#0d1117", fontFamily:"'Nunito Sans', sans-serif", padding:20 }}>
      <div style={{ maxWidth:440, width:"100%", background:"#131a2b", border:"1px solid #1e2d45", borderRadius:16, padding:"36px 32px", textAlign:"center", boxShadow:"0 20px 60px rgba(0,0,0,0.4)" }}>
        <div style={{ display:"flex", justifyContent:"center", marginBottom:12 }}>
          <AppLogo size={64} borderRadius={18} />
        </div>
        <div style={{ fontSize:48, marginBottom:16 }}>🔒</div>
        <div style={{ fontSize:19, fontWeight:800, color:"#f1f5f9", marginBottom:8 }}>Account Pending Approval</div>
        <div style={{ fontSize:14, color:"#94a3b8", lineHeight:1.6, marginBottom:6 }}>
          Hi {user.name || user.email}, your account has been created but needs approval before you can access UniPOS Pro.
        </div>
        <div style={{ fontSize:14, color:"#94a3b8", lineHeight:1.6, marginBottom:24 }}>
          Please contact the administrator to request access:
        </div>
        <a href={`mailto:${ADMIN_CONTACT_EMAIL}`} style={{ display:"inline-block", background:"linear-gradient(135deg,#2563eb,#1d4ed8)", color:"#fff", textDecoration:"none", borderRadius:11, padding:"12px 22px", fontSize:14, fontWeight:700, boxShadow:"0 4px 15px #2563eb44" }}>
          ✉️ {ADMIN_CONTACT_EMAIL}
        </a>
        <div style={{ marginTop:28 }}>
          <button onClick={onLogout} style={{ background:"transparent", border:"1px solid #1e2d45", color:"#64748b", borderRadius:9, padding:"9px 18px", fontSize:13, cursor:"pointer" }}>
            ⏏ Log Out
          </button>
        </div>
      </div>
    </div>
  );
}

function LoginScreen({ onLogin }: { onLogin: (u: AppUser) => void }) {
  const [tab, setTab]           = useState<"google"|"email"|"register">("google");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [name, setName]         = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading]   = useState(false);
  const [err, setErr]           = useState("");
  const [success, setSuccess]   = useState("");

  async function handleGoogle() {
    setLoading(true); setErr(""); setSuccess("");
    try {
      const user = await loginWithGoogle();
      if (user) onLogin(user);
      else setErr("Sign-in was cancelled. Please try again.");
    } catch (e: any) {
      if (e.code === "auth/popup-blocked") setErr("Popup was blocked. Please allow popups for this site.");
      else if (e.code === "auth/network-request-failed") setErr("Network error. Check your internet connection.");
      else setErr(e.message || "Google sign-in failed. Please try again.");
    }
    setLoading(false);
  }

  async function handleEmailLogin() {
    if (!email) { setErr("Please enter your email address."); return; }
    if (!password) { setErr("Please enter your password."); return; }
    setLoading(true); setErr(""); setSuccess("");
    try {
      const user = await loginWithEmail(email, password);
      if (user) onLogin(user);
    } catch (e: any) {
      if (e.code === "auth/wrong-password" || e.code === "auth/invalid-credential") setErr("Incorrect email or password.");
      else if (e.code === "auth/user-not-found") setErr("No account found with this email. Please register first.");
      else if (e.code === "auth/too-many-requests") setErr("Too many failed attempts. Please try again later.");
      else setErr(e.message || "Login failed. Please try again.");
    }
    setLoading(false);
  }

  async function handleRegister() {
    if (!name.trim()) { setErr("Please enter your full name."); return; }
    if (!email) { setErr("Please enter your email address."); return; }
    if (!password) { setErr("Please enter a password."); return; }
    if (password.length < 6) { setErr("Password must be at least 6 characters."); return; }
    setLoading(true); setErr(""); setSuccess("");
    try {
      const user = await registerWithEmail(name.trim(), email, password);
      if (user) { setSuccess("Account created! Signing you in..."); onLogin(user); }
    } catch (e: any) {
      if (e.code === "auth/email-already-in-use") setErr("An account with this email already exists. Please log in.");
      else if (e.code === "auth/invalid-email") setErr("Please enter a valid email address.");
      else if (e.code === "auth/weak-password") setErr("Password is too weak. Use at least 6 characters.");
      else setErr(e.message || "Registration failed. Please try again.");
    }
    setLoading(false);
  }

  const inp: any = {
    width:"100%", background:"#0d1423", border:"1.5px solid #1e2d45",
    borderRadius:10, padding:"13px 16px", fontSize:14, color:"#f1f5f9",
    outline:"none", boxSizing:"border-box", fontFamily:"inherit",
    transition:"border 0.2s",
  };
  const btnPrimary: any = {
    width:"100%", background:"linear-gradient(135deg,#2563eb,#1d4ed8)",
    border:"none", borderRadius:11, padding:"14px", fontSize:15,
    color:"#fff", cursor:"pointer", fontWeight:700, fontFamily:"inherit",
    boxShadow:"0 4px 15px #2563eb44", transition:"opacity 0.2s",
  };
  const btnGoogle: any = {
    width:"100%", background:"#fff", color:"#1f2937",
    border:"1.5px solid #e5e7eb", borderRadius:11, padding:"13px 20px",
    fontSize:14, fontWeight:700, cursor:"pointer", display:"flex",
    alignItems:"center", justifyContent:"center", gap:10,
    fontFamily:"inherit", boxShadow:"0 2px 8px #0002",
  };
  const tabBtn = (active: boolean) => ({
    flex:1, padding:"10px 8px", borderRadius:9, fontSize:13,
    fontWeight:700, cursor:"pointer", border:"none",
    background: active ? "#2563eb" : "#0d1423",
    color: active ? "#fff" : "#64748b",
    transition:"all 0.2s",
  });

  return (
    <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", background:"#080e1a", fontFamily:"'Nunito Sans', sans-serif", padding:"20px 16px" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Nunito+Sans:wght@400;600;700;800;900&display=swap');
        * { box-sizing: border-box; }
        .ls-input:focus { border-color: #2563eb !important; }
        .ls-btn:hover { opacity: 0.88; }
        .ls-tab:hover { background: #111827 !important; }
        @media (max-width: 480px) {
          .ls-card { padding: 28px 20px !important; }
          .ls-logo-text { font-size: 22px !important; }
        }
      `}</style>

      <div className="ls-card" style={{ background:"#0f172a", border:"1px solid #1e2d45", borderRadius:20, padding:"40px 36px", width:"100%", maxWidth:420, boxShadow:"0 25px 60px #00000080" }}>

        {/* Header */}
        <div style={{ textAlign:"center", marginBottom:28 }}>
          <div style={{ width:68, height:68, borderRadius:20, overflow:"hidden", margin:"0 auto 14px", boxShadow:"0 4px 24px #2563eb44" }}>
            <AppLogo size={68} borderRadius={20} />
          </div>
          <div className="ls-logo-text" style={{ fontSize:26, fontWeight:900, color:"#f1f5f9", letterSpacing:-0.5 }}>UniPOS Pro</div>
          <div style={{ fontSize:12, color:"#475569", marginTop:4, letterSpacing:0.5, textTransform:"uppercase", fontWeight:700 }}>Business Management Suite</div>
        </div>

        {/* Tab switcher */}
        <div style={{ display:"flex", gap:6, marginBottom:24, background:"#080e1a", borderRadius:11, padding:4 }}>
          {(["google","email","register"] as const).map(t => (
            <button key={t} className="ls-tab" style={tabBtn(tab===t)} onClick={()=>{setTab(t);setErr("");setSuccess("");}}>
              {t==="google" ? "Google" : t==="email" ? "Log In" : "Register"}
            </button>
          ))}
        </div>

        {/* Loading */}
        {loading && (
          <div style={{ textAlign:"center", padding:"32px 0", color:"#64748b" }}>
            <div style={{ width:36, height:36, border:"3px solid #1e3a5f", borderTop:"3px solid #3b82f6", borderRadius:"50%", animation:"spin 0.8s linear infinite", margin:"0 auto 12px" }} />
            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
            <div style={{ fontSize:13 }}>Please wait...</div>
          </div>
        )}

        {/* Google Tab */}
        {!loading && tab === "google" && (
          <div>
            <div style={{ background:"#080e1a", borderRadius:12, padding:"14px 16px", marginBottom:20, fontSize:13, color:"#64748b", lineHeight:1.7, textAlign:"center" }}>
              Sign in with your Google account.<br/>
              <span style={{ color:"#94a3b8" }}>Your data syncs across all devices automatically.</span>
            </div>
            <button className="ls-btn" onClick={handleGoogle} style={btnGoogle}>
              <svg width="20" height="20" viewBox="0 0 48 48">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
              </svg>
              Continue with Google
            </button>
            <div style={{ textAlign:"center", fontSize:12, color:"#334155", margin:"16px 0" }}>— or use email instead —</div>
            <button style={{ ...btnPrimary, background:"transparent", border:"1.5px solid #1e2d45", boxShadow:"none", color:"#94a3b8", fontSize:13 }} onClick={()=>{setTab("email");setErr("");}}>
              Log in with Email
            </button>
          </div>
        )}

        {/* Email Login Tab */}
        {!loading && tab === "email" && (
          <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
            <div>
              <label style={{ fontSize:11, fontWeight:700, color:"#64748b", textTransform:"uppercase", letterSpacing:1, display:"block", marginBottom:6 }}>Email Address</label>
              <input className="ls-input" style={inp()} type="email" placeholder="you@example.com"
                value={email} onChange={e=>setEmail(e.target.value)}
                onKeyDown={e=>e.key==="Enter"&&handleEmailLogin()} autoComplete="email" />
            </div>
            <div>
              <label style={{ fontSize:11, fontWeight:700, color:"#64748b", textTransform:"uppercase", letterSpacing:1, display:"block", marginBottom:6 }}>Password</label>
              <div style={{ position:"relative" }}>
                <input className="ls-input" style={inp()} type={showPass?"text":"password"} placeholder="Enter your password"
                  value={password} onChange={e=>setPassword(e.target.value)}
                  onKeyDown={e=>e.key==="Enter"&&handleEmailLogin()} autoComplete="current-password" />
                <button onClick={()=>setShowPass(v=>!v)} style={{ position:"absolute", right:12, top:"50%", transform:"translateY(-50%)", background:"none", border:"none", color:"#475569", cursor:"pointer", fontSize:16, padding:4 }}>
                  {showPass ? "🙈" : "👁"}
                </button>
              </div>
            </div>
            <button className="ls-btn" onClick={handleEmailLogin} style={btnPrimary}>Log In</button>
            <div style={{ textAlign:"center", fontSize:12, color:"#475569", marginTop:4 }}>
              Don't have an account?{" "}
              <span style={{ color:"#3b82f6", cursor:"pointer", fontWeight:700 }} onClick={()=>{setTab("register");setErr("");}}>Register here</span>
            </div>
          </div>
        )}

        {/* Register Tab */}
        {!loading && tab === "register" && (
          <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
            <div>
              <label style={{ fontSize:11, fontWeight:700, color:"#64748b", textTransform:"uppercase", letterSpacing:1, display:"block", marginBottom:6 }}>Full Name</label>
              <input className="ls-input" style={inp()} type="text" placeholder="Your full name"
                value={name} onChange={e=>setName(e.target.value)} autoComplete="name" />
            </div>
            <div>
              <label style={{ fontSize:11, fontWeight:700, color:"#64748b", textTransform:"uppercase", letterSpacing:1, display:"block", marginBottom:6 }}>Email Address</label>
              <input className="ls-input" style={inp()} type="email" placeholder="you@example.com"
                value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" />
            </div>
            <div>
              <label style={{ fontSize:11, fontWeight:700, color:"#64748b", textTransform:"uppercase", letterSpacing:1, display:"block", marginBottom:6 }}>Password <span style={{ color:"#475569", fontWeight:400, textTransform:"none", letterSpacing:0 }}>(min. 6 characters)</span></label>
              <div style={{ position:"relative" }}>
                <input className="ls-input" style={inp()} type={showPass?"text":"password"} placeholder="Create a strong password"
                  value={password} onChange={e=>setPassword(e.target.value)}
                  onKeyDown={e=>e.key==="Enter"&&handleRegister()} autoComplete="new-password" />
                <button onClick={()=>setShowPass(v=>!v)} style={{ position:"absolute", right:12, top:"50%", transform:"translateY(-50%)", background:"none", border:"none", color:"#475569", cursor:"pointer", fontSize:16, padding:4 }}>
                  {showPass ? "🙈" : "👁"}
                </button>
              </div>
              {password.length > 0 && (
                <div style={{ marginTop:6, display:"flex", gap:4 }}>
                  {[1,2,3,4].map(i => (
                    <div key={i} style={{ flex:1, height:3, borderRadius:4, background: password.length >= i*2 ? (password.length >= 8 ? "#22c55e" : "#f59e0b") : "#1e2d45" }} />
                  ))}
                  <span style={{ fontSize:10, color: password.length >= 8 ? "#22c55e" : "#f59e0b", marginLeft:6, whiteSpace:"nowrap" }}>
                    {password.length >= 8 ? "Strong" : "Weak"}
                  </span>
                </div>
              )}
            </div>
            <button className="ls-btn" onClick={handleRegister} style={btnPrimary}>Create Account</button>
            <div style={{ textAlign:"center", fontSize:12, color:"#475569", marginTop:4 }}>
              Already have an account?{" "}
              <span style={{ color:"#3b82f6", cursor:"pointer", fontWeight:700 }} onClick={()=>{setTab("email");setErr("");}}>Log in</span>
            </div>
          </div>
        )}

        {/* Error */}
        {err && (
          <div style={{ marginTop:14, padding:"10px 14px", background:"#7f1d1d22", border:"1px solid #f8717144", borderRadius:10, fontSize:13, color:"#fca5a5", display:"flex", alignItems:"flex-start", gap:8 }}>
            <span style={{ flexShrink:0 }}>⚠️</span> {err}
          </div>
        )}

        {/* Success */}
        {success && (
          <div style={{ marginTop:14, padding:"10px 14px", background:"#14532d22", border:"1px solid #4ade8044", borderRadius:10, fontSize:13, color:"#86efac", display:"flex", alignItems:"center", gap:8 }}>
            <span>✅</span> {success}
          </div>
        )}

        {/* Footer note */}
        <div style={{ marginTop:22, paddingTop:16, borderTop:"1px solid #0f172a", textAlign:"center", fontSize:11, color:"#334155", lineHeight:1.8 }}>
          🔒 Your data is securely stored in Firebase Firestore.<br/>
          Access it from any device after signing in.
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// RETURNS  (Sales Return + Purchase Return combined)
// ═══════════════════════════════════════════════════════════════════════════════

function Returns({ data, setData }) {
  const [tab, setTab] = useState("sales"); // "sales" | "purchase"
  const [showForm, setShowForm] = useState(false);
  const [editReturn, setEditReturn] = useState(null);

  // ── Sales Return form defaults ──
  const emptySR = { date:today, client:"", originalInvoiceId:"", items:[{name:"",qty:1,price:0}], reason:"Defective", refundMethod:"Balance Credit", note:"" };
  const [srForm, setSrForm] = useState(emptySR);
  const setSR = (k,v) => setSrForm(f=>({...f,[k]:v}));

  // ── Purchase Return form defaults ──
  const emptyPR = { date:today, supplier:"", originalInvoiceId:"", items:[{name:"",qty:1,cost:0}], reason:"Wrong Item", refundMethod:"Balance Credit", note:"" };
  const [prForm, setPrForm] = useState(emptyPR);
  const setPR = (k,v) => setPrForm(f=>({...f,[k]:v}));

  const salesReturns   = data.salesReturns   || [];
  const purchaseReturns = data.purchaseReturns || [];

  // ── Helpers ──
  const srTotal = srForm.items.reduce((s,i)=>s+Number(i.qty)*Number(i.price),0);
  const prTotal = prForm.items.reduce((s,i)=>s+Number(i.qty)*Number(i.cost),0);

  const openSR = (ret=null) => {
    if (ret) {
      setSrForm({...ret});
    } else {
      setSrForm(emptySR);
    }
    setEditReturn(ret); setShowForm(true);
  };

  const openPR = (ret=null) => {
    if (ret) {
      setPrForm({...ret});
    } else {
      setPrForm(emptyPR);
    }
    setEditReturn(ret); setShowForm(true);
  };

  // ── When selecting original sales invoice → auto-fill items ──
  const onPickSalesInvoice = id => {
    const inv = data.salesInvoices.find(i=>i.id===id);
    if (!inv) { setSR("originalInvoiceId",id); return; }
    const items = (inv.items||[]).map(i=>({ name:i.name||i.title||"", qty:Number(i.qty)||1, price:Number(i.price||i.rate||i.unitPrice)||0, color:i.color||"", size:i.size||"" }));
    setSrForm(f=>({...f, originalInvoiceId:id, client:inv.client||f.client, items:items.length?items:f.items }));
  };

  const onPickPurchaseInvoice = id => {
    const inv = data.purchaseInvoices.find(i=>i.id===id);
    if (!inv) { setPR("originalInvoiceId",id); return; }
    const items = (inv.items||[]).map(i=>({ name:i.name||"", qty:Number(i.qty)||1, cost:Number(i.cost)||0, color:i.color||"", size:i.size||"" }));
    setPrForm(f=>({...f, originalInvoiceId:id, supplier:inv.supplier||f.supplier, items:items.length?items:f.items }));
  };

  // ── Restock inventory helper (uses shared adjustInventoryStock, matches by color+size when available) ──
  const restockItems = (items, sign=+1) => adjustInventoryStock(items, sign);

  // ── Save Sales Return ──
  const saveSR = () => {
    if (!srForm.client || srForm.items.every(i=>!i.name)) return;
    const id = editReturn?.id || `SR-${uid("SR")}`;
    const ret = { ...srForm, id, total:srTotal, type:"sales" };

    if (editReturn) {
      // Reverse old stock effect, apply new
      const oldRet = salesReturns.find(r=>r.id===id);
      const netDelta = (oldRet?.total||0) - srTotal; // positive => balance increases (less return), negative => decreases
      setData(d=>({
        ...d,
        salesReturns: d.salesReturns.map(r=>r.id===id?ret:r),
        inventory: restockItems(ret.items,+1)(restockItems(oldRet?.items||[],-1)(d.inventory)),
        clients: d.clients.map(c=>c.name===ret.client
          ? {...c, balance:Math.max(0,c.balance+(oldRet?.total||0)-srTotal),
              ledger:[...(c.ledger||[]), { date:ret.date, desc:"Return Edited", ref:id,
                debit: netDelta>0?netDelta:0, credit: netDelta<0?-netDelta:0 }] }
          : c
        ),
      }));
    } else {
      const cf = { id:Date.now(), refId:id, date:ret.date, type:"Outflow", category:"Sales Return", description:`Return ${id} · ${ret.client}`, amount:srTotal };
      setData(d=>({
        ...d,
        salesReturns: [...(d.salesReturns||[]), ret],
        inventory: restockItems(ret.items,+1)(d.inventory),
        clients: d.clients.map(c=>c.name===ret.client
          ? {...c, balance:Math.max(0,c.balance-srTotal),
              ledger:[...(c.ledger||[]), { date:ret.date, desc:"Sales Return", ref:id, debit:0, credit:srTotal }] }
          : c
        ),
        cashflows: ret.refundMethod==="Cash Refund" ? [...d.cashflows,cf] : d.cashflows,
      }));
    }
    setShowForm(false); setSrForm(emptySR); setEditReturn(null);
  };

  // ── Delete Sales Return ──
  const deleteSR = ret => {
    if (!window.confirm("Delete this sales return? Inventory & balance will be reversed.")) return;
    setData(d=>({
      ...d,
      salesReturns: (d.salesReturns||[]).filter(r=>r.id!==ret.id),
      inventory: restockItems(ret.items,-1)(d.inventory),
      clients: d.clients.map(c=>c.name===ret.client
        ? {...c, balance:c.balance+ret.total,
            ledger:[...(c.ledger||[]), { date:today, desc:"Return Deleted (Reversal)", ref:ret.id, debit:ret.total, credit:0 }] }
        : c
      ),
      cashflows: d.cashflows.filter(c=>c.refId!==ret.id),
    }));
  };

  // ── Save Purchase Return ──
  const savePR = () => {
    if (!prForm.supplier || prForm.items.every(i=>!i.name)) return;
    const id = editReturn?.id || `PR-${uid("PR")}`;
    const ret = { ...prForm, id, total:prTotal, type:"purchase" };

    if (editReturn) {
      const oldRet = purchaseReturns.find(r=>r.id===id);
      const netDelta = (oldRet?.total||0) - prTotal;
      setData(d=>({
        ...d,
        purchaseReturns: d.purchaseReturns.map(r=>r.id===id?ret:r),
        inventory: restockItems(ret.items,-1)(restockItems(oldRet?.items||[],+1)(d.inventory)),
        suppliers: d.suppliers.map(s=>s.name===ret.supplier
          ? {...s, balance:Math.max(0,s.balance+(oldRet?.total||0)-prTotal),
              ledger:[...(s.ledger||[]), { date:ret.date, desc:"Return Edited", ref:id,
                debit: netDelta<0?-netDelta:0, credit: netDelta>0?netDelta:0 }] }
          : s
        ),
      }));
    } else {
      const cf = { id:Date.now(), refId:id, date:ret.date, type:"Inflow", category:"Purchase Return", description:`Return ${id} · ${ret.supplier}`, amount:prTotal };
      setData(d=>({
        ...d,
        purchaseReturns: [...(d.purchaseReturns||[]), ret],
        inventory: restockItems(ret.items,-1)(d.inventory),
        suppliers: d.suppliers.map(s=>s.name===ret.supplier
          ? {...s, balance:Math.max(0,s.balance-prTotal),
              ledger:[...(s.ledger||[]), { date:ret.date, desc:"Purchase Return", ref:id, debit:prTotal, credit:0 }] }
          : s
        ),
        cashflows: ret.refundMethod==="Cash Received" ? [...d.cashflows,cf] : d.cashflows,
      }));
    }
    setShowForm(false); setPrForm(emptyPR); setEditReturn(null);
  };

  // ── Delete Purchase Return ──
  const deletePR = ret => {
    if (!window.confirm("Delete this purchase return? Inventory & balance will be reversed.")) return;
    setData(d=>({
      ...d,
      purchaseReturns: (d.purchaseReturns||[]).filter(r=>r.id!==ret.id),
      inventory: restockItems(ret.items,+1)(d.inventory),
      suppliers: d.suppliers.map(s=>s.name===ret.supplier
        ? {...s, balance:s.balance+ret.total,
            ledger:[...(s.ledger||[]), { date:today, desc:"Return Deleted (Reversal)", ref:ret.id, debit:0, credit:ret.total }] }
        : s
      ),
      cashflows: d.cashflows.filter(c=>c.refId!==ret.id),
    }));
  };

  const isSales = tab==="sales";
  const returns = isSales ? [...salesReturns].reverse() : [...purchaseReturns].reverse();
  const totalVal = returns.reduce((s,r)=>s+(r.total||0),0);

  const srReasons  = ["Defective","Wrong Size","Wrong Color","Wrong Item","Customer Changed Mind","Excess Quantity","Damaged in Transit","Other"];
  const prReasons  = ["Wrong Item","Defective/Damaged","Excess Quantity","Quality Issue","Late Delivery","Expired/Near Expiry","Other"];
  const srRefunds  = ["Balance Credit","Cash Refund","Exchange"];
  const prRefunds  = ["Balance Credit","Cash Received","Exchange"];

  // ── Item row helpers ──
  const addSRItem  = () => setSrForm(f=>({...f,items:[...f.items,{name:"",qty:1,price:0}]}));
  const addPRItem  = () => setPrForm(f=>({...f,items:[...f.items,{name:"",qty:1,cost:0}]}));
  const remSRItem  = i  => setSrForm(f=>({...f,items:f.items.filter((_,j)=>j!==i)}));
  const remPRItem  = i  => setPrForm(f=>({...f,items:f.items.filter((_,j)=>j!==i)}));
  const setSRItem  = (i,k,v) => setSrForm(f=>({...f,items:f.items.map((it,j)=>j===i?{...it,[k]:v}:it)}));
  const setPRItem  = (i,k,v) => setPrForm(f=>({...f,items:f.items.map((it,j)=>j===i?{...it,[k]:v}:it)}));

  return (
    <div>
      {/* Header */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20, flexWrap:"wrap", gap:10 }}>
        <div>
          <div className="page-title" style={{ fontSize:20, fontWeight:900, color:T.text }}>↩️ Returns Management</div>
          <div className="page-sub" style={{ fontSize:12, color:T.muted }}>Sales &amp; Purchase returns · Inventory restocked · Balance adjusted</div>
        </div>
        <button style={btn(tab==="sales"?T.danger:T.accent)} onClick={()=>{ isSales?openSR():openPR(); }}>
          + New {isSales?"Sales":"Purchase"} Return
        </button>
      </div>

      {/* Summary cards */}
      <div className="stat-grid-2" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:18 }}>
        <StatCard icon="↩️" label="Sales Returns" value={salesReturns.length.toString()} sub={`৳ ${salesReturns.reduce((s,r)=>s+(r.total||0),0).toLocaleString()}`} color={T.danger} glow={T.dangerGlow} />
        <StatCard icon="↪️" label="Purchase Returns" value={purchaseReturns.length.toString()} sub={`৳ ${purchaseReturns.reduce((s,r)=>s+(r.total||0),0).toLocaleString()}`} color={T.accent} glow={T.accentGlow} />
      </div>

      {/* Tabs */}
      <div style={{ display:"flex", gap:8, marginBottom:16 }}>
        <button style={pill(tab==="sales",T.danger)} onClick={()=>setTab("sales")}>↩️ Sales Returns ({salesReturns.length})</button>
        <button style={pill(tab==="purchase",T.accent)} onClick={()=>setTab("purchase")}>↪️ Purchase Returns ({purchaseReturns.length})</button>
      </div>

      {/* Table */}
      <div style={glassCard()}>
        <div className="table-wrap" style={{ overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse", minWidth:560 }}>
            <thead>
              <tr>{["Return ID","Date",isSales?"Client":"Supplier","Orig. Invoice","Items","Reason","Refund Method","Total ৳","Actions"].map(h=>(
                <th key={h} style={{ padding:"11px 14px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface, whiteSpace:"nowrap" }}>{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {returns.length===0 && (
                <tr><td colSpan={9} style={{ padding:"50px", textAlign:"center", color:T.dim, fontSize:14 }}>
                  No {isSales?"sales":"purchase"} returns yet. Click "+ New {isSales?"Sales":"Purchase"} Return" to record one.
                </td></tr>
              )}
              {returns.map(r=>(
                <tr key={r.id} style={{ borderBottom:`1px solid ${T.border}` }} onMouseEnter={e=>e.currentTarget.style.background=T.cardHover} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                  <td style={{ padding:"11px 14px", fontFamily:T.mono, fontSize:12, color:isSales?T.danger:T.accent, fontWeight:700 }}>{r.id}</td>
                  <td style={{ padding:"11px 14px", color:T.muted, fontSize:12 }}>{r.date}</td>
                  <td style={{ padding:"11px 14px", fontWeight:600, color:T.text }}>{isSales?r.client:r.supplier}</td>
                  <td style={{ padding:"11px 14px", fontFamily:T.mono, fontSize:12, color:T.primary }}>{r.originalInvoiceId||"—"}</td>
                  <td style={{ padding:"11px 14px", color:T.muted, fontSize:12 }}>{(r.items||[]).length} item{(r.items||[]).length!==1?"s":""}</td>
                  <td style={{ padding:"11px 14px" }}><Badge color={T.warning}>{r.reason}</Badge></td>
                  <td style={{ padding:"11px 14px" }}><Badge color={T.primary}>{r.refundMethod}</Badge></td>
                  <td style={{ padding:"11px 14px", fontFamily:T.mono, fontWeight:700, color:isSales?T.danger:T.accent }}>{fmtBDT(r.total||0)}</td>
                  <td style={{ padding:"11px 14px" }}>
                    <div style={{ display:"flex", gap:5 }}>
                      <button style={btn(T.accent,true,true)} onClick={()=>isSales?openSR(r):openPR(r)} title="Edit">✏️</button>
                      <button style={btn(T.danger,true,true)} onClick={()=>isSales?deleteSR(r):deletePR(r)} title="Delete">🗑</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            {returns.length>0&&(
              <tfoot>
                <tr style={{ background:T.surface }}>
                  <td colSpan={7} style={{ padding:"11px 14px", fontWeight:800, color:T.text }}>Total Returns Value</td>
                  <td style={{ padding:"11px 14px", fontFamily:T.mono, fontWeight:800, color:isSales?T.danger:T.accent }}>{fmtBDT(totalVal)}</td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* ══ SALES RETURN FORM MODAL ══ */}
      {showForm && tab==="sales" && (
        <div style={{ position:"fixed", inset:0, background:"#000000cc", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1050, padding:16 }} onClick={e=>e.target===e.currentTarget&&(setShowForm(false),setEditReturn(null))}>
          <div className="modal-inner" style={{ ...glassCard(), width:"min(640px,97vw)", maxHeight:"92vh", display:"flex", flexDirection:"column" }}>
            {/* Header */}
            <div style={{ padding:"18px 24px", borderBottom:`1px solid ${T.border}`, display:"flex", justifyContent:"space-between", alignItems:"center", flexShrink:0 }}>
              <div>
                <div style={{ fontSize:17, fontWeight:800, color:T.text }}>{editReturn?"✏️ Edit":"↩️ New"} Sales Return</div>
                <div style={{ fontSize:12, color:T.muted, marginTop:2 }}>Stock will be restocked · Client balance adjusted</div>
              </div>
              <button style={btn(T.dim,true,true)} onClick={()=>{setShowForm(false);setEditReturn(null);}}>✕</button>
            </div>
            {/* Body */}
            <div style={{ overflowY:"auto", flex:1, padding:"20px 24px" }}>
              {/* Row 1 */}
              <div className="form-grid-2" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14, marginBottom:14 }}>
                <Field label="Date"><input style={inp()} type="date" value={srForm.date} onChange={e=>setSR("date",e.target.value)} /></Field>
                <Field label="Client *">
                  <select style={sel()} value={srForm.client} onChange={e=>setSR("client",e.target.value)}>
                    <option value="">— Select client —</option>
                    {data.clients.map(c=><option key={c.id} value={c.name||c.shopName}>{c.shopName||c.name}</option>)}
                  </select>
                </Field>
                <Field label="Original Invoice (optional)">
                  <select style={sel()} value={srForm.originalInvoiceId} onChange={e=>onPickSalesInvoice(e.target.value)}>
                    <option value="">— Link invoice (auto-fills items) —</option>
                    {data.salesInvoices.map(i=><option key={i.id} value={i.id}>{i.id} · {i.client} · {fmtBDT(i.total||i.grandTotal)}</option>)}
                  </select>
                </Field>
                <Field label="Reason">
                  <select style={sel()} value={srForm.reason} onChange={e=>setSR("reason",e.target.value)}>
                    {srReasons.map(r=><option key={r}>{r}</option>)}
                  </select>
                </Field>
                <Field label="Refund Method">
                  <select style={sel()} value={srForm.refundMethod} onChange={e=>setSR("refundMethod",e.target.value)}>
                    {srRefunds.map(r=><option key={r}>{r}</option>)}
                  </select>
                </Field>
                <Field label="Note"><input style={inp()} value={srForm.note} onChange={e=>setSR("note",e.target.value)} placeholder="Optional note…" /></Field>
              </div>

              {/* Items */}
              <div style={{ marginBottom:8, fontSize:12, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>Return Items</div>
              {srForm.items.map((it,i)=>(
                <div key={i} className="item-row-grid" style={{ display:"grid", gridTemplateColumns:"2fr 1fr 1fr auto", gap:8, marginBottom:8, alignItems:"center" }}>
                  <input style={inp()} placeholder="Item name" value={it.name} onChange={e=>setSRItem(i,"name",e.target.value)} />
                  <input style={inp()} type="number" min="1" placeholder="Qty" value={it.qty} onChange={e=>setSRItem(i,"qty",e.target.value)} />
                  <div style={{ position:"relative" }}>
                    <span style={{ position:"absolute", left:9, top:"50%", transform:"translateY(-50%)", color:T.accent, fontSize:12 }}>৳</span>
                    <input style={{ ...inp(), paddingLeft:20 }} type="number" min="0" placeholder="Price" value={it.price} onChange={e=>setSRItem(i,"price",e.target.value)} />
                  </div>
                  <button style={btn(T.danger,true,true)} onClick={()=>remSRItem(i)} disabled={srForm.items.length===1}>✕</button>
                </div>
              ))}
              <button style={{ ...btn(T.dim,true,true), marginBottom:14 }} onClick={addSRItem}>+ Add Item</button>

              {/* Total */}
              <div style={{ background:T.surface, borderRadius:10, padding:"12px 16px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <span style={{ fontWeight:700, color:T.text }}>Return Total</span>
                <span style={{ fontFamily:T.mono, fontSize:18, fontWeight:900, color:T.danger }}>{fmtBDT(srTotal)}</span>
              </div>
            </div>
            {/* Footer */}
            <div style={{ padding:"14px 24px", borderTop:`1px solid ${T.border}`, display:"flex", gap:10, justifyContent:"flex-end", flexShrink:0 }}>
              <button style={btn(T.dim,true)} onClick={()=>{setShowForm(false);setEditReturn(null);}}>Cancel</button>
              <button style={btn(T.danger)} onClick={saveSR} disabled={!srForm.client||srForm.items.every(i=>!i.name)}>
                {editReturn?"✓ Update Return":"✓ Save Sales Return"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══ PURCHASE RETURN FORM MODAL ══ */}
      {showForm && tab==="purchase" && (
        <div style={{ position:"fixed", inset:0, background:"#000000cc", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1050, padding:16 }} onClick={e=>e.target===e.currentTarget&&(setShowForm(false),setEditReturn(null))}>
          <div className="modal-inner" style={{ ...glassCard(), width:"min(640px,97vw)", maxHeight:"92vh", display:"flex", flexDirection:"column" }}>
            <div style={{ padding:"18px 24px", borderBottom:`1px solid ${T.border}`, display:"flex", justifyContent:"space-between", alignItems:"center", flexShrink:0 }}>
              <div>
                <div style={{ fontSize:17, fontWeight:800, color:T.text }}>{editReturn?"✏️ Edit":"↪️ New"} Purchase Return</div>
                <div style={{ fontSize:12, color:T.muted, marginTop:2 }}>Stock will be deducted · Supplier balance adjusted</div>
              </div>
              <button style={btn(T.dim,true,true)} onClick={()=>{setShowForm(false);setEditReturn(null);}}>✕</button>
            </div>
            <div style={{ overflowY:"auto", flex:1, padding:"20px 24px" }}>
              <div className="form-grid-2" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14, marginBottom:14 }}>
                <Field label="Date"><input style={inp()} type="date" value={prForm.date} onChange={e=>setPR("date",e.target.value)} /></Field>
                <Field label="Supplier *">
                  <select style={sel()} value={prForm.supplier} onChange={e=>setPR("supplier",e.target.value)}>
                    <option value="">— Select supplier —</option>
                    {data.suppliers.map(s=><option key={s.id} value={s.name}>{s.name}</option>)}
                  </select>
                </Field>
                <Field label="Original Invoice (optional)">
                  <select style={sel()} value={prForm.originalInvoiceId} onChange={e=>onPickPurchaseInvoice(e.target.value)}>
                    <option value="">— Link invoice (auto-fills items) —</option>
                    {data.purchaseInvoices.map(i=><option key={i.id} value={i.id}>{i.id} · {i.supplier} · {fmtBDT(i.total||i.grandTotal)}</option>)}
                  </select>
                </Field>
                <Field label="Reason">
                  <select style={sel()} value={prForm.reason} onChange={e=>setPR("reason",e.target.value)}>
                    {prReasons.map(r=><option key={r}>{r}</option>)}
                  </select>
                </Field>
                <Field label="Refund Method">
                  <select style={sel()} value={prForm.refundMethod} onChange={e=>setPR("refundMethod",e.target.value)}>
                    {prRefunds.map(r=><option key={r}>{r}</option>)}
                  </select>
                </Field>
                <Field label="Note"><input style={inp()} value={prForm.note} onChange={e=>setPR("note",e.target.value)} placeholder="Optional note…" /></Field>
              </div>

              <div style={{ marginBottom:8, fontSize:12, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>Return Items</div>
              {prForm.items.map((it,i)=>(
                <div key={i} className="item-row-grid" style={{ display:"grid", gridTemplateColumns:"2fr 1fr 1fr auto", gap:8, marginBottom:8, alignItems:"center" }}>
                  <input style={inp()} placeholder="Item name" value={it.name} onChange={e=>setPRItem(i,"name",e.target.value)} />
                  <input style={inp()} type="number" min="1" placeholder="Qty" value={it.qty} onChange={e=>setPRItem(i,"qty",e.target.value)} />
                  <div style={{ position:"relative" }}>
                    <span style={{ position:"absolute", left:9, top:"50%", transform:"translateY(-50%)", color:T.accent, fontSize:12 }}>৳</span>
                    <input style={{ ...inp(), paddingLeft:20 }} type="number" min="0" placeholder="Cost" value={it.cost} onChange={e=>setPRItem(i,"cost",e.target.value)} />
                  </div>
                  <button style={btn(T.danger,true,true)} onClick={()=>remPRItem(i)} disabled={prForm.items.length===1}>✕</button>
                </div>
              ))}
              <button style={{ ...btn(T.dim,true,true), marginBottom:14 }} onClick={addPRItem}>+ Add Item</button>

              <div style={{ background:T.surface, borderRadius:10, padding:"12px 16px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <span style={{ fontWeight:700, color:T.text }}>Return Total</span>
                <span style={{ fontFamily:T.mono, fontSize:18, fontWeight:900, color:T.accent }}>{fmtBDT(prTotal)}</span>
              </div>
            </div>
            <div style={{ padding:"14px 24px", borderTop:`1px solid ${T.border}`, display:"flex", gap:10, justifyContent:"flex-end", flexShrink:0 }}>
              <button style={btn(T.dim,true)} onClick={()=>{setShowForm(false);setEditReturn(null);}}>Cancel</button>
              <button style={btn(T.accent)} onClick={savePR} disabled={!prForm.supplier||prForm.items.every(i=>!i.name)}>
                {editReturn?"✓ Update Return":"✓ Save Purchase Return"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// DEMO POPUP COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
const DEMO_SLIDES = [
  { icon:"📦", title:"Inventory Management", desc:"Track your products, colors, sizes & stock levels in real-time. Set minimum stock alerts and never run out." },
  { icon:"🧾", title:"Sales & Invoicing", desc:"Create professional invoices, manage POS terminal, track paid/unpaid status, and handle multiple channels — In-Store, Daraz, Website & more." },
  { icon:"📊", title:"Financial Dashboard", desc:"Real-time KPIs, profit/loss charts, cash flow tracking, expense management and full income statements." },
  { icon:"👥", title:"Clients & Suppliers", desc:"Maintain full ledgers for clients and suppliers. Track balances, payment history, and outstanding dues." },
  { icon:"☁️", title:"Cloud Sync", desc:"All data syncs securely to Firebase Firestore. Access from any device after signing in. Export to Excel anytime." },
];

function DemoPopup({ onClose }: { onClose: ()=>void }) {
  const [slide, setSlide] = useState(0);
  const [animDir, setAnimDir] = useState<"in"|"out">("in");
  const total = DEMO_SLIDES.length;

  const go = (dir: 1|-1) => {
    setAnimDir("out");
    setTimeout(()=>{
      setSlide(s=>(s+dir+total)%total);
      setAnimDir("in");
    }, 200);
  };

  const s = DEMO_SLIDES[slide];

  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.75)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:2000, padding:20, backdropFilter:"blur(6px)" }}>
      <div style={{ width:"min(500px,95vw)", background:"#0c1424", border:"1px solid #1e3a5f", borderRadius:20, overflow:"hidden", boxShadow:"0 30px 80px rgba(0,0,0,0.6)", animation:"demoIn 0.4s cubic-bezier(.17,.67,.4,1.2)" }}>
        <style>{`
          @keyframes demoIn { from { opacity:0; transform:scale(0.88) translateY(20px); } to { opacity:1; transform:scale(1) translateY(0); } }
          @keyframes slideIn { from { opacity:0; transform:translateX(30px); } to { opacity:1; transform:translateX(0); } }
          @keyframes slideOut { from { opacity:1; transform:translateX(0); } to { opacity:0; transform:translateX(-30px); } }
        `}</style>
        {/* Header */}
        <div style={{ background:"linear-gradient(135deg,#1a2e4a,#0d1f35)", padding:"22px 24px 16px", position:"relative" }}>
          <div style={{ fontSize:11, fontWeight:700, color:"#3b82f6", textTransform:"uppercase", letterSpacing:2, marginBottom:6 }}>Welcome to</div>
          <div style={{ fontSize:22, fontWeight:900, color:"#f1f5f9", display:"flex", alignItems:"center", gap:10 }}>
            <AppLogo size={28} borderRadius={8} /> UniPOS Pro
          </div>
          <div style={{ fontSize:13, color:"#64748b", marginTop:4 }}>Your complete business management suite</div>
          <button onClick={onClose} style={{ position:"absolute", top:16, right:16, background:"transparent", border:"1px solid #1e3a5f", borderRadius:8, color:"#475569", cursor:"pointer", fontSize:16, width:32, height:32, display:"flex", alignItems:"center", justifyContent:"center" }}>✕</button>
        </div>

        {/* Slide dots */}
        <div style={{ display:"flex", justifyContent:"center", gap:6, padding:"14px 0 0", background:"#080e1a" }}>
          {DEMO_SLIDES.map((_,i)=>(
            <div key={i} onClick={()=>setSlide(i)} style={{ width:i===slide?22:7, height:7, borderRadius:4, background:i===slide?"#3b82f6":"#1e3a5f", cursor:"pointer", transition:"all 0.25s" }} />
          ))}
        </div>

        {/* Slide content */}
        <div style={{ padding:"28px 32px 24px", background:"#080e1a", minHeight:200, display:"flex", flexDirection:"column", alignItems:"center", textAlign:"center", animation:`${animDir==="in"?"slideIn":"slideOut"} 0.2s ease` }}>
          <div style={{ fontSize:56, marginBottom:16, lineHeight:1 }}>{s.icon}</div>
          <div style={{ fontSize:18, fontWeight:800, color:"#f1f5f9", marginBottom:10 }}>{s.title}</div>
          <div style={{ fontSize:14, color:"#94a3b8", lineHeight:1.7, maxWidth:380 }}>{s.desc}</div>
        </div>

        {/* Navigation */}
        <div style={{ padding:"16px 24px 24px", background:"#080e1a", display:"flex", alignItems:"center", justifyContent:"space-between", borderTop:"1px solid #0f172a" }}>
          <button onClick={()=>go(-1)} style={{ background:"transparent", border:"1px solid #1e3a5f", borderRadius:10, padding:"8px 18px", color:"#64748b", cursor:"pointer", fontSize:13, fontWeight:700 }}>← Prev</button>
          <span style={{ fontSize:12, color:"#334155" }}>{slide+1} / {total}</span>
          {slide < total-1
            ? <button onClick={()=>go(1)} style={{ background:"linear-gradient(135deg,#2563eb,#1d4ed8)", border:"none", borderRadius:10, padding:"8px 20px", color:"#fff", cursor:"pointer", fontSize:13, fontWeight:700 }}>Next →</button>
            : <button onClick={onClose} style={{ background:"linear-gradient(135deg,#059669,#047857)", border:"none", borderRadius:10, padding:"8px 20px", color:"#fff", cursor:"pointer", fontSize:13, fontWeight:700 }}>🚀 Get Started</button>
          }
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
export default function App() {
  const [active, setActiveRaw] = useState(() => {
    try { return localStorage.getItem("unipos_active_tab") || "dashboard"; }
    catch { return "dashboard"; }
  });
  const setActive = (id: string) => {
    setActiveRaw(id);
    try { localStorage.setItem("unipos_active_tab", id); } catch {}
  };
  const [data, setData] = useState(INIT);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const themeMode = useThemeMode();
  const T = buildTheme(themeMode);
  const glassCard = { background:T.card, border:`1px solid ${T.border}`, borderRadius:16 };
  const [showDemo, setShowDemo] = useState(() => {
    try { return !localStorage.getItem("unipos_demo_seen"); } catch { return true; }
  });
  const closeDemo = () => {
    try { localStorage.setItem("unipos_demo_seen","1"); } catch {}
    setShowDemo(false);
  };

  // ── Auth & Sync State ──
  const [appUser, setAppUser]       = useState<AppUser|null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  // FIX: previously the loading screen dropped as soon as auth resolved (authLoading=false),
  // but doLoad() — which actually fetches real Firestore data — was still in flight. That left
  // a window where the approved-user app screens rendered with `data` still at its INIT/demo
  // value, then briefly swapped to real data once doLoad() finished a moment later. This was
  // most visible on a hard refresh (F5) of any page, since that's the only time this mount
  // sequence runs — client-side navigation never remounts App. dataLoading now also gates the
  // loading screen so we don't render real screens until the actual data is in.
  const [dataLoading, setDataLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<"idle"|"syncing"|"saved"|"error">("idle");
  const [lastSynced, setLastSynced] = useState<string|null>(null);
  const [xlsxStatus, setXlsxStatus] = useState<"idle"|"exporting"|"done"|"error">("idle");
  const saveQueue = useRef<any>(null);
  const syncTimer = useRef<any>(null);

  // ── Firebase Auth listener (runs once) ──
  useEffect(() => {
    const unsub = onAuthChange(async (user) => {
      setDataLoading(true);
      setAppUser(user);
      setAuthLoading(false);
      if (user && user.status === "approved") {
        await doLoad(user.uid);
      } else {
        setData(INIT);
        setSyncStatus("idle");
      }
      setDataLoading(false);
    });
    return () => unsub();
  }, []);

  // ── Instant auto-save: fires immediately on every data change ──
  const saveSeq = useRef(0);
  const skipNextSave = useRef(false);
  useEffect(() => {
    if (!appUser || appUser.status !== "approved") return; // pending users never write data
    if (skipNextSave.current) { skipNextSave.current = false; return; } // don't re-save right after a load
    doSave(appUser.uid, data);
  }, [data]);

  // ── Load SheetJS from CDN if not already present ──
  useEffect(() => {
    if ((window as any).XLSX) return;
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
    s.async = true;
    document.head.appendChild(s);
  }, []);
  // ── Periodic safety-net save (in case the instant-save effect above ever misses a beat) ──
  // FIX: previously this closed over `data` from when the effect last ran (only on [appUser]
  // change), so after a while it kept re-saving a STALE snapshot every 3 minutes and could
  // overwrite real edits with old/demo data. Using a ref keeps it always pointing at the
  // latest data without needing `data` in the dependency array (which would reset the timer
  // on every keystroke).
  const dataRef = useRef(data);
  useEffect(() => { dataRef.current = data; }, [data]);
  useEffect(() => {
    if (!appUser || appUser.status !== "approved") return;
    syncTimer.current = setInterval(() => { doSave(appUser.uid, dataRef.current); }, 3 * 60 * 1000);
    return () => clearInterval(syncTimer.current);
  }, [appUser]);

  async function doLoad(uid: string) {
    setSyncStatus("syncing");
    const d = await loadData(uid);
    skipNextSave.current = true;
    if (d) {
      // ── Safe merge: keep INIT keys as fallback so new fields added in updates never break existing data ──
      const merged: any = { ...INIT };
      for (const key of Object.keys(INIT)) {
        if ((d as any)[key] !== undefined && (d as any)[key] !== null) {
          merged[key] = (d as any)[key];
        }
      }
      // Also carry over any extra keys Firestore may have (future-proofing)
      for (const key of Object.keys(d as any)) {
        if (!(key in merged)) merged[key] = (d as any)[key];
      }
      setData(merged as typeof INIT);
      setSyncStatus("saved");
      setLastSynced(new Date().toLocaleTimeString());
    } else {
      setSyncStatus("idle");
    }
  }

  async function doSave(uid: string, d: typeof INIT) {
    const mySeq = ++saveSeq.current; // tag this save so late-arriving older saves don't clobber newer ones
    setSyncStatus("syncing");
    const ok = await saveData(uid, d);
    if (mySeq !== saveSeq.current) return; // a newer save has started/finished since; ignore this stale result
    setSyncStatus(ok ? "saved" : "error");
    if (ok) setLastSynced(new Date().toLocaleTimeString());
  }

  // ── XLSX Import state ──
  const [showImport, setShowImport]   = useState(false);
  const [importStatus, setImportStatus] = useState<"idle"|"parsing"|"done"|"error">("idle");
  const [importMsg, setImportMsg]     = useState("");
  const xlsxImportRef = useRef<any>();

  // ── Comprehensive XLSX Export (all data, separate sheets) ──
  function handleXlsxExport() {
    setXlsxStatus("exporting");
    try {
      /* global XLSX from CDN loaded via <script> in index.html — we access it via window */
      const XL = (window as any).XLSX;
      if (!XL) { setXlsxStatus("error"); return; }

      const wb = XL.utils.book_new();
      wb.Props = { Title:"UniPOS Pro Backup", Author:"UniPOS Pro", CreatedDate:new Date() };

      // ── helper: add a sheet from array-of-objects ──
      const addSheet = (name: string, rows: any[]) => {
        if (!rows || rows.length === 0) {
          const ws = XL.utils.aoa_to_sheet([["No data"]]);
          XL.utils.book_append_sheet(wb, ws, name);
          return;
        }
        const ws = XL.utils.json_to_sheet(rows);
        XL.utils.book_append_sheet(wb, ws, name);
      };

      // ── helper: flatten nested objects to string for Excel ──
      const str = (v: any) => {
        if (v === null || v === undefined) return "";
        if (typeof v === "object") return JSON.stringify(v);
        return String(v);
      };

      // 1. BUSINESS INFO
      const bi = data.businessInfo as any || {};
      addSheet("BusinessInfo", [
        { Field:"Company Name", Value:bi.companyName||"" },
        { Field:"Slogan", Value:bi.slogan||"" },
        { Field:"Address", Value:bi.address||"" },
        { Field:"Contact No", Value:bi.contactNo||"" },
        { Field:"Alt Contact No", Value:bi.altContactNo||"" },
        { Field:"Email", Value:bi.email||"" },
        { Field:"Alt Email", Value:bi.altEmail||"" },
        { Field:"Website", Value:bi.website||"" },
        { Field:"Founded", Value:bi.founded||"" },
        { Field:"Facebook", Value:bi.facebook||"" },
        { Field:"Instagram", Value:bi.instagram||"" },
        { Field:"YouTube", Value:bi.youtube||"" },
        { Field:"TikTok", Value:bi.tiktok||"" },
        { Field:"WhatsApp", Value:bi.whatsapp||"" },
        { Field:"Daraz Store", Value:bi.darazStore||"" },
        { Field:"Trade ID", Value:bi.tradeId||"" },
        { Field:"Tax/VAT/TIN", Value:bi.taxId||"" },
        { Field:"Bank Name", Value:bi.bankName||"" },
        { Field:"Bank Account", Value:bi.bankAccount||"" },
        { Field:"Bank Branch", Value:bi.bankBranch||"" },
        { Field:"Delivery Partner", Value:bi.deliveryPartner||"" },
        { Field:"Business Hours", Value:bi.businessHours||"" },
        { Field:"Return Policy", Value:bi.returnPolicy||"" },
      ]);

      // 2. INVENTORY (flattened — one row per product×color×size)
      const invRows: any[] = [];
      for (const p of (data.inventory||[])) {
        for (const c of (p.colors||[])) {
          for (const sz of (p.selectedSizes||[])) {
            invRows.push({
              ID: p.id, Title: p.title, BrandName: p.brandName, StyleCode: p.styleCode,
              Category: p.category, Subcategory: p.subcategory, Department: p.department,
              Supplier: p.supplier, SKU: p.skuId,
              PurchaseValue: p.purchaseValue, DealerPrice: p.dealerPrice, MRP: p.mrp,
              PackagingCost: p.packagingCost, MainMaterial: p.mainMaterial,
              OtherMaterial: p.otherMaterial, Description: p.description,
              QtyUnit: p.qtyUnit, MinimumStock: p.minimumStock,
              ColorName: c.name, ColorHex: c.hex, Size: sz, Qty: c.sizeQtys?.[sz]||0,
            });
          }
        }
      }
      addSheet("Inventory", invRows);

      // 3. CLIENTS
      addSheet("Clients", (data.clients||[]).map(c => ({
        ID: c.id, ShopName: (c as any).shopName||c.name, Name: c.name,
        Proprietor: (c as any).proprietor||"", ContactName: (c as any).contactName||"",
        Email: (c as any).email||"", Phone: (c as any).phone||"",
        Address: (c as any).address||"", Balance: (c as any).balance||0,
        TotalInvoiced: (c as any).totalInvoiced||0, TotalPaid: (c as any).totalPaid||0,
        CreditLimit: (c as any).credit||0,
        LastPaymentDate: (c as any).lastPaymentDate||"",
        LastSalesDate: (c as any).lastSalesDate||"",
        NextPaymentDate: (c as any).nextPaymentDate||"",
      })));

      // 4. CLIENT LEDGER
      const ledgerRows: any[] = [];
      for (const c of (data.clients||[])) {
        for (const e of ((c as any).ledger||[])) {
          ledgerRows.push({ ClientName: c.name||"", Date: e.date, Description: e.desc, Ref: e.ref, Debit: e.debit||0, Credit: e.credit||0 });
        }
      }
      addSheet("ClientLedger", ledgerRows);

      // 5. SUPPLIERS
      addSheet("Suppliers", (data.suppliers||[]).map(s => ({
        ID: s.id, Name: s.name, Email: (s as any).email||"",
        Phone: (s as any).phone||"", Balance: (s as any).balance||0,
        PaymentTerms: (s as any).terms||"",
      })));

      // 6. SALES INVOICES
      const siRows: any[] = [];
      for (const inv of (data.salesInvoices||[])) {
        for (const item of (inv.items||[])) {
          siRows.push({
            InvoiceID: inv.id, Date: inv.date, Client: inv.client,
            Channel: (inv as any).channel||"", Status: inv.status,
            Total: (inv as any).grandTotal||inv.total||0,
            ItemName: item.name||"", ItemQty: item.qty||0,
            ItemPrice: (item as any).price||(item as any).rate||0,
            ItemDiscount: (item as any).discount||0,
            ItemTotal: (Number(item.qty)||0) * (Number((item as any).price||(item as any).rate)||0),
          });
        }
      }
      addSheet("SalesInvoices", siRows);

      // 7. PURCHASE INVOICES
      const piRows: any[] = [];
      for (const inv of (data.purchaseInvoices||[])) {
        for (const item of (inv.items||[])) {
          piRows.push({
            InvoiceID: inv.id, Date: inv.date, Supplier: inv.supplier,
            Status: inv.status, Total: inv.total||0,
            ItemName: item.name||"", ItemQty: item.qty||0, ItemCost: (item as any).cost||0,
          });
        }
      }
      addSheet("PurchaseInvoices", piRows);

      // 8. PURCHASE ORDERS
      const poRows: any[] = [];
      for (const po of (data.purchaseOrders||[])) {
        for (const item of ((po as any).items||[])) {
          poRows.push({
            POID: po.id, Date: (po as any).date||"", Supplier: (po as any).supplier||"",
            Status: (po as any).status||"",
            ItemName: item.name||"", ItemQty: item.qty||0, ItemCost: item.cost||0,
            Total: (po as any).total||0,
          });
        }
      }
      addSheet("PurchaseOrders", poRows);

      // 9. EXPENSES
      addSheet("Expenses", (data.expenses||[]).map(e => ({
        ID: e.id, Date: e.date, Category: e.category,
        Description: e.description, Amount: e.amount,
        PaymentMethod: (e as any).paymentMethod||"",
        Subcategory: (e as any).subcategory||"",
      })));

      // 10. CASHFLOWS
      addSheet("CashFlow", (data.cashflows||[]).map(c => ({
        ID: c.id, Date: c.date, Type: c.type,
        Category: c.category, Description: c.description, Amount: c.amount,
      })));

      // 11. SUPPLIES
      addSheet("Supplies", (data.supplies||[]).map(s => ({
        ID: s.id, Name: s.name, Qty: s.qty, Unit: s.unit,
        CostPerUnit: s.cost, ReorderPoint: s.reorder,
      })));

      // 12. SUPPLY USAGES
      addSheet("SupplyUsages", (data.supplyUsages||[]).map((u: any) => ({
        ID: u.id||"", Date: u.date||"", SupplyName: u.name||"",
        QtyUsed: u.qty||0, Note: u.note||"",
      })));

      // 13. SALES RETURNS
      const srRows: any[] = [];
      for (const r of (data.salesReturns||[])) {
        for (const item of ((r as any).items||[])) {
          srRows.push({
            ReturnID: r.id, Date: (r as any).date||"", Client: (r as any).client||"",
            OriginalInvoice: (r as any).originalInvoiceId||"",
            Reason: (r as any).reason||"", RefundMethod: (r as any).refundMethod||"",
            Total: (r as any).total||0,
            ItemName: item.name||"", ItemQty: item.qty||0, ItemPrice: item.price||0,
          });
        }
      }
      addSheet("SalesReturns", srRows.length?srRows:[{ ReturnID:"", Date:"", Client:"", OriginalInvoice:"", Reason:"", RefundMethod:"", Total:0, ItemName:"", ItemQty:0, ItemPrice:0 }]);

      // 14. PURCHASE RETURNS
      const prRows: any[] = [];
      for (const r of (data.purchaseReturns||[])) {
        for (const item of ((r as any).items||[])) {
          prRows.push({
            ReturnID: r.id, Date: (r as any).date||"", Supplier: (r as any).supplier||"",
            OriginalInvoice: (r as any).originalInvoiceId||"",
            Reason: (r as any).reason||"", RefundMethod: (r as any).refundMethod||"",
            Total: (r as any).total||0,
            ItemName: item.name||"", ItemQty: item.qty||0, ItemCost: (item as any).cost||0,
          });
        }
      }
      addSheet("PurchaseReturns", prRows.length?prRows:[{ ReturnID:"", Date:"", Supplier:"", OriginalInvoice:"", Reason:"", RefundMethod:"", Total:0, ItemName:"", ItemQty:0, ItemCost:0 }]);

      // 15. LOANS
      addSheet("Loans", (data.loans||[]).map((l: any) => ({
        ID: l.id||"", Date: l.date||"", Type: l.type||"",
        Party: l.party||"", Amount: l.amount||0, Interest: l.interest||0,
        DueDate: l.dueDate||"", Status: l.status||"", Notes: l.notes||"",
      })));

      // 16. INVESTMENTS
      addSheet("Investments", (data.investments||[]).map((i: any) => ({
        ID: i.id||"", Date: i.date||"", Type: i.type||"",
        Party: i.party||"", Amount: i.amount||0, Interest: i.interest||0,
        DueDate: i.dueDate||"", Status: i.status||"", Notes: i.notes||"",
      })));

      // 17. FIXED ASSETS
      addSheet("FixedAssets", (data.fixedAssets||[]).map((a: any) => ({
        ID: a.id||"", Name: a.name||"", Category: a.category||"",
        PurchaseDate: a.purchaseDate||"", Cost: a.cost||0,
        DepreciationMethod: a.depreciationMethod||"", UsefulLife: a.usefulLife||0,
        SalvageValue: a.salvageValue||0, Status: a.status||"", Notes: a.notes||"",
      })));

      // 18. EXPENSE CATEGORIES
      const ecRows: any[] = [];
      for (const cat of (data.expenseCategories||[])) {
        ecRows.push({ ID: cat.id, CategoryName: cat.name, Subcategories: (cat.subcategories||[]).join(", ") });
      }
      addSheet("ExpenseCategories", ecRows);

      // 19. FULL JSON BACKUP (single cell — for perfect restore)
      const jsonWs = XL.utils.aoa_to_sheet([
        ["UniPOS_Backup_JSON_v1"],
        [JSON.stringify(data)],
      ]);
      XL.utils.book_append_sheet(wb, jsonWs, "_FullBackup");

      // ── Write and download ──
      const ts = new Date().toISOString().slice(0,16).replace("T","_").replace(/:/g,"-");
      const fname = `UniPOS_Backup_${ts}.xlsx`;
      XL.writeFile(wb, fname);
      setXlsxStatus("done");
    } catch(e) {
      console.error("Export error:", e);
      setXlsxStatus("error");
    }
    setTimeout(() => setXlsxStatus("idle"), 3500);
  }

  // ── XLSX Import / Restore ──
  function handleXlsxImport(file: File) {
    setImportStatus("parsing"); setImportMsg("");
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const XL = (window as any).XLSX;
        if (!XL) { setImportStatus("error"); setImportMsg("SheetJS library not loaded."); return; }
        const ab = ev.target?.result;
        const wb = XL.read(ab, { type:"array" });

        // ── Try full JSON restore first (sheet _FullBackup) ──
        if (wb.SheetNames.includes("_FullBackup")) {
          const ws = wb.Sheets["_FullBackup"];
          const rows: any[][] = XL.utils.sheet_to_json(ws, { header:1 });
          if (rows[1]?.[0]) {
            try {
              const restored = JSON.parse(rows[1][0]);
              // Safe merge with current INIT keys to prevent missing fields
              const merged: any = { ...INIT };
              for (const key of Object.keys(restored)) {
                if (restored[key] !== undefined) merged[key] = restored[key];
              }
              skipNextSave.current = false;
              setData(merged as typeof INIT);
              setImportStatus("done");
              setImportMsg(`✅ Full backup restored successfully! All ${Object.keys(merged).length} data sections loaded.`);
              setTimeout(()=>{ setShowImport(false); setImportStatus("idle"); setImportMsg(""); }, 2500);
              return;
            } catch(e) {
              // fall through to sheet-by-sheet parsing
            }
          }
        }

        // ── Sheet-by-sheet partial restore ──
        let importedSections = 0;
        const newData: any = { ...data };

        // BusinessInfo
        if (wb.SheetNames.includes("BusinessInfo")) {
          const rows: any[] = XL.utils.sheet_to_json(wb.Sheets["BusinessInfo"]);
          const bi: any = { ...INIT.businessInfo };
          for (const row of rows) {
            const field = row.Field; const val = row.Value??row.value??"";
            const map: any = { "Company Name":"companyName", "Slogan":"slogan", "Address":"address", "Contact No":"contactNo", "Alt Contact No":"altContactNo", "Email":"email", "Alt Email":"altEmail", "Website":"website", "Founded":"founded", "Facebook":"facebook", "Instagram":"instagram", "YouTube":"youtube", "TikTok":"tiktok", "WhatsApp":"whatsapp", "Daraz Store":"darazStore", "Trade ID":"tradeId", "Tax/VAT/TIN":"taxId", "Bank Name":"bankName", "Bank Account":"bankAccount", "Bank Branch":"bankBranch", "Delivery Partner":"deliveryPartner", "Business Hours":"businessHours", "Return Policy":"returnPolicy" };
            if (map[field]) bi[map[field]] = val;
          }
          newData.businessInfo = bi; importedSections++;
        }

        // Expenses
        if (wb.SheetNames.includes("Expenses")) {
          const rows: any[] = XL.utils.sheet_to_json(wb.Sheets["Expenses"]);
          newData.expenses = rows.map(r=>({ id:r.ID||Date.now(), date:r.Date||"", category:r.Category||"", description:r.Description||"", amount:Number(r.Amount)||0, paymentMethod:r.PaymentMethod||"", subcategory:r.Subcategory||"" }));
          importedSections++;
        }

        // Clients (basic fields only)
        if (wb.SheetNames.includes("Clients")) {
          const rows: any[] = XL.utils.sheet_to_json(wb.Sheets["Clients"]);
          // Merge with existing to keep ledgers
          const existing = [...(data.clients||[])];
          const merged = rows.map(r => {
            const ex = existing.find(c=>String(c.id)===String(r.ID));
            return { ...(ex||{}), id:r.ID, name:r.Name||r.ShopName||"", shopName:r.ShopName||r.Name||"", proprietor:r.Proprietor||"", contactName:r.ContactName||"", email:r.Email||"", phone:r.Phone||"", address:r.Address||"", balance:Number(r.Balance)||0, totalInvoiced:Number(r.TotalInvoiced)||0, totalPaid:Number(r.TotalPaid)||0, credit:Number(r.CreditLimit)||0, lastPaymentDate:r.LastPaymentDate||"", lastSalesDate:r.LastSalesDate||"", nextPaymentDate:r.NextPaymentDate||"", ledger:ex?.ledger||[] };
          });
          newData.clients = merged; importedSections++;
        }

        // Suppliers
        if (wb.SheetNames.includes("Suppliers")) {
          const rows: any[] = XL.utils.sheet_to_json(wb.Sheets["Suppliers"]);
          newData.suppliers = rows.map(r=>({ id:r.ID, name:r.Name||"", email:r.Email||"", phone:r.Phone||"", balance:Number(r.Balance)||0, terms:r.PaymentTerms||"" }));
          importedSections++;
        }

        // CashFlow
        if (wb.SheetNames.includes("CashFlow")) {
          const rows: any[] = XL.utils.sheet_to_json(wb.Sheets["CashFlow"]);
          newData.cashflows = rows.map(r=>({ id:r.ID||Date.now(), date:r.Date||"", type:r.Type||"", category:r.Category||"", description:r.Description||"", amount:Number(r.Amount)||0 }));
          importedSections++;
        }

        // Loans
        if (wb.SheetNames.includes("Loans")) {
          const rows: any[] = XL.utils.sheet_to_json(wb.Sheets["Loans"]);
          newData.loans = rows.filter(r=>r.Party).map(r=>({ id:r.ID||Date.now(), date:r.Date||"", type:r.Type||"given", party:r.Party||"", amount:Number(r.Amount)||0, interest:Number(r.Interest)||0, dueDate:r.DueDate||"", status:r.Status||"Active", notes:r.Notes||"" }));
          importedSections++;
        }

        // Investments
        if (wb.SheetNames.includes("Investments")) {
          const rows: any[] = XL.utils.sheet_to_json(wb.Sheets["Investments"]);
          newData.investments = rows.filter(r=>r.Party).map(r=>({ id:r.ID||Date.now(), date:r.Date||"", type:r.Type||"given", party:r.Party||"", amount:Number(r.Amount)||0, interest:Number(r.Interest)||0, dueDate:r.DueDate||"", status:r.Status||"Active", notes:r.Notes||"" }));
          importedSections++;
        }

        // ExpenseCategories
        if (wb.SheetNames.includes("ExpenseCategories")) {
          const rows: any[] = XL.utils.sheet_to_json(wb.Sheets["ExpenseCategories"]);
          newData.expenseCategories = rows.map(r=>({ id:r.ID||Date.now(), name:r.CategoryName||"", subcategories:(r.Subcategories||"").split(",").map((s:string)=>s.trim()).filter(Boolean) }));
          importedSections++;
        }

        skipNextSave.current = false;
        setData({ ...INIT, ...newData });
        setImportStatus("done");
        setImportMsg(`✅ ${importedSections} section(s) restored from backup file.`);
        setTimeout(()=>{ setShowImport(false); setImportStatus("idle"); setImportMsg(""); }, 2500);
      } catch(e:any) {
        setImportStatus("error");
        setImportMsg("❌ Failed to parse backup file: " + (e?.message||"Unknown error"));
      }
    };
    reader.readAsArrayBuffer(file);
  }

  function handleLogin(user: AppUser) {
    setAppUser(user);
  }

  async function handleLogout() {
    clearTimeout(saveQueue.current);
    clearInterval(syncTimer.current);
    // Save before logout (only for approved users who actually have data to save)
    if (appUser && appUser.status === "approved") await doSave(appUser.uid, data);
    await logout();
    setAppUser(null); setData(INIT); setSyncStatus("idle"); setLastSynced(null);
  }

  if (authLoading || dataLoading) return (
    <div style={{ display:"flex", height:"100vh", alignItems:"center", justifyContent:"center", background:"#0d1117", color:"#64748b", fontFamily:"sans-serif", flexDirection:"column", gap:14 }}>
      <div style={{ width:84, height:84, borderRadius:22, overflow:"hidden", boxShadow:"0 0 40px rgba(56,189,248,0.35)" }}>
        <AppLogo size={84} borderRadius={22} />
      </div>
      <style>{`
        @keyframes unipos-dot{0%,80%,100%{transform:scale(0.6);opacity:0.4}40%{transform:scale(1);opacity:1}}
      `}</style>
      <div style={{ fontSize:15, fontWeight:800, background:"linear-gradient(135deg,#3b82f6,#60a5fa)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>UniPOS Pro</div>
      <div style={{ display:"flex", gap:6 }}>
        {[0,1,2].map(i => (
          <div key={i} style={{ width:8, height:8, borderRadius:2, background:"#3b82f6", animation:`unipos-dot 1.2s ease-in-out ${i*0.16}s infinite` }} />
        ))}
      </div>
      <div style={{ fontSize:12 }}>Loading UniPOS Pro...</div>
    </div>
  );

  if (!appUser) return (
    <>
      {showDemo && <DemoPopup onClose={closeDemo} />}
      <LoginScreen onLogin={handleLogin} />
    </>
  );

  if (appUser.status !== "approved") return (
    <>
      {showDemo && <DemoPopup onClose={closeDemo} />}
      <PendingApprovalScreen user={appUser} onLogout={handleLogout} />
    </>
  );

  const syncDot   = syncStatus==="syncing" ? "#facc15" : syncStatus==="saved" ? "#4ade80" : syncStatus==="error" ? "#f87171" : "#64748b";
  const syncLabel = syncStatus==="syncing" ? "Syncing..." : syncStatus==="saved" ? `Saved ${lastSynced||""}` : syncStatus==="error" ? "Sync failed" : "Firestore Ready";

  const lowStockCount = data.inventory.filter(p=>{ const qty=getProductQty(p); return p.minimumStock>0&&qty<=p.minimumStock; }).length;

  const views = {
    dashboard: <Dashboard data={data} setActive={setActive} />,
    "sales-invoice": <SalesInvoices data={data} setData={setData} />,
    pos: <POSTerminal data={data} setData={setData} />,
    ar: <AccountsReceivable data={data} setData={setData} />,
    "purchase-invoice": <PurchaseInvoices data={data} setData={setData} />,
    po: <PurchaseOrders data={data} setData={setData} />,
    ap: <AccountsPayable data={data} setData={setData} />,
    inventory: <Inventory data={data} setData={setData} />,
    supplies: <Supplies data={data} setData={setData} />,
    reorder: <ReorderForecast data={data} />,
    returns: <Returns data={data} setData={setData} />,
    expenses: <Expenses data={data} setData={setData} />,
    "fixed-assets": <FixedAssets data={data} setData={setData} />,
    cashflow: <CashFlow data={data} setData={setData} />,
    income: <IncomeStatement data={data} />,
    financial: <FinancialStatement data={data} />,
    loans: <LoanInvestment data={data} setData={setData} />,
    clients: <Clients data={data} setData={setData} />,
    suppliers: <SuppliersView data={data} setData={setData} />,
    "expense-categories": <ExpenseCategories data={data} setData={setData} />,
    "business-info": <BusinessInfo data={data} setData={setData} />,
    "user-management": <UserManagement data={data} setData={setData} appUser={appUser} onLogout={handleLogout} />,
  };

  return (
    <div style={{ display:"flex", height:"100vh", background:T.bg, color:T.text, fontFamily:T.font, overflow:"hidden" }}>
      {showDemo && <DemoPopup onClose={closeDemo} />}

      {/* ── IMPORT / RESTORE MODAL ── */}
      {showImport && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.8)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:2000, padding:16, backdropFilter:"blur(4px)" }} onClick={e=>e.target===e.currentTarget&&setShowImport(false)}>
          <div style={{ background:T.card, border:`1px solid ${T.border}`, borderRadius:20, width:"min(520px,96vw)", overflow:"hidden", boxShadow:"0 30px 80px rgba(0,0,0,0.6)" }}>
            {/* Header */}
            <div style={{ padding:"22px 26px 16px", borderBottom:`1px solid ${T.border}`, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <div>
                <div style={{ fontSize:17, fontWeight:800, color:T.text }}>📂 Backup & Restore</div>
                <div style={{ fontSize:12, color:T.muted, marginTop:2 }}>Export full data backup or restore from a previous backup file</div>
              </div>
              <button onClick={()=>setShowImport(false)} style={{ background:"transparent", border:`1px solid ${T.border}`, borderRadius:8, color:T.muted, cursor:"pointer", fontSize:16, width:32, height:32, display:"flex", alignItems:"center", justifyContent:"center" }}>✕</button>
            </div>

            {/* Body */}
            <div style={{ padding:"24px 26px", display:"flex", flexDirection:"column", gap:16 }}>

              {/* Export Section */}
              <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:14, padding:"18px 20px" }}>
                <div style={{ fontSize:14, fontWeight:800, color:T.text, marginBottom:6 }}>📊 Export Full Backup</div>
                <div style={{ fontSize:12, color:T.muted, lineHeight:1.6, marginBottom:14 }}>
                  Downloads a complete <strong style={{ color:T.text }}>.xlsx</strong> file with <strong style={{ color:T.text }}>19 sheets</strong> — Inventory, Clients, Suppliers, Invoices, Expenses, CashFlow, Returns, Loans, Assets, and more. Includes a <strong style={{ color:T.success }}>full JSON backup sheet</strong> for perfect one-click restore.
                </div>
                <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
                  {["Inventory","Clients","Sales Invoices","Purchases","Expenses","Cash Flow","Loans","Returns","Fixed Assets","+ more"].map(tag=>(
                    <span key={tag} style={{ background:T.primary+"18", color:T.primary, border:`1px solid ${T.primary}28`, borderRadius:6, padding:"2px 9px", fontSize:11, fontWeight:700 }}>{tag}</span>
                  ))}
                </div>
                <button
                  onClick={()=>{ handleXlsxExport(); }}
                  style={{ marginTop:16, background:`linear-gradient(135deg, ${T.success}, #047857)`, border:"none", borderRadius:11, padding:"11px 22px", color:"#fff", cursor:"pointer", fontSize:14, fontWeight:800, display:"flex", alignItems:"center", gap:8, width:"100%" }}
                >
                  {xlsxStatus==="exporting"?"⏳ Exporting...":xlsxStatus==="done"?"✅ Exported!":xlsxStatus==="error"?"❌ Export Failed":"📥 Download Backup (.xlsx)"}
                </button>
              </div>

              {/* Import Section */}
              <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:14, padding:"18px 20px" }}>
                <div style={{ fontSize:14, fontWeight:800, color:T.text, marginBottom:6 }}>📤 Restore from Backup</div>
                <div style={{ fontSize:12, color:T.muted, lineHeight:1.6, marginBottom:14 }}>
                  Upload a previously exported <strong style={{ color:T.text }}>UniPOS Backup .xlsx</strong> file. If the file contains a <code style={{ background:T.card, padding:"1px 5px", borderRadius:4, color:T.accent }}>_FullBackup</code> sheet, all data is restored instantly. Otherwise, compatible sheets are imported individually.
                </div>
                <div
                  onClick={()=>xlsxImportRef.current?.click()}
                  style={{ border:`2px dashed ${T.border}`, borderRadius:12, padding:"28px 20px", textAlign:"center", cursor:"pointer", transition:"border-color 0.15s" }}
                  onDragOver={e=>{e.preventDefault();(e.currentTarget as any).style.borderColor=T.primary;}}
                  onDragLeave={e=>{(e.currentTarget as any).style.borderColor=T.border;}}
                  onDrop={e=>{ e.preventDefault(); (e.currentTarget as any).style.borderColor=T.border; const f=e.dataTransfer.files[0]; if(f)handleXlsxImport(f); }}
                >
                  <div style={{ fontSize:32, marginBottom:8 }}>📁</div>
                  <div style={{ fontSize:13, fontWeight:700, color:T.text }}>Click to browse or drag & drop</div>
                  <div style={{ fontSize:11, color:T.dim, marginTop:4 }}>UniPOS_Backup_*.xlsx files only</div>
                </div>
                <input ref={xlsxImportRef} type="file" accept=".xlsx,.xls" style={{ display:"none" }} onChange={e=>{ const f=e.target.files?.[0]; if(f)handleXlsxImport(f); e.target.value=""; }} />

                {importStatus==="parsing" && (
                  <div style={{ marginTop:12, display:"flex", alignItems:"center", gap:10, color:T.muted, fontSize:13 }}>
                    <div style={{ width:16, height:16, border:`2px solid ${T.border}`, borderTop:`2px solid ${T.primary}`, borderRadius:"50%", animation:"spin 0.8s linear infinite", flexShrink:0 }} />
                    Parsing backup file...
                  </div>
                )}
                {(importStatus==="done"||importStatus==="error") && importMsg && (
                  <div style={{ marginTop:12, padding:"10px 14px", background: importStatus==="done"?T.successGlow:T.dangerGlow, border:`1px solid ${importStatus==="done"?T.success:T.danger}44`, borderRadius:10, fontSize:13, color: importStatus==="done"?T.success:T.danger }}>
                    {importMsg}
                  </div>
                )}
              </div>

              {/* Safety notice */}
              <div style={{ background:T.accent+"11", border:`1px solid ${T.accent}33`, borderRadius:10, padding:"12px 16px", fontSize:12, color:T.muted, lineHeight:1.6 }}>
                ⚠️ <strong style={{ color:T.accent }}>Restore will overwrite current data.</strong> Always export a backup first before restoring. Firebase auto-save will sync the restored data to the cloud.
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Nunito+Sans:wght@400;600;700;800;900&display=swap');
        html, body, #root { margin: 0; padding: 0; border: 0; outline: 0; height: 100%; overflow: hidden; }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 5px; height: 5px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #2a3548; border-radius: 10px; }
        input[type=number]::-webkit-inner-spin-button { -webkit-appearance: none; }
        select option { background: #101520; }

        /* ── TABLET ── */
        @media (max-width: 900px) {
          .app-sidebar { width: 200px !important; }
          .stat-grid-4 { grid-template-columns: repeat(2,1fr) !important; }
          .stat-grid-3 { grid-template-columns: repeat(2,1fr) !important; }
          .form-grid-3 { grid-template-columns: 1fr 1fr !important; }
          .form-grid-4 { grid-template-columns: 1fr 1fr !important; }
        }

        /* ── MOBILE ── */
        @media (max-width: 600px) {
          .app-hamburger { display: flex !important; }
          .app-sidebar {
            position: fixed !important;
            top: 0; left: 0; height: 100vh; z-index: 1001;
            transform: translateX(-100%);
            transition: transform 0.25s ease;
            width: 250px !important;
          }
          .app-sidebar.open { transform: translateX(0); }
          .app-sidebar-overlay { display: none; }
          .app-sidebar-overlay.open {
            display: block; position: fixed; inset: 0;
            background: rgba(0,0,0,0.5); z-index: 1000;
          }

          /* Topbar: single tight row, hamburger left, actions right */
          .app-topbar {
            padding: 8px 10px !important;
            gap: 8px !important;
            flex-wrap: nowrap !important;
            align-items: center !important;
          }
          .app-topbar-date { display: none !important; }
          .app-content { padding: 10px 8px !important; }

          /* Actions row: shrink and scroll if needed */
          .app-topbar-actions {
            gap: 5px !important;
            flex-wrap: nowrap !important;
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
            scrollbar-width: none;
            flex-shrink: 1;
            min-width: 0;
          }
          .app-topbar-actions::-webkit-scrollbar { display: none; }

          /* Hide sync label text, keep dot only */
          .app-topbar-actions .sync-label-text { display: none !important; }

          /* Low stock badge — hide on mobile, show in nav badge instead */
          .app-topbar-actions .topbar-low-stock { display: none !important; }

          /* Mobile: hide username text, keep only avatar + logout */
          .app-username-text { display: none !important; }

          /* Hide help button on mobile */
          .topbar-help-btn { display: none !important; }

          /* KPI stat grids → 2 columns on phones (not 1, saves space) */
          .stat-grid-4 { grid-template-columns: repeat(2,1fr) !important; gap: 8px !important; }
          .stat-grid-3, .stat-grid-2 { grid-template-columns: repeat(2,1fr) !important; gap: 8px !important; }

          /* Dashboard bottom 4 cards → single column stack */
          .dash-bottom-grid { grid-template-columns: 1fr !important; gap: 10px !important; }

          /* Dashboard header → wrap title + tabs vertically */
          .dash-header { flex-direction: column !important; align-items: flex-start !important; }
          .dash-tab-pills { justify-content: flex-start !important; }

          /* Form grids → stack */
          .form-grid-2, .form-grid-3, .form-grid-4 {
            grid-template-columns: 1fr !important;
          }

          /* Stat card sizing */
          .stat-card-value { font-size: 17px !important; }
          .stat-card-label { font-size: 10px !important; }

          /* Table overflow */
          .table-wrap { overflow-x: auto !important; -webkit-overflow-scrolling: touch; }

          /* Modal sizing */
          .modal-inner {
            width: 98vw !important;
            max-height: 96vh !important;
            border-radius: 12px !important;
          }

          /* Section headings */
          .page-title { font-size: 16px !important; }
          .page-sub   { font-size: 11px !important; }

          /* Filter bars */
          .filter-bar { flex-wrap: wrap !important; gap: 6px !important; }
          .filter-bar input,
          .filter-bar select { width: 100% !important; min-width: 0 !important; }

          /* Invoice item rows */
          .item-row-grid { grid-template-columns: 1fr 1fr !important; }

          /* Hide less-critical table columns on mobile */
          .hide-mobile { display: none !important; }

          /* Input font size to prevent iOS zoom */
          input[type=number], input[type=text], input[type=date],
          input[type=email], select { font-size: 16px !important; }
        }

        /* ── VERY SMALL (≤ 400px) ── */
        @media (max-width: 400px) {
          .app-content { padding: 6px !important; }
          .stat-card-value { font-size: 14px !important; }
          .dash-bottom-grid { gap: 8px !important; }
        }
      `}</style>

      {/* Mobile sidebar overlay (click to close) */}
      <div className={`app-sidebar-overlay${mobileNavOpen ? " open" : ""}`} onClick={()=>setMobileNavOpen(false)} />


      {/* SIDEBAR */}
      <div className={`app-sidebar${mobileNavOpen ? " open" : ""}`} style={{ width:240, background:T.surface, borderRight:`1px solid ${T.border}`, display:"flex", flexDirection:"column", flexShrink:0, overflow:"hidden" }}>
        {/* Logo */}
        <div style={{ padding:"14px 16px 12px", borderBottom:`1px solid ${T.border}` }}>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            {data.businessInfo?.logo ? (
              <img src={data.businessInfo.logo} alt="Logo" style={{ width:34, height:34, borderRadius:9, objectFit:"contain", display:"block", flexShrink:0 }} />
            ) : (
              <AppLogo size={34} borderRadius={9} />
            )}
            <div style={{ minWidth:0, overflow:"hidden" }}>
              <div key={themeMode} style={{ fontSize:16, fontWeight:900, background:`linear-gradient(135deg, ${T.primary}, #60a5fa)`, WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent", backgroundClip:"text", letterSpacing:-0.3, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                {data.businessInfo?.companyName || "UniPOS Pro"}
              </div>
              <div style={{ fontSize:10, color:T.dim, letterSpacing:1, textTransform:"uppercase", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                {data.businessInfo?.slogan || "Business Suite"}
              </div>
            </div>
          </div>
        </div>
        {/* Nav */}
        <div style={{ flex:1, overflowY:"auto", padding:"10px 8px" }}>
          {NAV.map(group=>(
            <div key={group.group} style={{ marginBottom:16 }}>
              <div style={{ fontSize:10, color:T.dim, letterSpacing:2, textTransform:"uppercase", padding:"4px 12px 6px", fontWeight:700 }}>{group.group}</div>
              {group.items.map(item=>{
                const isActive = active===item.id;
                return (
                  <div key={item.id} onClick={()=>{ setActive(item.id); setMobileNavOpen(false); }} style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 12px", borderRadius:9, cursor:"pointer", fontSize:13, fontWeight:isActive?700:400, color:isActive?T.primary:T.muted, background:isActive?T.primary+"18":"transparent", marginBottom:2, transition:"all 0.15s", border:isActive?`1px solid ${T.primary}44`:"1px solid transparent" }}>
                    <span style={{ fontSize:15 }}>{item.icon}</span>
                    <span style={{ flex:1 }}>{item.label}</span>
                    {item.id==="reorder"&&lowStockCount>0&&<span style={{ background:T.danger, color:"#fff", borderRadius:10, padding:"1px 6px", fontSize:11, fontWeight:700 }}>{lowStockCount}</span>}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        {/* Footer */}
        <div style={{ padding:"12px 16px", borderTop:`1px solid ${T.border}`, fontSize:11, color:T.dim }}>
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
            <AppLogo size={28} borderRadius={8} />
            <div>
              <div style={{ fontWeight:700, color:T.muted }}>UniPOS Pro V 1.1.0</div>
              <div style={{ marginTop:1 }}>All rights reserved @Tarik Aziz</div>
            </div>
          </div>
          {/* Social links */}
          <div style={{ paddingTop:8, borderTop:`1px solid ${T.border}` }}>
            <div style={{ fontWeight:700, color:T.muted, fontSize:10, marginBottom:6, letterSpacing:1, textTransform:"uppercase" }}>Find Us On</div>
            <div style={{ display:"flex", gap:5, flexWrap:"wrap", marginBottom:8 }}>
              {[
                { icon:"f", label:"Facebook", href:"#", color:"#1877f2" },
                { icon:"𝕏", label:"X / Twitter", href:"#", color:T.muted },
                { icon:"▶", label:"YouTube", href:"#", color:"#ff0000" },
                { icon:"in", label:"LinkedIn", href:"#", color:"#0a66c2" },
                { icon:"◉", label:"Instagram", href:"#", color:"#e1306c" },
                { icon:"🌐", label:"Website", href:"#", color:T.primary },
              ].map(s=>(
                <a key={s.label} href={s.href} title={s.label} target="_blank" rel="noopener noreferrer"
                  style={{ display:"inline-flex", alignItems:"center", justifyContent:"center", width:26, height:26, borderRadius:7, background:T.card, border:`1px solid ${T.border}`, color:s.color, fontSize:11, fontWeight:900, textDecoration:"none", flexShrink:0, transition:"opacity 0.15s" }}
                  onMouseEnter={e=>(e.currentTarget.style.opacity="0.7")}
                  onMouseLeave={e=>(e.currentTarget.style.opacity="1")}
                >{s.icon}</a>
              ))}
            </div>
            <div style={{ fontWeight:700, color:T.muted, fontSize:10, marginBottom:5, letterSpacing:1, textTransform:"uppercase" }}>Need Help?</div>
            <div style={{ display:"flex", gap:5 }}>
              <a href="https://mail.google.com/mail/?view=cm&to=tarikaziz815@gmail.com" target="_blank" rel="noopener noreferrer" title="Email Support"
                style={{ display:"inline-flex", alignItems:"center", gap:4, padding:"4px 8px", borderRadius:7, background:T.card, border:`1px solid ${T.border}`, color:T.muted, fontSize:10, fontWeight:700, textDecoration:"none", flex:1, justifyContent:"center" }}>
                <span style={{ fontSize:12 }}>✉</span> Gmail
              </a>
              <a href="https://wa.me/8801749748939" target="_blank" rel="noopener noreferrer" title="WhatsApp Support"
                style={{ display:"inline-flex", alignItems:"center", gap:4, padding:"4px 8px", borderRadius:7, background:T.card, border:`1px solid ${T.border}`, color:"#25d366", fontSize:10, fontWeight:700, textDecoration:"none", flex:1, justifyContent:"center" }}>
                <span style={{ fontSize:12 }}>💬</span> WhatsApp
              </a>
              <a href="tel:+8801749748939" title="Call Support"
                style={{ display:"inline-flex", alignItems:"center", gap:4, padding:"4px 8px", borderRadius:7, background:T.card, border:`1px solid ${T.border}`, color:T.primary, fontSize:10, fontWeight:700, textDecoration:"none", flex:1, justifyContent:"center" }}>
                <span style={{ fontSize:12 }}>📞</span> Call
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* MAIN */}
      <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden" }}>
        {/* Topbar */}
        <div className="app-topbar" style={{ padding:"14px 24px", borderBottom:`1px solid ${T.border}`, display:"flex", alignItems:"center", justifyContent:"space-between", background:themeMode==="white"?`${T.surface}`:themeMode==="matte"?`linear-gradient(135deg, ${T.surface} 0%, #07293d 100%)`:`linear-gradient(135deg, ${T.surface} 0%, #050d1a 100%)`, flexShrink:0 }}>
          {/* Left: hamburger + date */}
          <div style={{ display:"flex", alignItems:"center", gap:8, minWidth:0 }}>
            <button
              className="app-hamburger"
              onClick={()=>setMobileNavOpen(v=>!v)}
              aria-label="Toggle navigation menu"
              style={{ display:"none", background:T.surface, border:`1px solid ${T.border}`, borderRadius:8, width:34, height:34, alignItems:"center", justifyContent:"center", cursor:"pointer", color:T.text, fontSize:16, flexShrink:0 }}
            >☰</button>
            <div className="app-topbar-date" style={{ fontSize:13, color:T.dim }}>
              📅 {new Date().toLocaleDateString("en-US",{ weekday:"long", year:"numeric", month:"long", day:"numeric" })}
            </div>
          </div>
          <div className="app-topbar-actions" style={{ display:"flex", gap:8, alignItems:"center", flexShrink:0 }}>
            {lowStockCount>0 && (
              <div className="topbar-low-stock" style={{ background:T.danger+"22", border:`1px solid ${T.danger}44`, borderRadius:8, padding:"5px 12px", fontSize:12, color:T.danger, cursor:"pointer", fontWeight:700, whiteSpace:"nowrap" }} onClick={()=>setActive("reorder")}>
                ⚠️ {lowStockCount} Low
              </div>
            )}
            {/* Night Mode Toggle */}
            <div style={{ display:"flex", gap:4, background:T.surface, border:`1px solid ${T.border}`, borderRadius:9, padding:3 }}>
              {([["dark","🌌","Dark Blue"],["white","⬜","Black/White"],["matte","🌊","Sea Blue"]] as const).map(([m,icon,lbl])=>(
                <button key={m} title={lbl+" Mode"} onClick={()=>{ setThemeMode(m); }} style={{ background:themeMode===m?T.primary:"transparent", border:"none", borderRadius:7, padding:"4px 10px", fontSize:13, cursor:"pointer", color:themeMode===m?"#fff":T.muted, fontWeight:themeMode===m?700:400, transition:"all 0.15s" }}>{icon}</button>
              ))}
            </div>
            {/* Drive Sync Status */}
            <div style={{ display:"flex", alignItems:"center", gap:6 }}>
              <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:8, padding:"5px 12px", fontSize:12, color:T.muted, display:"flex", alignItems:"center", gap:6 }}>
                <span style={{ width:7, height:7, borderRadius:"50%", background:syncDot, display:"inline-block", flexShrink:0 }}></span>
                <span className="sync-label-text">{syncLabel}</span>
              </div>
              <button onClick={()=>appUser&&doSave(appUser.uid,data)} title="Save to Firestore now" style={{ background:T.primary+"22", border:`1px solid ${T.primary}44`, borderRadius:8, padding:"5px 10px", fontSize:12, color:T.primary, cursor:"pointer" }}>☁️</button>
              <button onClick={()=>setShowImport(true)} title="Backup & Restore data" style={{ background:T.success+"22", border:`1px solid ${T.success}44`, borderRadius:8, padding:"5px 10px", fontSize:12, color:T.success, cursor:"pointer" }}>
                {xlsxStatus==="exporting"?"⏳":xlsxStatus==="done"?"✅":xlsxStatus==="error"?"❌":"📊"}
              </button>
            </div>
            {/* User */}
            <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:8, padding:"5px 10px", fontSize:12, color:T.muted, display:"flex", alignItems:"center", gap:6 }}>
              {appUser?.picture
                ? <img src={appUser.picture} alt="" style={{ width:24, height:24, borderRadius:"50%", flexShrink:0 }} />
                : <span style={{ width:24, height:24, borderRadius:"50%", background:T.primary+"33", display:"inline-flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:700, color:T.primary, flexShrink:0 }}>{(appUser?.name||appUser?.email||"U")[0].toUpperCase()}</span>
              }
              <span className="app-username-text">{appUser?.name || appUser?.email || "User"}</span>
              <button onClick={handleLogout} title="Logout" style={{ background:"transparent", border:"none", color:T.dim, cursor:"pointer", fontSize:12, padding:"0 2px", flexShrink:0 }}>⏏</button>
            </div>
            {/* Help / Demo button */}
            <button className="topbar-help-btn" onClick={()=>setShowDemo(true)} title="Show app tour" style={{ background:T.purple+"22", border:`1px solid ${T.purple}44`, borderRadius:8, padding:"5px 10px", fontSize:13, color:T.purple, cursor:"pointer", flexShrink:0 }}>❓</button>
          </div>
        </div>
        {/* Content */}
        <div className="app-content" style={{ flex:1, overflowY:"auto", padding:"24px" }}>
          {views[active]||<div style={{ color:T.dim }}>View not found</div>}
        </div>
      </div>
    </div>
  );
}
