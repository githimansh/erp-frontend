const DAY=86400000;
export const periods=["Today","Yesterday","Last 7 Days","Last 30 Days","This Month","Last Month","Custom Range"];
export const inIndia=value=>new Date(new Date(value).getTime()+19800000).toISOString().slice(0,10);
const shift=(date,n)=>new Date(Date.parse(date)+n*DAY).toISOString().slice(0,10);
export function rangeFor(period,today,custom){
  const first=today.slice(0,8)+"01";
  const end=shift(first,-1);
  if(period==="Custom Range")return custom;
  if(period==="Last Month")return [end.slice(0,8)+"01",end];
  if(period==="This Month")return [first,today];
  if(period==="Yesterday")return [shift(today,-1),shift(today,-1)];
  return [shift(today,period==="Last 7 Days"?-6:period==="Last 30 Days"?-29:0),today];
}
export const money=value=>Number(value).toLocaleString("en-IN",{style:"currency",currency:"INR"});
export const isLow=p=>Number(p.data?.stock||0)<=Number(p.data?.reorderLevel||0);
export function aggregate(data,[start,end]){
  const count=Math.round((Date.parse(end)-Date.parse(start))/DAY)+1;
  const previous=shift(start,-count);
  const totals=new Map();
  let sales=0,priorSales=0,priorOrders=0;
  let orderCount=0;
  for(const invoice of data.invoices){
    if(!Number.isFinite(Date.parse(invoice.createdAt)))continue;
    const date=inIndia(invoice.createdAt);
    if(date<previous||date>end)continue;
    const amount=Number(invoice.grandTotal||0);
    if(date<start){priorSales+=amount;priorOrders++;continue}
    orderCount++;
    totals.set(date,(totals.get(date)||0)+amount);
    sales+=amount;
  }
  const expenses=data.expenses.reduce((n,e)=>e.date>=start&&e.date<=end?n+Number(e.amount):n,0);
  const trend=Array.from({length:count},(_,i)=>{
    const date=shift(start,i);
    return {date,sales:totals.get(date)||0};
  });
  return {...data.overview,salesToday:sales,ordersToday:orderCount,expenses,priorSales,priorOrders,
    trend,range:start+" to "+end+" IST"};
}
