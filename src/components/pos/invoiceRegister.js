import {inIndia,rangeFor} from "../dashboard/dashboardData";

export const statuses=["No Return","Partial Return","Full Return"];
const cents=value=>Math.round(Number(value??0)*100);
const iso=date=>new Date(date).toISOString().slice(0,10);
const DAY=86400000;
export const validDates=([a,b])=>!!a&&!!b&&a<=b&&a.length===10&&b.length===10;

export function buildRegister(invoices,archives,returns){
  const history=new Map();
  for(const row of returns){
    if(!history.has(row.invoiceNo))history.set(row.invoiceNo,[]);
    history.get(row.invoiceNo).push(row);
  }
  const saved=new Map(archives.map(row=>[row.data?.invoiceNo,row.data]));
  return invoices.map(invoice=>{
    const {invoiceNo,returnStatus,items=[],createdAt,grandTotal,taxTotal,paymentMethod}=invoice;
    const archive=saved.get(invoiceNo);
    const bill={...archive,...invoice,items,customer:invoice.customer?.trim()||archive?.customer||"Walk-in Customer",
      customerPhone:invoice.customerPhone||archive?.customerPhone||"",saleDate:createdAt,
      totalAmount:grandTotal,gstAmount:taxTotal,paymentStatus:paymentMethod};
    const credits=history.get(invoiceNo)||[];
    const returned=credits.reduce((sum,r)=>sum+cents(r.refundAmount),0);
    const applied=credits.reduce((sum,r)=>sum+cents(r.dueApplied),0);
    const quantities=new Map();
    for(const record of credits)for(const line of record.items||[]){
      quantities.set(line.productId,(quantities.get(line.productId)||0)+Math.round(line.quantity*1000));
    }
    const full=returnStatus==="Full"||!!items.length&&items.every(i=>(quantities.get(i.productId)||0)>=Math.round(i.quantity*1000));
    return {bill,credits,returned,due:Math.max(0,cents(invoice.dueAmount)-applied),total:cents(grandTotal),
      day:Number.isFinite(Date.parse(createdAt))?inIndia(createdAt):"",
      status:full?2:credits.length||returnStatus==="Partial"?1:0};
  }).sort((a,b)=>(Date.parse(b.bill.saleDate)||0)-(Date.parse(a.bill.saleDate)||0));
}

export function filterRegister(register,query,period,custom,status,today){
  const all=period==="All Dates";
  const dates=all?rangeFor("Last 7 Days",today):rangeFor(period,today,custom);
  if(!validDates(dates))return null;
  const [from,to]=dates;
  const previous=iso(2*Date.parse(from)-Date.parse(to)-DAY);
  const term=query.trim().toLowerCase(),digits=term.replace(/\D/g,"");
  const rows=[];
  let total=0,returned=0,returnCount=0,due=0,currentCount=0,previousCount=0,currentSales=0,previousSales=0;
  for(const row of register){
    const {bill,day}=row;
    if(status!=="All Status"&&statuses[row.status]!==status)continue;
    if(term&&![bill.invoiceNo,bill.customer,bill.customerPhone].join(" ").toLowerCase().includes(term)
      &&!(digits&&/^[+\d() -]+$/.test(term)&&String(bill.customerPhone).replace(/\D/g,"").includes(digits)))continue;
    if(day>=previous&&day<from){previousCount++;previousSales+=row.total}
    if(day>=from&&day<=to){currentCount++;currentSales+=row.total}
    else if(!all)continue;
    rows.push(row);
    total+=row.total;
    returned+=row.returned;
    returnCount+=row.credits.length;
    due+=row.due;
  }
  return {rows,total,returned,returnCount,due,currentCount,previousCount,currentSales,previousSales,all};
}
