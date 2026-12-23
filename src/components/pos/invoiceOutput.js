import styles from "./InvoiceSheet.css?raw";
import toast from "react-hot-toast";

function documentText(format){
  const sheet=document.getElementById("retailflow-print-invoice").cloneNode(true);
  sheet.dataset.format=format;
  const page=format==="a5"?"size:A5 portrait;margin:5mm":"margin:2mm";
  const width=format==="a5"?"auto":format==="80mm"?"76mm":"54mm";
  return '<!doctype html><html><head><meta charset="utf-8"><title>Invoice</title><style>'+
    styles+" @page{"+page+"}body{margin:0;width:"+width+"}</style></head><body>"+sheet.outerHTML+"</body></html>";
}

export function printInvoice(format){
  const output=window.open("","_blank","width=900,height=700");
  if(!output)return toast.error("Allow pop-ups to print invoices.");
  output.document.open();
  output.document.write(documentText(format));
  output.onload=()=>{output.focus();output.print()};
  output.document.close();
}

export async function downloadInvoice(number){
  const frame=document.createElement("iframe");
  frame.style.cssText="position:fixed;left:-10000px;top:0;width:560px;height:800px;border:0";
  frame.title="Invoice PDF";
  try{
    const ready=new Promise(resolve=>{frame.onload=resolve});
    frame.srcdoc=documentText("a5");
    document.body.appendChild(frame);
    const [{jsPDF},{default:capture}]=await Promise.all([import("jspdf"),import("html2canvas"),ready]);
    const sheet=frame.contentDocument.querySelector(".is-sheet");
    const canvas=await capture(sheet,{scale:3,logging:false,useCORS:true});
    const pdf=new jsPDF({format:"a5",unit:"mm",compress:true});
    const width=pdf.internal.pageSize.getWidth();
    const height=Math.floor(canvas.width*pdf.internal.pageSize.getHeight()/width);
    // Keep each line item, summary and signature together across page breaks.
    const breaks=Array.from(sheet.querySelectorAll(".is-head,.is-info,tbody tr,.is-summary,.is-end,.is-foot"),
      el=>Math.ceil(el.getBoundingClientRect().bottom*3));
    const page=document.createElement("canvas");
    page.width=canvas.width;
    for(let top=0;top<canvas.height;){
      const limit=top+height;
      const bottom=limit>=canvas.height?canvas.height:breaks.filter(y=>y>top&&y<=limit).pop()||limit;
      page.height=bottom-top;
      page.getContext("2d").drawImage(canvas,0,-top);
      if(top)pdf.addPage();
      pdf.addImage(page,"PNG",0,0,width,width*page.height/page.width);
      top=bottom;
    }
    pdf.save(number+".pdf");
  }catch(error){
    console.error(error);
    toast.error("Could not generate invoice PDF. Please try Print invoice.");
  }finally{frame.remove()}
}
