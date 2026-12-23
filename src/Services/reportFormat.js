const amounts=new Set("gross discount gst billed paid original_due refund revenue purchase_cost cogs sp cp profit_per_unit profit taxable cgst sgst igst unclassified_gst non_gst_sales amount valuation current_ledger net_billed sales_returns net_sales gross_profit expenses due_applied payout net_profit refunded_gst".split(" "));
export const currency=k=>amounts.has(k);
const money=new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"});
export const label=k=>({cp:"CP",sp:"SP",gst:"GST",igst:"IGST",sgst:"SGST",cgst:"CGST",cogs:"COGS",hsn:"HSN/SAC",rate:"GST rate",current_ledger:"Current ledger balance",gross:"Gross sales",original_due:"Due at sale",valuation:"Stock value now",identity_key:"Phone or name",net_profit:"Net operating profit",quantity:"Quantity"}[k]||k.replaceAll("_"," ").replace(/^./,s=>s.toUpperCase()));
export function display(k,v){
  if(v==null)return "Unavailable";
  if(currency(k))return money.format(v);
  if(k==="rate"||k==="discount_percent")return v+"%";
  return String(v);
}
export const notes="Amounts in INR. Sales and profit exclude GST. Refunds include GST. Missing historical costs or refund tax make affected results unavailable. GST splits cover issued tax invoices. Inventory and ledger balances are current. Customers are grouped by phone, otherwise name.";
