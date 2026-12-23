import {createElement} from "react";
import {Receipt,FileText,User,Phone,Mail,IdCard,MapPin,CreditCard,Info,Box,Settings,Search,Plus,ShoppingCart,Trash2} from "lucide-react";
import POSHeader from "./POSHeader";
import "./CreateBilling.css";

function Heading({icon:Icon,title,detail,children}){
  return <div className="cb-heading"><span>{createElement(Icon,{size:19})}</span>
    <div><h2>{title}</h2><p>{detail}</p></div>{children}</div>;
}

function Field({label,icon:Icon,children,wide=false}){
  return <label className={wide?"cb-wide":""}>{label}
    <span>{createElement(Icon,{size:15})}{children}</span></label>;
}

const methods={CASH:"Cash",UPI:"UPI",CARD:"Card",BANK_TRANSFER:"Bank Transfer",CREDIT:"Credit"};
const digits=value=>String(value??"").replace(/\D/g,"").slice(0,10);
const emailPattern=String.raw`[a-zA-Z0-9_%+\-]+(?:\.[a-zA-Z0-9_%+\-]+)*@(?:[a-zA-Z0-9](?:[a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}`;

function Details({billCustomer:c,setBillCustomer:update,billCustomers,includeGst,setIncludeGst,billPayment,setBillPayment,setPaidAmount}){
  function selectCustomer(name){
    const saved=billCustomers.find(row=>row.data?.name?.toLowerCase()===name.toLowerCase())?.data;
    if(!saved)return update({...c,name});
    const phone=String(saved.phone||"").replace(/[\s()-]/g,"").replace(/^\+91(?=\d{10}$)/,"");
    update({name:saved.name,phone:/^\d{1,10}$/.test(phone)?phone:"",email:saved.email||"",gstin:saved.gstin||"",address:saved.address||""});
  }
  return <section className="cb-details">
    <Heading icon={FileText} title="Invoice Details" detail="Enter customer and store information before checkout.">
      <div className="cb-gst">{[true,false].map(on=><label key={String(on)}>
        <input type="radio" name="gst" checked={includeGst===on} onChange={()=>setIncludeGst(on)}/>{on?"With GST":"Without GST"}
      </label>)}</div>
    </Heading>
    <div className="cb-fields">
      <Field label="Customer Name *" icon={User}>
        <input required pattern=".*\S.*" list="billing-customers" value={c.name} onChange={e=>selectCustomer(e.target.value)} placeholder="Enter customer name"/>
        <datalist id="billing-customers">{billCustomers.map(row=><option key={row.id} value={row.data?.name}>{row.data?.phone}</option>)}</datalist>
      </Field>
      <Field label="Mobile Number" icon={Phone}>
        <input type="tel" inputMode="numeric" maxLength={10} pattern="[0-9]{10}" title="Enter exactly 10 digits" value={c.phone}
          onChange={e=>update({...c,phone:digits(e.target.value)})} placeholder="Customer mobile number"/>
        <small>Enter exactly 10 digits.</small>
      </Field>
      <Field label="Email" icon={Mail}>
        <input type="email" maxLength={254} pattern={emailPattern} value={c.email} onChange={e=>update({...c,email:e.target.value})} placeholder="Customer email address"/>
        <small>Enter a valid email, e.g. name@example.com.</small>
      </Field>
      <Field label="Customer GSTIN" icon={IdCard}><input value={c.gstin} onChange={e=>update({...c,gstin:e.target.value.toUpperCase()})} placeholder="Optional GSTIN"/></Field>
      <Field wide label="Customer Address" icon={MapPin}><textarea value={c.address} onChange={e=>update({...c,address:e.target.value})} placeholder="Customer billing address"/></Field>
      <Field label="Payment Method" icon={CreditCard}>
        <select value={billPayment} onChange={e=>{setBillPayment(e.target.value);setPaidAmount(null)}}>
          {Object.entries(methods).map(([value,name])=><option key={value} value={value}>{name}</option>)}
        </select>
      </Field>
    </div>
    <div className="cb-note"><Info size={14}/>{includeGst?"GST will be calculated from each product's configured GST rate.":"GST will not be added to this bill."}</div>
  </section>;
}

