import Customers from "./components/Customers";
import {StoreProfile,ProductList} from "./components/StorePages";
import CreateBilling from "./components/pos/CreateBilling";
import POSBillingPage from "./components/pos/POSBillingPage";
import InvoiceSheet from "./components/pos/InvoiceSheet";
import {downloadInvoice,printInvoice} from "./components/pos/invoiceOutput";
import {ReturnInvoice} from "./components/InvoiceActions";

import { useCallback, lazy, Suspense, Component, useEffect, useMemo, useState } from "react";
import {ChartColumn as BarChart3, Boxes, ShoppingCart, Package, Users, Truck, ClipboardList, Receipt, RotateCcw, FileText, Settings, Search, Plus, RefreshCw, Trash2, X, Store, ScanBarcode, ChartNoAxesCombined, LayoutDashboard} from "lucide-react";
import BusinessDashboard from "./components/dashboard/BusinessDashboard";
import WorkspaceNavigation from "./components/dashboard/WorkspaceNavigation";
import {exportDashboardPdf,exportDashboardPng} from "./Services/dashboardExports";
import { getModuleRecords, saveModuleRecord, deleteModuleRecord, checkoutSale, adjustStock, getStockLedger, getPosInvoices, getBusinessIntelligenceOverview, getExpenses } from "./Services/ErpService";
import "./App.css";
import Login from "./pages/Login/Login.jsx";
const PurchaseWorkspace=lazy(()=>import("./components/PurchaseWorkspace.jsx"));
const CustomerSalesWorkspace=lazy(()=>import("./components/CustomerSalesWorkspace.jsx"));
const AccountingWorkspace=lazy(()=>import("./components/AccountingWorkspace.jsx"));
const FinancialControlsWorkspace=lazy(()=>import("./components/FinancialControlsWorkspace.jsx"));
const BusinessIntelligenceWorkspace=lazy(()=>import("./components/BusinessIntelligenceWorkspace.jsx"));
const BranchOperationsWorkspace=lazy(()=>import("./components/BranchOperationsWorkspace.jsx"));
import { useContext } from "react";
import { AppContext } from "./context/AppContext.jsx";

