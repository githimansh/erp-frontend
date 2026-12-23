import {createElement,useEffect,useMemo,useState} from "react";
import {Users,ShoppingCart,Wallet,UserPlus,ArrowUp,Search,Download,FileText,RefreshCw,Plus,Phone,Mail,MapPin,Pencil,Trash2,ArrowLeft,ArrowRight} from "lucide-react";
import {getModuleRecords,getPosInvoices,getSalesReturns} from "../Services/ErpService";
import {buildRegister} from "./pos/invoiceRegister";
import {inIndia} from "./dashboard/dashboardData";
import "./Customers.css";

const phone=value=>String(value||"").replace(/\D/g,"").replace(/^91(?=\d{10}$)/,"");
const month=value=>Number.isFinite(Date.parse(value))?inIndia(value).slice(0,7):"";

function directory(records,register){
  const byInvoice=new Map(),byPhone=new Map();
  const rows=[...records].sort((a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt)).map((record,i)=>{
    const d=record.data;
    const row={record,code:d.customerCode||"CUS-"+String(i+1).padStart(3,"0"),
      month:month(record.createdAt),purchases:0,due:Math.round(Number(d.openingDue||0)*100)||0};
    if(d.lastInvoiceNo)byInvoice.set(String(d.lastInvoiceNo),row);
    const key=phone(d.phone);
    if(key)byPhone.set(key,byPhone.has(key)?null:row);
    return row;
  });
  // Checkout can create separate profiles with the same phone. Only assign a sale once.
  for(const sale of register||[]){
    const row=byInvoice.get(String(sale.bill.invoiceNo))||byPhone.get(phone(sale.bill.customerPhone));
    if(!row)continue;
    row.purchases+=sale.total;
    row.due+=sale.due;
  }
  return rows;
}

async function exportList(rows,pdf,available){
  const headers=["No.","Customer Code","Customer Name","Phone","Email","Address","GSTIN","Total Purchases (INR)","Due (INR)"];
  const data=rows.map(({record,code,purchases,due},index)=>{
    const d=record.data;
    return [index+1,code,d.name,d.phone,d.email,d.address,d.gstin,available?(purchases/100).toFixed(2):"",available?(due/100).toFixed(2):""].map(v=>String(v??""));
  });
  if(pdf){
    const [{jsPDF},{autoTable}]=await Promise.all([import("jspdf"),import("jspdf-autotable")]);
    const doc=new jsPDF({orientation:"landscape"});
    doc.text("Customers",14,15);
    autoTable(doc,{startY:21,head:[headers],body:data,styles:{fontSize:8},headStyles:{fillColor:"#155eef"}});
    doc.save("retailflow-customers.pdf");
    return;
  }
  const csv=[headers,...data].map(row=>row.map(v=>'"'+(/^\s*[=+@-]/.test(v)?"'":"")+v.replaceAll('"','""')+'"').join(",")).join("\r\n");
  const link=document.createElement("a");
  link.href=URL.createObjectURL(new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}));
  link.download="retailflow-customers.csv";
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}

