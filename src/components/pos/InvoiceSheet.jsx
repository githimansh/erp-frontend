import {useRef,useState,useLayoutEffect} from "react";
import {MapPin,Phone,Mail,Landmark} from "lucide-react";
import {money} from "../../Services/invoiceDocuments";
import "./InvoiceSheet.css";

function Box({title,children}){
  return <div className="is-box"><strong>{title}</strong><div>{children}</div></div>;
}

export default function InvoiceSheet({invoice,customer,dateText,format}){
  const container=useRef(null);
  const [scale,setScale]=useState(1);
  const width=format==="a5"?560:format==="80mm"?286:202;
  useLayoutEffect(()=>{
    const observer=new ResizeObserver(([entry])=>setScale(Math.min(1,entry.contentRect.width/width)));
    observer.observe(container.current);
    return ()=>observer.disconnect();
  },[width]);
  const store=invoice.store||{};
  const gst=invoice.includeGst;
  const total=Number(invoice.grandTotal);
  const paid=Number(invoice.paidAmount??total);
  const due=Number(invoice.dueAmount??Math.max(0,total-paid));
  const payment=(invoice.paymentMethod||"-").replaceAll("_"," ");
  const amount=n=>Number(n||0).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
  const name=store.name||"My Retail Store";
  return <div className="is-frame" ref={container}>
    <div style={{width,zoom:scale,margin:"auto"}}>
      <article id="retailflow-print-invoice" className="is-sheet" data-format={format}>
        <div className="is-head">
          <div>
            <div className="is-brand">
              {store.logo&&<img src={store.logo} alt=""/>}
              <div><b>{name}</b>{store.tagline&&<div>{store.tagline}</div>}</div>
            </div>
            {store.address&&<div><MapPin/>{store.address}</div>}
            <div>{store.phone&&<><Phone/>{store.phone}</>} {store.email&&<><Mail/>{store.email}</>}</div>
            {gst&&store.gstin&&<div><Landmark/><b>GSTIN:</b> {store.gstin}</div>}
          </div>
          <div>
            <strong>{gst?"TAX INVOICE":"SALES INVOICE"}</strong>
            <div>Invoice No. : <b>{invoice.invoiceNo}</b></div>
            <div>Invoice Date : {dateText}</div>
            <div>Invoice Type : Original for Recipient</div>
          </div>
        </div>
        <div className="is-info">
          <Box title="Invoice Details">
            <div>Payment Method : <b>{payment}</b></div>
            <div>Payment Status : <b>{due<=0?"Paid":paid>0?"Partially paid":"Unpaid"}</b></div>
          </Box>
          <Box title="Supply Details">
            <div>{gst?"GST Invoice":"Non-GST Invoice"}</div>
            <div>Place of Supply : {invoice.placeOfSupply||"\u2014"}</div>
          </Box>
          <Box title="Bill To">
            <b>{customer.name||"Walk-in Customer"}</b>
            <div>{customer.address}</div>
            <div>Mobile: {customer.phone||"\u2014"}</div>
            {gst&&<div>Customer GSTIN: {customer.gstin||"\u2014"}</div>}
          </Box>
          <Box title="Customer Contact">
            <div><b>Email:</b> {customer.email||"\u2014"}</div>
            <div><b>Invoice Date:</b> {dateText}</div>
            <div><b>Payment:</b> {payment}</div>
          </Box>
        </div>
        <table><thead><tr>
          <th>No.</th><th>Product / Service</th>{gst&&<th className="is-code">HSN/SAC</th>}
          <th>Qty</th><th>Rate (&#8377;)</th>{gst&&<th>GST</th>}<th>Amount (&#8377;)</th>
        </tr></thead>
        <tbody>{invoice.items.map((item,i)=>{
          const rate=item.unitPrice??item.rate??0;
          return <tr key={i}>
            <td>{i+1}</td><td>{item.productName||item.name}</td>
            {gst&&<td className="is-code">{item.hsnCode||item.hsn||item.sacCode||"\u2014"}</td>}
            <td>{item.quantity}</td><td>{amount(rate)}</td>
            {gst&&<td>{Number(item.gstRate||0)}%<small>({amount(item.taxAmount)})</small></td>}
            <td>{amount(item.lineTotal??rate*item.quantity+Number(item.taxAmount||0))}</td>
          </tr>;
        })}</tbody></table>
        <div className="is-summary">
          <div><b>Amount in Figures</b><strong>{money(total)}</strong>
            <div><b>Amount Payable</b> (in INR)</div><strong>{money(total)}</strong>
          </div>
          <div>
            <div>Subtotal<b>{money(invoice.subtotal)}</b></div>
            <div>Discount<b>{invoice.discount>0?"\u2212 ":""}{money(invoice.discount||0)}</b></div>
            {gst&&<div>Total GST<b>{money(invoice.taxTotal||0)}</b></div>}
            <div>Grand Total<b>{money(total)}</b></div>
            <div>Amount Paid<b>{money(paid)}</b></div>
            <div>Balance Due<b>{money(due)}</b></div>
          </div>
        </div>
        <div className="is-end">
          <div><b>Terms &amp; Conditions</b>
            <ol><li>Goods once sold will be returned or exchanged as per store policy.</li>
              <li>Please retain this invoice for future reference.</li>
              <li>Any applicable warranty is subject to the manufacturer's terms.</li>
              <li>Thank you for shopping with us!</li></ol></div>
          <div>{store.signature&&<img src={store.signature} alt=""/>}<b>Authorised Signatory</b>{name}</div>
        </div>
        <div className="is-foot">This is a computer-generated invoice.</div>
      </article>
    </div>
  </div>;
}
