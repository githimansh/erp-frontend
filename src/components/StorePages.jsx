import {createElement,useRef,useState} from "react";
import {Store,Phone,Mail,IdCard,MapPin,Image,PenLine,Upload,Trash2,Check,Info,Save,Package,File,Blocks,CircleFadingArrowUp,ArrowUpRight,ArrowDownRight,Tags,ShoppingBag,CircleCheck,TriangleAlert,Search,RefreshCw,Plus,ChevronsUpDown,Pencil,ChevronsLeft,ChevronLeft,ChevronRight,ChevronsRight} from "lucide-react";
import {isLow} from "./dashboard/dashboardData";
import "./StorePages.css";

function Banner({catalog=false}){
  return <div className="sp-banner">
    <span>{catalog?<Package/>:<Store/>}</span>
    <div><h1>{catalog?"Products & Categories":"Store Profile"}</h1>
      <p>{catalog?"Manage your product catalog, categories, pricing and stock":"Manage your store details, Shop Name / Sub Shop Name, logo and authorised signature."}</p>
    </div>
    <svg viewBox="0 0 220 76" aria-hidden="true">
      <ellipse cx="118" cy="72" rx="101" ry="3.5" fill="#446da5" opacity=".2"/>
      {catalog?<g>
        <path fill="#c88a4f" d="M34 42h150v30H34z"/>
        <path fill="#e9ae6e" d="M4 42h49v30H4zM73 8h89v64H73z"/>
        <path fill="#b67940" d="M162 8h11v64h-11zM108 8h16v19h-16zM24 42h10v11H24z"/>
        <path fill="white" d="M93 30h49v26H93z"/>
        {Array.from({length:12},(_,i)=><path key={i} d={"M"+(96+3.8*i)+" 34v15"} stroke="#244572" strokeWidth={i%3+1}/>)}
        <path d="M196 36l-4 18 12 16m-7-33 12 15 5 18" fill="none" stroke="#142c54" strokeWidth="8"/>
        <circle cx="166" cy="28" r="7" fill="#b77347"/>
        <path d="M168 23q28-23 34 14l-13 7-9-14-10 5z" fill="#1760ca"/>
        <path d="M180 27l-10 15-14-7" fill="none" stroke="#254884" strokeWidth="6"/>
      </g>:<g>
        {[60,195].map(x=><g key={x}><ellipse cx={x} cy="39" rx="12" ry="23" fill="#49b47c"/><circle cx={x-6} cy="46" r="12" fill="#319665"/><path d={'M'+x+' 40v32'} stroke="#725037" strokeWidth="3"/></g>)}
        <path fill="#fff" d="M87 21h82v49H87z"/>
        <path fill="#93ceff" stroke="#3064b7" strokeWidth="3" d="M95 69V37h18v32M122 37h37v19h-37z"/>
        <path stroke="#4778bf" strokeWidth="4" d="M80 70h96"/>
        {Array.from({length:8},(_,i)=><path key={i} fill={i%2?"#f9fcff":"#216de1"} d={"M"+(88+i*10)+" 5h10L"+(92+i*12)+" 20q-6 12-12 0Z"}/>)}
      </g>}
    </svg>
  </div>;
}

function Asset({kind,draft,change}){
  const logo=kind==="logo";
  const title=logo?"Logo":"Signature";
  const input=useRef(null);
  const [error,setError]=useState("");
  const src=draft[kind];
  const meta=draft[kind+"File"];
  const type=meta?.type||src?.match(/^data:(image\/[a-z0-9.+-]+)/i)?.[1];
  const extension=type?.split("/").pop().split("+")[0].toUpperCase();
  const allowed=logo?"image/png,image/jpeg,image/webp,image/svg+xml":"image/png,image/jpeg,image/webp";
  function upload(e){
    const file=e.target.files[0];
    e.target.value="";
    if(!file)return;
    const max=logo?2:1;
    if(!allowed.split(",").includes(file.type)||file.size>max*1048576){
      setError("Choose a supported image up to "+max+" MB.");
      return;
    }
    const reader=new FileReader();
    reader.onload=()=>{
      setError("");
      change({[kind]:reader.result,[kind+"File"]:{name:file.name,size:file.size,type:file.type}});
    };
    reader.onerror=()=>setError("Could not read this file.");
    reader.readAsDataURL(file);
  }
  return <div className="sp-asset">
    <div className="sp-title"><span>{logo?<Image/>:<PenLine/>}</span>
      <div><h3>{logo?"Business Logo":"Authorised Signature"}</h3>
        <p>{logo?"Upload your shop or company logo. It will appear in the header of A5 and thermal invoices.":"Upload a transparent PNG or JPG of the authorised signatory's signature. It will be printed on invoices."}</p>
      </div>
    </div>
    <div className="sp-files">
      <input hidden type="file" accept={allowed} ref={input} onChange={upload} aria-label={title}/>
      {src?<><img src={src} alt={title}/>
        <div><b>{meta?.name||title}</b>
          <p>{meta?.size?Math.ceil(meta.size/1024)+" KB / ":""}{extension||"Image"}</p>
          <span className="sp-pill"><Check/> Uploaded</span></div>
        <button type="button" className="sp-delete" aria-label={"Remove "+title} onClick={()=>{setError("");change({[kind]:"",[kind+"File"]:null})}}><Trash2/></button>
      </>:<div>No {kind} uploaded</div>}
      <button type="button" onClick={()=>input.current.click()}><Upload/>{src?"Change ":"Upload "}{title}</button>
    </div>
    {error&&<p role="alert">{error}</p>}
  </div>;
}

