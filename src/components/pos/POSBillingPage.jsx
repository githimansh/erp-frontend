import {useEffect,useMemo,useState,createElement,useId} from "react";
import {ArrowUp,ArrowDown,CalendarDays,ChevronLeft,ChevronRight,ChevronsLeft,ChevronsRight,Files,History,Plus,RefreshCw,Search,ShoppingCart,Wallet} from "lucide-react";
import {getModuleRecords,getPosInvoices,getSalesReturns} from "../../Services/ErpService";
import {inIndia,money,periods} from "../dashboard/dashboardData";
import {InvoiceActions} from "../InvoiceActions";
import ReturnDialog from "../ReturnDialog";
import POSHeader from "./POSHeader";
import {buildRegister,filterRegister,statuses} from "./invoiceRegister";
import "./POSBillingPage.css";

const PAGE_SIZE=6;
const dates=["All Dates",...periods.filter(p=>p!=="Last Month")];
const dateFormat=new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",day:"2-digit",month:"short",year:"numeric",hour:"numeric",minute:"2-digit",hour12:true});
const cash=cents=>money(cents/100);

function Change({current,previous,all}){
  const delta=previous?Math.round((current-previous)*100/previous):current?null:0;
  return <small>{delta===null?"No prior activity":<>
    <b className={delta<0?"down":"up"}>{delta<0?<ArrowDown/>:<ArrowUp/>}{delta>0?"+":""}{delta}%</b>
    {all?"7d vs prior 7d":"vs previous period"}</>}</small>;
}

function Metric({icon,tone,label,value,children}){
  const id=useId();
  return <article className={"pos-metric "+tone}>
    <span>{createElement(icon,{size:24,strokeWidth:2.3})}</span>
    <div>{label}<strong>{value}</strong>{children}</div>
    <svg className="pos-flourish" viewBox="0 0 50 32" aria-hidden="true">
      <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor="currentColor" stopOpacity=".22"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>
      <path d="M2 27C10 21 12 12 22 16S35 17 41 9L48 3V31H2Z" fill={"url(#"+id+")"}/>
      <path d="M2 27C10 21 12 12 22 16S35 17 41 9L48 3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"/>
    </svg>
  </article>;
}

function POSSummaryCards({summary:s}){
  return <div className="pos-metrics">
    <Metric icon={ShoppingCart} tone="cart" label="Total Invoices" value={s.rows.length}>
      <Change current={s.currentCount} previous={s.previousCount} all={s.all}/>
    </Metric>
    <Metric icon={Files} tone="sales" label="Total Sales" value={cash(s.total)}>
      <Change current={s.currentSales} previous={s.previousSales} all={s.all}/>
    </Metric>
    <Metric icon={History} tone="credits" label="Returned Amount" value={cash(s.returned)}>
      <small>{s.returnCount} {s.returnCount===1?"return":"returns"} {s.total>0&&"("+((s.returned/s.total)*100).toFixed(1)+"% of sales)"}</small>
    </Metric>
    <Metric icon={Wallet} tone="due" label="Due After Returns" value={cash(s.due)}><small>Outstanding balance</small></Metric>
  </div>;
}

function PaymentBadge({method}){
  const key=String(method||"").toUpperCase().replaceAll(" ","_");
  const label={CASH:"Cash",CARD:"Card",UPI:"UPI",BANK:"Bank Transfer",BANK_TRANSFER:"Bank Transfer"}[key];
  return <span className={"pos-tag "+(label?key:"other")}>{label||method||"—"}</span>;
}

function InvoiceTable({rows,view,startReturn,openCredit}){
  return <div className="pos-scroll" tabIndex={0} aria-label="Invoice register">
    <table><thead><tr>{["Invoice","Customer","Total","Paid at Sale","Due After Returns","Return Status","Date & Time","Actions"].map(label=><th key={label}>{label}</th>)}</tr></thead>
      <tbody>{rows.map(({bill,credits,status,due,returned,day})=>{
        const date=day?dateFormat.format(new Date(bill.saleDate)):"—";
        return <tr key={bill.invoiceNo}>
          <td><b className={status?"pos-returned":"pos-normal"}>{bill.invoiceNo}</b><small>{date}</small></td>
          <td><b>{bill.customer}</b><small>{bill.customerPhone||"—"}</small></td>
          <td><b>{money(bill.totalAmount)}</b></td>
          <td><b>{money(bill.paidAmount??bill.totalAmount)}</b><PaymentBadge method={bill.paymentStatus}/></td>
          <td><b>{cash(due)}</b></td>
          <td><span className={"pos-tag state-"+status}>{statuses[status]}</span>
            {!!credits.length&&<details><summary>{cash(returned)} returned</summary>
              {credits.map(c=><button className="pos-credit" key={c.returnNo} onClick={()=>openCredit(bill,c)}>{c.returnNo} · {money(c.refundAmount)}</button>)}
            </details>}
          </td>
          <td><time><CalendarDays size={14}/>{date}</time></td>
          <td><InvoiceActions disabled={status===2||!bill.items?.length} view={()=>view({data:bill})} startReturn={()=>startReturn(bill)}/></td>
        </tr>;
      })}</tbody>
    </table>
  </div>;
}

