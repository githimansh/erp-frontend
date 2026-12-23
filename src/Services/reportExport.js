import {currency,display,label,notes} from "./reportFormat";

const filename=r=>"RetailFlow-"+r.from+"-"+r.to;
const stamp=r=>r.from+" to "+r.to+" IST   |   Generated "+new Date(r.generatedAt).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})+" IST";

export async function Excel(report,profile){
  const {default:ExcelJS}=await import("exceljs");
  const book=new ExcelJS.Workbook();
  for(const [title,rows] of Object.entries(report.sections)){
    const sheet=book.addWorksheet(title,{views:[{state:"frozen",ySplit:3}]});
    const keys=Object.keys(rows[0]||{});
    const width=Math.max(1,keys.length);
    sheet.addRow([(profile.name||"RetailFlow")+" | "+title]);
    sheet.addRow([stamp(report)]);
    for(const n of [1,2]){
      sheet.mergeCells(n,1,n,width);
      sheet.getRow(n).height=24;
    }
    sheet.addRow(keys.length?keys.map(label):["No records"]);
    for(const n of [1,2,3])sheet.getRow(n).eachCell(cell=>{
      cell.fill={type:"pattern",pattern:"solid",fgColor:{argb:n===3?"FF2464B4":"FF142B47"}};
      cell.font={bold:true,color:{argb:"FFFFFFFF"}};
    });
    for(const row of rows)sheet.addRow(keys.map(k=>row[k]==null?"Unavailable":k==="date"?new Date(row[k]):row[k]));
    if(!rows.length){sheet.getColumn(1).width=85;continue}
    const totalKeys=({"Invoice Details":["gross","discount","gst","billed","paid","original_due"],"Expenses":["amount"],"Returns":["refund"],"Discount Report":["discount"],"Purchases received":["purchase_cost"],"Product Sales":["sold","returned","net_quantity","gross","discount"]})[title];
    if(totalKeys)sheet.addRow(["Total"]).font={bold:true};
    keys.forEach((k,i)=>{
      const col=sheet.getColumn(i+1);
      col.width=Math.max(Math.ceil(80/width),label(k).length+5,["reference","reason","description","products","identity_key"].includes(k)?44:22);
      col.alignment={wrapText:true,vertical:"middle"};
      if(currency(k))col.numFmt='"INR" #,##0.00;[Red]-"INR" #,##0.00';
      if(k==="date")col.numFmt="yyyy-mm-dd";
      if(k==="rate"||k==="discount_percent")col.numFmt='0.00"%"';
      if(totalKeys?.includes(k)){
        const letter=col.letter;
        sheet.getCell(rows.length+4,i+1).value={formula:"SUM("+letter+"4:"+letter+(rows.length+3)+")",result:rows.reduce((n,r)=>n+r[k],0)};
      }
    });
    sheet.autoFilter={from:{row:3,column:1},to:{row:rows.length+3,column:width}};
    sheet.getCell("A1").note=notes;
  }
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([await book.xlsx.writeBuffer()],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}));
  a.download=filename(report)+".xlsx";
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}

export async function PDF(report,profile){
  const [{jsPDF},{autoTable}]=await Promise.all([import("jspdf"),import("jspdf-autotable")]);
  const doc=new jsPDF({orientation:"landscape",unit:"pt",format:"a4"});
  const height=doc.internal.pageSize.height;
  const logo=profile.logo?.startsWith("data:image/");
  if(logo)doc.addImage(profile.logo,28,22,46,46);
  const x=logo?86:28;
  doc.setTextColor("#143459").setFontSize(17).text((profile.name||"RetailFlow")+" | Sales and financial report",x,36);
  doc.setFontSize(9).text([profile.address,profile.phone,profile.gstin].filter(Boolean).join(" | "),x,53,{maxWidth:710});
  doc.text(stamp(report),28,85);
  doc.text(notes,28,102,{maxWidth:775});
  let y=140;
  for(const [title,rows] of Object.entries(report.sections)){
    if(y>height-105){doc.addPage();y=38}
    doc.setFontSize(12).setTextColor("#153b65").text(title,28,y);
    const keys=Object.keys(rows[0]||{});
    const value=(k,v)=>display(k,v).replaceAll("₹","INR ");
    const vertical=["Sales Summary","Profit Analysis","GST Report"].includes(title);
    autoTable(doc,{startY:y+9,margin:{left:28,right:28,top:32,bottom:36},theme:"striped",
      styles:{fontSize:keys.length>11&&!vertical?7:9,cellPadding:4,overflow:"linebreak"},
      headStyles:{fillColor:[32,85,151]},rowPageBreak:"avoid",
      head:[vertical?["Metric","Value"]:keys.length?keys.map(label):["No records"]],
      body:vertical?keys.map(k=>[label(k),value(k,rows[0][k])]):rows.map(r=>keys.map(k=>value(k,r[k])))});
    y=doc.lastAutoTable.finalY+27;
  }
  const count=doc.getNumberOfPages();
  for(let i=1;i<=count;i++){
    doc.setPage(i);
    doc.setFontSize(8).text("RetailFlow   |   "+report.from+" to "+report.to+"   |   "+i+" / "+count,28,height-15);
  }
  doc.save(filename(report)+".pdf");
}