const fields=[
  ["name","Business / Shop Name",Store,{required:true,pattern:".*\\S.*"}],
  ["phone","Mobile Number",Phone,{required:true,type:"tel",inputMode:"numeric",pattern:"[0-9]{10}",maxLength:10,title:"Enter exactly 10 digits"}],
  ["email","Email",Mail,{type:"email",pattern:".+@[^\\s@.]+(\\.[^\\s@.]+)*\\.[a-zA-Z]{2,}"}],
  ["gstin","GSTIN",IdCard,{}],
  ["address","Registered Address",MapPin,{}],
];

export function StoreProfile({profile,saved,save}){
  const [edits,setEdits]=useState({});
  const [busy,setBusy]=useState(false);
  const draft={...profile,...edits};
  const change=patch=>setEdits(old=>({...old,...patch}));
  async function submit(e){
    e.preventDefault();
    setBusy(true);
    try{await save({...draft,name:draft.name.trim()})}finally{setBusy(false)}
  }
  return <div className="sp">
    <Banner/>
    <form onSubmit={submit}>
      <fieldset className="sp-card" disabled={busy}>
        <div className="sp-title"><span><Store/></span><div>
          <h2>Store Information</h2><p>Set your business identity. These details will appear on invoices, receipts and reports.</p>
        </div></div>
        <div className="sp-fields">
          {fields.map(([key,label,icon,options])=><label key={key}>{label}{options.required&&<em> *</em>}
            <span>{createElement(icon)}{createElement(key==="address"?"textarea":"input",{
              ...options,value:draft[key]||"",onChange:e=>{
                const value=e.target.value;
                change({[key]:key==="phone"?value.replace(/\D/g,"").slice(0,10):key==="gstin"?value.toUpperCase():value});
              }
            })}</span>
          </label>)}
        </div>
        <div className="sp-assets">{["logo","signature"].map(kind=><Asset key={kind} {...{kind,draft,change}}/>)}</div>
        <div className="sp-note"><Info/>Store details and signature are saved for future invoices.</div>
        <button className="sp-blue" type="submit"><Save/>{busy?"Saving...":saved?"Update Profile":"Save Profile"}</button>
      </fieldset>
    </form>
  </div>;
}

const code=row=>row.data.productCode||row.data.sku||row.id;
const category=row=>String(row.data.category||"").trim();
const stock=row=>Number(row.data.stock||0);
const pageSize=10;

function Change({count,previous}){
  if(!previous||previous===count)return null;
  const positive=count>previous;
  const percent=Math.abs(count-previous)*100/previous;
  return <div className={"sp-change"+(positive?"":" negative")} title="Change since last refresh">
    {positive?<ArrowUpRight/>:<ArrowDownRight/>}
    <span className="sp-direction">{positive?"+":"-"}</span>{percent.toFixed(1)}%
  </div>;
}

