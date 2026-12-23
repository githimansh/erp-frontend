import { useEffect, useMemo, useState } from "react";
import {
  getBusinessIntelligenceStores, getModuleRecords, getBranchInventory,
  getBranchOperationsPermissions, getBranchOperationsRoles, saveBranchOperationsRole,
  getBranchOperationsUserRoles, assignBranchOperationsUserRole, getMyBranchOperationsPermissions,
  branchCheckout, getBranchOperationsBranchInvoices, getBranchOperationsProfitability,
  getBranchOperationsNotifications, generateBranchOperationsStockAlerts, markBranchOperationsNotificationRead,
  getBranchOperationsBarcodeJobs, createBranchOperationsBarcodeJob
} from "../Services/ErpService";
import "./BranchOperationsWorkspace.css";

const money = value => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(Number(value||0));
const blankRole = {roleCode:"",roleName:"",description:"",permissionCodes:[],active:true};
const blankUser = {username:"",roleCode:"CASHIER",storeCode:"",active:true};

export default function BranchOperationsWorkspace({onNotice=()=>{}}) {
  const [tab,setTab]=useState("overview");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [stores,setStores]=useState([]);
  const [storeCode,setStoreCode]=useState("");
  const [products,setProducts]=useState([]);
  const [branchStock,setBranchStock]=useState([]);
  const [invoices,setInvoices]=useState([]);
  const [profit,setProfit]=useState([]);
  const [notifications,setNotifications]=useState([]);
  const [permissions,setPermissions]=useState([]);
  const [roles,setRoles]=useState([]);
  const [userRoles,setUserRoles]=useState([]);
  const [myPermissions,setMyPermissions]=useState([]);
  const [isPlatformAdmin,setIsPlatformAdmin]=useState(false);
  const [barcodeJobs,setBarcodeJobs]=useState([]);
  const [roleForm,setRoleForm]=useState(blankRole);
  const [userForm,setUserForm]=useState(blankUser);
  const [cart,setCart]=useState([]);
  const [customerName,setCustomerName]=useState("Walk-in Customer");
  const [customerKey,setCustomerKey]=useState("");
  const [paymentMethod,setPaymentMethod]=useState("CASH");
  const [discount,setDiscount]=useState("0");
  const [redeemPoints,setRedeemPoints]=useState("0");
  const [labelForm,setLabelForm]=useState({productId:"",storeCode:"",copies:1});
  const [printJob,setPrintJob]=useState(null);

  const loadBase=async()=>{
    const [s,p,me]=await Promise.all([getBusinessIntelligenceStores(),getModuleRecords("products"),getMyBranchOperationsPermissions()]);
    setStores(s);setProducts(p);setMyPermissions(me.permissions||[]);setIsPlatformAdmin(me.roleCode==="ADMIN");
    if(!storeCode&&s.length)setStoreCode(s[0].data?.code||"");
  };
  const refresh=async()=>{
    setError("");
    try {
      if(!stores.length || !products.length) await loadBase();
      if(tab==="overview"||tab==="pos"){
        if(storeCode){
          const [stock,inv]=await Promise.all([getBranchInventory(storeCode),getBranchOperationsBranchInvoices(storeCode)]);
          setBranchStock(stock);setInvoices(inv);
        }
      }
      if(tab==="access"){
        const [perms,r,u]=await Promise.all([getBranchOperationsPermissions(),getBranchOperationsRoles(),getBranchOperationsUserRoles()]);
        setPermissions(perms);setRoles(r);setUserRoles(u);
      }
      if(tab==="alerts")setNotifications(await getBranchOperationsNotifications(storeCode));
      if(tab==="profit")setProfit(await getBranchOperationsProfitability());
      if(tab==="labels")setBarcodeJobs(await getBranchOperationsBarcodeJobs());
    } catch(e) {
      setError(e.response?.data?.message||e.response?.data?.error||"Could not load this workspace. Check your permissions and API connection.");
    }
  };
  useEffect(()=>{refresh();},[tab,storeCode]);

  const stockByProduct=useMemo(()=>new Map(branchStock.map(x=>[x.productId,Number(x.quantity||0)])),[branchStock]);
  const subtotal=cart.reduce((sum,line)=>sum+Number(line.data?.sellingPrice||0)*line.qty,0);
  const tax=cart.reduce((sum,line)=>sum+Number(line.data?.sellingPrice||0)*line.qty*Number(line.data?.gstRate||0)/100,0);
  const redeemValue=Math.max(0,Number(redeemPoints||0));
  const total=Math.max(0,subtotal-Number(discount||0)-redeemValue+tax);
  const can=(permission)=>myPermissions.includes(permission);
  const addToCart=product=>setCart(old=>{
    const available=stockByProduct.get(product.id)||0;
    const found=old.find(x=>x.id===product.id);
    const nextQty=(found?.qty||0)+1;
    if(nextQty>available){setError(`Insufficient branch stock for ${product.data?.name||"product"}. Available: ${available}`);return old;}
    setError("");
    return found?old.map(x=>x.id===product.id?{...x,qty:nextQty}:x):[...old,{...product,qty:1}];
  });
  const changeQty=(id,value)=>{
    const qty=Math.max(0,Number(value||0));
    const available=stockByProduct.get(id)||0;
    if(qty>available){setError(`Quantity exceeds available branch stock (${available}).`);return;}
    setCart(old=>old.map(x=>x.id===id?{...x,qty}:x).filter(x=>x.qty>0));
  };
  const checkout=async()=>{
    if(!storeCode||!cart.length)return;
    setBusy(true);setError("");
    try{
      const result=await branchCheckout({
        storeCode,customerName,customerKey:customerKey.trim()||null,paymentMethod,
        discount:Number(discount||0),redeemPoints:Number(redeemPoints||0),
        items:cart.map(x=>({productId:x.id,quantity:x.qty}))
      });
      setCart([]);setDiscount("0");setRedeemPoints("0");
      onNotice(`Branch sale completed: ${result.invoiceNo} · ${money(result.grandTotal)}`);
      await refresh();
    }catch(e){setError(e.response?.data?.message||"Branch checkout failed.");}
    finally{setBusy(false);}
  };
  const saveRole=async e=>{
    e.preventDefault();setBusy(true);
    try{await saveBranchOperationsRole(roleForm);setRoleForm(blankRole);await refresh();onNotice("Role permissions saved.");}
    catch(e){setError(e.response?.data?.message||"Could not save role.");}
    finally{setBusy(false);}
  };
  const assignUser=async e=>{
    e.preventDefault();setBusy(true);
    try{await assignBranchOperationsUserRole(userForm);setUserForm(blankUser);await refresh();onNotice("User role assigned.");}
    catch(e){setError(e.response?.data?.message||"Could not assign user role.");}
    finally{setBusy(false);}
  };
  const generateAlerts=async()=>{
    setBusy(true);
    try{const r=await generateBranchOperationsStockAlerts(storeCode);onNotice(`${r.newNotifications} new low-stock alerts created.`);await refresh();}
    catch(e){setError(e.response?.data?.message||"Could not generate stock alerts.");}
    finally{setBusy(false);}
  };
  const markRead=async id=>{
    try{await markBranchOperationsNotificationRead(id);await refresh();}
    catch(e){setError(e.response?.data?.message||"Could not update notification.");}
  };
  const createLabel=async e=>{
    e.preventDefault();setBusy(true);
    try{
      const job=await createBranchOperationsBarcodeJob({...labelForm,copies:Number(labelForm.copies)});
      setPrintJob(job);await refresh();onNotice(`Barcode label job ${job.jobNo} created.`);
    }catch(e){setError(e.response?.data?.message||"Could not create barcode label job.");}
    finally{setBusy(false);}
  };
  const printLabels=()=>{
    if(!printJob)return;
    window.print();
  };

  return <div className="p8">
    <header className="p8-head">
      <div><span className="p8-kicker">RETAIL ERP · PHASE 8</span><h1>Secure Branch Operations</h1><p>Branch-aware checkout, permission controls, loyalty redemption and store operations.</p></div>
      <button className="p8-refresh" onClick={refresh}>↻ Refresh</button>
    </header>
    <div className="p8-toolbar">
      <label>Active branch<select value={storeCode} onChange={e=>setStoreCode(e.target.value)}><option value="">Select branch</option>{stores.map(s=><option key={s.id} value={s.data?.code}>{s.data?.storeName} ({s.data?.code})</option>)}</select></label>
      <span className="p8-permission">Signed-in permissions: {myPermissions.length}</span>
    </div>
    <nav className="p8-tabs">
      {[["overview","Overview"],["pos","Branch POS"],["access","Roles & Access"],["alerts","Stock Alerts"],["profit","Branch Profit"],["labels","Barcode Labels"]].map(([key,label])=><button key={key} className={tab===key?"active":""} onClick={()=>setTab(key)}>{label}</button>)}
    </nav>
    {error&&<div className="p8-error">{error}</div>}
    {tab==="overview"&&<section className="p8-section">
      <div className="p8-kpis">
        <article><span>Branch invoices loaded</span><strong>{invoices.length}</strong></article>
        <article><span>Branch stock lines</span><strong>{branchStock.length}</strong></article>
        <article><span>Unread stock alerts</span><strong>{notifications.filter(x=>!x.read).length||"—"}</strong></article>
      </div>
      <div className="p8-card"><h3>Recent branch sales</h3><div className="p8-table-wrap"><table><thead><tr><th>Invoice</th><th>Customer</th><th>Branch</th><th>Total</th><th>Payment</th><th>Date</th></tr></thead><tbody>{invoices.slice(0,12).map(x=><tr key={x.invoiceNo}><td>{x.invoiceNo}</td><td>{x.customerName}</td><td>{x.storeCode}</td><td>{money(x.grandTotal)}</td><td>{x.paymentMethod}</td><td>{new Date(x.createdAt).toLocaleString()}</td></tr>)}</tbody></table>{!invoices.length&&<p className="p8-muted">No Branch operations branch sales yet. Use Branch POS to record the first sale.</p>}</div></div>
      <div className="p8-card"><h3>Branch inventory snapshot</h3><div className="p8-table-wrap"><table><thead><tr><th>Product</th><th>Product ID</th><th>Available</th></tr></thead><tbody>{branchStock.slice(0,12).map(x=><tr key={x.productId}><td>{x.productName}</td><td>{x.productId}</td><td>{x.quantity}</td></tr>)}</tbody></table>{!branchStock.length&&<p className="p8-muted">No branch stock found. Add stock from Business intelligence → Branch Inventory before checkout.</p>}</div></div>
    </section>}
    {tab==="pos"&&<section className="p8-pos-grid">
      <div className="p8-card"><div className="p8-card-title"><h3>Products · {storeCode||"No branch"}</h3><span>Tap to add</span></div><div className="p8-products">{products.map(p=><button key={p.id} onClick={()=>addToCart(p)} disabled={!storeCode||!stockByProduct.get(p.id)}><b>{p.data?.name||"Product"}</b><small>ID {p.id} · Stock {stockByProduct.get(p.id)||0}</small><strong>{money(p.data?.sellingPrice)}</strong></button>)}</div></div>
      <div className="p8-card p8-cart"><h3>Branch checkout</h3><label>Customer name<input value={customerName} onChange={e=>setCustomerName(e.target.value)}/></label><label>Customer key / ID<input value={customerKey} onChange={e=>setCustomerKey(e.target.value)} placeholder="Required for loyalty"/></label>
        {cart.map(x=><div className="p8-cart-line" key={x.id}><span>{x.data?.name}</span><input aria-label={`Quantity ${x.data?.name}`} type="number" min="0" max={stockByProduct.get(x.id)||0} value={x.qty} onChange={e=>changeQty(x.id,e.target.value)}/><b>{money(Number(x.data?.sellingPrice||0)*x.qty)}</b></div>)}
        <label>Payment method<select value={paymentMethod} onChange={e=>setPaymentMethod(e.target.value)}>{["CASH","UPI","CARD","BANK_TRANSFER","CREDIT","RAZORPAY"].map(x=><option key={x}>{x}</option>)}</select></label>
        <div className="p8-two"><label>Discount ₹<input type="number" min="0" value={discount} onChange={e=>setDiscount(e.target.value)}/></label><label>Redeem points<input type="number" min="0" step="1" value={redeemPoints} onChange={e=>setRedeemPoints(e.target.value)}/></label></div>
        <div className="p8-total"><span>Subtotal</span><b>{money(subtotal)}</b><span>Estimated GST</span><b>{money(tax)}</b><span>Grand total</span><strong>{money(total)}</strong></div>
        <button className="p8-primary" disabled={busy||!cart.length||!storeCode||!can("POS_CHECKOUT")} onClick={checkout}>{busy?"Processing…":"Complete branch sale"}</button>
        {!can("POS_CHECKOUT")&&<small className="p8-muted">Your assigned role does not include POS_CHECKOUT.</small>}
      </div>
    </section>}
    {tab==="access"&&<section className="p8-section">
      <div className="p8-columns">
        <form className="p8-card p8-form" onSubmit={saveRole}><h3>Create / update role</h3><label>Role code<input required value={roleForm.roleCode} onChange={e=>setRoleForm(v=>({...v,roleCode:e.target.value.toUpperCase().replace(/\s+/g,"_")}))} placeholder="STORE_MANAGER"/></label><label>Role name<input required value={roleForm.roleName} onChange={e=>setRoleForm(v=>({...v,roleName:e.target.value}))}/></label><label>Description<input value={roleForm.description} onChange={e=>setRoleForm(v=>({...v,description:e.target.value}))}/></label><div className="p8-checks"><b>Permissions</b>{permissions.map(p=><label key={p.code}><input type="checkbox" checked={roleForm.permissionCodes.includes(p.code)} onChange={e=>setRoleForm(v=>({...v,permissionCodes:e.target.checked?[...v.permissionCodes,p.code]:v.permissionCodes.filter(x=>x!==p.code)}))}/><span>{p.name}</span></label>)}</div><button className="p8-primary" disabled={busy||!isPlatformAdmin}>Save role</button></form>
        <form className="p8-card p8-form" onSubmit={assignUser}><h3>Assign user to role</h3><label>Username (login username)<input required value={userForm.username} onChange={e=>setUserForm(v=>({...v,username:e.target.value}))}/></label><label>Role<select value={userForm.roleCode} onChange={e=>setUserForm(v=>({...v,roleCode:e.target.value}))}>{roles.map(r=><option key={r.roleCode} value={r.roleCode}>{r.roleName}</option>)}</select></label><label>Assigned branch<select value={userForm.storeCode} onChange={e=>setUserForm(v=>({...v,storeCode:e.target.value}))}><option value="">All branches (admin only)</option>{stores.map(s=><option key={s.id} value={s.data?.code}>{s.data?.storeName}</option>)}</select></label><button className="p8-primary" disabled={busy||!isPlatformAdmin}>Assign role</button></form>
      </div>
      <div className="p8-card"><h3>Configured roles</h3><div className="p8-table-wrap"><table><thead><tr><th>Role</th><th>Permissions</th><th>Status</th></tr></thead><tbody>{roles.map(r=><tr key={r.roleCode}><td><b>{r.roleName}</b><small>{r.roleCode}</small></td><td>{r.permissionCodes?.length||0}</td><td>{r.active?"Active":"Inactive"}</td></tr>)}</tbody></table></div></div>
      <div className="p8-card"><h3>User assignments</h3><div className="p8-table-wrap"><table><thead><tr><th>Username</th><th>Role</th><th>Branch</th><th>Status</th></tr></thead><tbody>{userRoles.map(u=><tr key={u.username}><td>{u.username}</td><td>{u.roleCode}</td><td>{u.storeCode||"All"}</td><td>{u.active?"Active":"Inactive"}</td></tr>)}</tbody></table></div></div>
    </section>}
    {tab==="alerts"&&<section className="p8-section"><div className="p8-card"><div className="p8-card-title"><div><h3>Branch stock notifications</h3><p>Generate alerts using branch stock and each product reorder level.</p></div><button className="p8-primary p8-auto" disabled={busy||!can("ALERTS_MANAGE")} onClick={generateAlerts}>Generate low-stock alerts</button></div>{notifications.map(n=><article className={`p8-alert ${n.read?"read":""}`} key={n.id}><div><b>{n.title}</b><p>{n.message}</p><small>{n.storeCode} · {new Date(n.createdAt).toLocaleString()}</small></div><span className={`p8-severity ${n.severity.toLowerCase()}`}>{n.severity}</span>{!n.read&&<button onClick={()=>markRead(n.id)}>Mark read</button>}</article>)}{!notifications.length&&<p className="p8-muted">No alerts yet. Generate a stock alert scan.</p>}</div></section>}
    {tab==="profit"&&<section className="p8-section"><div className="p8-card"><h3>Branch sales profitability</h3><p className="p8-muted">Gross profit is net sales less the recorded product cost on Branch operations branch invoices. This is not a full branch P&amp;L because shared expenses and legacy POS transactions are not allocated.</p><div className="p8-table-wrap"><table><thead><tr><th>Branch</th><th>Invoices</th><th>Net sales</th><th>Tax</th><th>Cost</th><th>Gross profit</th></tr></thead><tbody>{profit.map(x=><tr key={x.storeCode}><td>{x.storeCode}</td><td>{x.invoiceCount}</td><td>{money(x.netSales)}</td><td>{money(x.taxTotal)}</td><td>{money(x.costTotal)}</td><td><b>{money(x.grossProfit)}</b></td></tr>)}</tbody></table>{!profit.length&&<p className="p8-muted">No branch invoice data for the selected reporting window.</p>}</div></div></section>}
    {tab==="labels"&&<section className="p8-section">
      <form className="p8-card p8-form p8-label-form" onSubmit={createLabel}><h3>Generate barcode label job</h3><label>Product<select required value={labelForm.productId} onChange={e=>setLabelForm(v=>({...v,productId:e.target.value}))}><option value="">Select product</option>{products.map(p=><option key={p.id} value={p.id}>{p.data?.name} · ID {p.id}</option>)}</select></label><label>Branch<select value={labelForm.storeCode} onChange={e=>setLabelForm(v=>({...v,storeCode:e.target.value}))}><option value="">Not branch-specific</option>{stores.map(s=><option key={s.id} value={s.data?.code}>{s.data?.storeName}</option>)}</select></label><label>Copies<input type="number" min="1" max="500" value={labelForm.copies} onChange={e=>setLabelForm(v=>({...v,copies:e.target.value}))}/></label><button className="p8-primary" disabled={busy||!can("BARCODE_PRINT")}>Create label job</button></form>
      {printJob&&<div className="p8-card p8-print-area"><div className="p8-card-title"><h3>Label preview · {printJob.jobNo}</h3><button className="p8-primary p8-auto" onClick={printLabels}>Print / Save PDF</button></div><div className="p8-label-grid">{Array.from({length:Number(printJob.copies||1)},(_,i)=><div className="p8-label" key={i}><b>{printJob.productName}</b><div className="p8-bars" aria-label={`Barcode ${printJob.barcode}`}>{Array.from({length:38},(_,j)=><i key={j} style={{width:(j%5===0?3:1)+"px",opacity:j%3===0?1:.7}}/>)}</div><code>{printJob.barcode}</code><strong>{money(printJob.sellingPrice)}</strong></div>)}</div></div>}
      <div className="p8-card"><h3>Recent label jobs</h3><div className="p8-table-wrap"><table><thead><tr><th>Job</th><th>Product ID</th><th>Barcode</th><th>Copies</th><th>Created</th></tr></thead><tbody>{barcodeJobs.map(j=><tr key={j.jobNo}><td>{j.jobNo}</td><td>{j.productId}</td><td>{j.barcode}</td><td>{j.copies}</td><td>{new Date(j.createdAt).toLocaleString()}</td></tr>)}</tbody></table></div></div>
    </section>}
    <footer className="p8-foot">Branch operations adds secured endpoints for the new workflows. Legacy modules still need their own permission checks before the ERP can be considered fully RBAC-secured.</footer>
  </div>;
}
