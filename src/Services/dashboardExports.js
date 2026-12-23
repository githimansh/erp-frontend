import {money as currency,isLow} from "../components/dashboard/dashboardData";
import toast from "react-hot-toast";

export async function exportDashboardPdf(overview,products){
  try{
    const [{jsPDF},{autoTable}]=await Promise.all([import("jspdf"),import("jspdf-autotable")]);
    const pdf=new jsPDF();
    pdf.setFontSize(17).setTextColor("#101D35").text("RetailFlow | Business Dashboard",15,20);
    pdf.setFontSize(11).text(overview.range,15,30);
    const low=products.filter(isLow);
    const amount=n=>"INR "+Number(n).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
    autoTable(pdf,{startY:38,head:[["Period sales","Orders","Expenses","Products","Low stock"]],
      body:[[amount(overview.salesToday),overview.ordersToday,amount(overview.expenses),overview.productCount,low.length]]});
    autoTable(pdf,{startY:pdf.lastAutoTable.finalY+10,head:[["Low stock alerts","Available stock","Reorder level"]],
      body:low.length?low.map(p=>[p.data.name,p.data.stock??0,p.data.reorderLevel??0]):[["No low stock products","",""]]});
    pdf.save("retailflow-dashboard.pdf");
  }catch(error){toast.error("Could not export dashboard: "+error.message)}
}

export function exportDashboardPng(overview,products){
 const canvas=document.createElement("canvas");canvas.width=1600;canvas.height=1050;const c=canvas.getContext("2d");if(!c)return;
 c.fillStyle="#f5f7fb";c.fillRect(0,0,1600,1050);c.fillStyle="#15243a";c.font="bold 42px Arial";c.fillText("RetailFlow · Business Dashboard",70,90);c.fillStyle="#64748b";c.font="20px Arial";c.fillText(overview.range,70,130);
 const cards=[["Period sales",currency(overview?.salesToday)],["Period orders",String(overview?.ordersToday??0)],["Products",String(overview?.productCount??products.length)],["Low stock",String(products.filter(p=>Number(p.data?.stock||0)<=Number(p.data?.reorderLevel||0)).length)]];
 cards.forEach((x,i)=>{const xx=70+i*375;c.fillStyle="#fff";c.fillRect(xx,180,340,160);c.strokeStyle="#e1e7f0";c.strokeRect(xx,180,340,160);c.fillStyle="#68778e";c.font="bold 19px Arial";c.fillText(x[0],xx+22,225);c.fillStyle="#1e3a68";c.font="bold 34px Arial";c.fillText(x[1],xx+22,285);});
 c.fillStyle="#1b2c45";c.font="bold 26px Arial";c.fillText("Low stock alerts",70,420);const low=products.filter(p=>Number(p.data?.stock||0)<=Number(p.data?.reorderLevel||0)).slice(0,10);
 c.font="18px Arial";low.forEach((p,i)=>{const y=470+i*48;c.fillStyle="#fff";c.fillRect(70,y,1450,38);c.fillStyle="#7f1d1d";c.fillText(p.data?.name||"Unnamed product",90,y+25);c.fillStyle="#b42318";c.fillText(`${p.data?.stock??0} units remaining`,1120,y+25);});
 c.fillStyle="#64748b";c.font="14px Arial";c.fillText(`Generated ${new Date().toLocaleString()}`,70,1010);
 const a=document.createElement("a");a.download=`retailflow-dashboard-${new Date().toISOString().slice(0,10)}.png`;a.href=canvas.toDataURL("image/png");a.click();
}
