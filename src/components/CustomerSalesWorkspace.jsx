import {ReturnHistory} from "./InvoiceActions";
import ReturnDialog from "./ReturnDialog";
import { useEffect, useState } from "react";
import { createGstTaxInvoice, getGstTaxInvoices, getModuleRecords, getPosInvoices, getSalesReturns } from "../Services/ErpService";
import "./CustomerSalesWorkspace.css";

const money = value => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Number(value || 0));

export default function CustomerSalesWorkspace({ view, openCredit, onNotice = () => {} }) {
  const [tab, setTab] = useState("returns");
  const [invoices, setInvoices] = useState([]), [customers, setCustomers] = useState([]), [returns, setReturns] = useState([]), [gstInvoices, setGstInvoices] = useState([]);
  const [busy, setBusy] = useState(false);
  const [selected,select]=useState(null);
  const [gstForm, setGstForm] = useState({ invoiceNo: "", sellerGstin: "", buyerGstin: "", placeOfSupply: "", supplyType: "INTRA" });
  const bills=invoices.map(i=>({...i,totalAmount:i.grandTotal,gstAmount:i.taxTotal,paymentStatus:i.paymentMethod,saleDate:i.createdAt}));

  const load = async () => {
    try {
      const [i, c, r, g] = await Promise.all([getPosInvoices(), getModuleRecords("customers"), getSalesReturns(), getGstTaxInvoices()]);
      setInvoices(i); setCustomers(c); setReturns(r); setGstInvoices(g);
    } catch (e) { onNotice(e.response?.data?.message || "Could not load sales workflow data. Check API and database migration."); }
  };
  useEffect(() => { load(); }, []);

  const submitGst = async e => { e.preventDefault(); setBusy(true); try { const r = await createGstTaxInvoice(gstForm); onNotice(`GST invoice prepared for ${r.invoice.invoiceNo}. Tax: ${money(r.invoice.totalTax)}`); await load(); } catch (e2) { onNotice(e2.response?.data?.message || "Could not create GST invoice."); } finally { setBusy(false); } };

  return <section className="p4-workspace">
    <div className="p4-heading"><h1>Returns &amp; Refunds</h1><button className="btn-light" onClick={load}>Refresh</button></div>
    <div className="p4-tabs">{["returns","gst"].map(t=><button key={t} className={tab===t?"active":""} onClick={()=>setTab(t)}>{t==="returns"?"Sales returns":"GST invoices"}</button>)}</div>
    {tab==="returns"&&<div className="return-register">
      <label>Start a return<select value="" onChange={e=>select(bills.find(i=>i.invoiceNo===e.target.value))}>
        <option disabled value="">Select original invoice</option>
        {bills.map(b=><option key={b.invoiceNo} disabled={b.returnStatus==="Full"} value={b.invoiceNo}>{b.invoiceNo} / {b.customer}</option>)}
      </select></label>
      <ReturnHistory rows={returns} bills={bills} view={view} openCredit={openCredit}/>
      {selected&&<ReturnDialog invoice={selected} customers={customers} close={()=>select(null)}
        done={record=>{openCredit(selected,record);select(null);onNotice("Return processed successfully. "+record.returnNo);load()}}/>}
    </div>}
    {tab === "gst" && <div className="p4-grid"><form className="p4-card" onSubmit={submitGst}><h3>Prepare GST tax invoice</h3><p>Creates a tax breakup for an existing POS invoice. Intra-state splits GST into CGST/SGST; inter-state uses IGST.</p><label>POS invoice<select required value={gstForm.invoiceNo} onChange={e => setGstForm(v => ({ ...v, invoiceNo: e.target.value }))}><option value="">Select invoice</option>{invoices.map(i => <option key={i.invoiceNo} value={i.invoiceNo}>{i.invoiceNo} · {i.customer} · {money(i.grandTotal)}</option>)}</select></label><div className="p4-form-row"><label>Supply type<select value={gstForm.supplyType} onChange={e => setGstForm(v => ({ ...v, supplyType: e.target.value }))}><option value="INTRA">Intra-state (CGST + SGST)</option><option value="INTER">Inter-state (IGST)</option></select></label><label>Place of supply<input value={gstForm.placeOfSupply} onChange={e => setGstForm(v => ({ ...v, placeOfSupply: e.target.value }))} placeholder="State / code"/></label></div><label>Seller GSTIN<input value={gstForm.sellerGstin} onChange={e => setGstForm(v => ({ ...v, sellerGstin: e.target.value.toUpperCase() }))}/></label><label>Buyer GSTIN<input value={gstForm.buyerGstin} onChange={e => setGstForm(v => ({ ...v, buyerGstin: e.target.value.toUpperCase() }))}/></label><button className="p4-primary" disabled={busy}>Generate GST tax summary</button></form>
      <div className="p4-card"><h3>GST invoice register</h3><div className="p4-list">{gstInvoices.map(g => <div className="p4-list-row" key={g.invoiceNo}><div><b>{g.invoiceNo}</b><small>{g.supplyType} · {g.placeOfSupply || "Place of supply not set"}</small></div><div className="p4-money-stack"><strong>{money(g.invoiceTotal)}</strong><small>Tax {money(g.totalTax)}</small></div></div>)}{!gstInvoices.length && <div className="p4-empty">No GST tax summaries prepared yet.</div>}</div></div></div>}
  </section>;
}