function InvoicePagination({page,setPage,count}){
  const last=Math.ceil(count/PAGE_SIZE);
  return <footer className="pos-pager">
    <span aria-live="polite">Showing {(page-1)*PAGE_SIZE+1} to {Math.min(page*PAGE_SIZE,count)} of {count} {count===1?"invoice":"invoices"}</span>
    <div>
      <button aria-label="First page" disabled={page===1} onClick={()=>setPage(1)}><ChevronsLeft/></button>
      <button aria-label="Previous page" disabled={page===1} onClick={()=>setPage(page-1)}><ChevronLeft/></button>
      <span aria-current="page">{page}</span>
      <button aria-label="Next page" disabled={page===last} onClick={()=>setPage(page+1)}><ChevronRight/></button>
      <button aria-label="Last page" disabled={page===last} onClick={()=>setPage(last)}><ChevronsRight/></button>
    </div>
  </footer>;
}

export default function POSBillingPage({query,setQuery,view,create,openCredit,notify}){
  const [register,setRegister]=useState([]);
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState("");
  const [version,reload]=useState(0);
  const [period,setPeriod]=useState("All Dates");
  const [status,setStatus]=useState("All Status");
  const [today,setToday]=useState(()=>inIndia(Date.now()));
  const [custom,setCustom]=useState([today,today]);
  const [page,setPage]=useState(1);
  const [selected,select]=useState(null);
  const refresh=()=>reload(n=>n+1);
  useEffect(()=>{
    const timer=setInterval(()=>setToday(inIndia(Date.now())),30000);
    return ()=>clearInterval(timer);
  },[]);
  useEffect(()=>{
    let live=true;
    setBusy(true);
    setError("");
    Promise.all([getPosInvoices(),getSalesReturns(),getModuleRecords("sales").catch(()=>{
      if(live)notify("Archive unavailable. Displaying original POS records.");
      return [];
    })]).then(([invoices,returns,archives])=>{
      if(live)setRegister(buildRegister(invoices,archives,returns));
    }).catch(err=>{
      if(live)setError(err.response?.data?.message||"Unable to load invoices and returns. Please retry.");
    }).finally(()=>{if(live)setBusy(false)});
    return ()=>{live=false};
  },[version,notify]);
  useEffect(()=>setPage(1),[query,period,status,custom]);
  const summary=useMemo(()=>filterRegister(register,query,period,custom,status,today),[register,query,period,custom,status,today]);
  const count=summary?.rows.length||0;
  const current=Math.min(page,Math.max(1,Math.ceil(count/PAGE_SIZE)));
  const start=(current-1)*PAGE_SIZE;
  return <section className="pos-page">
    <POSHeader/>
    {!busy&&!error&&summary&&<POSSummaryCards summary={summary}/>}
    <div className="pos-filters">
      <label><Search/><input type="search" aria-label="Search invoices" placeholder="Search invoice or customer (invoice no, name, phone)..." value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <label><CalendarDays/><select aria-label="Invoice date" value={period} onChange={e=>setPeriod(e.target.value)}>{dates.map(d=><option key={d}>{d}</option>)}</select></label>
      <select aria-label="Return status" value={status} onChange={e=>setStatus(e.target.value)}>{["All Status",...statuses].map(s=><option key={s}>{s}</option>)}</select>
      <button disabled={busy} onClick={refresh}><RefreshCw/>Refresh</button>
      <button onClick={create}><Plus/>Create Billing</button>
    </div>
    {period==="Custom Range"&&<div className="pos-custom">{["From","To"].map((label,i)=><label key={label}>{label}
      <input type="date" value={custom[i]} onChange={e=>setCustom(custom.map((v,k)=>k===i?e.target.value:v))}/></label>)}</div>}
    <section className="pos-card">
      {busy?<p role="status">Loading invoices and returns…</p>:error?<p role="alert">{error} <button onClick={refresh}>Retry</button></p>:
        !summary?<p role="alert">Choose valid dates with From on or before To.</p>:
        !count?<p>{register.length?"No invoices match your filters.":"No invoices yet. Create your first bill to get started."}</p>:<>
          <InvoiceTable rows={summary.rows.slice(start,start+PAGE_SIZE)} view={view} startReturn={select} openCredit={openCredit}/>
          <InvoicePagination count={count} page={current} setPage={setPage}/>
        </>}
    </section>
    {selected&&<ReturnDialog invoice={selected} close={()=>select(null)} done={record=>{
      openCredit(selected,record);
      select(null);
      notify("Return processed successfully. "+record.returnNo);
      refresh();
    }}/>}
  </section>;
}