function Catalog({products,query,setQuery,cart,addCart,go,currency}){
  const matches=products.filter(({id,data})=>[id,data?.name,data?.category].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  return <section>
    <Heading icon={Box} title="Product Catalog" detail="Search products and add them to the current bill.">
      <button type="button" onClick={()=>go("products")}><Settings size={14}/>Manage Products</button>
    </Heading>
    <div className="cb-search"><Search size={15}/><input type="search" aria-label="Search products" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search by product ID, name or category..."/>
      <button type="button" onClick={()=>setQuery("")}>Clear</button></div>
    <div className="cb-list">
      <div className="cb-product"><b>Product ID</b><b>Product Name</b><b>Available Stock</b><b>Selling Price</b><b>Action</b></div>
      {matches.map(p=>{
        const stock=Number(p.data?.stock||0);
        const qty=cart.find(item=>item.id===p.id)?.qty||0;
        return <div className="cb-product" key={p.id}>
          <span>{p.id}</span><b>{p.data?.name||"Unnamed product"}</b><span>{stock}</span><b>{currency(p.data?.sellingPrice)}</b>
          <button type="button" className="cb-primary" onClick={()=>addCart(p)} disabled={qty+1>stock}><Plus size={14}/>Add</button>
        </div>;
      })}
      {!matches.length&&<p>No matching products</p>}
    </div>
  </section>;
}

function CurrentBill({cart,setCart,addCart,currency,subtotal,billDiscount,setBillDiscount,estimatedTax,total,billPayment,paidAmount,setPaidAmount,checkoutBusy}){
  function replace(items){
    setCart(items);
    if(!items.length){setBillDiscount("0");setPaidAmount(null)}
  }
  return <section>
    <Heading icon={ShoppingCart} title="Current Bill" detail={cart.length+" line items"}>
      <button type="button" className="cb-remove" disabled={!cart.length} onClick={()=>replace([])}><Trash2 size={14}/>Clear Bill</button>
    </Heading>
    {cart.map(x=><div className="cb-row" key={x.id}>
      <div><b>{x.data.name}</b> {currency(x.data.sellingPrice)} each
        <div className="cb-qty">
          <button type="button" aria-label="Decrease quantity" disabled={x.qty<=1} onClick={()=>replace(cart.map(y=>y===x?{...y,qty:y.qty-1}:y))}>-</button>{x.qty}
          <button type="button" aria-label="Increase quantity" disabled={x.qty+1>Number(x.data.stock)} onClick={()=>addCart(x)}>+</button>
          <button type="button" aria-label="Remove product" className="cb-remove" onClick={()=>replace(cart.filter(y=>y!==x))}><Trash2 size={14}/></button>
        </div>
      </div><b>{currency(x.data.sellingPrice*x.qty)}</b>
    </div>)}
    <div className="cb-row">Subtotal<b>{currency(subtotal)}</b></div>
    <label className="cb-row">Discount (&#8377;)<input type="number" step=".01" min="0" max={subtotal} value={billDiscount} onChange={e=>setBillDiscount(e.target.value)}/></label>
    <div className="cb-row">Estimated GST<b>{currency(estimatedTax)}</b></div>
    <div className="cb-row cb-total">Total Payable<b>{currency(total)}</b></div>
    <div className="cb-row">Payment Method<b>{methods[billPayment]}</b></div>
    <label className="cb-row">Payment Received<input required type="number" step=".01" min="0" max={total} value={paidAmount} onChange={e=>setPaidAmount(e.target.value)}/></label>
    <div className="cb-row">Balance Due<b>{currency(Math.max(0,total-Number(paidAmount)))}</b></div>
    <button className="cb-primary cb-submit" type="submit" disabled={!cart.length||checkoutBusy}>{checkoutBusy?"Processing...":"Complete Billing"}</button>
  </section>;
}

export default function CreateBilling(props){
  return <div className="pos-page cb">
    <POSHeader icon={Receipt} title="Create Billing" subtitle="Create a new sales invoice for your customer"/>
    <form onSubmit={e=>{e.preventDefault();props.completeSale()}} onKeyDown={e=>{if(e.key==="Enter"&&e.target.tagName==="INPUT")e.preventDefault()}}>
      <fieldset disabled={props.checkoutBusy}>
        <Details {...props}/><Catalog {...props}/><CurrentBill {...props}/>
      </fieldset>
    </form>
  </div>;
}