export function ProductList({products,query,setQuery,loading,load,openNew,startEdit,remove,currency}){
  const [baseline,setBaseline]=useState([]);
  const [group,setGroup]=useState("");
  const [status,setStatus]=useState("");
  const [order,setOrder]=useState(0);
  const [page,setPage]=useState(1);
  const groups=[...new Set(products.map(category).filter(Boolean))].sort();
  const selected=groups.includes(group)?group:"";
  const matches=products.filter(row=>{
    if(selected&&category(row)!==selected)return false;
    if(status==="low"&&!isLow(row)||status==="available"&&stock(row)<=0||status==="empty"&&stock(row)>0)return false;
    return [code(row),row.id,row.data.barcode,row.data.name,category(row)].join(" ").toLowerCase().includes(query.trim().toLowerCase());
  });
  if(order)matches.sort((a,b)=>order*String(code(a)).localeCompare(String(code(b)),undefined,{numeric:true}));
  const end=Math.max(1,Math.ceil(matches.length/pageSize));
  const current=Math.min(page,end);
  const offset=(current-1)*pageSize;
  const stats=[
    ["Total Products",File,products.length],["Total Categories",Blocks,groups.length],
    ["In Stock",CircleFadingArrowUp,products.filter(row=>stock(row)>0).length],
    ["Low Stock",TriangleAlert,products.filter(isLow).length]
  ];
  return <div className="sp sp-catalog">
    <Banner catalog/>
    <div className="sp-stats">{stats.map(([label,icon,count],index)=><div key={label} className="sp-card">
      <span>{createElement(icon)}</span><div>{label}<strong>{count}</strong></div>
      {index<3&&<Change count={count} previous={baseline[index]}/>}
    </div>)}</div>
    <div className="sp-tools">
      <label><Search/><input type="search" aria-label="Search catalog" placeholder="Search by product code, product name or category..." value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}}/></label>
      <label className="sp-filter"><Tags/><select aria-label="Category" value={selected} onChange={e=>{setGroup(e.target.value);setPage(1)}}>
        <option value="">All Categories</option>{groups.map(name=><option key={name}>{name}</option>)}
      </select></label>
      <label className="sp-filter"><ShoppingBag/><select aria-label="Stock" value={status} onChange={e=>{setStatus(e.target.value);setPage(1)}}>
        <option value="">All Stock</option><option value="available">In Stock</option><option value="low">Low Stock</option><option value="empty">Out of Stock</option>
      </select></label>
      <button onClick={()=>{setBaseline(stats.map(stat=>stat[2]));load()}} disabled={loading}><RefreshCw/>Refresh</button>
      <button className="sp-blue" onClick={openNew}><Plus/>Add New Product</button>
    </div>
    <section className="sp-card">
      <div className="sp-scroll"><table><thead><tr><th>No.</th>
        <th aria-sort={order===1?"ascending":order?"descending":"none"}><button onClick={()=>{setOrder(order===1?-1:1);setPage(1)}}>Product Code<ChevronsUpDown/></button></th>
        <th>Product Name</th><th>Category</th><th>Selling Price (&#8377;)</th><th>Cost Price (&#8377;)</th><th>Stock</th><th>Actions</th>
      </tr></thead><tbody>
      {matches.slice(offset,offset+pageSize).map((row,i)=><tr key={row.id}>
        <td>{offset+i+1}</td><td title={row.id}>{code(row)}</td><td>{row.data.name}</td>
        <td><span className={"sp-pill "+(groups.indexOf(category(row))%2?"sp-alt":"")}>{category(row)||"Uncategorised"}</span></td>
        <td>{currency(row.data.sellingPrice)}</td><td>{currency(row.data.costPrice)}</td>
        <td><span className={"sp-pill "+(isLow(row)?"sp-low":"")}>{isLow(row)?<TriangleAlert/>:<CircleCheck/>}{stock(row)<=0?"Out of Stock":isLow(row)?"Low Stock":"In Stock"} ({stock(row)})</span></td>
        <td><div><button aria-label={"Edit "+row.data.name} onClick={()=>startEdit(row)}><Pencil/></button>
          <button aria-label={"Delete "+row.data.name} className="sp-delete" onClick={()=>remove(row.id)}><Trash2/></button></div></td>
      </tr>)}
      </tbody></table></div>
      {!matches.length&&<p className="sp-empty">{loading?"Loading products...":"No matching products"}</p>}
      <div className="sp-pages">Showing {matches.length?offset+1:0} to {Math.min(offset+pageSize,matches.length)} of {matches.length} products
        <div>{[["First",ChevronsLeft,1],["Previous",ChevronLeft,current-1],["Current",null,current],["Next",ChevronRight,current+1],["Last",ChevronsRight,end]].map(([label,icon,target])=>
          <button key={label} aria-label={label+" page"} disabled={target<1||target>end||target===current} className={icon?"":"sp-blue"} onClick={()=>setPage(target)}>{icon?createElement(icon):current}</button>)}</div>
      </div>
    </section>
  </div>;
}
