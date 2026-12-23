import { useEffect, useMemo, useState } from "react";
import {
  createExpense, getExpenses, getChartOfAccounts, createAccount,
  getJournalEntries, createJournalEntry, getProfitLoss, getBalanceSheet,
  getCashFlow, getHsnRates, saveHsnRate, getGstPeriodSummary,
  getGstNotes, createGstNote, getGstTaxInvoices
} from "../Services/ErpService";
import "./AccountingWorkspace.css";

const money = v => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(Number(v||0));
const today = () => new Date().toISOString().slice(0,10);
const escapeHtml = value => String(value ?? "").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const monthStart = () => `${today().slice(0,7)}-01`;

export default function AccountingWorkspace({ mode="expenses", onNotice=()=>{} }) {
  const initialTab = mode==="accounts" ? "accounts" : mode==="reports" ? "reports" : "expenses";
  const [tab,setTab]=useState(initialTab);
  const [busy,setBusy]=useState(false);
  const [expenses,setExpenses]=useState([]);
  const [accounts,setAccounts]=useState([]);
  const [journals,setJournals]=useState([]);
  const [hsn,setHsn]=useState([]);
  const [notes,setNotes]=useState([]);
  const [gstInvoices,setGstInvoices]=useState([]);
  const [period,setPeriod]=useState({from:monthStart(),to:today()});
  const [pl,setPl]=useState(null),[bs,setBs]=useState(null),[cf,setCf]=useState(null),[gst,setGst]=useState(null);
  const [expense,setExpense]=useState({date:today(),category:"Rent",description:"",amount:"",paymentMethod:"CASH",referenceNo:""});
  const [account,setAccount]=useState({code:"",name:"",type:"EXPENSE"});
  const [journal,setJournal]=useState({date:today(),memo:"Manual journal",debitAccount:"CASH",creditAccount:"OWNER-CAPITAL",amount:"",memoLine:""});
  const [rate,setRate]=useState({hsnSac:"",description:"",gstRate:"18",active:true});
  const [note,setNote]=useState({invoiceNo:"",type:"CREDIT",date:today(),reason:"",taxableValue:"",taxAmount:""});

  const load=async()=>{
    try{
      const [e,a,j,h,n,g,gi]=await Promise.all([getExpenses(),getChartOfAccounts(),getJournalEntries(),getHsnRates(),getGstNotes(),getGstPeriodSummary(period),getGstTaxInvoices()]);
      setExpenses(e);setAccounts(a);setJournals(j);setHsn(h);setNotes(n);setGst(g);setGstInvoices(gi);
    }catch(err){onNotice(err.response?.data?.message||"Accounting data could not be loaded. Check backend and database.");}
  };
  useEffect(()=>{load();},[]);
  const runReports=async()=>{
    setBusy(true);
    try{const [p,b,c,g]=await Promise.all([getProfitLoss(period),getBalanceSheet({asOf:period.to}),getCashFlow(period),getGstPeriodSummary(period)]);setPl(p);setBs(b);setCf(c);setGst(g);}
    catch(e){onNotice(e.response?.data?.message||"Could not generate financial reports.");}
    finally{setBusy(false);}
  };
  const submitExpense=async e=>{e.preventDefault();setBusy(true);try{const r=await createExpense({...expense,amount:Number(expense.amount)});onNotice(`Expense ${r.expenseNo} saved and journal posted.`);setExpense({date:today(),category:"Rent",description:"",amount:"",paymentMethod:"CASH",referenceNo:""});await load();}catch(err){onNotice(err.response?.data?.message||"Expense could not be saved.");}finally{setBusy(false);}};
  const submitAccount=async e=>{e.preventDefault();setBusy(true);try{await createAccount(account);onNotice("Account saved.");setAccount({code:"",name:"",type:"EXPENSE"});await load();}catch(err){onNotice(err.response?.data?.message||"Account could not be saved.");}finally{setBusy(false);}};
  const submitJournal=async e=>{e.preventDefault();setBusy(true);try{const amount=Number(journal.amount);if(!amount||amount<=0)throw new Error("Enter a positive journal amount.");const r=await createJournalEntry({date:journal.date,memo:journal.memo,lines:[{accountCode:journal.debitAccount,amount},{accountCode:journal.creditAccount,amount:-amount}]});onNotice(`Balanced journal ${r.journalNo} posted.`);setJournal(v=>({...v,amount:""}));await load();}catch(err){onNotice(err.response?.data?.message||err.message||"Journal could not be posted.");}finally{setBusy(false);}};
  const submitRate=async e=>{e.preventDefault();setBusy(true);try{await saveHsnRate({...rate,gstRate:Number(rate.gstRate)});onNotice("HSN/SAC tax rate saved.");setRate({hsnSac:"",description:"",gstRate:"18",active:true});await load();}catch(err){onNotice(err.response?.data?.message||"HSN/SAC rate could not be saved.");}finally{setBusy(false);}};
  const submitNote=async e=>{e.preventDefault();setBusy(true);try{const r=await createGstNote({...note,taxableValue:Number(note.taxableValue),taxAmount:Number(note.taxAmount)});onNotice(`${r.type} note ${r.noteNo} saved as draft.`);setNote(v=>({...v,reason:"",taxableValue:"",taxAmount:""}));await load();}catch(err){onNotice(err.response?.data?.message||"GST note could not be saved.");}finally{setBusy(false);}};
  const expenseTotal=useMemo(()=>expenses.reduce((s,x)=>s+Number(x.amount||0),0),[expenses]);
  const printGstInvoice=inv=>{
    const w=window.open("","_blank","width=900,height=700");if(!w){onNotice("Allow pop-ups to print the GST invoice.");return;}
    w.document.write(`<html><head><title>GST Invoice ${escapeHtml(inv.invoiceNo)}</title><style>body{font:14px Arial;padding:32px;color:#172033}h1{font-size:24px}table{width:100%;border-collapse:collapse;margin-top:24px}td,th{border:1px solid #ccd3df;padding:10px;text-align:left}.total{font-weight:bold}</style></head><body><h1>GST TAX INVOICE SUMMARY</h1><p>Invoice: ${escapeHtml(inv.invoiceNo)}</p><table><tr><th>Taxable value</th><th>CGST</th><th>SGST</th><th>IGST</th><th>Total tax</th><th>Invoice total</th></tr><tr><td>${inv.taxableValue}</td><td>${inv.cgst}</td><td>${inv.sgst}</td><td>${inv.igst}</td><td>${inv.totalTax}</td><td>${inv.invoiceTotal}</td></tr></table><p>Generated from Retail ERP records. Verify statutory particulars before issuing.</p><script>window.onload=()=>window.print()</script></body></html>`);w.document.close();
  };

  return <section className="p5-workspace">
    <div className="p5-heading"><div><span className="p5-eyebrow">PHASE 5 · FINANCE & TAX OPERATIONS</span><h1>Expenses, accounting & financial reports</h1><p>Track operating expenses, balanced journal entries, account balances and GST period summaries.</p></div><button className="p5-secondary" onClick={load}>↻ Refresh</button></div>
    <div className="p5-tabs">
      <button className={tab==="expenses"?"active":""} onClick={()=>setTab("expenses")}>Expenses</button>
      <button className={tab==="accounts"?"active":""} onClick={()=>setTab("accounts")}>Chart of accounts</button>
      <button className={tab==="journals"?"active":""} onClick={()=>setTab("journals")}>Journal entries</button>
      <button className={tab==="reports"?"active":""} onClick={()=>setTab("reports")}>Financial reports</button>
      <button className={tab==="gst"?"active":""} onClick={()=>setTab("gst")}>GST & HSN/SAC</button>
    </div>
    {tab==="expenses"&&<div className="p5-layout">
      <form className="p5-card" onSubmit={submitExpense}><h3>Record operating expense</h3><p>Saving an expense automatically posts a balanced debit/credit journal.</p>
        <div className="p5-fields"><label>Date<input type="date" required value={expense.date} onChange={e=>setExpense(v=>({...v,date:e.target.value}))}/></label><label>Category<input required value={expense.category} onChange={e=>setExpense(v=>({...v,category:e.target.value}))} placeholder="Rent, electricity, travel…"/></label><label>Amount (₹)<input type="number" min="0.01" step="0.01" required value={expense.amount} onChange={e=>setExpense(v=>({...v,amount:e.target.value}))}/></label><label>Payment method<select value={expense.paymentMethod} onChange={e=>setExpense(v=>({...v,paymentMethod:e.target.value}))}><option>CASH</option><option>UPI</option><option>CARD</option><option>BANK_TRANSFER</option></select></label><label className="wide">Description<input value={expense.description} onChange={e=>setExpense(v=>({...v,description:e.target.value}))}/></label><label className="wide">Reference number<input value={expense.referenceNo} onChange={e=>setExpense(v=>({...v,referenceNo:e.target.value}))}/></label></div><button className="p5-primary" disabled={busy}>Save expense & post journal</button></form>
      <div className="p5-card"><div className="p5-card-head"><div><h3>Expense register</h3><p>{expenses.length} entries</p></div><strong>{money(expenseTotal)}</strong></div><div className="p5-table-wrap"><table><thead><tr><th>Date</th><th>Expense</th><th>Category</th><th>Amount</th><th>Method</th></tr></thead><tbody>{expenses.map(x=><tr key={x.id}><td>{x.date}</td><td><b>{x.expenseNo}</b><small>{x.description}</small></td><td>{x.category}</td><td>{money(x.amount)}</td><td>{x.paymentMethod}</td></tr>)}</tbody></table>{!expenses.length&&<div className="p5-empty">No expenses recorded yet.</div>}</div></div>
    </div>}
    {tab==="accounts"&&<div className="p5-layout">
      <form className="p5-card" onSubmit={submitAccount}><h3>Create ledger account</h3><p>Use a unique code. Account types control financial statement grouping.</p><label>Account code<input required value={account.code} onChange={e=>setAccount(v=>({...v,code:e.target.value.toUpperCase()}))} placeholder="OFFICE-EQUIPMENT"/></label><label>Account name<input required value={account.name} onChange={e=>setAccount(v=>({...v,name:e.target.value}))} placeholder="Office Equipment"/></label><label>Account type<select value={account.type} onChange={e=>setAccount(v=>({...v,type:e.target.value}))}>{["ASSET","LIABILITY","EQUITY","INCOME","EXPENSE"].map(x=><option key={x}>{x}</option>)}</select></label><button className="p5-primary" disabled={busy}>Save account</button></form>
      <div className="p5-card"><h3>Chart of accounts</h3><div className="p5-table-wrap"><table><thead><tr><th>Code</th><th>Account</th><th>Type</th><th>Source</th></tr></thead><tbody>{accounts.map(a=><tr key={a.code}><td><b>{a.code}</b></td><td>{a.name}</td><td><span className="p5-tag">{a.type}</span></td><td>{a.system?"System":"Custom"}</td></tr>)}</tbody></table></div></div>
    </div>}
    {tab==="journals"&&<div className="p5-layout">
      <form className="p5-card" onSubmit={submitJournal}><h3>Post balanced journal voucher</h3><p>Debit and credit amounts must match exactly.</p><label>Date<input type="date" value={journal.date} onChange={e=>setJournal(v=>({...v,date:e.target.value}))}/></label><label>Memo<input value={journal.memo} onChange={e=>setJournal(v=>({...v,memo:e.target.value}))}/></label><label>Debit account<select value={journal.debitAccount} onChange={e=>setJournal(v=>({...v,debitAccount:e.target.value}))}>{accounts.map(a=><option key={a.code} value={a.code}>{a.code} · {a.name}</option>)}</select></label><label>Credit account<select value={journal.creditAccount} onChange={e=>setJournal(v=>({...v,creditAccount:e.target.value}))}>{accounts.map(a=><option key={a.code} value={a.code}>{a.code} · {a.name}</option>)}</select></label><label>Amount (₹)<input type="number" min="0.01" step="0.01" required value={journal.amount} onChange={e=>setJournal(v=>({...v,amount:e.target.value}))}/></label><button className="p5-primary" disabled={busy}>Post journal</button></form>
      <div className="p5-card"><h3>Journal register</h3><div className="p5-table-wrap"><table><thead><tr><th>Date</th><th>Voucher</th><th>Memo</th><th>Debit</th><th>Credit</th></tr></thead><tbody>{journals.map(j=><tr key={j.id}><td>{j.date}</td><td><b>{j.journalNo}</b></td><td>{j.memo}</td><td>{money(j.debit)}</td><td>{money(j.credit)}</td></tr>)}</tbody></table>{!journals.length&&<div className="p5-empty">No journal entries yet.</div>}</div></div>
    </div>}
    {tab==="reports"&&<div className="p5-card"><div className="p5-period"><label>From<input type="date" value={period.from} onChange={e=>setPeriod(v=>({...v,from:e.target.value}))}/></label><label>To / As of<input type="date" value={period.to} onChange={e=>setPeriod(v=>({...v,to:e.target.value}))}/></label><button className="p5-primary" onClick={runReports} disabled={busy}>{busy?"Generating…":"Generate reports"}</button></div>
      <div className="p5-report-grid">{[[ "Profit & Loss",pl?money(pl.netProfit):"—","Income",pl?money(pl.income):"—","Expenses",pl?money(pl.expenses):"—"],["Balance Sheet",bs?money(bs.assets):"—","Assets",bs?money(bs.assets):"—","Liabilities + Equity",bs?money(bs.liabilitiesAndEquity):"—"],["Cash Flow",cf?money(cf.cashAndBankMovement):"—","Period",cf?`${cf.from} to ${cf.to}`:"—","Cash & bank movement","Net movement"]].map((r,i)=><div className="p5-report" key={r[0]}><span>{r[0]}</span><strong>{r[1]}</strong><small>{r[2]}: {r[3]}</small><small>{r[4]}: {r[5]}</small></div>)}</div>
      {pl&&<div className="p5-statement"><h3>Profit & Loss details</h3>{pl.accounts.map(a=><div key={a.code}><span>{a.code} · {a.name}</span><b>{money(a.balance)}</b></div>)}</div>}
      {bs&&<div className="p5-statement"><h3>Balance Sheet check</h3><div><span>Assets</span><b>{money(bs.assets)}</b></div><div><span>Liabilities + Equity</span><b>{money(bs.liabilitiesAndEquity)}</b></div><div><span>Difference (must be zero after opening balances)</span><b>{money(bs.difference)}</b></div></div>}
      <p className="p5-note">Statements use posted journal entries only. Existing POS sales, purchase and supplier/customer ledgers are not automatically posted into the general ledger yet; opening balances and integrations are still required for complete statutory books.</p>
    </div>}
    {tab==="gst"&&<div className="p5-gst">
      <div className="p5-card"><h3>GST period summary</h3><div className="p5-period"><label>From<input type="date" value={period.from} onChange={e=>setPeriod(v=>({...v,from:e.target.value}))}/></label><label>To<input type="date" value={period.to} onChange={e=>setPeriod(v=>({...v,to:e.target.value}))}/></label><button className="p5-primary" onClick={async()=>{try{setGst(await getGstPeriodSummary(period));}catch(e){onNotice(e.response?.data?.message||"GST summary unavailable.");}}}>Refresh summary</button></div>{gst&&<div className="p5-report-grid">{[["Taxable value",gst.summary.taxable_value],["CGST",gst.summary.cgst],["SGST",gst.summary.sgst],["IGST",gst.summary.igst],["Total tax",gst.summary.total_tax],["Invoice total",gst.summary.invoice_total]].map(([k,v])=><div className="p5-report" key={k}><span>{k}</span><strong>{money(v)}</strong></div>)}</div>}</div>
      <div className="p5-layout"><form className="p5-card" onSubmit={submitRate}><h3>HSN / SAC tax rate</h3><label>HSN / SAC code<input required value={rate.hsnSac} onChange={e=>setRate(v=>({...v,hsnSac:e.target.value}))}/></label><label>Description<input value={rate.description} onChange={e=>setRate(v=>({...v,description:e.target.value}))}/></label><label>GST rate (%)<input type="number" min="0" max="100" step="0.01" required value={rate.gstRate} onChange={e=>setRate(v=>({...v,gstRate:e.target.value}))}/></label><button className="p5-primary" disabled={busy}>Save HSN/SAC rate</button></form>
      <div className="p5-card"><h3>HSN / SAC rates</h3><div className="p5-table-wrap"><table><thead><tr><th>Code</th><th>Description</th><th>GST</th></tr></thead><tbody>{hsn.map(x=><tr key={x.hsnSac}><td>{x.hsnSac}</td><td>{x.description}</td><td>{x.gstRate}%</td></tr>)}</tbody></table></div></div></div>
      <div className="p5-layout"><form className="p5-card" onSubmit={submitNote}><h3>GST credit / debit note draft</h3><label>GST invoice<select required value={note.invoiceNo} onChange={e=>setNote(v=>({...v,invoiceNo:e.target.value}))}><option value="">Select GST invoice</option>{gstInvoices.map(i=><option key={i.invoiceNo} value={i.invoiceNo}>{i.invoiceNo}</option>)}</select></label><label>Note type<select value={note.type} onChange={e=>setNote(v=>({...v,type:e.target.value}))}><option value="CREDIT">Credit note</option><option value="DEBIT">Debit note</option></select></label><label>Date<input type="date" value={note.date} onChange={e=>setNote(v=>({...v,date:e.target.value}))}/></label><label>Reason<input value={note.reason} onChange={e=>setNote(v=>({...v,reason:e.target.value}))}/></label><div className="p5-fields"><label>Taxable value<input type="number" min="0" step="0.01" required value={note.taxableValue} onChange={e=>setNote(v=>({...v,taxableValue:e.target.value}))}/></label><label>Tax amount<input type="number" min="0" step="0.01" required value={note.taxAmount} onChange={e=>setNote(v=>({...v,taxAmount:e.target.value}))}/></label></div><button className="p5-primary" disabled={busy}>Save note draft</button></form>
      <div className="p5-card"><h3>GST invoice register & print</h3><div className="p5-table-wrap"><table><thead><tr><th>Invoice</th><th>Taxable</th><th>Tax</th><th>Total</th><th></th></tr></thead><tbody>{gstInvoices.map(i=><tr key={i.invoiceNo}><td>{i.invoiceNo}</td><td>{money(i.taxableValue)}</td><td>{money(i.totalTax)}</td><td>{money(i.invoiceTotal)}</td><td><button className="p5-link" onClick={()=>printGstInvoice(i)}>Print</button></td></tr>)}</tbody></table></div></div></div>
      <div className="p5-card"><h3>Credit / debit note register</h3><div className="p5-table-wrap"><table><thead><tr><th>Note</th><th>Type</th><th>Invoice</th><th>Date</th><th>Total</th><th>Status</th></tr></thead><tbody>{notes.map(n=><tr key={n.noteNo}><td>{n.noteNo}</td><td>{n.type}</td><td>{n.invoiceNo}</td><td>{n.date}</td><td>{money(n.totalAmount)}</td><td>{n.status}</td></tr>)}</tbody></table>{!notes.length&&<div className="p5-empty">No GST notes created.</div>}</div></div>
      <p className="p5-note">GST period summary is based on GST tax invoices saved in this application. It is a preparation aid, not a validated GSTR-1 / GSTR-3B filing or government portal submission.</p>
    </div>}
  </section>;
}
