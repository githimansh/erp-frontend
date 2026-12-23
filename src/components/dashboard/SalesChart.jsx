import {useId,useRef,useState,useEffect} from "react";
import {money} from "./dashboardData";

const label=date=>new Date(date+"T00:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"short",timeZone:"UTC"});
export default function SalesChart({points}){
  const root=useRef(null);
  const gradient=useId();
  const [size,resize]=useState([600,148]);
  const [focus,setFocus]=useState(null);
  useEffect(()=>{
    const observer=new ResizeObserver(([{contentRect:r}])=>resize([r.width,r.height]));
    observer.observe(root.current);
    return ()=>observer.disconnect();
  },[]);
  const [w,h]=size;
  const peak=points.reduce((n,p)=>Math.max(n,p.sales),0);
  const power=10**Math.floor(Math.log10((peak||5)/5));
  const step=Math.ceil((peak||5)/5/power)*power;
  const axis=n=>"₹"+(n>99999?n.toLocaleString("en-IN",{notation:"compact",maximumFractionDigits:1}):n.toLocaleString("en-IN"));
  const left=Math.max(34,axis(step*5).length*7+10),width=Math.max(1,w-left-12),bottom=h-22;
  const x=i=>left+width*(points.length===1 ? 0.5 : i/(points.length-1));
  const y=value=>bottom-(bottom-10)*value/(step*5);
  // Limit slopes at peaks so the curve stays within the two recorded values.
  function slope(index){
    const prev=points[index-1],next=points[index+1],current=points[index];
    const before=prev?y(current.sales)-y(prev.sales):0;
    const after=next?y(next.sales)-y(current.sales):0;
    if(!prev)return after;
    if(!next)return before;
    return before*after<=0?0:2*before*after/(before+after);
  }
  const path=points.map((p,i)=>{
    if(!i)return "M"+x(0)+" "+y(p.sales);
    const third=(x(i)-x(i-1))/3;
    return "C"+(x(i-1)+third)+" "+(y(points[i-1].sales)+slope(i-1)/3)+" "+
      (x(i)-third)+" "+(y(p.sales)-slope(i)/3)+" "+x(i)+" "+y(p.sales);
  }).join(" ");
  const ticks=Math.min(points.length,Math.max(2,Math.floor(width/54)+1));
  const selected=points[focus];
  return <div className="rf-plot" ref={root}>
    <svg width="100%" height="100%" role="img" aria-label="Daily sales in rupees">
      <defs><linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0%" stopColor="#198aff" stopOpacity=".35"/><stop offset="100%" stopColor="#198aff" stopOpacity=".05"/>
      </linearGradient></defs>
      {Array.from({length:6},(_,i)=><g key={i}>
        <line x1={left} x2={left+width} y1={y(i*step)} y2={y(i*step)} stroke="var(--edge)"/>
        <text x={left-10} y={y(i*step)+3} textAnchor="end">{axis(i*step)}</text>
      </g>)}
      {Array.from({length:ticks},(_,i)=>{
        const index=Math.round(i*(points.length-1)/Math.max(ticks-1,1));
        return <text key={index} textAnchor="middle" x={Math.min(w-21,x(index))} y={h-4}>{label(points[index].date)}</text>;
      })}
      <path d={path+" L"+x(points.length-1)+" "+bottom+" L"+x(0)+" "+bottom+" Z"} fill={"url(#"+gradient+")"}/>
      <path d={path} fill="none" stroke="#087bff" strokeWidth="2.6"/>
      {points.map((p,i)=>points.length<40||focus===i?<circle key={p.date} cx={x(i)} cy={y(p.sales)} r={focus===i?5:3.7} stroke="white" strokeWidth="1.3" fill="#087bff"/>:null)}
    </svg>
    <input aria-label="Explore daily sales" type="range" min="0" max={points.length-1} value={selected?focus:0}
      aria-valuetext={selected?selected.date+" "+money(selected.sales):"Daily sales"}
      onPointerMove={e=>setFocus(Math.max(0,Math.min(points.length-1,Math.round((e.clientX-root.current.getBoundingClientRect().left-left)/width*(points.length-1)))))}
      onChange={e=>setFocus(Number(e.target.value))} onFocus={()=>setFocus(0)} onBlur={()=>setFocus(null)} onPointerLeave={()=>setFocus(null)}/>
    {selected&&<output style={{left:Math.max(70,Math.min(w-70,x(focus)))}}>{label(selected.date)} · {money(selected.sales)}</output>}
    {!peak&&<span>No sales in this period</span>}
  </div>;
}