export default function Customers({customerRevision,query,setQuery,openNew,startEdit,remove,currency}){
  const [source,setSource]=useState({records:[],register:null});
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState("");
  const [filter,setFilter]=useState("");
  const [size,setSize]=useState(10);
  const [page,setPage]=useState(1);
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    let live=true;
    setBusy(true);
    setError("");
    const sales=Promise.all([getPosInvoices(),getSalesReturns()]).then(([bills,credits])=>buildRegister(bills,[],credits)).catch(()=>null);
    Promise.all([getModuleRecords("customers"),sales]).then(([records,register])=>{
      if(!live)return;
      setSource({records,register});
      if(!register)setError("Invoice data unavailable. Refresh to load purchases and dues.");
    }).catch(()=>{if(live)setError("Could not load customers. Please refresh.")})
      .finally(()=>{if(live)setBusy(false)});
    return ()=>{live=false};
  },[customerRevision,retry]);
  const rows=useMemo(()=>directory(source.records,source.register),[source]);
  const available=source.register!==null;
  const money=value=>available?currency(value/100):"\u2014";
  const now=inIndia(Date.now()).slice(0,7);
  const added=rows.filter(row=>row.month===now).length;
  const before=rows.filter(row=>row.month&&row.month<now).length;
  const stats=[
    [Users,"Total Customers",rows.length],
    [ShoppingCart,"Total Purchases",money(rows.reduce((sum,r)=>sum+r.purchases,0))],
    [Wallet,"Total Due",money(rows.reduce((sum,r)=>sum+r.due,0))],
    [UserPlus,"New (This Month)",added]
  ];
  const matches=rows.filter(({record,code,due,month})=>{
    const d=record.data;
    if(filter==="new"&&month!==now)return false;
    if(filter==="due"&&(!available||due<=0))return false;
    if(filter==="clear"&&(!available||due>0))return false;
    return [code,d.name,d.phone,d.email].join(" ").toLowerCase().includes(query.trim().toLowerCase());
  });
  const end=Math.max(1,Math.ceil(matches.length/size));
  const current=Math.min(page,end);
  const offset=(current-1)*size;
  const download=pdf=>exportList(matches,pdf,available).catch(()=>setError("Customer export failed. Please try again."));
  return <div className="sp sp-catalog customer-list">
    <div className="sp-banner">
      <span><Users/></span>
      <div><h1>Customers</h1><p>Manage customer profiles, purchase history and outstanding dues</p></div>
      <svg viewBox="0 0 150 66" aria-hidden="true">
        <defs><linearGradient id="customer-blue" x2="0" y2="1"><stop stopColor="#1264ff"/><stop offset="1" stopColor="#519aff"/></linearGradient></defs>
        {[34,116,75].map(x=><g key={x} transform={"translate("+x+" "+(x===75?0:9)+") scale("+(x===75?1:.75)+")"} fill="url(#customer-blue)" opacity={x===75?1:.66} stroke="#e3edff" strokeWidth="2">
          <circle cy="17" r="16"/><path d="M-34 65Q-34 35 0 35T34 65Z"/>
        </g>)}
      </svg>
    </div>
    <div className="sp-stats">{stats.map(([icon,title,value],i)=><div className="sp-card" key={title}>
      <span>{createElement(icon)}</span><div>{title}<strong>{value}</strong></div>
      {i===0&&before>0&&added>0&&<div className="sp-change" title="New customers relative to the start of this month"><ArrowUp/>+{Number((added*100/before).toFixed(1))}%</div>}
    </div>)}</div>
    <div className="sp-tools">
      <label><Search/><input type="search" aria-label="Search customers" value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}} placeholder="Search by name, phone, email or customer code..."/></label>
      <label className="sp-filter"><Users/><select aria-label="Customer filter" value={filter} onChange={e=>{setFilter(e.target.value);setPage(1)}}>
        <option value="">All Customers</option><option value="due" disabled={!available}>With Dues</option><option value="clear" disabled={!available}>No Dues</option><option value="new">New This Month</option>
      </select></label>
      <button onClick={()=>download(false)} disabled={!matches.length}><Download/>Export Excel (CSV)</button>
      <button onClick={()=>download(true)} disabled={!matches.length}><FileText/>Export PDF</button>
      <button disabled={busy} onClick={()=>setRetry(n=>n+1)}><RefreshCw/>Refresh</button>
      <button className="sp-blue" onClick={openNew}><Plus/>Add New Customer</button>
    </div>
    {error&&<div role="alert">{error}</div>}
    <section className="sp-card">
      <div className="sp-scroll"><table><thead><tr>
        {["No.","Customer Code","Customer Name","Phone","Email","Address","Total Purchases","Due (\u20b9)","Actions"].map(h=><th key={h}>{h}</th>)}
      </tr></thead><tbody>
        {matches.slice(offset,offset+size).map(({record,code,purchases,due},i)=>{
          const d=record.data;
          return <tr key={record.id}><td>{offset+i+1}</td><td><span className="sp-pill sp-alt">{code}</span></td><td>{d.name}</td>
            {[[Phone,d.phone],[Mail,d.email],[MapPin,d.address]].map(([icon,value],j)=><td key={j}>{value?<div>{createElement(icon)}{value}</div>:"\u2014"}</td>)}
            <td>{money(purchases)}</td><td><span className={"sp-pill "+(due>0?"sp-low":"")}>{money(due)}</span></td>
            <td><div><button onClick={()=>startEdit(record)} aria-label={"Edit "+d.name}><Pencil/></button><button className="sp-delete" aria-label={"Delete "+d.name} onClick={()=>remove(record.id)}><Trash2/></button></div></td>
          </tr>;
        })}
      </tbody></table></div>
      {!matches.length&&<p className="sp-empty">{busy?"Loading customers...":"No matching customers"}</p>}
      <div className="sp-pages">Showing {matches.length?offset+1:0} to {Math.min(offset+size,matches.length)} of {matches.length} customers
        <div><label>Rows per page <select value={size} onChange={e=>{setSize(Number(e.target.value));setPage(1)}}>{[5,10,25,50].map(n=><option key={n}>{n}</option>)}</select></label>
          <button disabled={current===1} onClick={()=>setPage(current-1)} aria-label="Previous page"><ArrowLeft/></button>
          <button disabled className="sp-blue">{current}</button>
          <button disabled={current===end} onClick={()=>setPage(current+1)} aria-label="Next page"><ArrowRight/></button>
        </div>
      </div>
    </section>
  </div>;
}
