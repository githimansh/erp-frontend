import {useEffect,useRef,useState} from "react";
import {createSalesReturn,getSalesReturns} from "../Services/ErpService";
import {money,dated} from "../Services/invoiceDocuments";
import {quote} from "../Services/returnQuote";

export default function ReturnDialog({invoice,close,done,customers=[]}){
  const dialog=useRef(null),locked=useRef(false);
  const [method,setMethod]=useState("CASH");
  const [history,setHistory]=useState(null);
  const [qty,setQty]=useState({});
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  useEffect(()=>{
    dialog.current.showModal();
    getSalesReturns().then(rows=>setHistory(rows.filter(r=>r.invoiceNo===invoice.invoiceNo)))
      .catch(()=>setError("Unable to load return history. Reopen the invoice to retry."));
  },[invoice]);
  const {lines,selected,returned,remaining,applied,refund,valid}=quote(invoice,history||[],qty);
  async function submit(e){
    e.preventDefault();
    if(!history||locked.current||!valid)return;
    const fields=Object.fromEntries(new FormData(e.currentTarget));
    if(!window.confirm("Confirm return of "+money(refund/100)+"? Due reduction: "+money(applied/100)+". Payout: "+money((refund-applied)/100)+" via "+method+"."))return;
    locked.current=true;
    setBusy(true);
    setError("");
    try{
      const record=await createSalesReturn({
        invoiceNo:invoice.invoiceNo,...fields,
        items:selected.map(l=>({productId:l.productId,quantity:l.count,expectedReturned:l.prior}))
      });
      done({...record,customer:invoice.customer,reason:fields.reason});
    }catch(err){
      setError(err.response?.data?.message||"Unable to confirm the return. Check return history before trying again.");
      locked.current=false;
      setBusy(false);
    }
  }
  return <dialog className="rf-dialog" ref={dialog} onCancel={e=>busy?e.preventDefault():close()} aria-labelledby="return-title">
    <form onSubmit={submit}>
      <header><div><h2 id="return-title">Return items · {invoice.invoiceNo}</h2>
        <p>{dated(invoice.saleDate)} IST · {invoice.customer} · {invoice.customerPhone||"No mobile recorded"}</p></div>
        <button type="button" className="btn-light" disabled={busy} onClick={close}>Cancel</button></header>
      {history&&<>
        <div className="refund-metrics">
          <div>Original invoice<b>{money(invoice.totalAmount)}</b></div>
          <div>Previously returned<b>{money(returned/100)}</b></div>
          <div>Refundable balance<b>{money(remaining/100)}</b></div>
        </div>
        <div className="refund-lines">{lines.map(l=><article key={l.productId}>
          <div><strong>{l.productName}</strong>
            <p>Sold {l.quantity} × {money(l.unitPrice)} · GST {invoice.includeGst?l.gstRate:0}% ({money(l.taxAmount||0)})</p>
            <p>Discount {money(l.discount/100)} · Line total {money(l.total/100)}</p>
            <small>Returned {l.prior} · Available {l.left}</small>
          </div>
          <label>Return quantity<input type="number" aria-label={"Return "+l.productName} disabled={busy||!l.left} min="0" max={l.left} step="0.001"
             value={qty[l.productId]??""} placeholder="0" onChange={e=>setQty({...qty,[l.productId]:e.target.value})}/>
            {l.invalid?<span role="alert">Use 0 to {l.left}, up to 3 decimals.</span>:<b>{money(l.refund/100)}</b>}
          </label>
        </article>)}</div>
        <div className="refund-fields">
          <label>Return reason<input name="reason" maxLength="500" placeholder="Reason for this return"/></label>
          <label>Refund method<select name="refundMethod" value={method} onChange={e=>setMethod(e.target.value)}>
            {["CASH","UPI","CARD","BANK_TRANSFER",...(customers.length?["STORE_CREDIT"]:[])].map(m=><option key={m}>{m}</option>)}
          </select></label>
          {method==="STORE_CREDIT"&&<label>Customer<select required name="customerId"><option value="">Select customer</option>{customers.map(c=><option key={c.id} value={c.id}>{c.data.name}</option>)}</select></label>}
        </div>
      </>}
      {!history&&!error&&<p role="status">Checking previous returns…</p>}
      {error&&<p role="alert">{error}</p>}
      <footer><span aria-live="polite">Due reduction {money(applied/100)} · Payout {money((refund-applied)/100)}</span>
        <button className="btn-primary" disabled={busy||!history||!valid}>{busy?"Processing…":"Refund "+money(refund/100)}</button>
      </footer>
    </form>
  </dialog>;
}
