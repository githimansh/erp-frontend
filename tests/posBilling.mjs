// Run via npm test against the built preview and synthetic report fixture.
import {chromium} from "playwright-core";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";

const fixture=JSON.parse(readFileSync(process.env.ERP_FIXTURE || "target/browser-report.json"));
const browser=await chromium.launch({channel:"chrome",headless:true});
try{
  const page=await browser.newPage({viewport:{width:1242,height:604}});
  page.setDefaultTimeout(30000);
  const errors=[];
  page.on("pageerror",e=>{errors.push(e.message);console.error(e.stack)});
  page.on("console",msg=>{if(msg.type()==="error"){errors.push(msg.text());console.error(msg.text().slice(0,180))}});
  // All requests to the API are intercepted. The test never submits a real sale or return.
  const names=["Vikram","Asha","Rahul Kumar","Meera","Anand","Isha",null];
  const rows=names.map((customer,i)=>({...fixture.invoices[0],invoiceNo:String(2000001+i),customer,customerPhone:i===6?null:"934000001"+i,
    paymentMethod:["CASH","UPI","CARD","BANK_TRANSFER"][i%4],returnStatus:i===2?"Full":(i%2||i===6)?"None":"Partial",
    createdAt:new Date(Date.now()-(i===1?1:i)*86400000).toISOString(),grandTotal:i===6?0:1450+i,paidAmount:i===6?0:1400,dueAmount:i===6?0:50+i}));
  const returns=rows.slice(0,6).filter((_,i)=>i%2===0).map(r=>({...fixture.returns[0],invoiceNo:r.invoiceNo,refundAmount:r.returnStatus==="Full"?r.grandTotal:500,dueApplied:r.dueAmount}));
  let calls=0,checkout;
  const products=[{id:"e9857b89-636f-4586-8817-b8a97e04696a",data:{name:"Tomato",stock:2,sellingPrice:20,gstRate:5,category:"Vegetables"}}];
  await page.route((process.env.ERP_API || "http://localhost:8080") + "/**",async route=>{
    const path=new URL(route.request().url()).pathname;
    if(path.endsWith("/pos/invoices"))calls++;
    if(path.endsWith("/pos/checkout")&&route.request().method()==="POST")checkout=route.request().postDataJSON();
    const now=Date.now()/1000;
    const body=path.endsWith("/products")?products:path.endsWith("/pos/checkout")?fixture.invoices[0]:path.endsWith("/login")?{role:"ADMIN",token:"fixture."+Buffer.from(JSON.stringify({sub:"admin@example.invalid",iat:now,exp:now+3600})).toString("base64")+".fixture"}:
      path.endsWith("/bank/statement")?{lines:[],matched:0,unmatched:0}:path.endsWith("/financial")?fixture.report:path.endsWith("/pos/invoices")?rows:
      path.endsWith("/returns")?returns:path.endsWith("/overview")?{}:[];
    await route.fulfill({json:body,headers:{"Access-Control-Allow-Origin":"*"}});
  });
  await page.addInitScript(()=>{
    window.printJobs=[];
    window.shares=[];
    const openPopup=window.open.bind(window);
    window.open=(url,...args)=>{
      if(url===""){
        const popup=openPopup(url,...args);
        popup.print=()=>window.printJobs.push(popup.document.body.textContent);
        return popup;
      }
      if(url.startsWith("https://wa.me/")){window.shares.push(url);return null}
      const doc=document.implementation.createHTMLDocument();
      return {document:doc,focus(){},print(){window.printJobs.push(doc.body.textContent)}};
    };
  });
  if(process.env.INVOICE_ONLY)await page.addInitScript(()=>{
    localStorage.setItem("retailflowStoreProfile",JSON.stringify({
      name:"Sample Retail",address:"Sector 4, Noida, Uttar Pradesh",phone:"0000000000",email:"sales@example.com",gstin:"DEMO",
      logo:"data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="42" height="42"><rect width="42" height="42" rx="5"/><text x="10" y="32" font-size="31" fill="white">S</text></svg>'),
      signature:"data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="42"><text x="5" y="30" font-size="22" font-style="italic" font-family="cursive">Sample</text></svg>')
    }));
  });
  await page.goto(process.env.ERP_WEB || "http://localhost:5173");
  const button=name=>page.getByRole("button",{name,exact:true}).first();
  const nav=name=>page.locator("nav button").filter({hasText:name}).first().click();
  await page.fill("#email","test@example.invalid");
  await page.fill("#password","fixture");
  await button("Sign in").click();
  await page.locator("nav button").first().waitFor();
  if(process.env.INVOICE_ONLY){
    await nav("Create Billing");
  }else{
  await nav("POS Billing");
  const body=page.locator(".pos-scroll tbody tr");
  const search=page.getByLabel("Search invoices");
  const period=page.getByLabel("Invoice date");
  const status=page.getByLabel("Return status");
  await body.first().waitFor();
  await page.waitForTimeout(2600);
  assert.equal(await body.count(),6);
  assert.equal(await body.first().locator("td").count(),8);
  assert.equal(await body.first().locator("td").nth(1).locator("svg,i").count(),0);
  assert.match(await body.first().locator("td").nth(2).innerText(),/^\u20b91,450.00$/);
  assert.equal(await body.first().locator("td").nth(4).innerText(),"\u20b90.00");
  assert.notEqual(await body.first().locator("td b").first().evaluate(e=>getComputedStyle(e).color),await body.nth(1).locator("td b").first().evaluate(e=>getComputedStyle(e).color));
  await button("Invoice actions").click();
  assert.deepEqual(await page.locator(".pos-action-menu button").allTextContents(),["View","Return"]);
  await page.screenshot({path:"target/pos-desktop.png",fullPage:true});
  await page.locator(".pos-intro").click();
  assert.equal(await page.locator(".pos-action-menu").count(),0);
  await button("Next page").click();
  assert.equal(await body.count(),1);
  assert.match(await body.innerText(),/Walk-in Customer/);
  await button("Previous page").click();
  await button("Last page").click();
  await button("First page").click();
  for(const query of ["vikram","2000001","9340000010"]){
    await search.fill(query);
    assert.equal(await body.count(),1);
  }
  await search.fill("nothing here");
  await page.getByText("No invoices match your filters.").waitFor();
  await search.fill("");
  for(const [name,count] of [["Full Return",1],["Partial Return",2],["No Return",4],["All Status",6]]){
    await status.selectOption(name);
    assert.equal(await body.count(),count,name);
    if(name==="Full Return"){
      await button("Invoice actions").click();
      assert.ok(await button("Return").isDisabled());
      await page.keyboard.press("Escape");
    }
  }
  for(const name of ["Today","Yesterday","Last 7 Days","Last 30 Days","This Month","Custom Range"]){
    await period.selectOption(name);
    if(name==="Yesterday"||name==="Today")assert.equal(await body.count(),1);
    if(name==="Last 7 Days"||name==="Last 30 Days")assert.equal(await body.count(),6);
  }
  await page.getByLabel("From",{exact:true}).fill("2030-01-01");
  await page.getByLabel("To",{exact:true}).fill("2029-01-01");
  await page.getByRole("alert").waitFor();
  await period.selectOption("All Dates");
  const initial=calls;
  await button("Refresh").click();
  await body.first().waitFor();
  assert.equal(calls,initial+1);
  for(const width of [360,375,390,430,768,1024,1366,1440,1920]){
    await page.setViewportSize({width,height:860});
    await page.waitForTimeout(300);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"overflow "+width);
    if(width===390||width===768)await page.screenshot({path:"target/pos-"+width+".png"});
    await button("Invoice actions").click();
    const box=await page.locator(".pos-action-menu").boundingBox();
    assert.ok(box.x>=0&&box.x+box.width<=width&&box.y>=0&&box.y+box.height<=860);
    await page.keyboard.press("Escape");
  }
  await page.route("**/api/erp/pos/invoices",route=>route.fulfill({json:[],headers:{"Access-Control-Allow-Origin":"*"}}));
  await button("Refresh").click();
  await page.getByText("No invoices yet.",{exact:false}).waitFor();
  await page.locator(".pos-filters").getByText("Create Billing").click();
  }
  await page.locator(".cb-details").waitFor();
  const add=button("Add");
  await add.waitFor();
  for(const width of [390,768,1242]){
    await page.setViewportSize({width,height:604});
    await page.screenshot({path:"target/create-"+width+".png",fullPage:true});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  const find=text=>page.getByPlaceholder(text,{exact:true});
  const searchProducts=page.locator(".cb-search input");
  await searchProducts.fill("no-match");
  assert.equal(await add.count(),0);
  await searchProducts.fill("veget");
  await add.click();
  await button("Increase quantity").click();
  assert(await add.isDisabled());
  await button("Decrease quantity").click();
  await button("Remove product").click();
  assert(await button("Complete Billing").isDisabled());
  await add.click();
  await page.locator(".cb-row input").first().fill("2");
  const amount=page.locator(".cb-row input").last();
  assert.equal(await amount.inputValue(),"19.00");
  await page.getByText("Without GST",{exact:true}).click();
  assert.equal(await amount.inputValue(),"18.00");
  await page.locator(".cb select").selectOption("BANK_TRANSFER");
  await find("Enter customer name").fill("Test");
  const phone=find("Customer mobile number"),email=find("Customer email address");
  await phone.fill("1234567890123");
  assert.equal(await phone.inputValue(),"1234567890");
  await phone.fill("12abc");
  await button("Complete Billing").click();
  assert.equal(checkout,undefined);
  await phone.fill("9876543210");
  await email.fill("bad@site");
  await button("Complete Billing").click();
  assert.equal(checkout,undefined);
  await email.fill("test+sale@example.com");
  if(process.env.INVOICE_ONLY){
    await page.getByText("With GST",{exact:true}).click();
    fixture.invoices[0]={invoiceNo:"2000002",createdAt:"2026-12-23T05:00:00Z",paymentMethod:"BANK_TRANSFER",items:[{productName:"Tomato",quantity:1,unitPrice:20,taxAmount:1,gstRate:5,lineTotal:21}],grandTotal:19,subtotal:20,taxTotal:1,paidAmount:19,dueAmount:0};
  }
  await button("Complete Billing").click();
  await page.locator(".invoice-preview-modal").waitFor({timeout:5000});
  assert.equal(checkout.paymentMethod,"BANK_TRANSFER");
  assert.equal(checkout.paidAmount,process.env.INVOICE_ONLY?19:18);
  await page.setViewportSize({width:1242,height:1100});
  await page.locator(".is-sheet").screenshot({path:"target/invoice-preview.png"});
  const pdf=page.waitForEvent("download",{timeout:10000});
  await button("Download Invoice").click();
  await (await pdf).saveAs("target/invoice-sample.pdf");
  await button("Print invoice").click();
  await page.waitForFunction(()=>window.printJobs.length>0,null,{timeout:4000});
  for(const format of ["80mm","58mm"]){
    await page.locator(".invoice-print-format select").selectOption(format);
    assert(await page.locator(".is-sheet").evaluate(el=>el.scrollWidth<=el.clientWidth));
    await button("Print invoice").click();
  }
  await page.waitForFunction(()=>window.printJobs.length===3,null,{timeout:4000});
  assert.deepEqual(errors,[]);
  console.log("Checkout, invoice preview, PDF and A5/80mm/58mm print tests passed");
}finally{await browser.close()}
