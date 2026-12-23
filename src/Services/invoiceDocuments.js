import toast from "react-hot-toast";

export const money=value=>Number(value).toLocaleString("en-IN",{style:"currency",currency:"INR"});
export const dated=value=>value?new Date(value).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"}):"—";

export function invoiceDocument(bill,store,credit){
  const source=credit||bill;
  const invoice=credit?.returnNo||bill.invoiceNo;
  const total=Number(credit?.refundAmount??bill.totalAmount);
  return {
    title:credit?"Return invoice":bill.includeGst?"Tax invoice":"Sales invoice",invoice,
    store:bill.store||store,phone:bill.customerPhone,date:dated(credit?.createdAt||bill.saleDate),
    customer:bill.customer||credit?.customer||"Walk-in customer",
    original:credit?bill.invoiceNo:null,method:credit?.refundMethod||bill.paymentStatus,
    reason:credit?.reason,items:source.items.map(item=>[
      item.productName,String(item.quantity),money(item.unitPrice),
      item.taxAmount==null?"—":money(item.taxAmount),money(credit?item.refundAmount:item.lineTotal)
    ]),
    totals:credit?[["Return total",total],["Applied to due",credit.dueApplied||0],["Refund payout",credit.payout??total]]:
      [["Subtotal",bill.subtotal],["Discount",bill.discount],["GST",bill.gstAmount],["Total",total],["Paid",bill.paidAmount??total],["Due",bill.dueAmount||0]]
  };
}

export const headers=["Product","Qty","Rate","GST","Amount"];
export function documentLines(doc){
  return [
    doc.store.name,doc.store.address,doc.store.phone,doc.store.gstin&&"GSTIN "+doc.store.gstin,
    doc.title+" · "+doc.invoice,doc.date,doc.original&&"Original invoice "+doc.original,
    doc.customer,doc.phone,doc.method&&"Method: "+doc.method,doc.reason&&"Reason: "+doc.reason
  ].filter(Boolean);
}

export function shareDocument(doc){
  const digits=String(doc.phone||"").replace(/\D/g,"");
  const phone=digits.length===10?"91"+digits:digits;
  if(digits&&!/^\d{10,15}$/.test(phone))return toast.error("Check the customer's mobile number before sharing.");
  const text=[...documentLines(doc),...doc.items.map(row=>row[0]+" × "+row[1]+" · "+row[4]),
    ...doc.totals.map(([label,value])=>label+": "+money(value))].join("\n");
  window.open("https://wa.me/"+phone+"?text="+encodeURIComponent(text),"_blank","noopener,noreferrer");
}

export async function downloadDocument(doc){
  try{
    const [{jsPDF},{autoTable}]=await Promise.all([import("jspdf"),import("jspdf-autotable")]);
    const pdf=new jsPDF();
    const clean=s=>String(s).replaceAll("₹","INR ");
    pdf.setTextColor("#164fac").setFontSize(16).text(doc.title,15,18);
    const lines=pdf.setFontSize(10).splitTextToSize(documentLines(doc).map(clean).join("\n"),178);
    pdf.setTextColor("#192d49").text(lines,15,28);
    autoTable(pdf,{startY:34+lines.length*4.2,head:[headers],body:doc.items.map(row=>row.map(clean)),
      foot:doc.totals.map(([label,value])=>[{content:label,colSpan:4},clean(money(value))]),
      showFoot:"lastPage",headStyles:{fillColor:[22,79,172]},footStyles:{fillColor:[230,240,255],textColor:[18,41,72]}});
    pdf.save(doc.invoice+".pdf");
  }catch(error){toast.error("Could not generate invoice PDF. "+error.message)}
}

export function printDocument(doc,thermal=false){
  const popup=window.open("","_blank","width=820,height=740");
  if(!popup)return toast.error("Allow pop-ups to print invoices.");
  const page=popup.document;
  page.title=doc.invoice;
  function add(tag,text,parent=page.body){
    const element=page.createElement(tag);
    element.textContent=text;
    parent.appendChild(element);
    return element;
  }
  add("style","@page{margin:5mm}body{font:13px/1.5 Arial;color:#142238;overflow-wrap:anywhere;margin:auto;width:"+
    (thermal?"70mm;font-size:11px":"96%")+"}table{width:100%;border-collapse:collapse}th,td{padding:6px;text-align:left;border-bottom:1px solid #ccc}tr,p{break-inside:avoid}h2{font-size:16px}");
  add("h2",doc.title);
  documentLines(doc).forEach(line=>add("div",line));
  if(thermal){
    doc.items.forEach(row=>add("p",row[0]+" • "+row[1]+" × "+row[2]+" • GST "+row[3]+" • "+row[4]));
  }else{
    const table=add("table","");
    [headers,...doc.items].forEach((row,i)=>{
      const tr=add("tr","",table);
      row.forEach(cell=>add(i?"td":"th",cell,tr));
    });
  }
  doc.totals.forEach(([label,value])=>add("p",label+" · "+money(value)));
  popup.onafterprint=()=>popup.close();
  popup.focus();
  popup.print();
}