const modules = [
 {key:"dashboard",label:"Dashboard & Analytics",icon:LayoutDashboard,desc:"Business overview and performance"},
 {key:"pos",label:"POS Billing",icon:ShoppingCart,desc:"Completed invoices and counter billing"},
 {key:"createBilling",label:"Create Billing",icon:Receipt,desc:"Prepare GST or non-GST customer invoices"},
 {key:"storeProfile",label:"Store Profile",icon:Store,desc:"Business details and authorised signature"},
 {key:"products",label:"Products & Categories",icon:Package,desc:"Catalog, pricing and barcode"},
 {key:"inventory",label:"Inventory & Stock",icon:Boxes,desc:"Stock levels, movements and alerts"},
 {key:"customers",label:"Customers",icon:Users,desc:"Profiles, purchase history and dues"},
 {key:"suppliers",label:"Suppliers",icon:Truck,desc:"Supplier directory and balances"},
 {key:"purchases",label:"Purchase Management",icon:ClipboardList,desc:"Purchase orders and receiving"},
 {key:"sales",label:"Sales & Orders",icon:Receipt,desc:"Invoices and order history"},
 {key:"returns",label:"Returns & Refunds",icon:RotateCcw,desc:"Sales returns and refunds"},
 {key:"expenses",label:"Expenses & Accounting",icon:BarChart3,desc:"Operating expenses and accounts"},
 {key:"accounts",label:"Accounting & Financial Reports",icon:FileText,desc:"Chart of accounts, journals, P&L and balance sheet"},
 {key:"financialControls",label:"Accounting Controls",icon:ClipboardList,desc:"Integrations, opening balances, bank reconciliation and audit"},
 {key:"businessIntelligence",label:"Business Intelligence",icon:ChartNoAxesCombined,desc:"Multi-store, branch transfers, barcode and loyalty"},
 {key:"branchOperations",label:"Branch Operations",icon:Settings,desc:"Branch POS, role permissions, alerts and profitability"},
 {key:"reports",label:"Sales & Financial Reports",icon:FileText,desc:"Sales, profit, tax and stock"},
 {key:"stores",label:"Multi-store",icon:Store,desc:"Branches and store configuration"},
 {key:"employees",label:"Employees & Roles",icon:Users,desc:"Staff access and responsibilities"},
 {key:"barcode",label:"Barcode Tools",icon:ScanBarcode,desc:"Barcode lookup and label records"}
];
const fields = {products:["name","productCode","category","sellingPrice","costPrice","stock","reorderLevel","gstRate","barcode"],inventory:["productName","quantity","movementType","referenceNo","note"],customers:["name","phone","email","address","gstin","creditLimit","openingDue"],suppliers:["name","contactPerson","phone","email","gstin","address","openingBalance"],purchases:["supplier","invoiceNo","purchaseDate","totalAmount","paymentStatus","notes"],sales:["invoiceNo","customer","saleDate","subtotal","gstAmount","discount","totalAmount","paymentStatus"],expenses:["title","category","date","amount","paymentMethod","notes"],employees:["name","phone","email","role","store","status"],stores:["storeName","code","phone","address","gstin"],barcode:["barcode","productName","labelQuantity","notes"],accounts:["accountName","accountType","openingBalance","notes"],gst:["period","gstin","taxableValue","cgst","sgst","igst","status"],settings:["key","value","description"]};
const labels = {sellingPrice:"Selling price",costPrice:"Cost price",reorderLevel:"Reorder level",gstRate:"GST %",productName:"Product name",movementType:"Movement type",referenceNo:"Reference",contactPerson:"Contact person",openingDue:"Opening due",openingBalance:"Opening balance",invoiceNo:"Invoice number",purchaseDate:"Purchase date",saleDate:"Sale date",totalAmount:"Total amount",paymentStatus:"Payment status",gstAmount:"GST amount",refundAmount:"Refund amount",paymentMethod:"Payment method",labelQuantity:"Label quantity",accountName:"Account name",accountType:"Account type"};
const currency = n => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(Number(n||0));
class WorkspaceErrorBoundary extends Component {
 constructor(props){super(props);this.state={failed:false,error:null};}
 static getDerivedStateFromError(error){return {failed:true,error};}
 componentDidCatch(error){console.error("Workspace rendering failed",error);}
 render(){if(this.state.failed)return <section className="panel workspace-error"><h2>Module could not be displayed</h2><p>{this.state.error?.message||"An unexpected rendering error occurred."}</p><button className="btn-primary" onClick={()=>this.setState({failed:false,error:null})}>Try again</button></section>;return this.props.children;}
}
function App(){
 const {auth}=useContext(AppContext);
 return auth.token ? <Suspense fallback={<p role="status">Loading workspace...</p>}><Workspace key={auth.token}/></Suspense> : <Login/>;
}
const FinancialReports=lazy(()=>import("./components/FinancialReports.jsx"));
function Workspace(){
 function logout(){
   if(!window.confirm("Log out of RetailFlow? Unsaved work will be lost."))return;
   localStorage.removeItem("token");
   localStorage.removeItem("role");
   window.location.replace("/login");
 }
 useEffect(()=>{
   const media=window.matchMedia("(max-width: 760px)");
   const tablet=window.matchMedia("(max-width: 1024px)");
   const change=()=>setSidebar(!media.matches&&window.innerWidth>1024);
   const escape=e=>{if(e.key==="Escape"&&media.matches)setSidebar(false)};
   media.addEventListener("change",change);
   tablet.addEventListener("change",change);
   window.addEventListener("keydown",escape);
   return ()=>{media.removeEventListener("change",change);tablet.removeEventListener("change",change);window.removeEventListener("keydown",escape)};
 },[]);
 const [retry,setRetry]=useState(0);

 const [active,setActive]=useState("dashboard"),[sidebar,setSidebar]=useState(()=>window.innerWidth>1024),[records,setRecords]=useState([]),[products,setProducts]=useState([]),[loading,setLoading]=useState(false),[query,setQuery]=useState(""),[showForm,setShowForm]=useState(false),[form,setForm]=useState({}),[editing,setEditing]=useState(null),[cart,setCart]=useState([]),[notice,setNotice]=useState(""),[checkoutBusy,setCheckoutBusy]=useState(false),[dashboardData,setDashboardData]=useState(null),[dashboardBusy,setDashboardBusy]=useState(false),[dashboardError,setDashboardError]=useState(""),[billCustomer,setBillCustomer]=useState({name:"",phone:"",email:"",address:"",gstin:""}),[billStore,setBillStore]=useState(()=>{const defaults={name:"My Retail Store",address:"",gstin:"",phone:""};try{return {...defaults,...JSON.parse(localStorage.getItem("retailflowStoreProfile")||"{}")};}catch{return defaults;}}),[includeGst,setIncludeGst]=useState(true),[billCustomers,setBillCustomers]=useState([]),[billPayment,setBillPayment]=useState("CASH"),[billDiscount,setBillDiscount]=useState("0"),[manualPaid,setPaidAmount]=useState(null),[theme,setTheme]=useState(()=>localStorage.getItem("retailflowTheme")||"light"),[profileSaved,setProfileSaved]=useState(()=>Boolean(localStorage.getItem("retailflowStoreProfile"))),[dashboardProducts,setDashboardProducts]=useState([]),[lastInvoice,setLastInvoice]=useState(null),[showInvoice,setShowInvoice]=useState(false),[profile,setProfile]=useState(()=>{const d={name:"My Retail Store",address:"",phone:"",email:"",gstin:"",signature:"",logo:""};try{return {...d,...JSON.parse(localStorage.getItem("retailflowStoreProfile")||"{}")};}catch{return d;}});
 const current=modules.find(m=>m.key===active)||modules[0];
 useEffect(()=>{document.documentElement.dataset.theme=theme;localStorage.setItem("retailflowTheme",theme);},[theme]);

 const [customerRevision,refreshCustomers]=useState(0);
 const openInvoice=r=>{const d=r.data||{};setLastInvoice({invoiceNo:d.invoiceNo,customer:{name:d.customer||"Walk-in Customer",phone:d.customerPhone||"",email:d.customerEmail||"",address:d.customerAddress||"",gstin:d.customerGstin||""},items:d.items||[],subtotal:Number(d.subtotal||0),discount:Number(d.discount||0),taxTotal:Number(d.gstAmount||0),grandTotal:Number(d.totalAmount||0),paidAmount:Number(d.paidAmount??d.totalAmount??0),dueAmount:Number(d.dueAmount||0),paymentMethod:d.paymentStatus||"CASH",includeGst:d.includeGst??(Number(d.gstAmount||0)>0),createdAt:d.saleDate,store:d.store||profile});setShowInvoice(true);};

 useEffect(()=>{let live=true;getModuleRecords("settings").then(rows=>{const saved=rows.find(x=>x.id==="store-profile");if(live&&saved?.data){setProfile(p=>({...p,...saved.data}));setProfileSaved(true);setBillStore(p=>({...p,...saved.data}));localStorage.setItem("retailflowStoreProfile",JSON.stringify(saved.data));}}).catch(()=>{});return()=>{live=false;};},[]);
 const saveProfile=async next=>{
   try{
     await saveModuleRecord("settings",next,"store-profile");
     setProfile(next);
     setBillStore(next);
     setProfileSaved(true);
     setNotice("Store profile saved. These details will appear on future invoices.");
     try{localStorage.setItem("retailflowStoreProfile",JSON.stringify(next))}
     catch{setNotice("Saved on the server. Browser storage is full.")}
   }catch(e){setNotice(e.response?.data?.message||"Could not save store profile to the server.")}
 };
 const load=useCallback(async()=>{ if(active==="createBilling"||active==="products"){setLoading(true);try{const rows=await getModuleRecords("products");setProducts(rows);if(active==="products")setRecords(rows);if(active==="createBilling"){try{setBillCustomers(await getModuleRecords("customers"));}catch{setBillCustomers([]);}}}catch(e){setNotice(e.response?.data?.message||"Could not load products. Check login and API connection.");}finally{setLoading(false);}return;} if(active==="customers"){refreshCustomers(n=>n+1);return;} if(["suppliers","inventory","sales"].includes(active)){setLoading(true);try{if(active==="inventory"){const rows=await getStockLedger();setRecords(rows.map(r=>({id:String(r.id),data:{productName:r.productName,quantity:r.quantity,movementType:r.movementType,referenceNo:r.referenceNo,note:r.note,createdAt:r.createdAt}})));}else if(active==="sales"){const rows=await getPosInvoices();setRecords(rows.map(r=>({id:r.invoiceNo,data:{invoiceNo:r.invoiceNo,customer:r.customer,totalAmount:r.grandTotal,paymentStatus:r.paymentMethod,saleDate:r.createdAt}})));}else{const rows=await getModuleRecords(active);setRecords(rows);}}catch(e){setNotice(e.response?.data?.message||"Could not load records. Check login and API connection.");}finally{setLoading(false);}} else {setRecords([]);} },[active]);
 useEffect(()=>{if(active!=="customers")load();},[load,active]);
 useEffect(()=>{if(active!=="dashboard")return;let alive=true;setDashboardBusy(true);setDashboardError("");Promise.all([getBusinessIntelligenceOverview(),getPosInvoices(),getExpenses(),getModuleRecords("products")]).then(([overview,invoices,expenses,productRows])=>{if(alive){setDashboardData({overview,expenses,invoices:invoices||[]});setDashboardProducts(productRows||[]);}}).catch(e=>{if(alive)setDashboardError(e.response?.data?.message||"Dashboard data could not be loaded. Check the backend and API permissions.");}).finally(()=>{if(alive)setDashboardBusy(false);});return()=>{alive=false;};},[active,retry]);
 const filtered=useMemo(()=>records.filter(r=>JSON.stringify(r.data||{}).toLowerCase().includes(query.toLowerCase())),[records,query]);
 const openNew=()=>{setEditing(null);setForm({});setShowForm(true)};
 const save=async e=>{e.preventDefault();try{await saveModuleRecord(active,form,editing||undefined);setShowForm(false);setForm({});setNotice("Record saved successfully");load();}catch(err){setNotice(err.response?.data?.message||"Save failed. Check API connection.");}};
 const remove=async id=>{if(!confirm("Delete this record?"))return;try{await deleteModuleRecord(active,id);load();setNotice("Record deleted");}catch{setNotice("Delete failed");}};
 const startEdit=r=>{setEditing(r.id);setForm(r.data||{});setShowForm(true)};
 const addCart=p=>setCart(old=>{const available=Number(p.data?.stock||0);const found=old.find(x=>x.id===p.id);const nextQty=(found?.qty||0)+1;if(nextQty>available){setNotice(`Only ${available} unit(s) are available for ${p.data?.name||"this product"}.`);return old;}return found?old.map(x=>x.id===p.id?{...x,qty:nextQty}:x):[...old,{...p,qty:1}];});
 const cents = x => Math.round((x + Number.EPSILON) * 100);
 const subtotalCents = cart.reduce((sum,x)=>sum+cents(Number(x.data.sellingPrice)*x.qty),0);
 const subtotal = subtotalCents/100;
 const taxCents = includeGst ? cart.reduce((sum,x)=>{
   const line = cents(Number(x.data.sellingPrice)*x.qty);
   return sum + Math.round(line * Number(x.data.gstRate||0) / 100);
 },0) : 0;
 const estimatedTax = taxCents/100;
 const discountAmount = Math.max(0,Math.min(subtotal,Number(billDiscount)||0));
 const total = (subtotalCents-cents(discountAmount)+taxCents)/100;
 const paidAmount = manualPaid ?? (billPayment==="CREDIT"?"0":total.toFixed(2));

 const completeSale=async()=>{if(!cart.length||checkoutBusy)return;if(active==="createBilling"&&!billCustomer.name.trim()){setNotice("Please enter the customer name before creating the bill.");return;}setCheckoutBusy(true);try{const invoice=await checkoutSale({customerName:billCustomer.name.trim()||"Walk-in Customer",customerPhone:billCustomer.phone.trim(),paidAmount:Math.max(0,Math.min(total,Number(paidAmount)||0)),paymentMethod:billPayment,discount:discountAmount,includeGst,items:cart.map(x=>({productId:x.id,quantity:x.qty}))});
 const customerPayload={...billCustomer,name:billCustomer.name.trim()||"Walk-in Customer",lastInvoiceNo:invoice.invoiceNo};
 if(active==="createBilling"&&billCustomer.name.trim()){try{await saveModuleRecord("customers",customerPayload);}catch(customerError){console.warn("Invoice saved, but customer profile could not be saved",customerError);}}
 const storeSnapshot={name:profile.name||billStore.name,address:profile.address||billStore.address,phone:profile.phone||billStore.phone,email:profile.email||"",gstin:profile.gstin||billStore.gstin,signature:profile.signature||"",logo:profile.logo||""};const printable={...invoice,store:storeSnapshot,customer:customerPayload,includeGst,discount:discountAmount,paidAmount:invoice.paidAmount??Math.min(total,Number(paidAmount)||0),dueAmount:invoice.dueAmount??Math.max(0,total-(Number(paidAmount)||0))};
 try{await saveModuleRecord("sales",{invoiceNo:invoice.invoiceNo,customer:customerPayload.name,customerPhone:customerPayload.phone,subtotal:invoice.subtotal,gstAmount:includeGst?invoice.taxTotal:0,discount:discountAmount,totalAmount:invoice.grandTotal,paymentStatus:invoice.paymentMethod,paidAmount:invoice.paidAmount,dueAmount:invoice.dueAmount,includeGst,createdAt:invoice.createdAt,store:storeSnapshot,customerEmail:customerPayload.email,customerAddress:customerPayload.address,customerGstin:customerPayload.gstin,items:invoice.items},"BILL-"+invoice.invoiceNo);}catch(saveErr){console.warn("Invoice detail archive could not be saved",saveErr);}
 setCart([]);setBillDiscount("0");setPaidAmount(null);setNotice(`Sale completed. Invoice ${invoice.invoiceNo} · Total ${currency(invoice.grandTotal)}`);setLastInvoice(printable);setShowInvoice(true);await load();
 }catch(e){setNotice(e.response?.data?.message||"Checkout failed. Check available stock and try again.");}finally{setCheckoutBusy(false);}};
 const quickStockAdjustment=async()=>{const productId=window.prompt("Enter product record ID (open Products and copy its record ID):");if(!productId)return;const quantity=window.prompt("Enter stock change. Use positive to add, negative to remove:","1");if(quantity===null)return;const note=window.prompt("Reason for stock adjustment:","Physical stock count");try{const result=await adjustStock({productId,quantity:Number(quantity),note:note||"Manual stock adjustment"});setNotice(`Stock updated: ${result.previousStock} → ${result.newStock}`);load();}catch(e){setNotice(e.response?.data?.message||"Stock adjustment failed.");}};


 const [credit,setCredit]=useState(null);
 const openCredit=(bill,record)=>setCredit({bill,record});
 const {auth}=useContext(AppContext);
 const email=useMemo(()=>{
   try{
     const payload=auth.token.split(".")[1].replaceAll("-","+").replaceAll("_","/");
     return JSON.parse(atob(payload)).sub||"";
   }catch{return ""}
 },[auth.token]);
 const user=auth.role?.toUpperCase().includes("ADMIN")?"Admin":email.split("@")[0]||"Admin";
 const go=(key,term="",add=false)=>{
   setActive(key);
   setQuery(term);
   setNotice("");
   if(add)openNew();
   if(window.matchMedia("(max-width: 760px)").matches)setSidebar(false);
 };
 const dashboard=<BusinessDashboard data={dashboardData} products={dashboardProducts}
    loading={dashboardBusy} error={dashboardError} retry={()=>setRetry(n=>n+1)}
    go={go} pdf={exportDashboardPdf} png={exportDashboardPng} user={user}/>;
 const profilePage=<StoreProfile profile={profile} saved={profileSaved} save={saveProfile}/>;
 const productPage=<ProductList {...{products,query,setQuery,loading,load,openNew,startEdit,remove,currency}}/>;
 const pos=<CreateBilling {...{billCustomer,setBillCustomer,billCustomers,includeGst,setIncludeGst,billPayment,setBillPayment,products,query,setQuery,cart,setCart,addCart,subtotal,billDiscount,setBillDiscount,estimatedTax,total,paidAmount,setPaidAmount,checkoutBusy,completeSale,currency,go}}/>;
 const table=<section className="panel table-panel"><div className="panel-head"><div><h3>{current.label}</h3><p>{current.desc}</p></div>{active==="inventory"&&<button className="btn-light" onClick={quickStockAdjustment}>Adjust stock</button>}<button className="btn-primary" onClick={openNew}><Plus size={17}/> Add new</button></div><div className="table-tools"><div className="search"><Search size={16}/><input placeholder="Search records..." value={query} onChange={e=>setQuery(e.target.value)}/></div><div className="table-actions-tools"><button className="btn-light" onClick={load}><RefreshCw size={15}/> Refresh</button></div></div>{loading?<div className="empty-state">Loading records…</div>:<div className="table-wrap"><table><thead><tr><th>No.</th><th>Record</th>{(fields[active]||[]).slice(0,4).map(f=><th key={f}>{labels[f]||f.replace(/([A-Z])/g," $1")}</th>)}<th>Actions</th></tr></thead><tbody>{filtered.map((r,index)=><tr key={r.id}><td>{index+1}</td><td><b>{r.data?.name||r.data?.title||r.data?.invoiceNo||r.data?.storeName||r.id.slice(0,8)}</b></td>{(fields[active]||[]).slice(0,4).map(f=><td key={f}>{r.data?.[f]??"—"}</td>)}<td><div className="actions"><button onClick={()=>startEdit(r)}>Edit</button><button className="danger" onClick={()=>remove(r.id)}><Trash2 size={14}/></button></div></td></tr>)}</tbody></table>{!filtered.length&&<div className="empty-state"><Package size={28}/><b>No records yet</b><span>Add your first {current.label.toLowerCase()} record to get started.</span></div>}</div>}</section>;
 return <div className={"app-shell retail-workspace "+((active==="pos"||active==="createBilling")?"pos-workspace ":"")+(sidebar?"expanded":"compact")}>
   <WorkspaceNavigation modules={modules} current={current} sidebar={sidebar} toggle={()=>setSidebar(v=>!v)}
     profile={profile} go={go} theme={theme} setTheme={setTheme} logout={logout} user={user} email={email}/>
   <main className={["dashboard","storeProfile","products","customers"].includes(active)?"rf-main":(active==="pos"||active==="createBilling")?"pos-main":"main-area"}>
   <div className="content">{notice&&<div className="notice">{notice}<button onClick={()=>setNotice("")}><X size={15}/></button></div>}{active==="dashboard"?dashboard:active==="pos"?<POSBillingPage query={query} setQuery={setQuery} view={openInvoice} create={()=>go("createBilling")} openCredit={openCredit} notify={setNotice}/>:active==="createBilling"?pos:active==="storeProfile"?profilePage:active==="products"?productPage:active==="customers"?<Customers {...{customerRevision,query,setQuery,openNew,startEdit,remove,currency}}/>:active==="purchases"?<PurchaseWorkspace onNotice={setNotice}/>:active==="returns"?<CustomerSalesWorkspace view={invoice=>openInvoice({data:invoice})} openCredit={openCredit} onNotice={setNotice}/>:active==="expenses"?<AccountingWorkspace mode="expenses" onNotice={setNotice}/>:active==="accounts"?<AccountingWorkspace mode="accounts" onNotice={setNotice}/>:active==="reports"?<WorkspaceErrorBoundary><FinancialReports profile={profile}/></WorkspaceErrorBoundary>:active==="financialControls"?<FinancialControlsWorkspace onNotice={setNotice}/>:active==="businessIntelligence"?<BusinessIntelligenceWorkspace onNotice={setNotice}/>:active==="branchOperations"?<BranchOperationsWorkspace onNotice={setNotice}/>:["stores","employees","barcode"].includes(active)?<BusinessIntelligenceWorkspace initialTab={active==="stores"?"stores":active==="employees"?"staff":"barcode"} onNotice={setNotice}/>:table}</div></main>{credit&&<ReturnInvoice bill={credit.bill} credit={credit.record} store={profile} close={()=>setCredit(null)}/>}{showInvoice&&lastInvoice&&<InvoicePreview invoice={lastInvoice} onClose={()=>setShowInvoice(false)}/> }
 {showForm&&<div className="modal-backdrop" onClick={()=>setShowForm(false)}><form className="record-modal" onSubmit={save} onClick={e=>e.stopPropagation()}><div className="modal-head"><div><h3>{editing?"Update":"Add"} {current.label}</h3><p>Enter the record details below.</p></div><button type="button" onClick={()=>setShowForm(false)}><X/></button></div><div className="form-grid">{(fields[active]||["name","description"]).map(f=><label key={f}>{labels[f]||f.replace(/([A-Z])/g," $1").replace(/^./,c=>c.toUpperCase())}<input required={f==="name"||f==="title"}
 {...(active==="customers"&&f==="phone"?{type:"tel",inputMode:"numeric",pattern:"[0-9]{10}",maxLength:10,title:"Enter exactly 10 digits"}:active==="customers"&&f==="email"?{type:"email",pattern:".+@.+[.][a-zA-Z]{2,}"}:{})}
 value={form[f]??""} onChange={e=>setForm({...form,[f]:active==="customers"&&f==="phone"?e.target.value.replace(/\D/g,"").slice(0,10):e.target.value})} placeholder={`Enter ${labels[f]||f}`}/></label>)}</div><div className="modal-actions"><button type="button" className="btn-light" onClick={()=>setShowForm(false)}>Cancel</button><button className="btn-primary" type="submit">Save record</button></div></form></div>}</div>;
}
function InvoicePreview({invoice,onClose}){
 const money=currency;
 const [printFormat,setPrintFormat]=useState("a5");
 const isGst=Boolean(invoice.includeGst);
 const customer=typeof invoice.customer==="object"?invoice.customer:{};

 const dateText=new Date(invoice.createdAt||Date.now()).toLocaleDateString("en-GB",{timeZone:"Asia/Kolkata"});
 const shareWhatsApp=()=>{
  const digits=String(customer.phone||invoice.customerPhone||"").replace(/\D/g,"");
  if(!digits){window.alert("Customer mobile number is missing. Please add the customer's WhatsApp number before sharing.");return;}
  const phone=digits.length===10?`91${digits}`:digits;
  if(phone.length<10||phone.length>15){window.alert("Please check the customer's mobile number, including country code.");return;}
  const message=[`Hello ${customer.name||invoice.customer||"Customer"},`,`Thank you for shopping at ${invoice.store?.name||"our store"}.`,"",`Invoice: ${invoice.invoiceNo||"—"}`,`Date: ${dateText}`,`Total: ${money(invoice.grandTotal)}`,`Paid: ${money(invoice.paidAmount??invoice.grandTotal)}`,`Due: ${money(invoice.dueAmount||0)}`,"",`— ${invoice.store?.name||"RetailFlow Store"}`].join("\n");
  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`,"_blank","noopener,noreferrer");
 };
 return <div className="modal-backdrop invoice-backdrop"><section className="invoice-preview-modal"><div className="invoice-toolbar"><b>Invoice details · {isGst?"GST":"Non-GST"}</b><div><label className="invoice-print-format">Print format <select value={printFormat} onChange={e=>setPrintFormat(e.target.value)}><option value="a5">A5 Invoice</option><option value="80mm">80mm Thermal</option><option value="58mm">58mm Thermal</option></select></label><button className="btn-light" onClick={shareWhatsApp}><i className="bi bi-whatsapp" aria-hidden="true"/> Send on WhatsApp</button><button className="btn-light" onClick={()=>printInvoice(printFormat)}>Print invoice</button><button className="btn-primary" onClick={()=>downloadInvoice(invoice.invoiceNo)}>Download Invoice</button><button className="btn-light" onClick={onClose}>Close</button></div></div>
 <InvoiceSheet invoice={invoice} customer={customer} dateText={dateText} format={printFormat}/>
 </section></div>;
}

export default App;
