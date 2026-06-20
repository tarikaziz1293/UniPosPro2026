import React, { useState, useRef, useCallback, useMemo, useEffect } from "react";
import {
  onAuthChange, loginWithGoogle, loginWithEmail, registerWithEmail,
  logout, saveData, loadData, exportXlsx, uploadXlsxToDrive,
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
  loans: [],
  investments: [],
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
  businessInfo: { companyName:"UniPOS Business", logo:null, address:"", contactNo:"", email:"", website:"" },
  users: [
    { id:1, name:"Admin User", email:"admin@unipos.com", role:"Admin", status:"Active" },
  ],
  currentUser: { id:1, name:"Admin User", email:"admin@unipos.com", role:"Admin" },
};

// ═══════════════════════════════════════════════════════════════════════════════
// THEME (from Inventory_POS)
// ═══════════════════════════════════════════════════════════════════════════════

const T = {
  bg:"#060910", surface:"#0c1018", card:"#101520", cardHover:"#141b26",
  border:"#1c2535", borderAccent:"#2a3548",
  primary:"#3b82f6", primaryGlow:"#3b82f620",
  accent:"#f59e0b", accentGlow:"#f59e0b20",
  success:"#10b981", successGlow:"#10b98120",
  danger:"#ef4444", dangerGlow:"#ef444420",
  purple:"#8b5cf6", warning:"#f97316",
  text:"#e8edf5", muted:"#8896aa", dim:"#3d4f63",
  font:"'Nunito Sans','Lexend',sans-serif",
  mono:"'JetBrains Mono','Fira Code',monospace",
};

const glassCard = { background:T.card, border:`1px solid ${T.border}`, borderRadius:16 };

// ═══════════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

