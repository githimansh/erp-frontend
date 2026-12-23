import ApiImage from '../ApiImage.jsx'
import {useState,useEffect,useMemo,useId,createElement} from "react";
import {CalendarDays,Wallet,FileText,ImageDown,ShoppingCart,ReceiptText,Box,Boxes,ChartNoAxesColumn,ArrowRight,ChevronRight,Zap,TriangleAlert,Users,ArrowUp,ArrowDown,Package,CalendarRange} from "lucide-react";
import {aggregate,periods,rangeFor,inIndia,money,isLow} from "./dashboardData";
import SalesChart from "./SalesChart";
import StoreArt from "./StoreArt";
import "./Dashboard.css";

const shortDate=new Intl.DateTimeFormat("en-IN",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit",hour12:true,timeZone:"Asia/Kolkata"});
const workflows=[["POS Billing",ShoppingCart,"pos","blue"],["Add Product",Box,"products","purple"],["Add Customer",Users,"customers","green"],["Record Expense",Wallet,"expenses","red"]];
function StatTile({label,icon,color,value,note,change,series}){
  const id=useId();
  return <article className={"rf-tile "+color+(String(value).length>9?" long-value":"")}>
    <span className="rf-symbol">{createElement(icon,{size:24})}</span>
    <div><span>{label}</span><strong>{value}</strong><small>{change!=null&&<b className={change<0?"negative":""}>
      {change<0?<ArrowDown size={13}/>:<ArrowUp size={13}/>}{Math.abs(change)}%</b>}{note}</small></div>
    <svg aria-hidden="true" className="rf-spark" viewBox="0 0 48 30">
      <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor="currentColor" stopOpacity=".23"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>
      <path d={series+" L47 30H1Z"} fill={"url(#"+id+")"}/>
      <path d={series} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  </article>;
}
function Header({icon,title,subtitle,children}){
  return <header><div>{createElement(icon,{size:22})}<div><strong>{title}</strong><small>{subtitle}</small></div></div>{children}</header>;
}
function ProductImage({data}){
  const [failed,setFailed]=useState(false);
  const image=data.imageUrl||data.image;
  return image&&!failed?<ApiImage src={image} alt="" onError={()=>setFailed(true)}/>:<Package size={19}/>;
}
function comparison(value,previous){
  if(!previous)return value?null:0;
  return Math.round((value/previous-1)*1000)/10;
}
function choose(choices,current,set,label){
  return <select aria-label={label} value={current} onChange={e=>set(e.target.value)}>
    {choices.map(option=><option key={option}>{option}</option>)}
  </select>;
}
export default function BusinessDashboard({data,products,loading,error,retry,go,pdf,png,user}){
  const [today,setToday]=useState(()=>inIndia(Date.now()));
  useEffect(()=>{
    const interval=setInterval(()=>setToday(inIndia(Date.now())),30000);
    return ()=>clearInterval(interval);
  },[]);
  const [period,setPeriod]=useState("Today");
  const [chart,setChart]=useState("Last 7 Days");
  const [custom,setCustom]=useState([today,today]);
  const [from,to]=rangeFor(period,today,custom);
  const valid=!!from&&!!to&&from<=to&&to.length===10&&from.length===10;
  const [a,b]=chart==="Selected Range"?[from,to]:rangeFor(chart,today,custom);
  const overview=useMemo(()=>data&&valid?aggregate(data,[from,to]):null,[data,from,to,valid]);
  const graph=useMemo(()=>data&&valid?aggregate(data,[a,b]):null,[data,a,b,valid]);
  const latest=useMemo(()=>[...(data?.invoices||[])]
    .filter(r=>Number.isFinite(Date.parse(r.createdAt)))
    .sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt)).slice(0,4),[data]);
  const low=useMemo(()=>products.filter(isLow),[products]);
  const hour=new Date(Date.now()+19800000).getUTCHours();
  const greeting=hour<12?"Morning":hour<17?"Afternoon":"Evening";
  const ready=overview&&!loading&&!error;
  const params={...overview,productCount:data?.overview?.productCount??products.length};
  const diffSales=comparison(overview?.salesToday,overview?.priorSales);
  const diffOrders=comparison(overview?.ordersToday,overview?.priorOrders);
  return <div className="rf-home">
    <div className="rf-welcome"><span><CalendarDays size={37}/></span>
      <div><h1>Good {greeting}, {user} <span>👋</span></h1><p>Here's what's happening in your store today.</p></div><StoreArt/>
    </div>
    <div className="rf-toolbar">
      {choose(periods,period,value=>{setPeriod(value);setChart("Selected Range")},"Dashboard period")}
      <div className="rf-date"><CalendarRange size={16}/>{period==="Custom Range"?<>
        <input type="date" aria-label="Start date" value={from} onChange={e=>setCustom([e.target.value,to])}/> to
        <input type="date" aria-label="End date" value={to} onChange={e=>setCustom([from,e.target.value])}/></>:from+" to "+to+" IST"}</div>
      <div className="rf-expense"><Wallet size={17}/>Expenses: <b>{ready?money(overview.expenses):"—"}</b></div>
      <div className="rf-exports">
        <button disabled={!ready} onClick={()=>pdf(params,products)}><FileText/>Download PDF</button>
        <button disabled={!ready} onClick={()=>png(params,products)}><ImageDown/>Download PNG</button>
        <button onClick={()=>go("createBilling")}><ShoppingCart/>New Sale</button>
      </div>
    </div>
    {!valid?<div className="rf-panel" role="alert">Choose a valid start and end date in chronological order.</div>:error?
      <div className="rf-panel" role="alert">{error} <button onClick={retry}>Retry</button></div>:!ready?
      <div className="rf-panel" role="status">Loading dashboard…</div>:<>
      <div className="rf-kpis">
        <StatTile label="Period Sales" icon={ShoppingCart} color="green" value={money(overview.salesToday)} change={diffSales} note={diffSales==null?"No previous sales":"vs previous period"} series="M1 25Q10 12 17 16T33 12L47 2"/>
        <StatTile label="Period Orders" icon={ReceiptText} color="purple" value={overview.ordersToday} change={diffOrders} note={diffOrders==null?"No previous orders":"vs previous period"} series="M1 25Q10 11 18 16T33 12L47 2"/>
        <StatTile label="Products" icon={Box} color="blue" value={params.productCount} note="Active product catalog" series="M1 24C12 22 14 12 21 16S35 10 47 3"/>
        <StatTile label="Low Stock Items" icon={Boxes} color="red" value={low.length} note="At or below reorder level" series="M1 24Q11 11 17 16T33 14L47 2"/>
      </div>
      <div className="rf-middle">
        <section className="rf-panel"><Header icon={ChartNoAxesColumn} title="Sales Performance" subtitle="Daily recorded sales in this period.">
          {choose([...periods.slice(0,-1),"Selected Range"],chart,setChart,"Chart period")}
        </Header><SalesChart points={graph.trend}/></section>
        <section className="rf-panel"><Header icon={Zap} title="Quick Actions" subtitle="Jump into common workflows."/>
          <div className="rf-quick">{workflows.map(([title,icon,key,color])=><button key={key} className={color} onClick={()=>go(key,"",key==="products"||key==="customers")}>
            <span className="rf-symbol">{createElement(icon,{size:20})}</span>{title}<ChevronRight size={17}/>
          </button>)}</div>
        </section>
      </div>
      <div className="rf-bottom">
        <section className="rf-panel"><Header icon={TriangleAlert} title="Low Stock Alerts" subtitle="Products at or below their reorder level.">
          <button onClick={()=>go("inventory")}>View Inventory <ArrowRight/></button></Header>
          <div className="rf-scroll"><table><thead><tr><th>Product</th><th>Stock</th><th>Reorder Level</th><th>Status</th></tr></thead>
            <tbody>{low.slice(0,4).map(({id,data:p})=><tr key={id}><td><div><ProductImage data={p}/>{p.name||"Unnamed product"}</div></td>
              <td className={Number(p.stock)>0?"":"rf-red"}>{p.stock??0}</td><td>{p.reorderLevel??0}</td>
              <td><span className="red">{Number(p.stock)>0?"Low Stock":"Out of Stock"}</span></td></tr>)}</tbody></table></div>
          {!low.length&&<p>{products.length?"All products are above reorder level.":"No products yet."}</p>}
        </section>
        <section className="rf-panel"><Header icon={ReceiptText} title="Recent Sales" subtitle="Latest invoices from your POS billing activity.">
          <button onClick={()=>go("sales")}>View All Sales <ArrowRight/></button></Header>
          <div className="rf-scroll"><table><thead><tr><th>Invoice</th><th>Customer</th><th>Amount</th><th>Payment</th><th>Date</th></tr></thead>
            <tbody>{latest.map(r=><tr key={r.invoiceNo}><td><button onClick={()=>go("pos",r.invoiceNo)}>{r.invoiceNo}</button></td><td>{r.customer||"Walk-in Customer"}</td>
              <td><b>{money(r.grandTotal)}</b></td><td><span className={r.paymentMethod==="CASH"?"green":r.paymentMethod==="UPI"?"purple":"blue"}>{{CASH:"Cash",CARD:"Card"}[r.paymentMethod]||r.paymentMethod||"—"}</span></td>
              <td>{shortDate.format(new Date(r.createdAt))}</td></tr>)}</tbody></table></div>
          {!latest.length&&<p>No invoices yet.</p>}
        </section>
      </div>
    </>}
  </div>;
}
