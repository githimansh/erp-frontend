// Use thousandths of a unit and cumulative rounding to match the server's partial refunds.
export const cents=n=>Math.round((Number(n)+Number.EPSILON)*100);
const units=n=>Math.round(Number(n)*1000);
export function quote(invoice,history,qty){
  const past=new Map();
  for(const record of history)for(const item of record.items)
    past.set(item.productId,(past.get(item.productId)||0)+units(item.quantity));
  const returned=history.reduce((n,r)=>n+cents(r.refundAmount),0);
  const remaining=cents(invoice.totalAmount)-returned;
  const outstanding=Math.max(0,cents(invoice.dueAmount||0)-history.reduce((n,r)=>n+cents(r.dueApplied||0),0));
  let running=0,allocated=0;
  const lines=invoice.items.map(item=>{
    const id=item.productId,sold=units(item.quantity),prior=past.get(id)||0;
    const count=Number(qty[id]||0),left=(sold-prior)/1000;
    const invalid=!Number.isFinite(count)||count<0||count>left||units(count)/1000!==count;
    running+=Number(item.unitPrice)*sold;
    const next=Number(invoice.subtotal)?Math.round(running*cents(invoice.discount)/(1000*invoice.subtotal)):0;
    const discount=next-allocated;
    allocated=next;
    const total=Number(item.lineTotal)*100-discount;
    const portion=n=>Math.round(total*n/sold+1e-8);
    const refund=invalid?0:portion(prior+units(count))-portion(prior);
    return {...item,prior:prior/1000,count,left,invalid,refund,discount,total};
  });
  const selected=lines.filter(l=>l.count>0);
  const refund=selected.reduce((sum,l)=>sum+l.refund,0);
  const applied=Math.min(refund,outstanding);
  const valid=selected.length>0&&!lines.some(l=>l.invalid)&&refund>=0&&refund<=remaining;
  return {lines,selected,returned,remaining,applied,refund,valid};
}