function getProductQty(p) {
  return p.colors.reduce((s,c) => s + p.selectedSizes.reduce((ss,sz) => ss + (Number(c.sizeQtys[sz])||0), 0), 0);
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
      ...glassCard, padding:"22px 24px",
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

const inp = {
  background:"#090d14", border:`1px solid ${T.border}`, borderRadius:8,
  padding:"9px 12px", color:T.text, fontSize:13, outline:"none",
  width:"100%", boxSizing:"border-box", fontFamily:T.font, transition:"border-color 0.15s",
};
const sel = { ...inp, cursor:"pointer" };
const txta = { ...inp, resize:"vertical", minHeight:90, lineHeight:1.6 };
const btn = (color=T.primary, outline=false, sm=false) => ({
  background:outline?"transparent":color,
  color:outline?color:"#fff",
  border:`1px solid ${color}`,
  borderRadius:8,
  padding:sm?"6px 13px":"9px 18px",
  fontSize:sm?12:13,
  fontWeight:700,
  cursor:"pointer",
  display:"inline-flex",
  alignItems:"center",
  gap:5,
  transition:"all 0.15s",
  whiteSpace:"nowrap",
  fontFamily:T.font,
});
const pill = (active, color=T.primary) => ({
  padding:"5px 14px", borderRadius:20, fontSize:12, fontWeight:700, cursor:"pointer",
  background:active?color:"transparent", color:active?"#fff":T.muted,
  border:`1px solid ${active?color:T.border}`, transition:"all 0.15s",
});

// ─── SALES CONSTANTS (module-level so all components can access) ───────────────
const CHANNELS = ["In-Store","Daraz","Website","Bulk"];
const CHANNEL_COLORS = { "In-Store":T.primary, "Daraz":T.accent, "Website":T.success, "Bulk":T.purple };
const ORDER_STATUSES = ["Processing","Shipped","Completed","Cancelled","Returned","Refunded"];
const ORDER_STATUS_COLORS = { Processing:T.accent, Shipped:T.primary, Completed:T.success, Cancelled:T.muted, Returned:T.warning, Refunded:T.purple };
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
  { group:"Inventory", items:[
    { id:"inventory", label:"Product Catalogue", icon:"🗃" },
    { id:"supplies", label:"Supplies", icon:"🔧" },
    { id:"reorder", label:"Reorder Forecast", icon:"📊" },
  ]},
  { group:"Finance", items:[
    { id:"expenses", label:"Expenses", icon:"💸" },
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
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:20 }}>
        <div>
          <div style={{ fontSize:22, fontWeight:900, color:T.text }}>Sales Dashboard</div>
          <div style={{ fontSize:13, color:T.muted, marginTop:2 }}>Real-time business overview</div>
        </div>
        {/* Period Tabs */}
        <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:8 }}>
          <div style={{ display:"flex", gap:6 }}>
            {Object.entries(TAB_LABELS).map(([key,label])=>(
              <button key={key} onClick={()=>setDashTab(key)} style={pill(dashTab===key)}>{label}</button>
            ))}
          </div>
          {dashTab==="range" && (
            <div style={{ display:"flex", gap:6, alignItems:"center" }}>
              <input style={{ ...inp, width:130, padding:"6px 10px", fontSize:12 }} type="date" value={dateRange.from} onChange={e=>setDateRange(d=>({...d,from:e.target.value}))} />
              <span style={{ color:T.dim }}>–</span>
              <input style={{ ...inp, width:130, padding:"6px 10px", fontSize:12 }} type="date" value={dateRange.to} onChange={e=>setDateRange(d=>({...d,to:e.target.value}))} />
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
      <div style={{ ...glassCard, padding:20, marginBottom:16 }}>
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
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>

        {/* Channel Breakdown for filtered period */}
        <div style={{ ...glassCard, padding:20 }}>
          <div style={{ fontSize:14, fontWeight:700, color:T.text, marginBottom:14 }}>📊 {TAB_LABELS[dashTab]} by Channel</div>
          {CHANNELS.map(ch => {
            const chTotal = filteredInvoices.filter(i=>i.channel===ch).reduce((s,i)=>s+(i.grandTotal||i.total||0),0);
            const pct = totalSales>0?(chTotal/totalSales*100).toFixed(1):0;
            const count = filteredInvoices.filter(i=>i.channel===ch).length;
            return (
              <div key={ch} style={{ marginBottom:14 }}>
                <div style={{ display:"flex", justifyContent:"space-between", fontSize:13, marginBottom:5 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    <div style={{ width:8, height:8, borderRadius:"50%", background:CHANNEL_COLORS[ch]||T.muted }} />
                    <span style={{ color:T.text, fontWeight:600 }}>{ch}</span>
                    <span style={{ color:T.dim, fontSize:11 }}>{count} orders</span>
                  </div>
                  <div style={{ display:"flex", gap:8, alignItems:"center" }}>
                    <span style={{ color:T.text, fontWeight:700, fontFamily:T.mono }}>{fmtBDT(chTotal)}</span>
                    <span style={{ color:T.dim, fontSize:11 }}>({pct}%)</span>
                  </div>
                </div>
                <div style={{ height:6, background:T.surface, borderRadius:3, overflow:"hidden" }}>
                  <div style={{ height:"100%", width:pct+"%", background:CHANNEL_COLORS[ch]||T.muted, borderRadius:3, transition:"width 0.5s" }} />
                </div>
              </div>
            );
          })}
        </div>

        {/* Recent Invoices */}
        <div style={{ ...glassCard, padding:20, cursor:"pointer" }} onClick={()=>setActive("sales-invoice")}>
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
        <div style={{ ...glassCard, padding:20, cursor:"pointer", border:`1px solid ${T.danger}33` }} onClick={()=>setActive("reorder")}>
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
        <div style={{ ...glassCard, padding:20 }}>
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
      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:14 }}>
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
        <div style={{ ...glassCard, padding:20 }}>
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
        <div style={{ ...glassCard, padding:20 }}>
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
        <div style={{ ...glassCard, padding:20 }}>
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
        <div style={{ ...glassCard, padding:20 }}>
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
        <div style={{ ...glassCard, padding:20 }}>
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
        <div style={{ ...glassCard, padding:20 }}>
          <div style={{ fontSize:14, fontWeight:800, color:T.text, marginBottom:14 }}>📅 Sales by Date Range</div>
          <div style={{ display:"flex", gap:10, marginBottom:14, alignItems:"center" }}>
            <div style={{ flex:1 }}>
              <label style={{ fontSize:10, color:T.dim, display:"block", marginBottom:3, fontWeight:700 }}>From</label>
              <input style={inp} type="date" value={rangeFrom} onChange={e=>setRangeFrom(e.target.value)} />
            </div>
            <div style={{ flex:1 }}>
              <label style={{ fontSize:10, color:T.dim, display:"block", marginBottom:3, fontWeight:700 }}>To</label>
              <input style={inp} type="date" value={rangeTo} onChange={e=>setRangeTo(e.target.value)} />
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
    const invId = form.invoiceId || uid("INV");
    const discountLabel = Number(form.discountValue||0)>0
      ? (form.discountType==="Percentage" ? `${form.discountValue}%` : `Flat ৳${form.discountValue}`)
      : "";
    const inv = {
      id:invId, date:today, time:new Date().toLocaleTimeString("en-BD",{hour:"2-digit",minute:"2-digit"}),
      client:form.shopName, clientPhone:form.clientPhone, clientAddress:form.clientAddress,
      shopOwner:form.shopOwner,
      channel:form.channel, items:form.items,
      subtotal, discountAmount:discountAmt, discountLabel,
      previousDue:prevDue, advance: advance + formAdvance, advancePayment:formAdvance, deliveryCharge:Number(form.deliveryCharge||0),
      grandTotal, paymentType:form.paymentType, paymentMethod:form.paymentMethod,
      partialPayment, remainingDue,
      total:grandTotal, status: remainingDue<=0?"Paid":"Partial",
    };
    const clients = data.clients.map(c=>c.name===form.shopName
      ? { ...c, balance: Math.max(0, c.balance - advance + remainingDue) }
      : c
    );
    const cf = { id:Date.now(), date:today, type:"Inflow", category:"Sales", description:`Invoice ${invId}`, amount:partialPayment };
    setData(d=>({ ...d, salesInvoices:[...d.salesInvoices, inv], clients, cashflows:[...d.cashflows, cf] }));
    setShow(false); setForm(emptyForm);
  };

  const markPaid = id => {
    const inv = data.salesInvoices.find(i=>i.id===id);
    const clients = data.clients.map(c=>c.name===inv.client?{ ...c, balance:Math.max(0,c.balance-(inv.remainingDue||inv.total)) }:c);
    const cf = { id:Date.now(), date:today, type:"Inflow", category:"Sales Collection", description:`Payment for ${id}`, amount:inv.remainingDue||inv.total };
    setData(d=>({ ...d, salesInvoices:d.salesInvoices.map(i=>i.id===id?{ ...i, status:"Paid", remainingDue:0, partialPayment:i.grandTotal||i.total } :i), clients, cashflows:[...d.cashflows, cf] }));
  };

  const deleteInv = id => {
    if (!window.confirm("Delete this invoice?")) return;
    setData(d=>({ ...d, salesInvoices:d.salesInvoices.filter(i=>i.id!==id) }));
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
        <button style={btn()} onClick={()=>setShow(true)}>+ New Invoice</button>
      </div>

      {/* Tabs */}
      <div style={{ display:"flex", gap:8, marginBottom:16 }}>
        {[{id:"table",label:"📋 Invoice Table"},{id:"summary",label:"📊 Sales Summary"}].map(tab=>(
          <button key={tab.id} style={{ ...pill(activeTab===tab.id), fontSize:13 }} onClick={()=>setActiveTab(tab.id)}>{tab.label}</button>
        ))}
      </div>

      {/* Search & Filter Bar */}
      <div style={{ display:"flex", gap:10, marginBottom:14, flexWrap:"wrap", alignItems:"center" }}>
        <input style={{ ...inp, maxWidth:280, flex:"1 1 200px" }} placeholder="🔍 Search Invoice ID or Client..." value={search} onChange={e=>setSearch(e.target.value)} />
        <input style={{ ...inp, width:130 }} type="date" value={filterDateFrom} onChange={e=>setFilterDateFrom(e.target.value)} title="From Date" />
        <input style={{ ...inp, width:130 }} type="date" value={filterDateTo} onChange={e=>setFilterDateTo(e.target.value)} title="To Date" />
        <select style={{ ...sel, width:130 }} value={filterChannel} onChange={e=>setFilterChannel(e.target.value)}>
          <option value="">All Channels</option>
          {CHANNELS.map(c=><option key={c}>{c}</option>)}
        </select>
        <select style={{ ...sel, width:130 }} value={filterPayStatus} onChange={e=>setFilterPayStatus(e.target.value)}>
          <option value="">All Pay Status</option>
          {PAYMENT_STATUSES.map(s=><option key={s}>{s}</option>)}
        </select>
        <select style={{ ...sel, width:140 }} value={filterOrderStatus} onChange={e=>setFilterOrderStatus(e.target.value)}>
          <option value="">All Order Status</option>
          {ORDER_STATUSES.map(s=><option key={s}>{s}</option>)}
        </select>
        {(search||filterChannel||filterPayStatus||filterOrderStatus||filterDateFrom||filterDateTo) && (
          <button style={btn(T.danger,true,true)} onClick={()=>{ setSearch(""); setFilterChannel(""); setFilterPayStatus(""); setFilterOrderStatus(""); setFilterDateFrom(""); setFilterDateTo(""); }}>✕ Clear</button>
        )}
        <span style={{ fontSize:12, color:T.dim, marginLeft:4 }}>{invoices.length} result{invoices.length!==1?"s":""}</span>
      </div>

      {activeTab==="table" && (
      <div style={glassCard}>
        <div style={{ overflowX:"auto" }}>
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
                const osColor = ORDER_STATUS_COLORS[orderStatus]||T.muted;
                const chColor = CHANNEL_COLORS[inv.channel]||T.muted;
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
                      style={{ ...sel, padding:"5px 8px", fontSize:11, fontWeight:700, width:"auto", minWidth:90,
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
                      style={{ ...sel, padding:"5px 8px", fontSize:11, fontWeight:700, width:"auto", minWidth:110,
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
                      <button style={btn(T.accent,true,true)} onClick={()=>{ setForm({...emptyForm, shopName:inv.client||"", clientPhone:inv.clientPhone||"", clientAddress:inv.clientAddress||"", channel:inv.channel||"In-Store", invoiceId:inv.id, items:inv.items||[]}); setShow(true); }} title="Edit">✏️</button>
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
          <div style={{ ...glassCard, padding:0, width:"min(860px,97vw)", maxHeight:"calc(100vh - 40px)", overflow:"hidden", display:"flex", flexDirection:"column" }}>
            <div style={{ padding:"18px 24px", borderBottom:`1px solid ${T.border}`, background:T.surface, display:"flex", justifyContent:"space-between", alignItems:"center", flexShrink:0 }}>
              <div style={{ fontSize:18, fontWeight:800, color:T.text }}>📋 New Sales Invoice</div>
              <button style={btn(T.dim,true,true)} onClick={()=>setShow(false)}>✕ Close</button>
            </div>
            <div style={{ overflowY:"auto", padding:24, display:"flex", flexDirection:"column", gap:20 }}>

              {/* SECTION 1: Shop / Client Info */}
              <div style={{ ...glassCard, padding:20 }}>
                <div style={{ fontSize:13, fontWeight:800, color:T.primary, textTransform:"uppercase", letterSpacing:1.5, marginBottom:14 }}>① Client Info</div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr 1fr", gap:12, marginBottom:12 }}>
                  <div>
                    <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Shop Name *</label>
                    <select style={{ ...sel, width:"100%" }} value={form.shopName} onChange={e=>{
                      const client = data.clients.find(c=>c.name===e.target.value);
                      setForm(f=>({...f, shopName:e.target.value, clientPhone:client?.phone||f.clientPhone, clientAddress:client?.address||f.clientAddress}));
                    }}>
                      <option value="">Select shop / client</option>
                      {data.clients.map(c=><option key={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Shop Owner</label>
                    <input style={inp} placeholder="Owner name" value={form.shopOwner} onChange={e=>setForm(f=>({...f,shopOwner:e.target.value}))} />
                  </div>
                  <div>
                    <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Contact No</label>
                    <input style={inp} placeholder="Phone number" value={form.clientPhone} onChange={e=>setForm(f=>({...f,clientPhone:e.target.value}))} />
                  </div>
                  <div>
                    <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Invoice ID</label>
                    <input style={inp} placeholder="Leave blank to generate" value={form.invoiceId} onChange={e=>setForm(f=>({...f,invoiceId:e.target.value}))} />
                  </div>
                </div>
                <div style={{ display:"grid", gridTemplateColumns:"2fr 1fr", gap:12 }}>
                  <div>
                    <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Address</label>
                    <input style={inp} placeholder="Shop / delivery address" value={form.clientAddress} onChange={e=>setForm(f=>({...f,clientAddress:e.target.value}))} />
                  </div>
                  <div>
                    <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Sales Channel *</label>
                    <select style={{ ...sel, width:"100%" }} value={form.channel} onChange={e=>setForm(f=>({...f,channel:e.target.value}))}>
                      {CHANNELS.map(c=><option key={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              {/* SECTION 2: Product Line Builder */}
              <div style={{ ...glassCard, padding:20 }}>
                <div style={{ fontSize:13, fontWeight:800, color:T.accent, textTransform:"uppercase", letterSpacing:1.5, marginBottom:14 }}>② Product Info</div>

                {/* Multi-size line builder */}
                <div style={{ background:T.surface, borderRadius:10, padding:16, marginBottom:14 }}>
                  <div style={{ fontSize:12, fontWeight:700, color:T.muted, marginBottom:10 }}>Add Product — Select by ID or Name, then enter Qty per Size</div>

                  {/* Row 1: Product ID → auto fills rest */}
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1.8fr 1.2fr 1.2fr 1fr 0.9fr auto", gap:10, alignItems:"flex-end", marginBottom:12 }}>
                    {/* Product ID Dropdown */}
                    <div>
                      <label style={{ fontSize:10, color:T.dim, display:"block", marginBottom:3, fontWeight:700 }}>Product ID (SKU)</label>
                      <select style={{ ...sel, width:"100%" }} value={currentLine.productId} onChange={e=>{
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
                      <div style={{ ...inp, background:"#060910", color: currentLine.productId ? T.text : T.dim, fontSize:12, display:"flex", alignItems:"center" }}>
                        {currentLine.productId
                          ? (() => { const p = data.inventory.find(x=>x.title===currentLine.productId); return p ? p.title : currentLine.productId; })()
                          : <span style={{ color:T.dim }}>Auto-filled</span>
                        }
                      </div>
                    </div>
                    {/* Color Dropdown */}
                    <div>
                      <label style={{ fontSize:10, color:T.dim, display:"block", marginBottom:3, fontWeight:700 }}>Color</label>
                      <select style={{ ...sel, width:"100%" }} value={currentLine.color} onChange={e=>{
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
                      <select style={{ ...sel, width:"100%" }}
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
                      <input style={{ ...inp, borderColor: currentLine.color ? T.success+"88" : T.border }} type="number" value={currentLine.rate||""} onChange={e=>setCurrentLine(l=>({ ...l, rate:Number(e.target.value) }))} disabled={!currentLine.color} placeholder="0" />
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
                        <input style={{ ...inp, paddingLeft:20, borderColor: Number(currentLine.lineDiscount||0)>0 ? T.accent+"88" : T.border }} type="number" min="0" max={currentLine.lineDiscountType==="Percentage"?100:undefined} value={currentLine.lineDiscount||""} onChange={e=>setCurrentLine(l=>({ ...l, lineDiscount:Number(e.target.value) }))} disabled={!currentLine.color} placeholder="0" />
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
                                style={{ ...inp, width:58, textAlign:"center", padding:"6px 4px", borderColor: enteredQty>0 ? T.success+"99" : T.border, fontSize:13, fontWeight:700 }}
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
                    <div style={{ overflowX:"auto" }}>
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
              <div style={{ ...glassCard, padding:20 }}>
                <div style={{ fontSize:13, fontWeight:800, color:T.success, textTransform:"uppercase", letterSpacing:1.5, marginBottom:14 }}>③ Payment Info</div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20 }}>
                  {/* Left: inputs */}
                  <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
                    <div>
                      <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Delivery Charge ৳</label>
                      <input style={inp} type="number" min="0" value={form.deliveryCharge} onChange={e=>setForm(f=>({...f,deliveryCharge:e.target.value}))} placeholder="0" />
                    </div>

                    {/* Advance Payment */}
                    <div style={{ background:T.success+"0d", border:`1px solid ${T.success}33`, borderRadius:10, padding:12 }}>
                      <div style={{ fontSize:11, fontWeight:700, color:T.success, marginBottom:8, textTransform:"uppercase", letterSpacing:0.8 }}>Advance Payment</div>
                      <div style={{ position:"relative" }}>
                        <span style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:T.success, fontWeight:800, fontSize:13 }}>৳</span>
                        <input style={{ ...inp, paddingLeft:26 }} type="number" min="0"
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
                        <input style={{ ...inp, paddingLeft:26 }} type="number" min="0"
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
                        <input style={inp} type="number" min="0" value={form.partialAmount||""} onChange={e=>setForm(f=>({...f,partialAmount:e.target.value}))} placeholder="Enter paid amount" />
                      </div>
                    )}
                    <div>
                      <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Payment Method</label>
                      <select style={{ ...sel, width:"100%" }} value={form.paymentMethod} onChange={e=>setForm(f=>({...f,paymentMethod:e.target.value}))}>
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
                ✓ Complete Invoice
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
    const cf = { id:Date.now(), date:today, type:"Inflow", category:"POS Sale", description:`POS ${inv.id}`, amount:total };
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
        <div style={{ ...glassCard, border:`1px solid ${T.success}44`, background:T.success+"08", marginBottom:16, padding:16 }}>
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
          <input style={{ ...inp, marginBottom:14 }} placeholder="🔍 Search products..." value={search} onChange={e=>setSearch(e.target.value)} />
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
        <div style={{ ...glassCard, padding:20, display:"flex", flexDirection:"column", maxHeight:"calc(100vh - 200px)", overflowY:"auto" }}>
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
                  <select style={{ ...sel, width:"100%", fontSize:12 }} value={clientName} onChange={e=>{
                    const c = data.clients.find(cl=>cl.name===e.target.value);
                    setClientName(e.target.value);
                    if (c) { setClientAddress(c.address||""); setClientContact(c.phone||""); setClientEmail(c.email||""); }
                  }}>
                    <option value="">Select or type client...</option>
                    {data.clients.map(c=><option key={c.id}>{c.name}</option>)}
                  </select>
                  <input style={{ ...inp, fontSize:12, marginTop:4 }} placeholder="Or type name manually" value={clientName} onChange={e=>setClientName(e.target.value)} />
                </div>
                <div>
                  <label style={{ fontSize:10, color:T.muted, display:"block", marginBottom:3, fontWeight:700, textTransform:"uppercase", letterSpacing:0.8 }}>Address</label>
                  <input style={{ ...inp, fontSize:12 }} placeholder="Client address" value={clientAddress} onChange={e=>setClientAddress(e.target.value)} />
                </div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                  <div>
                    <label style={{ fontSize:10, color:T.muted, display:"block", marginBottom:3, fontWeight:700, textTransform:"uppercase", letterSpacing:0.8 }}>Contact No</label>
                    <input style={{ ...inp, fontSize:12 }} placeholder="Phone" value={clientContact} onChange={e=>setClientContact(e.target.value)} />
                  </div>
                  <div>
                    <label style={{ fontSize:10, color:T.muted, display:"block", marginBottom:3, fontWeight:700, textTransform:"uppercase", letterSpacing:0.8 }}>Email</label>
                    <input style={{ ...inp, fontSize:12 }} placeholder="Email" value={clientEmail} onChange={e=>setClientEmail(e.target.value)} />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:10 }}>
            <div>
              <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Channel</label>
              <select style={{ ...sel, width:"100%" }} value={channel} onChange={e=>setChannel(e.target.value)}>
                {["In-Store","Daraz","Website","Bulk"].map(c=><option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Payment Method</label>
              <select style={{ ...sel, width:"100%" }} value={payment} onChange={e=>setPayment(e.target.value)}>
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
                    <input style={{ ...inp, paddingLeft:22, fontSize:13 }} type="number" min="0"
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
          <div style={{ ...glassCard, padding:28, width:"min(480px,95vw)" }}>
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
                    <input style={inp} type="number" min="1" value={selQty} onChange={e=>setSelQty(Number(e.target.value))} />
                  </div>
                  <div>
                    <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Price ৳</label>
                    <input style={{ ...inp, borderColor:T.success+"66", fontWeight:700, color:T.success }} type="number" value={selPrice} onChange={e=>setSelPrice(Number(e.target.value))} />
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
      <div style={{ ...glassCard, padding:28, width:"min(420px,95vw)" }}>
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
      <div style={{ ...glassCard, width:"min(760px,98vw)", maxHeight:"90vh", display:"flex", flexDirection:"column" }}>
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
      <div style={{ ...glassCard, padding:28, width:"min(580px,96vw)", maxHeight:"90vh", overflowY:"auto" }}>
        <div style={{ fontSize:17, fontWeight:800, color:T.text, marginBottom:20 }}>✏️ Edit Client</div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14, marginBottom:14 }}>
          <Field label="Shop Name" required><input style={inp} value={form.shopName||""} onChange={e=>{set("shopName",e.target.value);set("name",e.target.value);}} /></Field>
          <Field label="Proprietor"><input style={inp} value={form.proprietor||""} onChange={e=>set("proprietor",e.target.value)} /></Field>
          <Field label="Contact Name"><input style={inp} value={form.contactName||""} onChange={e=>set("contactName",e.target.value)} /></Field>
          <Field label="Phone"><input style={inp} value={form.phone||""} onChange={e=>set("phone",e.target.value)} /></Field>
          <Field label="Email"><input style={inp} value={form.email||""} onChange={e=>set("email",e.target.value)} /></Field>
          <Field label="Credit Limit ৳"><input style={inp} type="number" value={form.credit||0} onChange={e=>set("credit",Number(e.target.value))} /></Field>
        </div>
        <Field label="Address"><input style={{...inp, marginBottom:14}} value={form.address||""} onChange={e=>set("address",e.target.value)} /></Field>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:14, marginBottom:20 }}>
          <Field label="Last Payment Date"><input style={inp} type="date" value={form.lastPaymentDate||""} onChange={e=>set("lastPaymentDate",e.target.value)} /></Field>
          <Field label="Last Sales Date"><input style={inp} type="date" value={form.lastSalesDate||""} onChange={e=>set("lastSalesDate",e.target.value)} /></Field>
          <Field label="Next Payment Date"><input style={inp} type="date" value={form.nextPaymentDate||""} onChange={e=>set("nextPaymentDate",e.target.value)} /></Field>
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
      <div style={{ ...glassCard, padding:28, width:"min(480px,96vw)" }}>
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
              <input style={{ ...inp, paddingLeft:22 }} type="number" min="0" placeholder="0.00" value={amount} onChange={e=>setAmount(e.target.value)} />
            </div>
          </Field>
          <Field label="Payment Method">
            <select style={sel} value={method} onChange={e=>setMethod(e.target.value)}>
              {["Cash","Bank Transfer","bKash","Nagad","Rocket","Cheque","Card"].map(m=><option key={m}>{m}</option>)}
            </select>
          </Field>
          <Field label="Next Payment Date">
            <input style={inp} type="date" value={nextDate} onChange={e=>setNextDate(e.target.value)} />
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
    const cf = { id:Date.now(), date:today, type:"Inflow", category:"AR Collection", description:`Payment from ${client.shopName}`, amount };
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
      <div style={{ ...glassCard, padding:"12px 16px", marginBottom:16, display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
        <input style={{ ...inp, width:230 }} placeholder="🔍 Search ID, name, email, phone, address..." value={search} onChange={e=>setSearch(e.target.value)} />
        <select style={{ ...sel, width:150 }} value={filterBalance} onChange={e=>setFilterBalance(e.target.value)}>
          <option value="">All Balances</option>
          <option value="due">Has Balance Due</option>
          <option value="clear">Cleared</option>
          <option value="overlimit">Over Limit</option>
        </select>
        <input style={{ ...inp, width:130 }} type="date" title="Last Activity From" value={filterDateFrom} onChange={e=>setFilterDateFrom(e.target.value)} />
        <input style={{ ...inp, width:130 }} type="date" title="Last Activity To" value={filterDateTo} onChange={e=>setFilterDateTo(e.target.value)} />
        {(search||filterBalance||filterDateFrom||filterDateTo) && <button style={btn(T.danger,true,true)} onClick={()=>{setSearch("");setFilterBalance("");setFilterDateFrom("");setFilterDateTo("");}}>✕ Clear</button>}
        <span style={{ fontSize:12, color:T.dim, marginLeft:"auto" }}>{filtered.length} of {data.clients.length} client{data.clients.length!==1?"s":""}</span>
      </div>

      {/* KPI Summary */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12, marginBottom:20 }}>
        {[
          { label:"Total Balance Due", val:fmtBDT(totalBalance), color:totalBalance>0?T.danger:T.success, glow:T.dangerGlow },
          { label:"Total Invoiced", val:fmtBDT(totalInvoiced), color:T.primary, glow:T.primaryGlow },
          { label:"Total Collected", val:fmtBDT(totalPaid), color:T.success, glow:T.successGlow },
          { label:"Total Credit Limit", val:fmtBDT(totalCreditLimit), color:T.purple, glow:T.purple+"20" },
        ].map(k=><StatCard key={k.label} label={k.label} value={k.val} color={k.color} glow={k.glow} />)}
      </div>

      {/* Main Table */}
      <div style={glassCard}>
        <div style={{ overflowX:"auto" }}>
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
    const invId = form.invoiceId || uid("PINV");
    const inv = {
      id:invId, date:today, time:new Date().toLocaleTimeString("en-BD",{hour:"2-digit",minute:"2-digit"}),
      supplier:form.supplier, supplierPhone:form.supplierPhone, supplierAddress:form.supplierAddress, supplierEmail:form.supplierEmail,
      items:form.items, total:formTotal, grandTotal:formTotal,
      subtotal:formTotal, paymentMethod:form.paymentMethod,
      partialPayment, remainingDue,
      status:remainingDue<=0?"Paid":"Unpaid", notes:form.notes,
    };
    const suppliers = data.suppliers.map(s=>s.name===form.supplier?{...s,balance:s.balance+(remainingDue>0?remainingDue:0)}:s);
    const cf = { id:Date.now(), date:today, type:"Outflow", category:"Supplier Payment", description:`Purchase Invoice ${invId}`, amount:partialPayment };
    setData(d=>({...d, purchaseInvoices:[...d.purchaseInvoices, inv], suppliers, cashflows:[...d.cashflows, cf]}));
    setShow(false); setForm(emptyForm);
  };

  const markPaid = id => {
    const inv = data.purchaseInvoices.find(i=>i.id===id);
    const suppliers = data.suppliers.map(s=>s.name===inv.supplier?{...s,balance:Math.max(0,s.balance-(inv.remainingDue||inv.total))}:s);
    const cf = { id:Date.now(), date:today, type:"Outflow", category:"Supplier Payment", description:`Payment for ${id}`, amount:inv.remainingDue||inv.total };
    setData(d=>({...d, purchaseInvoices:d.purchaseInvoices.map(i=>i.id===id?{...i,status:"Paid",remainingDue:0,partialPayment:i.grandTotal||i.total}:i), suppliers, cashflows:[...d.cashflows,cf]}));
  };

  const deleteInv = id => {
    if (!window.confirm("Delete this invoice?")) return;
    setData(d=>({...d, purchaseInvoices:d.purchaseInvoices.filter(i=>i.id!==id)}));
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
        <button style={btn()} onClick={()=>setShow(true)}>+ New Purchase Invoice</button>
      </div>

      {/* KPI */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:12, marginBottom:16 }}>
        <StatCard label="Total Purchased" value={fmtBDT(totalPurchased)} color={T.primary} glow={T.primaryGlow} icon="📋" />
        <StatCard label="Total Paid" value={fmtBDT(totalPaid)} color={T.success} glow={T.successGlow} icon="✅" />
        <StatCard label="Outstanding Due" value={fmtBDT(totalUnpaid)} color={T.danger} glow={T.dangerGlow} icon="⏳" />
      </div>

      {/* Filter Bar */}
      <div style={{ ...glassCard, padding:"12px 16px", marginBottom:14, display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
        <input style={{ ...inp, maxWidth:260, flex:"1 1 180px" }} placeholder="🔍 Search Invoice ID or Supplier..." value={search} onChange={e=>setSearch(e.target.value)} />
        <input style={{ ...inp, width:130 }} type="date" title="From Date" value={filterDateFrom} onChange={e=>setFilterDateFrom(e.target.value)} />
        <input style={{ ...inp, width:130 }} type="date" title="To Date" value={filterDateTo} onChange={e=>setFilterDateTo(e.target.value)} />
        <select style={{ ...sel, width:140 }} value={filterSupplier} onChange={e=>setFilterSupplier(e.target.value)}>
          <option value="">All Suppliers</option>
          {uniqueSuppliers.map(s=><option key={s}>{s}</option>)}
        </select>
        <select style={{ ...sel, width:130 }} value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}>
          <option value="">All Status</option>
          <option value="Paid">Paid</option>
          <option value="Unpaid">Unpaid</option>
          <option value="Partial">Partial</option>
        </select>
        {(search||filterStatus||filterSupplier||filterDateFrom||filterDateTo) && <button style={btn(T.danger,true,true)} onClick={()=>{setSearch("");setFilterStatus("");setFilterSupplier("");setFilterDateFrom("");setFilterDateTo("");}}>✕ Clear</button>}
        <span style={{ fontSize:12, color:T.dim, marginLeft:"auto" }}>{invoices.length} result{invoices.length!==1?"s":""}</span>
      </div>

      <div style={glassCard}>
        <div style={{ overflowX:"auto" }}>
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
          <div style={{ ...glassCard, padding:28, width:"min(560px,96vw)", maxHeight:"85vh", overflowY:"auto" }}>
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
          <div style={{ ...glassCard, padding:28, width:"min(600px,95vw)", maxHeight:"92vh", overflowY:"auto" }}>
            <div style={{ fontSize:18, fontWeight:700, color:T.text, marginBottom:18 }}>📋 New Purchase Invoice</div>

            {/* Supplier Info */}
            <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:10, padding:14, marginBottom:14 }}>
              <div style={{ fontSize:12, fontWeight:700, color:T.accent, textTransform:"uppercase", letterSpacing:1, marginBottom:10 }}>🏭 Supplier Info</div>
              <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                <div>
                  <label style={{ fontSize:10, color:T.muted, display:"block", marginBottom:3, fontWeight:700, textTransform:"uppercase" }}>Supplier Name *</label>
                  <select style={{ ...sel, width:"100%", fontSize:12 }} value={form.supplier} onChange={e=>{
                    const s=data.suppliers.find(sp=>sp.name===e.target.value);
                    setForm(f=>({...f,supplier:e.target.value,supplierPhone:s?.phone||"",supplierEmail:s?.email||"",supplierAddress:s?.address||""}));
                  }}>
                    <option value="">Select supplier...</option>
                    {data.suppliers.map(s=><option key={s.id}>{s.name}</option>)}
                  </select>
                  <input style={{ ...inp, fontSize:12, marginTop:4 }} placeholder="Or type name manually" value={form.supplier} onChange={e=>setForm(f=>({...f,supplier:e.target.value}))} />
                </div>
                <div>
                  <label style={{ fontSize:10, color:T.muted, display:"block", marginBottom:3, fontWeight:700, textTransform:"uppercase" }}>Address</label>
                  <input style={{ ...inp, fontSize:12 }} placeholder="Supplier address" value={form.supplierAddress} onChange={e=>setForm(f=>({...f,supplierAddress:e.target.value}))} />
                </div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                  <div>
                    <label style={{ fontSize:10, color:T.muted, display:"block", marginBottom:3, fontWeight:700, textTransform:"uppercase" }}>Phone</label>
                    <input style={{ ...inp, fontSize:12 }} placeholder="Phone" value={form.supplierPhone} onChange={e=>setForm(f=>({...f,supplierPhone:e.target.value}))} />
                  </div>
                  <div>
                    <label style={{ fontSize:10, color:T.muted, display:"block", marginBottom:3, fontWeight:700, textTransform:"uppercase" }}>Email</label>
                    <input style={{ ...inp, fontSize:12 }} placeholder="Email" value={form.supplierEmail} onChange={e=>setForm(f=>({...f,supplierEmail:e.target.value}))} />
                  </div>
                </div>
              </div>
            </div>

            {/* Invoice ID & Payment Method */}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:12 }}>
              <div>
                <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Invoice ID (optional)</label>
                <input style={inp} placeholder="Auto-generated" value={form.invoiceId} onChange={e=>setForm(f=>({...f,invoiceId:e.target.value}))} />
              </div>
              <div>
                <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Payment Method</label>
                <select style={sel} value={form.paymentMethod} onChange={e=>setForm(f=>({...f,paymentMethod:e.target.value}))}>
                  {["Bank Transfer","Cash","bKash","Cheque","Credit","COD"].map(m=><option key={m}>{m}</option>)}
                </select>
              </div>
            </div>

            {/* Items */}
            <div style={{ marginBottom:12 }}>
              <div style={{ fontSize:12, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1, marginBottom:8 }}>Items</div>
              {form.items.map((item,idx)=>(
                <div key={idx} style={{ display:"flex", gap:8, marginBottom:8, alignItems:"flex-end" }}>
                  <div style={{ flex:3 }}>{idx===0&&<label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Item Name</label>}<input style={inp} placeholder="Product / item name" value={item.name} onChange={e=>{const it=[...form.items];it[idx]={...it[idx],name:e.target.value};setForm(f=>({...f,items:it}));}} /></div>
                  <div style={{ flex:1 }}>{idx===0&&<label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Qty</label>}<input style={inp} type="number" min="0" value={item.qty} onChange={e=>{const it=[...form.items];it[idx]={...it[idx],qty:Number(e.target.value)};setForm(f=>({...f,items:it}));}} /></div>
                  <div style={{ flex:1 }}>{idx===0&&<label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Cost ৳</label>}<input style={inp} type="number" min="0" value={item.cost} onChange={e=>{const it=[...form.items];it[idx]={...it[idx],cost:Number(e.target.value)};setForm(f=>({...f,items:it}));}} /></div>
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
                    <input style={{ ...inp, paddingLeft:22 }} type="number" min="0" placeholder="0.00" value={form.partialAmount} onChange={e=>setForm(f=>({...f,partialAmount:e.target.value}))} />
                  </div>
                  {remainingDue>0&&<div style={{ fontSize:12, color:T.danger, marginTop:6, fontWeight:700 }}>Remaining Due: {fmtBDT(remainingDue)}</div>}
                </div>
              )}
            </div>

            <div style={{ display:"flex", gap:10, justifyContent:"flex-end" }}>
              <button style={btn(T.dim,true)} onClick={()=>setShow(false)}>Cancel</button>
              <button style={btn(T.accent)} onClick={save} disabled={!form.supplier||form.items.every(i=>!i.name)}>Save Invoice</button>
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
      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:12, marginBottom:16 }}>
        <StatCard label="Total PO Value" value={fmtBDT(totalValue)} color={T.purple} glow={T.purple+"20"} icon="📦" />
        <StatCard label="Pending" value={pendingCount} color={T.accent} glow={T.accentGlow} icon="⏳" />
        <StatCard label="Approved" value={approvedCount} color={T.success} glow={T.successGlow} icon="✅" />
      </div>

      {/* Filter Bar */}
      <div style={{ ...glassCard, padding:"12px 16px", marginBottom:14, display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
        <input style={{ ...inp, maxWidth:260, flex:"1 1 180px" }} placeholder="🔍 Search PO # or Supplier..." value={search} onChange={e=>setSearch(e.target.value)} />
        <input style={{ ...inp, width:130 }} type="date" title="From Date" value={filterDateFrom} onChange={e=>setFilterDateFrom(e.target.value)} />
        <input style={{ ...inp, width:130 }} type="date" title="To Date" value={filterDateTo} onChange={e=>setFilterDateTo(e.target.value)} />
        <select style={{ ...sel, width:140 }} value={filterSupplier} onChange={e=>setFilterSupplier(e.target.value)}>
          <option value="">All Suppliers</option>
          {uniqueSuppliers.map(s=><option key={s}>{s}</option>)}
        </select>
        <select style={{ ...sel, width:130 }} value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}>
          <option value="">All Status</option>
          {["Pending","Approved","Received","Cancelled"].map(s=><option key={s}>{s}</option>)}
        </select>
        {(search||filterStatus||filterSupplier||filterDateFrom||filterDateTo) && <button style={btn(T.danger,true,true)} onClick={()=>{setSearch("");setFilterStatus("");setFilterSupplier("");setFilterDateFrom("");setFilterDateTo("");}}>✕ Clear</button>}
        <span style={{ fontSize:12, color:T.dim, marginLeft:"auto" }}>{orders.length} result{orders.length!==1?"s":""}</span>
      </div>

      <div style={glassCard}>
        <div style={{ overflowX:"auto" }}>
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
          <div style={{ ...glassCard, padding:28, width:"min(680px,96vw)", maxHeight:"88vh", overflowY:"auto" }}>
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
          <div style={{ ...glassCard, padding:0, width:"min(900px,97vw)", maxHeight:"calc(100vh - 40px)", overflow:"hidden", display:"flex", flexDirection:"column" }}>
            <div style={{ padding:"18px 24px", borderBottom:`1px solid ${T.border}`, background:T.surface, display:"flex", justifyContent:"space-between", alignItems:"center", flexShrink:0 }}>
              <div style={{ fontSize:18, fontWeight:800, color:T.text }}>📦 New Purchase Order</div>
              <button style={btn(T.dim,true,true)} onClick={()=>setShow(false)}>✕ Close</button>
            </div>
            <div style={{ overflowY:"auto", padding:24, display:"flex", flexDirection:"column", gap:18 }}>

              {/* ① Supplier Info */}
              <div style={{ ...glassCard, padding:20 }}>
                <div style={{ fontSize:13, fontWeight:800, color:T.purple, textTransform:"uppercase", letterSpacing:1.5, marginBottom:14 }}>① Supplier Info</div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr 1fr", gap:12, marginBottom:12 }}>
                  <div>
                    <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Supplier *</label>
                    <select style={{ ...sel, width:"100%" }} value={form.supplier} onChange={e=>{
                      const s=data.suppliers.find(sp=>sp.name===e.target.value);
                      setForm(f=>({...f,supplier:e.target.value,supplierPhone:s?.phone||"",supplierEmail:s?.email||"",supplierAddress:s?.address||""}));
                    }}>
                      <option value="">Select supplier...</option>
                      {data.suppliers.map(s=><option key={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Phone</label>
                    <input style={inp} placeholder="Phone" value={form.supplierPhone} onChange={e=>setForm(f=>({...f,supplierPhone:e.target.value}))} />
                  </div>
                  <div>
                    <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Email</label>
                    <input style={inp} placeholder="Email" value={form.supplierEmail} onChange={e=>setForm(f=>({...f,supplierEmail:e.target.value}))} />
                  </div>
                  <div>
                    <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>PO ID</label>
                    <input style={inp} placeholder="Auto-generated" value={form.poId} onChange={e=>setForm(f=>({...f,poId:e.target.value}))} />
                  </div>
                </div>
                <div>
                  <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Address</label>
                  <input style={inp} placeholder="Supplier address" value={form.supplierAddress} onChange={e=>setForm(f=>({...f,supplierAddress:e.target.value}))} />
                </div>
              </div>

              {/* ② Product Info — size-wise picker */}
              <div style={{ ...glassCard, padding:20 }}>
                <div style={{ fontSize:13, fontWeight:800, color:T.accent, textTransform:"uppercase", letterSpacing:1.5, marginBottom:14 }}>② Product Info</div>
                <div style={{ background:T.surface, borderRadius:10, padding:16, marginBottom:14 }}>
                  <div style={{ fontSize:12, fontWeight:700, color:T.muted, marginBottom:10 }}>Select Product → Color → Enter Qty per Size → Unit Cost → Add</div>
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1.6fr 1.1fr 0.9fr auto", gap:10, alignItems:"flex-end", marginBottom:10 }}>
                    {/* Product ID */}
                    <div>
                      <label style={{ fontSize:10, color:T.dim, display:"block", marginBottom:3, fontWeight:700 }}>Product ID (SKU)</label>
                      <select style={{ ...sel, width:"100%" }} value={currentLine.productId} onChange={e=>{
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
                      <div style={{ ...inp, background:"#060910", color:currentLine.productId?T.text:T.dim, fontSize:12, display:"flex", alignItems:"center" }}>
                        {currentLine.productId ? (data.inventory.find(p=>p.title===currentLine.productId)?.title||currentLine.productId)
                          : <span style={{ color:T.dim }}>Auto-filled</span>}
                      </div>
                    </div>
                    {/* Color */}
                    <div>
                      <label style={{ fontSize:10, color:T.dim, display:"block", marginBottom:3, fontWeight:700 }}>Color</label>
                      <select style={{ ...sel, width:"100%" }} value={currentLine.color} onChange={e=>{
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
                      <input style={{ ...inp, borderColor:currentLine.color?T.accent+"88":T.border }} type="number" value={currentLine.rate||""} onChange={e=>setCurrentLine(l=>({...l,rate:Number(e.target.value)}))} disabled={!currentLine.color} placeholder="0" />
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
                              <input style={{ ...inp, width:60, textAlign:"center", padding:"6px 4px", fontSize:13, fontWeight:700 }}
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
              <div style={{ ...glassCard, padding:20 }}>
                <div style={{ fontSize:13, fontWeight:800, color:T.success, textTransform:"uppercase", letterSpacing:1.5, marginBottom:14 }}>③ Summary & Notes</div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
                  <div>
                    <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Notes / Instructions</label>
                    <textarea style={{ ...txta, minHeight:70 }} placeholder="Delivery instructions, terms, etc." value={form.notes} onChange={e=>setForm(f=>({...f,notes:e.target.value}))} />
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
    const cf = { id:Date.now(), date:today, type:"Outflow", category:"Supplier Payment", description:`Payment to ${supplier.name}`, amount:amt };
    setData(d=>({...d, suppliers, cashflows:[...d.cashflows, cf]}));
    setSelected(null); setPayment("");
  };

  const handleEditSave = updated => {
    setData(d=>({...d, suppliers:d.suppliers.map(s=>s.id===updated.id?updated:s)}));
    setEditSupplier(null);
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
      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12, marginBottom:16 }}>
        <StatCard label="Total Outstanding" value={fmtBDT(totalOutstanding)} color={totalOutstanding>0?T.accent:T.success} glow={T.accentGlow} icon="⏳" />
        <StatCard label="Total Suppliers" value={totalSuppliers} color={T.primary} glow={T.primaryGlow} icon="🏭" />
        <StatCard label="With Balance Due" value={withBalance} color={T.danger} glow={T.dangerGlow} icon="🔴" />
        <StatCard label="Cleared" value={cleared} color={T.success} glow={T.successGlow} icon="✅" />
      </div>

      {/* Filter Bar */}
      <div style={{ ...glassCard, padding:"12px 16px", marginBottom:16, display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
        <input style={{ ...inp, width:260 }} placeholder="🔍 Search supplier, email, phone, terms..." value={search} onChange={e=>setSearch(e.target.value)} />
        <select style={{ ...sel, width:160 }} value={filterBalance} onChange={e=>setFilterBalance(e.target.value)}>
          <option value="">All Balances</option>
          <option value="due">Has Balance Due</option>
          <option value="clear">Cleared</option>
        </select>
        {(search||filterBalance) && <button style={btn(T.danger,true,true)} onClick={()=>{setSearch("");setFilterBalance("");}}>✕ Clear</button>}
        <span style={{ fontSize:12, color:T.dim, marginLeft:"auto" }}>{filtered.length} of {data.suppliers.length} supplier{data.suppliers.length!==1?"s":""}</span>
      </div>

      {/* Table */}
      <div style={glassCard}>
        <div style={{ overflowX:"auto" }}>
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
          <div style={{ ...glassCard, padding:28, width:"min(440px,96vw)" }}>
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
                  <input style={{ ...inp, paddingLeft:22 }} type="number" min="0" placeholder="0.00" value={payment} onChange={e=>setPayment(e.target.value)} />
                </div>
              </Field>
              <Field label="Payment Method">
                <select style={sel} value={payMethod} onChange={e=>setPayMethod(e.target.value)}>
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

      {/* Ledger Modal */}
      {ledgerSupplier && (
        <div style={{ position:"fixed", inset:0, background:"#000000cc", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1060, padding:16 }} onClick={e=>e.target===e.currentTarget&&setLedgerSupplier(null)}>
          <div style={{ ...glassCard, padding:28, width:"min(640px,96vw)", maxHeight:"80vh", overflowY:"auto" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
              <div style={{ fontSize:17, fontWeight:800, color:T.text }}>📒 Ledger — {ledgerSupplier.name}</div>
              <button style={btn(T.dim,true,true)} onClick={()=>setLedgerSupplier(null)}>✕</button>
            </div>
            <table style={{ width:"100%", borderCollapse:"collapse" }}>
              <thead><tr>{["Date","Description","Ref","Debit (৳)","Credit (৳)"].map(h=><th key={h} style={{ padding:"8px 10px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, fontWeight:700, textTransform:"uppercase" }}>{h}</th>)}</tr></thead>
              <tbody>
                {(ledgerSupplier.ledger||[]).map((e,i)=>(
                  <tr key={i} style={{ borderBottom:`1px solid ${T.border}` }}>
                    <td style={{ padding:"8px 10px", color:T.muted, fontSize:12 }}>{e.date}</td>
                    <td style={{ padding:"8px 10px", color:T.text, fontSize:12 }}>{e.desc}</td>
                    <td style={{ padding:"8px 10px", fontFamily:T.mono, fontSize:11, color:T.dim }}>{e.ref}</td>
                    <td style={{ padding:"8px 10px", fontFamily:T.mono, color:e.debit>0?T.danger:T.dim, fontWeight:e.debit>0?700:400 }}>{e.debit>0?fmtBDT(e.debit):"—"}</td>
                    <td style={{ padding:"8px 10px", fontFamily:T.mono, color:e.credit>0?T.success:T.dim, fontWeight:e.credit>0?700:400 }}>{e.credit>0?fmtBDT(e.credit):"—"}</td>
                  </tr>
                ))}
                {(!ledgerSupplier.ledger||ledgerSupplier.ledger.length===0)&&<tr><td colSpan={5} style={{ padding:20, textAlign:"center", color:T.dim }}>No ledger entries yet</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit Supplier Modal */}
      {editSupplier && (
        <div style={{ position:"fixed", inset:0, background:"#000000cc", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1060, padding:16 }} onClick={e=>e.target===e.currentTarget&&setEditSupplier(null)}>
          <div style={{ ...glassCard, padding:28, width:"min(440px,96vw)" }}>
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
                  <input style={inp} placeholder={f.placeholder} value={editSupplier[f.key]||""} onChange={e=>setEditSupplier(s=>({...s,[f.key]:e.target.value}))} />
                </Field>
              ))}
              <Field label="Credit Limit ৳">
                <input style={inp} type="number" value={editSupplier.creditLimit||0} onChange={e=>setEditSupplier(s=>({...s,creditLimit:Number(e.target.value)}))} />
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
      <div style={{ ...glassCard, padding:28, width:"min(480px,95vw)", maxHeight:"85vh", overflowY:"auto" }}>
        <div style={{ fontSize:16, fontWeight:800, color:T.text, marginBottom:18 }}>Add Color Variation</div>
        <div style={{ display:"flex", gap:8, marginBottom:20 }}>
          {["preset","custom"].map(t=><button key={t} style={pill(tab===t)} onClick={()=>setTab(t)}>{t==="preset"?"Preset Colors":"Custom Color"}</button>)}
        </div>
        {tab==="preset" ? (
          <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10 }}>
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
            <Field label="Color Name"><input style={inp} placeholder="e.g. Ocean Breeze" value={custom.name} onChange={e=>setCustom(c=>({...c,name:e.target.value}))} /></Field>
            <div style={{ display:"flex", gap:10, alignItems:"center" }}>
              <div style={{ width:44, height:44, borderRadius:8, background:custom.hex, border:`2px solid ${T.border}`, flexShrink:0 }} />
              <input type="color" value={custom.hex} onChange={e=>setCustom(c=>({...c,hex:e.target.value}))} style={{ width:60, height:44, border:"none", background:"none", cursor:"pointer" }} />
              <input style={inp} value={custom.hex} onChange={e=>setCustom(c=>({...c,hex:e.target.value}))} placeholder="#3b82f6" />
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
            style={{ ...inp, textAlign:"center", padding:"5px 6px", fontSize:14, fontWeight:700, width:65 }} />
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
      <div style={{ ...glassCard, width:"min(920px,100%)", overflow:"hidden" }}>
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
                    <Field label="Product Title" required><input style={inp} placeholder="e.g. Premium Cotton Polo" value={form.title} onChange={e=>set("title",e.target.value)} /></Field>
                    <Field label="Brand Name" required><input style={inp} placeholder="e.g. Ralph & Co." value={form.brandName} onChange={e=>set("brandName",e.target.value)} /></Field>
                  </div>
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr 1fr", gap:14 }}>
                    <Field label="Category" required><select style={sel} value={form.category} onChange={e=>{set("category",e.target.value);set("subcategory","");}}><option value="">Select...</option>{Object.keys(CATEGORIES).map(c=><option key={c}>{c}</option>)}</select></Field>
                    <Field label="Subcategory"><select style={sel} value={form.subcategory} onChange={e=>set("subcategory",e.target.value)} disabled={!form.category}><option value="">Select...</option>{subcats.map(s=><option key={s}>{s}</option>)}</select></Field>
                    <Field label="Department"><select style={sel} value={form.department} onChange={e=>set("department",e.target.value)}>{DEPARTMENTS.map(d=><option key={d}>{d}</option>)}</select></Field>
                    <Field label="Supplier"><select style={sel} value={form.supplier} onChange={e=>set("supplier",e.target.value)}><option value="">Select...</option>{SUPPLIERS_LIST.map(s=><option key={s}>{s}</option>)}</select></Field>
                  </div>
                </div>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:14 }}>
                <Field label="SKU ID" required><div style={{ display:"flex", gap:6 }}><input style={{ ...inp, flex:1 }} placeholder="AUTO-GEN" value={form.skuId} onChange={e=>set("skuId",e.target.value)} /><button style={btn(T.accent,true,true)} onClick={genSKU}>Gen</button></div></Field>
                <Field label="Style Code"><input style={inp} placeholder="e.g. RC-POLO-001" value={form.styleCode} onChange={e=>set("styleCode",e.target.value)} /></Field>
                <Field label="Quantity Unit">
                  <div style={{ display:"flex", gap:6 }}>
                    <select style={{ ...sel, flex:1 }} value={form.qtyUnit} onChange={e=>set("qtyUnit",e.target.value)}>{allUnits.map(u=><option key={u}>{u}</option>)}</select>
                    <input style={{ ...inp, width:110 }} placeholder="New unit..." value={customUnit} onChange={e=>setCustomUnit(e.target.value.toUpperCase())} onKeyDown={e=>{if(e.key==="Enter"&&customUnit.trim())set("qtyUnit",customUnit.trim());}} />
                  </div>
                </Field>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
                <Field label="Main Material"><select style={sel} value={form.mainMaterial} onChange={e=>set("mainMaterial",e.target.value)}><option value="">Select...</option>{MAIN_MATERIALS.map(m=><option key={m}>{m}</option>)}</select></Field>
                <Field label="Other Material"><input style={inp} placeholder="e.g. Metal Zips, Rubber Sole..." value={form.otherMaterial} onChange={e=>set("otherMaterial",e.target.value)} /></Field>
              </div>
              <div style={{ background:T.warning+"10", border:`1px solid ${T.warning}30`, borderRadius:12, padding:"16px 18px", display:"flex", gap:16, alignItems:"center" }}>
                <div style={{ fontSize:24 }}>🔒</div>
                <div style={{ flex:1 }}><div style={{ fontSize:12, fontWeight:800, color:T.warning, marginBottom:4 }}>STOCK SECURITY — Minimum Stock Level</div><div style={{ fontSize:11, color:T.dim }}>Flags product as "Below Min" when stock drops to this level</div></div>
                <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                  <input type="number" min="0" style={{ ...inp, width:90, textAlign:"center", fontWeight:700, fontSize:16, borderColor:T.warning+"60" }} value={form.minimumStock} onChange={e=>set("minimumStock",Number(e.target.value))} />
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
                <Field label="Purchase Value (PV)" required><div style={{ position:"relative" }}><span style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:T.danger, fontWeight:700 }}>৳</span><input style={{ ...inp, paddingLeft:22 }} type="number" step="0.01" min="0" placeholder="0.00" value={form.purchaseValue} onChange={e=>set("purchaseValue",e.target.value)} /></div></Field>
                <Field label="Dealer Price (DP)" required><div style={{ position:"relative" }}><span style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:T.accent, fontWeight:700 }}>৳</span><input style={{ ...inp, paddingLeft:22 }} type="number" step="0.01" min="0" placeholder="0.00" value={form.dealerPrice} onChange={e=>set("dealerPrice",e.target.value)} /></div></Field>
                <Field label="MRP (Retail Price)" required><div style={{ position:"relative" }}><span style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:T.success, fontWeight:700 }}>৳</span><input style={{ ...inp, paddingLeft:22 }} type="number" step="0.01" min="0" placeholder="0.00" value={form.mrp} onChange={e=>set("mrp",e.target.value)} /></div></Field>
              </div>
              <Field label="Packaging Cost"><div style={{ position:"relative" }}><span style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:T.muted, fontWeight:700 }}>৳</span><input style={{ ...inp, paddingLeft:22, maxWidth:200 }} type="number" step="0.01" min="0" placeholder="0.00" value={form.packagingCost} onChange={e=>set("packagingCost",e.target.value)} /></div></Field>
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
              <Field label="Product Description"><textarea style={txta} placeholder="Describe features, fit, style, care instructions..." value={form.description} onChange={e=>set("description",e.target.value)} /></Field>
              <Field label="Additional Notes / Care Instructions"><textarea style={{ ...txta, minHeight:70 }} placeholder="Internal notes, care instructions..." value={form.additionalNotes} onChange={e=>set("additionalNotes",e.target.value)} /></Field>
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
      <div style={{ ...glassCard, width:"min(760px,100%)", maxHeight:"92vh", overflowY:"auto" }}>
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
  if(editing) return <input autoFocus type="number" value={val} onChange={e=>setVal(e.target.value)} onBlur={()=>{onSave(val);setEditing(false);}} onKeyDown={e=>{if(e.key==="Enter"){onSave(val);setEditing(false);}if(e.key==="Escape")setEditing(false);}} style={{ ...inp, width:70, padding:"3px 7px", fontSize:12, textAlign:"right" }} />;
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
      <div style={{ ...glassCard, padding:"20px 18px" }}>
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
        <div style={{ ...glassCard, padding:"20px 18px" }}>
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
        <div style={{ ...glassCard, padding:"20px 18px" }}>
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

      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:14, marginBottom:20 }}>
        <StatCard icon="📦" label="Total Products Qty" value={stats.totalQty.toLocaleString()} sub={`across ${products.length} SKUs`} color={T.primary} glow={T.primaryGlow} />
        <StatCard icon="💸" label="Total Purchase Value" value={`${(stats.totalPV/1000).toFixed(1)}K ৳`} sub="Cost of goods in stock" color={T.danger} glow={T.dangerGlow} />
        <StatCard icon="🏷️" label="Total Dealer Price" value={`${(stats.totalDP/1000).toFixed(1)}K ৳`} sub="Wholesale valuation" color={T.accent} glow={T.accentGlow} />
        <StatCard icon="💰" label="Total MRP Value" value={`${(stats.totalMRP/1000).toFixed(1)}K ৳`} sub="Retail market value" color={T.success} glow={T.successGlow} />
      </div>

      <div style={{ ...glassCard, padding:"14px 18px", marginBottom:16, display:"flex", gap:10, alignItems:"center", flexWrap:"wrap" }}>
        <input style={{ ...inp, width:220 }} placeholder="Search title, brand, SKU, style..." value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}} />
        <select style={{ ...sel, width:150 }} value={filterCat} onChange={e=>{setFilterCat(e.target.value);setPage(0);}}>
          <option value="">All Categories</option>
          {Object.keys(CATEGORIES).map(c=><option key={c}>{c}</option>)}
        </select>
        <select style={{ ...sel, width:170 }} value={filterStock} onChange={e=>{setFilterStock(e.target.value);setPage(0);}}>
          <option value="">All Stock Levels</option>
          <option value="out">Out of Stock</option>
          <option value="low">Low Stock</option>
          <option value="ok">In Stock</option>
          <option value="belowmin">Below Min Stock</option>
        </select>
        <div style={{ display:"flex", alignItems:"center", gap:6 }}>
          <span style={{ fontSize:11, color:T.dim, whiteSpace:"nowrap" }}>MRP ৳</span>
          <input style={{ ...inp, width:80 }} type="number" placeholder="Min" value={filterPriceMin} onChange={e=>{setFilterPriceMin(e.target.value);setPage(0);}} />
          <span style={{ color:T.dim }}>-</span>
          <input style={{ ...inp, width:80 }} type="number" placeholder="Max" value={filterPriceMax} onChange={e=>{setFilterPriceMax(e.target.value);setPage(0);}} />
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
          <div style={{ ...glassCard, overflow:"hidden", marginBottom:12 }}>
            <div style={{ overflowX:"auto" }}>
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
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ name:"", qty:0, unit:"pcs", cost:0, reorder:10 });

  const save = () => {
    setData(d=>({...d, supplies:[...d.supplies,{...form,id:Date.now(),qty:Number(form.qty),cost:Number(form.cost),reorder:Number(form.reorder)}]}));
    setShow(false);
  };

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
        <div style={{ fontSize:20, fontWeight:900, color:T.text }}>🔧 Supplies Management</div>
        <button style={btn()} onClick={()=>setShow(true)}>+ Add Supply</button>
      </div>
      <div style={glassCard}>
        <div style={{ overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse" }}>
            <thead><tr>{["Item","Qty","Unit","Unit Cost","Total Value","Reorder Point","Status"].map(h=><th key={h} style={{ padding:"11px 14px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface }}>{h}</th>)}</tr></thead>
            <tbody>
              {data.supplies.map(s=>{ const low=s.qty<=s.reorder; return (
                <tr key={s.id} style={{ borderBottom:`1px solid ${T.border}` }} onMouseEnter={e=>e.currentTarget.style.background=T.cardHover} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                  <td style={{ padding:"11px 14px", fontWeight:600, color:T.text }}>{s.name}</td>
                  <td style={{ padding:"11px 14px", color:low?T.danger:T.success, fontWeight:700, fontFamily:T.mono }}>{s.qty}</td>
                  <td style={{ padding:"11px 14px", color:T.muted, fontSize:13 }}>{s.unit}</td>
                  <td style={{ padding:"11px 14px", fontFamily:T.mono, fontSize:13 }}>{fmtBDT(s.cost)}</td>
                  <td style={{ padding:"11px 14px", fontFamily:T.mono, fontSize:13 }}>{fmtBDT(s.qty*s.cost)}</td>
                  <td style={{ padding:"11px 14px", color:T.muted, fontSize:13 }}>{s.reorder}</td>
                  <td style={{ padding:"11px 14px" }}><StatusBadge status={low?"Low Stock":"OK"} /></td>
                </tr>
              );})}
            </tbody>
          </table>
        </div>
      </div>
      {show && (
        <div style={{ position:"fixed", inset:0, background:"#000000bb", display:"flex", alignItems:"center", justifyContent:"center", zIndex:999 }} onClick={e=>e.target===e.currentTarget&&setShow(false)}>
          <div style={{ ...glassCard, padding:28, width:"min(480px,95vw)" }}>
            <div style={{ fontSize:18, fontWeight:700, color:T.text, marginBottom:18 }}>Add Supply Item</div>
            <div style={{ display:"flex", gap:12, marginBottom:12 }}>
              <div style={{ flex:2 }}><label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Item Name</label><input style={inp} value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} /></div>
              <div style={{ flex:1 }}><label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Unit</label><input style={inp} value={form.unit} onChange={e=>setForm(f=>({...f,unit:e.target.value}))} /></div>
            </div>
            <div style={{ display:"flex", gap:12, marginBottom:16 }}>
              <div style={{ flex:1 }}><label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Qty</label><input style={inp} type="number" value={form.qty} onChange={e=>setForm(f=>({...f,qty:e.target.value}))} /></div>
              <div style={{ flex:1 }}><label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Unit Cost ৳</label><input style={inp} type="number" value={form.cost} onChange={e=>setForm(f=>({...f,cost:e.target.value}))} /></div>
              <div style={{ flex:1 }}><label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Reorder Point</label><input style={inp} type="number" value={form.reorder} onChange={e=>setForm(f=>({...f,reorder:e.target.value}))} /></div>
            </div>
            <div style={{ display:"flex", gap:10, justifyContent:"flex-end" }}>
              <button style={btn(T.dim,true)} onClick={()=>setShow(false)}>Cancel</button>
              <button style={btn()} onClick={save}>Add Supply</button>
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
        <div style={{ ...glassCard, padding:20, border:`1px solid ${T.danger}33` }}>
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
        <div style={{ ...glassCard, padding:20, border:`1px solid ${T.accent}33` }}>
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
      <div style={glassCard}>
        <div style={{ padding:"16px 20px", fontSize:14, fontWeight:700, color:T.text, borderBottom:`1px solid ${T.border}` }}>📦 Full Inventory Status</div>
        <div style={{ overflowX:"auto" }}>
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
    const cf = { id:Date.now()+1, date:today, type:"Outflow", category:"Expense", description:form.description, amount:Number(form.amount) };
    setData(d=>({...d, expenses:[...d.expenses, exp], cashflows:[...d.cashflows, cf]}));
    setShow(false);
  };

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
        <div style={{ fontSize:20, fontWeight:900, color:T.text }}>💸 Expenses</div>
        <button style={btn(T.danger)} onClick={()=>setShow(true)}>+ Add Expense</button>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 300px", gap:16, marginBottom:16 }}>
        <div style={glassCard}>
          <div style={{ overflowX:"auto" }}>
            <table style={{ width:"100%", borderCollapse:"collapse" }}>
              <thead><tr>{["Date","Category","Description","Amount","Method"].map(h=><th key={h} style={{ padding:"11px 14px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface }}>{h}</th>)}</tr></thead>
              <tbody>
                {data.expenses.map(e=>(
                  <tr key={e.id} style={{ borderBottom:`1px solid ${T.border}` }} onMouseEnter={ev=>ev.currentTarget.style.background=T.cardHover} onMouseLeave={ev=>ev.currentTarget.style.background="transparent"}>
                    <td style={{ padding:"11px 14px", color:T.muted, fontSize:13 }}>{e.date}</td>
                    <td style={{ padding:"11px 14px" }}><Badge color={T.danger}>{e.category}</Badge></td>
                    <td style={{ padding:"11px 14px", color:T.muted, fontSize:13 }}>{e.description}</td>
                    <td style={{ padding:"11px 14px", color:T.danger, fontWeight:700, fontFamily:T.mono }}>{fmtBDT(e.amount)}</td>
                    <td style={{ padding:"11px 14px", color:T.muted, fontSize:13 }}>{e.paymentMethod}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div style={{ ...glassCard, padding:20 }}>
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
          <div style={{ ...glassCard, padding:28, width:"min(480px,95vw)" }}>
            <div style={{ fontSize:18, fontWeight:700, color:T.text, marginBottom:18 }}>Add Expense</div>
            <div style={{ display:"flex", gap:12, marginBottom:12 }}>
              <div style={{ flex:1 }}>
                <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Category</label>
                <select style={{ ...sel, width:"100%" }} value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))}>
                  {cats.map(c=><option key={c}>{c}</option>)}
                </select>
              </div>
              <div style={{ flex:1 }}>
                <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Amount ৳</label>
                <input style={inp} type="number" value={form.amount} onChange={e=>setForm(f=>({...f,amount:e.target.value}))} />
              </div>
            </div>
            <div style={{ marginBottom:12 }}><label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Description</label><input style={inp} value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))} /></div>
            <div style={{ marginBottom:16 }}>
              <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4 }}>Payment Method</label>
              <select style={{ ...sel, width:"100%" }} value={form.paymentMethod} onChange={e=>setForm(f=>({...f,paymentMethod:e.target.value}))}>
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

function CashFlow({ data }) {
  const inflow = data.cashflows.filter(c=>c.type==="Inflow").reduce((s,c)=>s+c.amount,0);
  const outflow = data.cashflows.filter(c=>c.type==="Outflow").reduce((s,c)=>s+c.amount,0);
  return (
    <div>
      <div style={{ fontSize:20, fontWeight:900, color:T.text, marginBottom:16 }}>💹 Cash Flow Statement</div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:14, marginBottom:20 }}>
        {[{ label:"Total Inflow", val:fmtBDT(inflow), color:T.success },{ label:"Total Outflow", val:fmtBDT(outflow), color:T.danger },{ label:"Net Cash Position", val:fmtBDT(inflow-outflow), color:(inflow-outflow)>=0?T.success:T.danger }]
          .map(k=><StatCard key={k.label} label={k.label} value={k.val} color={k.color} />)}
      </div>
      <div style={glassCard}>
        <div style={{ overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse" }}>
            <thead><tr>{["Date","Type","Category","Description","Amount"].map(h=><th key={h} style={{ padding:"11px 14px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface }}>{h}</th>)}</tr></thead>
            <tbody>
              {data.cashflows.map(c=>(
                <tr key={c.id} style={{ borderBottom:`1px solid ${T.border}` }} onMouseEnter={e=>e.currentTarget.style.background=T.cardHover} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                  <td style={{ padding:"11px 14px", color:T.muted, fontSize:13 }}>{c.date}</td>
                  <td style={{ padding:"11px 14px" }}><Badge color={c.type==="Inflow"?T.success:T.danger}>{c.type}</Badge></td>
                  <td style={{ padding:"11px 14px", color:T.muted, fontSize:13 }}>{c.category}</td>
                  <td style={{ padding:"11px 14px", color:T.muted, fontSize:13 }}>{c.description}</td>
                  <td style={{ padding:"11px 14px", fontWeight:700, fontFamily:T.mono, color:c.type==="Inflow"?T.success:T.danger }}>{c.type==="Inflow"?"+":"−"}{fmtBDT(c.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// INCOME STATEMENT
// ═══════════════════════════════════════════════════════════════════════════════

function IncomeStatement({ data }) {
  const totalRevenue = data.salesInvoices.reduce((s,i)=>s+i.total,0);
  const cogs = data.purchaseInvoices.reduce((s,i)=>s+i.total,0);
  const grossProfit = totalRevenue-cogs;
  const totalExpenses = data.expenses.reduce((s,e)=>s+e.amount,0);
  const operatingIncome = grossProfit-totalExpenses;
  const tax = Math.max(0, operatingIncome*0.21);
  const netIncome = operatingIncome-tax;

  const Row = ({ label, val, indent, highlight, subtotal }) => (
    <tr style={{ background:subtotal?T.surface:"transparent" }}>
      <td style={{ padding:"10px 14px", paddingLeft:indent?32:14, color:highlight?T.text:T.muted, fontWeight:subtotal?700:400, fontSize:13 }}>{label}</td>
      <td style={{ padding:"10px 14px", textAlign:"right", fontWeight:subtotal?800:400, color:val>=0?(highlight?T.success:T.muted):T.danger, fontSize:subtotal?15:13, fontFamily:T.mono }}>{fmtBDT(Math.abs(val))}{val<0?" (loss)":""}</td>
    </tr>
  );

  return (
    <div>
      <div style={{ fontSize:20, fontWeight:900, color:T.text, marginBottom:4 }}>📈 Income Statement</div>
      <div style={{ fontSize:12, color:T.muted, marginBottom:20 }}>For period ending {today}</div>
      <div style={glassCard}>
        <table style={{ width:"100%", borderCollapse:"collapse" }}>
          <thead><tr><th style={{ padding:"11px 14px", fontSize:10, color:T.muted, textAlign:"left", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface }}>Item</th><th style={{ padding:"11px 14px", fontSize:10, color:T.muted, textAlign:"right", borderBottom:`1px solid ${T.border}`, textTransform:"uppercase", letterSpacing:1, fontWeight:700, background:T.surface }}>Amount (৳)</th></tr></thead>
          <tbody>
            <tr><td colSpan={2} style={{ padding:"10px 14px", color:T.primary, fontWeight:700, fontSize:11, letterSpacing:1, textTransform:"uppercase" }}>Revenue</td></tr>
            <Row label="Gross Sales" val={totalRevenue} indent />
            <Row label="Total Revenue" val={totalRevenue} subtotal />
            <tr><td colSpan={2} style={{ padding:"10px 14px", color:T.accent, fontWeight:700, fontSize:11, letterSpacing:1, textTransform:"uppercase", paddingTop:16 }}>Cost of Goods Sold</td></tr>
            <Row label="Purchases / COGS" val={-cogs} indent />
            <Row label="Gross Profit" val={grossProfit} highlight subtotal />
            <tr><td colSpan={2} style={{ padding:"10px 14px", color:T.danger, fontWeight:700, fontSize:11, letterSpacing:1, textTransform:"uppercase", paddingTop:16 }}>Operating Expenses</td></tr>
            {data.expenses.map(e=><Row key={e.id} label={e.category+" — "+e.description} val={-e.amount} indent />)}
            <Row label="Total Operating Expenses" val={-totalExpenses} subtotal />
            <Row label="Operating Income (EBIT)" val={operatingIncome} highlight subtotal />
            <tr><td colSpan={2} style={{ padding:"10px 14px", color:T.muted, fontWeight:700, fontSize:11, letterSpacing:1, textTransform:"uppercase", paddingTop:16 }}>Taxes</td></tr>
            <Row label="Income Tax (21%)" val={-tax} indent />
            <tr><td colSpan={2} style={{ padding:"12px 14px", borderTop:`2px solid ${T.primary}44` }} /></tr>
            <tr style={{ background:T.surface }}>
              <td style={{ padding:"12px 14px", fontWeight:800, fontSize:16, color:T.text }}>NET INCOME</td>
              <td style={{ padding:"12px 14px", fontWeight:900, fontSize:18, textAlign:"right", color:netIncome>=0?T.success:T.danger, fontFamily:T.mono }}>{fmtBDT(Math.abs(netIncome))}{netIncome<0?" (loss)":""}</td>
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
  const totalAssets = data.inventory.reduce((s,p)=>s+getProductPV(p)*getProductQty(p),0) + data.clients.reduce((s,c)=>s+c.balance,0) + data.cashflows.filter(c=>c.type==="Inflow").reduce((s,c)=>s+c.amount,0) - data.cashflows.filter(c=>c.type==="Outflow").reduce((s,c)=>s+c.amount,0);
  const totalLiabilities = data.suppliers.reduce((s,sp)=>s+sp.balance,0);
  const equity = totalAssets-totalLiabilities;

  const SecHead = ({ label, color }) => <tr><td colSpan={2} style={{ padding:"10px 14px", color, fontWeight:700, fontSize:11, letterSpacing:1, textTransform:"uppercase", paddingTop:20 }}>{label}</td></tr>;
  const Row = ({ label, val, bold }) => <tr><td style={{ padding:"9px 14px", paddingLeft:bold?14:30, color:bold?T.text:T.muted, fontWeight:bold?700:400, fontSize:13 }}>{label}</td><td style={{ padding:"9px 14px", textAlign:"right", fontWeight:bold?800:400, color:val>=0?T.muted:T.danger, fontFamily:T.mono, fontSize:13 }}>{fmtBDT(val)}</td></tr>;

  return (
    <div>
      <div style={{ fontSize:20, fontWeight:900, color:T.text, marginBottom:4 }}>🏦 Financial Statement (Balance Sheet)</div>
      <div style={{ fontSize:12, color:T.muted, marginBottom:20 }}>As of {today}</div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
        <div style={glassCard}>
          <div style={{ padding:"16px 20px", fontSize:14, fontWeight:700, color:T.primary, borderBottom:`1px solid ${T.border}` }}>ASSETS</div>
          <table style={{ width:"100%", borderCollapse:"collapse" }}>
            <tbody>
              <SecHead label="Current Assets" color={T.primary} />
              <Row label="Cash & Equivalents" val={Math.max(0,data.cashflows.filter(c=>c.type==="Inflow").reduce((s,c)=>s+c.amount,0)-data.cashflows.filter(c=>c.type==="Outflow").reduce((s,c)=>s+c.amount,0))} />
              <Row label="Accounts Receivable" val={data.clients.reduce((s,c)=>s+c.balance,0)} />
              <SecHead label="Non-Current Assets" color={T.primary+"99"} />
              <Row label="Inventory (at cost)" val={data.inventory.reduce((s,p)=>s+getProductPV(p)*getProductQty(p),0)} />
              <tr><td colSpan={2} style={{ padding:"8px 14px", borderTop:`1px solid ${T.border}` }} /></tr>
              <Row label="TOTAL ASSETS" val={totalAssets} bold />
            </tbody>
          </table>
        </div>
        <div style={glassCard}>
          <div style={{ padding:"16px 20px", fontSize:14, fontWeight:700, color:T.accent, borderBottom:`1px solid ${T.border}` }}>LIABILITIES & EQUITY</div>
          <table style={{ width:"100%", borderCollapse:"collapse" }}>
            <tbody>
              <SecHead label="Current Liabilities" color={T.accent} />
              <Row label="Accounts Payable" val={data.suppliers.reduce((s,sp)=>s+sp.balance,0)} />
              <Row label="Total Liabilities" val={totalLiabilities} bold />
              <SecHead label="Equity" color={T.purple} />
              <Row label="Owner's Equity" val={equity} />
              <Row label="TOTAL LIABILITIES + EQUITY" val={totalAssets} bold />
            </tbody>
          </table>
          <div style={{ margin:16, padding:12, background:equity>=0?T.success+"10":T.danger+"10", border:`1px solid ${equity>=0?T.success+"44":T.danger+"44"}`, borderRadius:8 }}>
            <div style={{ fontSize:12, color:T.dim }}>Net Equity Position</div>
            <div style={{ fontSize:20, fontWeight:800, color:equity>=0?T.success:T.danger, fontFamily:T.mono }}>{fmtBDT(equity)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// CLIENTS
// ═══════════════════════════════════════════════════════════════════════════════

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
        <Field label="Shop Name *"><input style={inp} value={vals.shopName} onChange={e=>setVals(v=>({...v,shopName:e.target.value}))} placeholder="Shop/Company Name" /></Field>
        <Field label="Supplier Name"><input style={inp} value={vals.supplierName||""} onChange={e=>setVals(v=>({...v,supplierName:e.target.value}))} placeholder="Supplier (optional)" /></Field>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
        <Field label="Supplies Type">
          <select style={sel} value={vals.suppliesType} onChange={e=>setVals(v=>({...v,suppliesType:e.target.value}))}>
            {SUPPLIES_TYPES.map(t=><option key={t}>{t}</option>)}
          </select>
        </Field>
        <Field label="Product Categories">
          <select style={sel} value={vals.productCategory} onChange={e=>setVals(v=>({...v,productCategory:e.target.value}))}>
            {PRODUCT_CATS.map(c=><option key={c}>{c}</option>)}
          </select>
        </Field>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
        <Field label="Proprietor"><input style={inp} value={vals.proprietor||""} onChange={e=>setVals(v=>({...v,proprietor:e.target.value}))} /></Field>
        <Field label="Contact No"><input style={inp} value={vals.contactNo||vals.phone||""} onChange={e=>setVals(v=>({...v,contactNo:e.target.value}))} /></Field>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
        <Field label="Email"><input style={inp} value={vals.email||""} onChange={e=>setVals(v=>({...v,email:e.target.value}))} /></Field>
        <Field label="Credit Limit ৳"><input style={inp} type="number" value={vals.creditLimit||vals.credit||5000} onChange={e=>setVals(v=>({...v,creditLimit:e.target.value}))} /></Field>
      </div>
      <Field label="Address"><input style={inp} value={vals.address||""} onChange={e=>setVals(v=>({...v,address:e.target.value}))} /></Field>
    </div>
  );

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
        <div style={{ fontSize:20, fontWeight:900, color:T.text }}>👥 Client Management</div>
        <button style={btn()} onClick={()=>setShow(true)}>+ Add Client</button>
      </div>
      <div style={glassCard}>
        <div style={{ overflowX:"auto" }}>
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
          <div style={{ ...glassCard, padding:28, width:"min(620px,95vw)", maxHeight:"90vh", overflowY:"auto" }}>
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
          <div style={{ ...glassCard, padding:28, width:"min(620px,95vw)", maxHeight:"90vh", overflowY:"auto" }}>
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
  const [ledgerSupplier, setLedgerSupplier] = useState(null);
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
          <div style={{ fontSize:13, color:T.muted, marginTop:2 }}>Supplier list, purchase summary & ledger</div>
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
      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12, marginBottom:16 }}>
        <StatCard label="Total Payable" value={fmtBDT(totalBalance)} color={totalBalance>0?T.accent:T.success} glow={T.accentGlow} icon="⏳" />
        <StatCard label="Total Purchased" value={fmtBDT(totalPurchasedAll)} color={T.primary} glow={T.primaryGlow} icon="📦" />
        <StatCard label="Total Suppliers" value={data.suppliers.length} color={T.purple} glow={T.purple+"20"} icon="🏭" />
        <StatCard label="With Balance Due" value={data.suppliers.filter(s=>s.balance>0).length} color={T.danger} glow={T.dangerGlow} icon="🔴" />
      </div>

      {/* ── TAB: SUPPLIER LIST ─────────────────────────────────────────── */}
      {activeTab==="list" && (
        <>
          <div style={{ ...glassCard, padding:"12px 16px", marginBottom:14, display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
            <input style={{ ...inp, width:240 }} placeholder="🔍 Search supplier, email, phone..." value={search} onChange={e=>setSearch(e.target.value)} />
            <select style={{ ...sel, width:160 }} value={filterBalance} onChange={e=>setFilterBalance(e.target.value)}>
              <option value="">All Balances</option>
              <option value="due">Has Balance Due</option>
              <option value="clear">Cleared</option>
            </select>
            {(search||filterBalance)&&<button style={btn(T.danger,true,true)} onClick={()=>{setSearch("");setFilterBalance("");}}>✕ Clear</button>}
            <span style={{ fontSize:12, color:T.dim, marginLeft:"auto" }}>{filtered.length} of {data.suppliers.length} supplier{data.suppliers.length!==1?"s":""}</span>
          </div>

          <div style={glassCard}>
            <div style={{ overflowX:"auto" }}>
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
                            <button style={btn(T.primary,true,true)} onClick={()=>setLedgerSupplier(s)} title="Ledger">📒</button>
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
          <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12 }}>
            {[
              { label:"Today's Purchase", val:fmtBDT(dailyPurchase), color:T.primary, glow:T.primaryGlow, icon:"📅" },
              { label:"Weekly Purchase", val:fmtBDT(weeklyPurchase), color:T.success, glow:T.successGlow, icon:"📆" },
              { label:"Monthly Purchase", val:fmtBDT(monthlyPurchase), color:T.accent, glow:T.accentGlow, icon:"🗓" },
              { label:"Yearly Purchase", val:fmtBDT(yearlyPurchase), color:T.purple, glow:T.purple+"20", icon:"📊" },
            ].map(k=><StatCard key={k.label} icon={k.icon} label={k.label} value={k.val} color={k.color} glow={k.glow} />)}
          </div>

          {/* Charts */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
            <div style={{ ...glassCard, padding:20 }}>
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
            <div style={{ ...glassCard, padding:20 }}>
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
          <div style={{ ...glassCard }}>
            <div style={{ padding:"16px 20px", borderBottom:`1px solid ${T.border}`, fontSize:14, fontWeight:700, color:T.text }}>📋 Supplier-wise Purchase Summary</div>
            <div style={{ overflowX:"auto" }}>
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

      {/* ── LEDGER MODAL ─────────────────────────────────────────────── */}
      {ledgerSupplier && (
        <div style={{ position:"fixed", inset:0, background:"#000000cc", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1060, padding:16 }} onClick={e=>e.target===e.currentTarget&&setLedgerSupplier(null)}>
          <div style={{ ...glassCard, padding:28, width:"min(720px,96vw)", maxHeight:"82vh", overflowY:"auto" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
              <div>
                <div style={{ fontSize:17, fontWeight:800, color:T.text }}>📒 Supplier Ledger — {ledgerSupplier.name}</div>
                <div style={{ fontSize:12, color:T.dim, marginTop:2 }}>{ledgerSupplier.email||""} · {ledgerSupplier.phone||""}</div>
              </div>
              <button style={btn(T.dim,true,true)} onClick={()=>setLedgerSupplier(null)}>✕</button>
            </div>

            {/* Balance summary */}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10, marginBottom:18 }}>
              {(() => {
                const sInvoices = (data.purchaseInvoices||[]).filter(p=>p.supplier===ledgerSupplier.name);
                const sPOs = (data.purchaseOrders||[]).filter(p=>p.supplier===ledgerSupplier.name);
                const totalPurchased = sumAmt([...sInvoices,...sPOs]);
                const totalPaid = totalPurchased - (ledgerSupplier.balance||0);
                return [
                  { label:"Total Purchased", val:fmtBDT(totalPurchased), color:T.primary },
                  { label:"Total Paid", val:fmtBDT(totalPaid), color:T.success },
                  { label:"Balance Due", val:fmtBDT(ledgerSupplier.balance||0), color:ledgerSupplier.balance>0?T.accent:T.success },
                ].map(k=>(
                  <div key={k.label} style={{ background:T.surface, borderRadius:10, padding:"12px 16px" }}>
                    <div style={{ fontSize:10, color:T.dim, fontWeight:700, textTransform:"uppercase", letterSpacing:1 }}>{k.label}</div>
                    <div style={{ fontSize:16, fontWeight:800, color:k.color, fontFamily:T.mono, marginTop:4 }}>{k.val}</div>
                  </div>
                ));
              })()}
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
                {(() => {
                  const entries = ledgerSupplier.ledger||[];
                  let running = 0;
                  return entries.length===0
                    ? [<tr key="empty"><td colSpan={6} style={{ padding:20, textAlign:"center", color:T.dim }}>No ledger entries yet</td></tr>]
                    : entries.map((e,i)=>{
                        // credit = purchase (owe more), debit = payment (owe less) — supplier perspective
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
                      });
                })()}
              </tbody>
            </table>

            {/* Also show PO and Invoice history */}
            {(() => {
              const relatedPOs = (data.purchaseOrders||[]).filter(p=>p.supplier===ledgerSupplier.name);
              const relatedInv = (data.purchaseInvoices||[]).filter(p=>p.supplier===ledgerSupplier.name);
              if (relatedPOs.length===0&&relatedInv.length===0) return null;
              return (
                <div style={{ marginTop:20 }}>
                  <div style={{ fontSize:13, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:1, marginBottom:10 }}>Purchase History</div>
                  {[...relatedInv.map(p=>({...p,type:"Invoice"})),...relatedPOs.map(p=>({...p,type:"PO"}))].sort((a,b)=>a.date>b.date?-1:1).map((p,i)=>(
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
              );
            })()}
          </div>
        </div>
      )}

      {/* ── EDIT SUPPLIER MODAL ───────────────────────────────────────── */}
      {editSupplier && (
        <div style={{ position:"fixed", inset:0, background:"#000000cc", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1060, padding:16 }} onClick={e=>e.target===e.currentTarget&&setEditSupplier(null)}>
          <div style={{ ...glassCard, padding:28, width:"min(480px,96vw)" }}>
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
                  <input style={inp} placeholder={f.placeholder} value={editSupplier[f.key]||""} onChange={e=>setEditSupplier(s=>({...s,[f.key]:e.target.value}))} />
                </Field>
              ))}
              <Field label="Credit Limit ৳">
                <input style={inp} type="number" value={editSupplier.creditLimit||0} onChange={e=>setEditSupplier(s=>({...s,creditLimit:Number(e.target.value)}))} />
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
          <div style={{ ...glassCard, padding:28, width:"min(500px,95vw)" }}>
            <div style={{ fontSize:18, fontWeight:700, color:T.text, marginBottom:18 }}>🏭 Add Supplier</div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:12 }}>
              <div><label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Shop Name *</label><input style={inp} value={form.shopName||""} onChange={e=>setForm(f=>({...f,shopName:e.target.value}))} /></div>
              <div><label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Proprietor</label><input style={inp} value={form.proprietor||""} onChange={e=>setForm(f=>({...f,proprietor:e.target.value}))} /></div>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:12 }}>
              <div><label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Contact No</label><input style={inp} value={form.contactNo||""} onChange={e=>setForm(f=>({...f,contactNo:e.target.value}))} /></div>
              <div><label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Email</label><input style={inp} value={form.email||""} onChange={e=>setForm(f=>({...f,email:e.target.value}))} /></div>
            </div>
            <div style={{ marginBottom:12 }}><label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Address</label><input style={inp} value={form.address||""} onChange={e=>setForm(f=>({...f,address:e.target.value}))} /></div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:16 }}>
              <div><label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Credit Limit ৳</label><input style={inp} type="number" value={form.creditLimit||0} onChange={e=>setForm(f=>({...f,creditLimit:Number(e.target.value)}))} /></div>
              <div>
                <label style={{ fontSize:11, color:T.muted, display:"block", marginBottom:4, fontWeight:700 }}>Payment Terms</label>
                <select style={{ ...sel, width:"100%" }} value={form.terms} onChange={e=>setForm(f=>({...f,terms:e.target.value}))}>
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
      <div style={{ ...glassCard, padding:"10px 14px", marginBottom:14, display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
        <span style={{ fontSize:12, color:T.muted, fontWeight:700 }}>Filter:</span>
        {[["all","All"],["daily","Daily"],["weekly","Weekly"],["monthly","Monthly"],["yearly","Yearly"],["range","Date Range"]].map(([k,l])=>(
          <button key={k} style={pill(dateFilter===k, T.primary)} onClick={()=>setDateFilter(k)}>{l}</button>
        ))}
        {dateFilter==="range"&&(
          <>
            <input style={{ ...inp, width:130, padding:"5px 10px", fontSize:12 }} type="date" value={dateRange.from} onChange={e=>setDateRange(d=>({...d,from:e.target.value}))} />
            <span style={{ color:T.dim }}>–</span>
            <input style={{ ...inp, width:130, padding:"5px 10px", fontSize:12 }} type="date" value={dateRange.to} onChange={e=>setDateRange(d=>({...d,to:e.target.value}))} />
          </>
        )}
        <div style={{ marginLeft:"auto", display:"flex", gap:12 }}>
          <StatCard label={`Total ${activeTab?.label}`} value={fmtBDT(totalAmt)} color={activeTab?.color||T.primary} />
        </div>
      </div>

      {/* Table */}
      <div style={glassCard}>
        <div style={{ overflowX:"auto" }}>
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
          <div style={{ ...glassCard, padding:28, width:"min(520px,95vw)" }}>
            <div style={{ fontSize:18, fontWeight:700, color:T.text, marginBottom:18 }}>{activeTab?.icon} Add {activeTab?.label}</div>
            <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
                <Field label="Date"><input style={inp} type="date" value={form.date} onChange={e=>setForm(f=>({...f,date:e.target.value}))} /></Field>
                <Field label="Party / Name *"><input style={inp} value={form.party} onChange={e=>setForm(f=>({...f,party:e.target.value}))} /></Field>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
                <Field label="Amount ৳ *"><input style={inp} type="number" value={form.amount} onChange={e=>setForm(f=>({...f,amount:e.target.value}))} /></Field>
                <Field label="Interest %"><input style={inp} type="number" value={form.interest} onChange={e=>setForm(f=>({...f,interest:e.target.value}))} /></Field>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
                <Field label="Due Date"><input style={inp} type="date" value={form.dueDate} onChange={e=>setForm(f=>({...f,dueDate:e.target.value}))} /></Field>
                <Field label="Status">
                  <select style={sel} value={form.status} onChange={e=>setForm(f=>({...f,status:e.target.value}))}>
                    {["Active","Paid","Partial","Overdue"].map(s=><option key={s}>{s}</option>)}
                  </select>
                </Field>
              </div>
              <Field label="Notes"><input style={inp} value={form.notes} onChange={e=>setForm(f=>({...f,notes:e.target.value}))} placeholder="Optional notes..." /></Field>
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
          <div key={cat.id} style={{ ...glassCard, padding:18 }}>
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
          <div style={{ ...glassCard, padding:28, width:"min(480px,95vw)" }}>
            <div style={{ fontSize:18, fontWeight:700, color:T.text, marginBottom:18 }}>🗂 Add Category</div>
            <Field label="Category Name *"><input style={inp} value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="e.g. Transportation" /></Field>
            <div style={{ marginTop:12 }}>
              <Field label="Subcategories (comma separated)"><input style={inp} value={form.subcategories} onChange={e=>setForm(f=>({...f,subcategories:e.target.value}))} placeholder="e.g. Fuel, Taxi, Parking" /></Field>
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
          <div style={{ ...glassCard, padding:28, width:"min(480px,95vw)", maxHeight:"90vh", overflowY:"auto" }}>
            <div style={{ fontSize:17, fontWeight:800, color:T.text, marginBottom:16 }}>✏ Edit Category</div>
            <Field label="Category Name">
              <input style={inp} value={editCat.name} onChange={e=>setEditCat(c=>({...c,name:e.target.value}))} />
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
              <input style={{ ...inp, flex:1 }} value={subInput} onChange={e=>setSubInput(e.target.value)} placeholder="Add subcategory..." onKeyDown={e=>e.key==="Enter"&&addSubToEdit()} />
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
  const [form, setForm] = useState({ ...(data.businessInfo||{ companyName:"", logo:null, address:"", contactNo:"", email:"", website:"" }) });
  const [saved, setSaved] = useState(false);
  const fileRef = React.useRef();

  const handleLogo = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = ev => setForm(fm=>({...fm, logo:ev.target.result}));
    reader.readAsDataURL(f);
  };

  const save = () => {
    setData(d=>({...d, businessInfo:form}));
    setSaved(true);
    setTimeout(()=>setSaved(false), 2000);
  };

  return (
    <div>
      <div style={{ fontSize:22, fontWeight:900, color:T.text, marginBottom:4 }}>🏢 Business Information</div>
      <div style={{ fontSize:13, color:T.muted, marginBottom:24 }}>Configure your company details used across invoices and reports</div>

      <div style={{ ...glassCard, padding:28, maxWidth:640 }}>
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
          <Field label="Company Name *"><input style={inp} value={form.companyName||""} onChange={e=>setForm(f=>({...f,companyName:e.target.value}))} placeholder="Your Business Name" /></Field>
          <Field label="Address"><input style={inp} value={form.address||""} onChange={e=>setForm(f=>({...f,address:e.target.value}))} placeholder="Street, City, Country" /></Field>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
            <Field label="Contact No"><input style={inp} value={form.contactNo||""} onChange={e=>setForm(f=>({...f,contactNo:e.target.value}))} placeholder="+880..." /></Field>
            <Field label="Email"><input style={inp} value={form.email||""} onChange={e=>setForm(f=>({...f,email:e.target.value}))} placeholder="info@company.com" /></Field>
          </div>
          <Field label="Website"><input style={inp} value={form.website||""} onChange={e=>setForm(f=>({...f,website:e.target.value}))} placeholder="https://www.yoursite.com" /></Field>
        </div>

        <div style={{ display:"flex", alignItems:"center", gap:12, marginTop:20 }}>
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
  const currentUser = appUser;
  const isAdmin = true; // Firebase authenticated users are trusted

  const handleLogout = () => { if (onLogout) onLogout(); };

  const changeRole = (userId, role) => {
    setData(d=>({...d, users:(d.users||[]).map(u=>u.id===userId?{...u,role}:u)}));
  };

  return (
    <div>
      <div style={{ fontSize:22, fontWeight:900, color:T.text, marginBottom:4 }}>👤 User Management</div>
      <div style={{ fontSize:13, color:T.muted, marginBottom:24 }}>Manage user access and roles</div>

      {/* Current User Card */}
      <div style={{ ...glassCard, padding:20, marginBottom:20, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <div style={{ display:"flex", alignItems:"center", gap:14 }}>
          <div style={{ width:48, height:48, borderRadius:"50%", background:`linear-gradient(135deg, ${T.primary}, ${T.purple})`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:20, overflow:"hidden" }}>
            {currentUser?.picture
              ? <img src={currentUser.picture} alt="" style={{ width:"100%", height:"100%", objectFit:"cover" }} />
              : currentUser?.name?.[0]?.toUpperCase()||"U"}
          </div>
          <div>
            <div style={{ fontWeight:800, fontSize:15, color:T.text }}>{currentUser?.name||"User"}</div>
            <div style={{ fontSize:12, color:T.muted }}>{currentUser?.email}</div>
            <Badge color={T.success} style={{ marginTop:4 }}>Firebase Authenticated</Badge>
          </div>
        </div>
        <div style={{ display:"flex", gap:8 }}>
          <button style={btn(T.danger,true)} onClick={handleLogout}>🚪 Log Out</button>
        </div>
      </div>

      {/* Users Info */}
      <div style={{ ...glassCard, padding:20, color:T.muted, fontSize:13 }}>
        🔒 User management এ Firebase Authentication ব্যবহার করা হচ্ছে। নতুন user যোগ করতে তাদের Firebase Login page থেকে Register করতে বলুন।
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ROOT APP
// ═══════════════════════════════════════════════════════════════════════════════

// ── Login Screen Component (Firebase Auth) ───────────────────────────────────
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
          <div style={{ width:58, height:58, background:"linear-gradient(135deg,#2563eb,#7c3aed)", borderRadius:16, display:"flex", alignItems:"center", justifyContent:"center", fontSize:26, margin:"0 auto 14px" }}>📦</div>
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
              <input className="ls-input" style={inp} type="email" placeholder="you@example.com"
                value={email} onChange={e=>setEmail(e.target.value)}
                onKeyDown={e=>e.key==="Enter"&&handleEmailLogin()} autoComplete="email" />
            </div>
            <div>
              <label style={{ fontSize:11, fontWeight:700, color:"#64748b", textTransform:"uppercase", letterSpacing:1, display:"block", marginBottom:6 }}>Password</label>
              <div style={{ position:"relative" }}>
                <input className="ls-input" style={inp} type={showPass?"text":"password"} placeholder="Enter your password"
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
              <input className="ls-input" style={inp} type="text" placeholder="Your full name"
                value={name} onChange={e=>setName(e.target.value)} autoComplete="name" />
            </div>
            <div>
              <label style={{ fontSize:11, fontWeight:700, color:"#64748b", textTransform:"uppercase", letterSpacing:1, display:"block", marginBottom:6 }}>Email Address</label>
              <input className="ls-input" style={inp} type="email" placeholder="you@example.com"
                value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" />
            </div>
            <div>
              <label style={{ fontSize:11, fontWeight:700, color:"#64748b", textTransform:"uppercase", letterSpacing:1, display:"block", marginBottom:6 }}>Password <span style={{ color:"#475569", fontWeight:400, textTransform:"none", letterSpacing:0 }}>(min. 6 characters)</span></label>
              <div style={{ position:"relative" }}>
                <input className="ls-input" style={inp} type={showPass?"text":"password"} placeholder="Create a strong password"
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

// ─────────────────────────────────────────────────────────────────────────────
export default function App() {
  const [active, setActive] = useState("dashboard");
  const [data, setData] = useState(INIT);

  // ── Auth & Sync State ──
  const [appUser, setAppUser]       = useState<AppUser|null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<"idle"|"syncing"|"saved"|"error">("idle");
  const [lastSynced, setLastSynced] = useState<string|null>(null);
  const [xlsxStatus, setXlsxStatus] = useState<"idle"|"exporting"|"done"|"error">("idle");
  const saveQueue = useRef<any>(null);
  const syncTimer = useRef<any>(null);

  // ── Firebase Auth listener (runs once) ──
  useEffect(() => {
    const unsub = onAuthChange(async (user) => {
      setAppUser(user);
      setAuthLoading(false);
      if (user) {
        await doLoad(user.uid);
      } else {
        setData(INIT);
        setSyncStatus("idle");
      }
    });
    return () => unsub();
  }, []);

  // ── Debounced auto-save: 8s after data change ──
  useEffect(() => {
    if (!appUser) return;
    clearTimeout(saveQueue.current);
    saveQueue.current = setTimeout(() => { doSave(appUser.uid, data); }, 8000);
    return () => clearTimeout(saveQueue.current);
  }, [data]);

  // ── Periodic sync every 3 minutes ──
  useEffect(() => {
    if (!appUser) return;
    syncTimer.current = setInterval(() => { doSave(appUser.uid, data); }, 3 * 60 * 1000);
    return () => clearInterval(syncTimer.current);
  }, [appUser]);

  async function doLoad(uid: string) {
    setSyncStatus("syncing");
    const d = await loadData(uid);
    if (d) { setData(d as typeof INIT); setSyncStatus("saved"); setLastSynced(new Date().toLocaleTimeString()); }
    else { setSyncStatus("idle"); }
  }

  async function doSave(uid: string, d: typeof INIT) {
    setSyncStatus("syncing");
    const ok = await saveData(uid, d);
    setSyncStatus(ok ? "saved" : "error");
    if (ok) setLastSynced(new Date().toLocaleTimeString());
  }

  function handleXlsxExport() {
    setXlsxStatus("exporting");
    try { exportXlsx(data); setXlsxStatus("done"); }
    catch { setXlsxStatus("error"); }
    setTimeout(() => setXlsxStatus("idle"), 3000);
  }

  function handleLogin(user: AppUser) {
    setAppUser(user);
  }

  async function handleLogout() {
    clearTimeout(saveQueue.current);
    clearInterval(syncTimer.current);
    // Save before logout
    if (appUser) await doSave(appUser.uid, data);
    await logout();
    setAppUser(null); setData(INIT); setSyncStatus("idle"); setLastSynced(null);
  }

  if (authLoading) return (
    <div style={{ display:"flex", height:"100vh", alignItems:"center", justifyContent:"center", background:"#0d1117", color:"#64748b", fontFamily:"sans-serif", flexDirection:"column", gap:12 }}>
      <div style={{ width:40, height:40, border:"3px solid #1e3a5f", borderTop:"3px solid #3b82f6", borderRadius:"50%", animation:"spin 0.8s linear infinite" }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      <div style={{ fontSize:13 }}>Loading UniPOS Pro...</div>
    </div>
  );

  if (!appUser) return <LoginScreen onLogin={handleLogin} />;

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
    expenses: <Expenses data={data} setData={setData} />,
    cashflow: <CashFlow data={data} />,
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
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Nunito+Sans:wght@400;600;700;800;900&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 5px; height: 5px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #2a3548; border-radius: 10px; }
        input[type=number]::-webkit-inner-spin-button { -webkit-appearance: none; }
        select option { background: #101520; }
        @media (max-width: 768px) {
          .app-sidebar { width: 200px !important; }
        }
        @media (max-width: 600px) {
          .app-sidebar { display: none !important; }
          .app-topbar { padding: 10px 14px !important; flex-wrap: wrap; gap: 8px !important; }
          .app-topbar-date { display: none !important; }
          .app-content { padding: 14px !important; }
          .app-topbar-actions { gap: 6px !important; }
        }
      `}</style>

      {/* SIDEBAR */}
      <div className="app-sidebar" style={{ width:240, background:T.surface, borderRight:`1px solid ${T.border}`, display:"flex", flexDirection:"column", flexShrink:0, overflow:"hidden" }}>
        {/* Logo */}
        <div style={{ padding:"14px 16px 12px", borderBottom:`1px solid ${T.border}` }}>
          {data.businessInfo?.logo ? (
            <img src={data.businessInfo.logo} alt="Logo" style={{ height:48, maxWidth:"100%", objectFit:"contain", display:"block" }} />
          ) : (
            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
              <div style={{ width:34, height:34, background:`linear-gradient(135deg, ${T.primary}, ${T.purple})`, borderRadius:9, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18 }}>📦</div>
              <div>
                <div style={{ fontSize:16, fontWeight:900, background:`linear-gradient(135deg, ${T.primary}, #60a5fa)`, WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent", letterSpacing:-0.3 }}>UniPOS Pro</div>
                <div style={{ fontSize:10, color:T.dim, letterSpacing:1.5, textTransform:"uppercase" }}>Business Suite</div>
              </div>
            </div>
          )}
        </div>
        {/* Nav */}
        <div style={{ flex:1, overflowY:"auto", padding:"10px 8px" }}>
          {NAV.map(group=>(
            <div key={group.group} style={{ marginBottom:16 }}>
              <div style={{ fontSize:10, color:T.dim, letterSpacing:2, textTransform:"uppercase", padding:"4px 12px 6px", fontWeight:700 }}>{group.group}</div>
              {group.items.map(item=>{
                const isActive = active===item.id;
                return (
                  <div key={item.id} onClick={()=>setActive(item.id)} style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 12px", borderRadius:9, cursor:"pointer", fontSize:13, fontWeight:isActive?700:400, color:isActive?T.primary:T.muted, background:isActive?T.primary+"18":"transparent", marginBottom:2, transition:"all 0.15s", border:isActive?`1px solid ${T.primary}44`:"1px solid transparent" }}>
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
          <div style={{ fontWeight:700, color:T.muted }}>UniPOS Pro V 1.1.0</div>
          <div style={{ marginTop:2 }}>All rights reserved @Tarik Aziz</div>
        </div>
      </div>

      {/* MAIN */}
      <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden" }}>
        {/* Topbar */}
        <div className="app-topbar" style={{ padding:"14px 24px", borderBottom:`1px solid ${T.border}`, display:"flex", alignItems:"center", justifyContent:"space-between", background:`linear-gradient(135deg, ${T.surface} 0%, #101b2e 100%)`, flexShrink:0 }}>
          <div className="app-topbar-date" style={{ fontSize:13, color:T.dim }}>
            📅 {new Date().toLocaleDateString("en-US",{ weekday:"long", year:"numeric", month:"long", day:"numeric" })}
          </div>
          <div className="app-topbar-actions" style={{ display:"flex", gap:10, alignItems:"center" }}>
            {lowStockCount>0 && (
              <div style={{ background:T.danger+"22", border:`1px solid ${T.danger}44`, borderRadius:8, padding:"5px 12px", fontSize:12, color:T.danger, cursor:"pointer", fontWeight:700 }} onClick={()=>setActive("reorder")}>
                ⚠️ {lowStockCount} Low Stock Item{lowStockCount>1?"s":""}
              </div>
            )}
            {/* Drive Sync Status */}
            <div style={{ display:"flex", alignItems:"center", gap:6 }}>
              <div style={{ background:"#0f172a", border:"1px solid #1e293b", borderRadius:8, padding:"5px 12px", fontSize:12, color:"#94a3b8", display:"flex", alignItems:"center", gap:6 }}>
                <span style={{ width:7, height:7, borderRadius:"50%", background:syncDot, display:"inline-block", flexShrink:0 }}></span>
                {syncLabel}
              </div>
              <button onClick={()=>appUser&&doSave(appUser.uid,data)} title="Save to Firestore now" style={{ background:"#1e3a5f", border:"1px solid #2563eb44", borderRadius:8, padding:"5px 10px", fontSize:12, color:"#60a5fa", cursor:"pointer" }}>☁️</button>
              <button onClick={handleXlsxExport} title="Export XLSX backup (download)" style={{ background:"#1a2e1a", border:"1px solid #16a34a44", borderRadius:8, padding:"5px 10px", fontSize:12, color:"#4ade80", cursor:"pointer" }}>
                {xlsxStatus==="exporting"?"⏳":xlsxStatus==="done"?"✅":xlsxStatus==="error"?"❌":"📊"}
              </button>
            </div>
            {/* User */}
            <div style={{ background:"#131a2b", border:"1px solid #1e2d45", borderRadius:8, padding:"5px 12px", fontSize:12, color:"#94a3b8", display:"flex", alignItems:"center", gap:6 }}>
              {appUser?.picture && <img src={appUser.picture} alt="" style={{ width:20, height:20, borderRadius:"50%" }} />}
              <span>{appUser?.name || appUser?.email || "User"}</span>
              <button onClick={handleLogout} title="Logout" style={{ background:"transparent", border:"none", color:"#64748b", cursor:"pointer", fontSize:12, padding:"0 2px" }}>⏏</button>
            </div>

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
