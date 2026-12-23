import {useState} from "react";
import {getFinancialReport} from "../Services/ErpService";
import {display,label,notes} from "../Services/reportFormat";
import "./FinancialReports.css";

const today=()=>new Date(Date.now()+19800000).toISOString().slice(0,10);
function ReportTable({rows}){
  const [page,setPage]=useState(0);
  if(!rows.length)return <p>No matching records.</p>;
  const keys=Object.keys(rows[0]);
  return <>
    <div className="table-wrap"><table><thead><tr>{keys.map(k=><th key={k}>{label(k)}</th>)}</tr></thead>
      <tbody>{rows.slice(page*40,page*40+40).map((r,i)=><tr key={i}>{keys.map(k=><td key={k}>{display(k,r[k])}</td>)}</tr>)}</tbody>
    </table></div>
    {rows.length>40&&<footer><button disabled={!page} onClick={()=>setPage(page-1)}>Previous</button> {page+1} / {Math.ceil(rows.length/40)} <button disabled={(page+1)*40>=rows.length} onClick={()=>setPage(page+1)}>Next</button></footer>}
  </>;
}

export default function FinancialReports({profile}){
  const [from,setFrom]=useState(today),[to,setTo]=useState(today);
  const [report,setReport]=useState(null),[error,setError]=useState(""),[busy,setBusy]=useState("");
  const [tab,setTab]=useState("Invoice Details");
  async function generate(e){
    e.preventDefault();
    setError("");
    if(from>to)return setError("From Date must be on or before To Date.");
    setBusy("Generating reports…");
    try {
      setReport(await getFinancialReport(from,to));
    } catch(err){
      setReport(null);
      setError(err.response?.data?.message||"Could not load reports. Check your connection and try again.");
    } finally {setBusy("")}
  }
  function reset(){setFrom(today());setTo(today());setReport(null);setError("");setTab("Invoice Details")}
  async function download(kind){
    setBusy("Preparing "+kind+"…");setError("");
    try{
      const exporter=await import("../Services/reportExport");
      await exporter[kind](report,profile);
    }catch(err){setError("Export failed. "+err.message)}
    finally{setBusy("")}
  }
  const sections=report?.sections;
  const totals=sections&&{...sections["Sales Summary"][0],...sections["Profit Analysis"][0],...sections["GST Report"][0]};
  const top=sections?.["Product Sales"].filter(r=>r.sold>0).slice(0,5);
  const categories=sections?.["Expense breakdown"].filter(r=>r.category).sort((a,b)=>b.amount-a.amount).slice(0,5);
  return <section className="financial">
    <form className="panel" onSubmit={generate}>
      <label>From Date<input type="date" required value={from} onChange={e=>setFrom(e.target.value)}/></label>
      <label>To Date<input type="date" required value={to} onChange={e=>setTo(e.target.value)}/></label>
      <button disabled={!!busy} className="btn-primary">Generate Reports</button>
      <button type="button" disabled={!!busy} className="btn-light" onClick={reset}>Reset Filters</button>
    </form>
    {error&&<p role="alert">{error}</p>}
    {busy&&<p role="status">{busy}</p>}
    {!report&&!busy&&!error&&<div className="empty-state">Choose an inclusive date range to review POS sales, returns and operating profit.</div>}
    {report&&<>
      <header><b>{report.from} — {report.to} · IST</b>
        {["PDF","Excel"].map(k=><button className="btn-light" key={k} disabled={!!busy} onClick={()=>download(k)}><i aria-hidden="true" className="bi bi-download"/> Download {k}</button>)}
      </header>
      {report.empty&&<p>No transactions in this period. Current inventory and balances are still shown.</p>}
      <div className="figures">{["billed","invoices","refund","net_sales","cogs","gross_profit","expenses","net_profit","taxable","gst","cgst","sgst","igst","unclassified_gst","valuation"].map(k=>
        <article className="panel" key={k}><small>{label(k)}</small><strong>{display(k,totals[k])}</strong></article>)}</div>
      <div className="rankings">{[[top,"Units sold","product","sold"],[categories,"Expenses by category","category","amount"]].map(([data,title,name,value])=>
        <article className="panel" key={title}><h3>{title}</h3>{!data.length&&<p>No activity</p>}
          {data.map((r,i)=><div key={i}>{r[name]} · {display(value,r[value])}<progress value={r[value]} max={data[0][value]}/></div>)}
        </article>)}</div>
      <article className="panel">
        <label>Report section<select value={tab} onChange={e=>setTab(e.target.value)}>{Object.keys(sections).map(k=><option key={k}>{k}</option>)}</select></label>
        <h3>{tab}</h3>
        <ReportTable key={report.generatedAt+tab} rows={sections[tab]}/>
        <p>{notes}</p>
      </article>
    </>}
  </section>;
}
