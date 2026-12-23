import {useEffect,useRef,useState} from "react";
import {Bell,ChevronDown,ChevronRight,CircleHelp,LogOut,Menu,Moon,PanelLeftClose,PanelLeftOpen,Search,Settings,Store,Sun,X} from "lucide-react";
import {getModuleRecords,getPosInvoices,getBranchOperationsNotifications,markBranchOperationsNotificationRead} from "../../Services/ErpService";

const groups={accounts:["financialControls","reports"],businessIntelligence:["stores","employees","barcode"]};
const children=Object.values(groups).flat();
export default function WorkspaceNavigation({modules,current,sidebar,toggle,profile,go,theme,setTheme,logout,user,email}){
  const [expanded,expand]=useState({});
  const [panel,show]=useState("");
  const [term,search]=useState("");
  const [results,setResults]=useState(null);
  const [alerts,setAlerts]=useState([]);
  const [error,setError]=useState("");
  const input=useRef(null);
  const shell=useRef(null);
  const open=name=>show(panel===name?"":name);
  const navigate=(...args)=>{show("");search("");go(...args)};
  useEffect(()=>{
    let active=true;
    setError("");
    getBranchOperationsNotifications().then(rows=>{if(active)setAlerts(rows)}).catch(()=>{if(active)setError("Notifications unavailable.")});
    return ()=>{active=false};
  },[current.key]);
  useEffect(()=>{
    function key(e){
      if(e.key==="Escape")show("");
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){
        e.preventDefault();
        show("search");
        requestAnimationFrame(()=>input.current?.focus());
      }
    }
    function outside(e){if(!shell.current?.contains(e.target))show("")}
    document.addEventListener("keydown",key);
    document.addEventListener("pointerdown",outside);
    return ()=>{document.removeEventListener("keydown",key);document.removeEventListener("pointerdown",outside)};
  },[]);
  useEffect(()=>{
    if(panel!=="search")return;
    let live=true;
    setResults(null);
    Promise.all([getModuleRecords("products"),getPosInvoices(),getModuleRecords("customers")]).then(([products,bills,customers])=>{
      if(live)setResults([
        ...products.map(r=>["products",r.data.name||r.id,r.id]),
        ...bills.map(r=>["pos",r.invoiceNo,r.customer||"Walk-in Customer"]),
        ...customers.map(r=>["customers",r.data.name||r.id,r.data.phone||""])
      ]);
    }).catch(()=>{if(live)setResults(false)});
    return ()=>{live=false};
  },[panel]);
  const matches=results?results.filter(r=>r.join(" ").toLowerCase().includes(term.trim().toLowerCase())).slice(0,8):[];
  function entry(m){
    const keys=groups[m.key];
    const selected=m.key===current.key;
    return <div key={m.key} className={children.includes(m.key)?"rf-child":""}>
      <div className={"rf-entry "+(selected?"chosen":"")}>
        <button aria-current={selected?"page":undefined} title={m.label} aria-label={m.label} onClick={()=>navigate(m.key)}>
          <m.icon size={17}/><span>{m.key==="accounts"?"Accounting & Reports":m.label}</span>
        </button>
        {keys&&<button aria-label={"More "+m.label} aria-expanded={!!expanded[m.key]} onClick={()=>expand({...expanded,[m.key]:!expanded[m.key]})}><ChevronDown size={14}/></button>}
      </div>
      {keys&&expanded[m.key]&&keys.map(k=>entry(modules.find(item=>item.key===k)))}
    </div>;
  }
  const avatar=<span className="rf-avatar">{user.slice(0,2).toUpperCase()}</span>;
  const themeButton=<button className="theme-toggle" onClick={()=>setTheme(theme==="dark"?"light":"dark")}>{theme==="dark"?<Sun/>:<Moon/>} {theme==="dark"?"Light":"Dark"} mode</button>;
  return <div ref={shell} className="rf-chrome">
    <aside className={"rf-nav "+(sidebar?"is-open":"is-closed")}>
      <div className="rf-brand"><i>R</i><div>RetailFlow<small>BUSINESS ERP</small></div>
        <button aria-label={sidebar?"Collapse sidebar":"Expand sidebar"} onClick={toggle}>{sidebar?<PanelLeftClose/>:<PanelLeftOpen/>}</button></div>
      <button className="rf-store" title={profile.name} onClick={()=>open("store")}><Store/><span>{profile.name||"Main Store"}</span><ChevronDown/></button>
      {panel==="store"&&<div className="rf-store-links"><button onClick={()=>navigate("storeProfile")}>Store Profile</button><button onClick={()=>navigate("stores")}>Manage stores</button></div>}
      <nav>{modules.filter(m=>!children.includes(m.key)).map(entry)}
        <div className="rf-entry"><button aria-label="Settings" title="Settings" onClick={()=>open("settings")}><Settings/><span>Settings</span></button></div>
      </nav>
      <footer><button onClick={()=>open("profile")} aria-label="Account">{avatar}<span>{user}<small>{email}</small></span></button>
        <button onClick={logout} title="Logout" aria-label="Logout"><LogOut/></button></footer>
    </aside>
    {sidebar&&<button className="mobile-sidebar-backdrop" aria-label="Close navigation" onClick={toggle}/>}
    <header className="rf-top">
      <button className="mobile-sidebar-toggle" onClick={toggle} aria-label="Toggle navigation"><Menu/></button>
      <div className="rf-crumb"><span>Workspace</span><span>/</span><b>{current.label}</b></div>
      <div className={"rf-find "+(panel==="search"?"searching":"")}>
        <button aria-label="Search records" onClick={()=>{show("search");requestAnimationFrame(()=>input.current.focus())}}><Search/></button>
        <input ref={input} value={term} placeholder="Search products, invoices, customers..." onChange={e=>search(e.target.value)} onFocus={()=>show("search")} onClick={()=>show("search")}
          onKeyDown={e=>{if(e.key==="Enter"&&matches.length)navigate(matches[0][0],matches[0][1])}}/>
        <kbd>Ctrl + K</kbd>
      </div>
      <button className="rf-bell" aria-label="Notifications" onClick={()=>open("alerts")}><Bell/>{alerts.some(a=>!a.read)&&<i/>}</button>
      <button aria-label="Help" onClick={()=>open("help")}><CircleHelp/></button>
      <button aria-label="Profile" onClick={()=>open("profile")}>{avatar}<ChevronDown size={14}/></button>
    </header>
    {panel&&panel!=="store"&&<div className="rf-pop">
      <button className="rf-dismiss" aria-label="Dismiss" onClick={()=>show("")}><X/></button>
      {panel==="search"?<><b>Search results</b>
        {matches.map(([key,name,detail],i)=><button key={i} onClick={()=>navigate(key,name)}>{name} · {detail}</button>)}
        {!matches.length&&<p>{results===null?"Searching…":results===false?"Search unavailable. Reopen to retry.":"No matching records."}</p>}</>:
       panel==="alerts"?<><b>Notifications</b>{error&&<p>{error}</p>}
        {!alerts.length&&!error&&<p>No notifications.</p>}
        {alerts.map(a=><button key={a.id} disabled={a.read} onClick={async()=>{
          try{await markBranchOperationsNotificationRead(a.id);setAlerts(list=>list.map(row=>row.id===a.id?{...row,read:true}:row))}
          catch{setError("Unable to mark notification as read.")}
        }}>{a.title} {a.message}</button>)}</>:
       panel==="help"?<><b>Dashboard help</b><p>Use Ctrl + K to find records. The summary uses India Standard Time. Choose a chart range independently or use Selected Range to follow the toolbar.</p>
        <button onClick={()=>navigate("reports")}>Open financial reports</button></>:
        <><b>{panel==="settings"?"Settings":user}</b><small>{email}</small>{themeButton}<button onClick={()=>navigate("storeProfile")}>Store Profile</button>
        <button onClick={()=>navigate("employees")}>Employees & Roles</button><button onClick={logout}>Log out</button></>}
    </div>}
  </div>;
}
