import {EllipsisVertical,Eye,Undo2} from "lucide-react";
import {useEffect,useRef,useState} from "react";
import {getSalesReturns} from "../Services/ErpService";
import {createPortal} from "react-dom";
import {dated,downloadDocument,headers,invoiceDocument,money,printDocument,shareDocument} from "../Services/invoiceDocuments";
import "./InvoiceActions.css";

function positionFor(button){
  const {right,bottom,top}=button.getBoundingClientRect();
  const width=innerWidth>1024?96:120;
  const height=Math.min(innerWidth>1024?74:92,innerHeight-16);
  return {left:Math.max(8,Math.min(right-width+8,innerWidth-width-8)),
    top:Math.max(8,Math.min(bottom+height+8>innerHeight?top-height:bottom+4,innerHeight-height-8))};
}

export function InvoiceActions({view,startReturn,disabled}){
  const [position,setPosition]=useState(null);
  const anchor=useRef(null),menu=useRef(null);
  const open=!!position;
  useEffect(()=>{
    if(!open)return;
    function dismiss(e){
      if(!menu.current?.contains(e.target)&&!anchor.current?.contains(e.target))setPosition(null);
    }
    function escape(e){
      if(e.key==="Escape"){setPosition(null);anchor.current.focus()}
    }
    function align(){setPosition(positionFor(anchor.current))}
    document.addEventListener("pointerdown",dismiss);
    document.addEventListener("focusin",dismiss);
    document.addEventListener("scroll",align,true);
    window.addEventListener("resize",align);
    document.addEventListener("keydown",escape);
    return ()=>{
      document.removeEventListener("pointerdown",dismiss);
      document.removeEventListener("focusin",dismiss);
      document.removeEventListener("scroll",align,true);
      window.removeEventListener("resize",align);
      document.removeEventListener("keydown",escape);
    };
  },[open]);
  function choose(action){
    setPosition(null);
    action();
  }
  return <><button className="bill-actions" ref={anchor} aria-label="Invoice actions" aria-expanded={open}
    onClick={()=>setPosition(open?null:positionFor(anchor.current))}><EllipsisVertical size={17}/></button>
    {open&&createPortal(<div className="pos-action-menu" style={position} ref={menu}>
      <button autoFocus onClick={()=>choose(view)}><Eye size={16}/>View</button>
      <button disabled={disabled} onClick={()=>choose(startReturn)}><Undo2 size={16}/>Return</button>
    </div>,document.body)}</>;
}

export function ReturnInvoice({bill,credit,store,close}){
  const ref=useRef(null);
  useEffect(()=>{ref.current.showModal()},[]);
  const [saved,setSaved]=useState(credit);
  const [error,setError]=useState("");
  useEffect(()=>{
    if(credit.createdAt)return;
    getSalesReturns().then(records=>{
      const record=records.find(r=>r.returnNo===credit.returnNo);
      if(!record)throw new Error("Return record unavailable");
      setSaved(record);
    }).catch(()=>setError("Return saved. Reopen it from return history to verify the timestamp before printing."));
  },[credit]);
  const doc=invoiceDocument(bill,store,saved);
  return <dialog className="rf-dialog" aria-label="Return invoice" ref={ref} onCancel={close}>
    <header><h2>Return invoice</h2><button className="btn-light" onClick={close}>Close</button></header>
    <section className="credit-sheet">
      <h3>{doc.store.name}</h3><p>{[doc.store.address,doc.store.phone,doc.store.gstin].filter(Boolean).join(" · ")}</p>
      <strong>{doc.invoice}</strong><p>{doc.date} IST · Original invoice {doc.original}</p>
      <b>{doc.customer}</b> {doc.phone}
      <div className="table-wrap"><table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead>
        <tbody>{doc.items.map((row,i)=><tr key={i}>{row.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div>
      <p>{doc.method} · {doc.reason||"No reason recorded"}</p>
      {doc.totals.map(([key,value])=><div className="credit-line" key={key}><span>{key}</span><b>{money(value)}</b></div>)}
    </section>
    {error&&<p role="alert">{error}</p>}
    {saved.createdAt&&<footer>
      <button className="btn-primary" onClick={()=>downloadDocument(doc)}>Download Invoice</button>
      <button className="btn-light" onClick={()=>printDocument(doc)}>Print Invoice</button>
      <button className="btn-light" onClick={()=>printDocument(doc,true)}>Thermal Print</button>
      <button className="btn-light" onClick={()=>shareDocument(doc)}>Share on WhatsApp</button>
    </footer>}
  </dialog>;
}

export function ReturnHistory({rows,bills,view,openCredit}){
  const [query,setQuery]=useState("");
  const matches=rows.filter(r=>[r.returnNo,r.invoiceNo,r.customer,...r.items.map(i=>i.productName)].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  return <section className="panel credit-list"><h3>Return history</h3>
    <input type="search" placeholder="Search returns, invoices or customers" value={query} onChange={e=>setQuery(e.target.value)}/>
    {matches.length?<div className="table-wrap"><table><thead><tr>
      <th>Return invoice</th><th>Original invoice</th><th>Customer</th><th>Products</th><th>Refund</th><th>Actions</th>
    </tr></thead><tbody>{matches.map(r=>{
      const bill=bills.find(i=>i.invoiceNo===r.invoiceNo);
      return <tr key={r.returnNo}><td><b>{r.returnNo}</b><small>{dated(r.createdAt)}</small></td>
        <td><button className="link-action" disabled={!bill} onClick={()=>view(bill)}>{r.invoiceNo}</button></td>
        <td>{r.customer}</td><td>{r.items.map((i,index)=><div key={index}>{i.productName} × {i.quantity}</div>)}</td>
        <td>{money(r.refundAmount)}<small>{r.refundMethod}</small></td>
        <td><button className="btn-light" onClick={()=>openCredit(bill||{invoiceNo:r.invoiceNo},r)}>View</button></td></tr>;
    })}</tbody></table></div>:<p className="empty-state">No matching returns.</p>}
  </section>;
}
