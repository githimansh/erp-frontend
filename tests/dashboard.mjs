// Run via npm test against the built preview and synthetic report fixture.
import {chromium} from "playwright-core";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";

const fixture=JSON.parse(readFileSync(process.env.ERP_FIXTURE || "target/browser-report.json"));
const browser=await chromium.launch({channel:"chrome",headless:true});
try{
  const page=await browser.newPage({viewport:{width:1360,height:820}});
  page.setDefaultTimeout(30000);
  const errors=[];
  page.on("pageerror",e=>{errors.push(e.message);console.error(e.stack)});
  page.on("console",msg=>{if(msg.type()==="error"){errors.push(msg.text());console.error(msg.text().slice(0,180))}});
  // All requests to the API are intercepted. The test never submits a real sale or return.
  let fail=false;
  const products=Array.from({length:4},(_,i)=>({id:String(i+1),data:{name:"Product "+(i+1),imageUrl:"/api/v1.0/files/sample",stock:i,reorderLevel:5}}));
  const invoices=Array.from({length:7},(_,i)=>({...fixture.invoices[0],invoiceNo:String(2000000+i),createdAt:new Date(Date.now()-i*86400000).toISOString(),grandTotal:(i+1)*100}));
  await page.route((process.env.ERP_API || "http://localhost:8080") + "/**",async route=>{
    const path=new URL(route.request().url()).pathname;
    const now=Date.now()/1000;
    if(fail&&path.endsWith("/expenses")){fail=false;await route.fulfill({json:{message:"Retry test"},status:503,headers:{"Access-Control-Allow-Origin":"*"}});return}
    if (path.endsWith("/files/sample")) {
      assert.ok(route.request().headers().authorization?.startsWith("Bearer fixture."))
      await route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>',headers:{"Access-Control-Allow-Origin":"*"}})
      return
    }
    const body=path.endsWith("/products")?products:path.endsWith("/login")?{role:"ADMIN",token:"fixture."+Buffer.from(JSON.stringify({sub:"admin@example.invalid",iat:now,exp:now+3600})).toString("base64")+".fixture"}:
      path.endsWith("/bank/statement")?{lines:[],matched:0,unmatched:0}:path.endsWith("/financial")?fixture.report:path.endsWith("/pos/invoices")?invoices:
      path.endsWith("/returns")?fixture.returns:path.endsWith("/overview")?{}:[];
    await route.fulfill({json:body,headers:{"Access-Control-Allow-Origin":"*"}});
  });
  await page.addInitScript(()=>{
    window.printJobs=[];
    window.shares=[];
    window.open=(url)=>{
      if(url.startsWith("https://wa.me/")){window.shares.push(url);return null}
      const doc=document.implementation.createHTMLDocument();
      return {document:doc,focus(){},print(){window.printJobs.push(doc.body.textContent)}};
    };
  });
  await page.goto(process.env.ERP_WEB || "http://localhost:5173");
  const button=name=>page.getByRole("button",{name,exact:true}).first();
  const nav=name=>page.locator("nav button").filter({hasText:name}).first().click();
  await page.fill("#email","test@example.invalid");
  await page.fill("#password","fixture");
  await button("Sign in").click();
  await page.locator("nav button").first().waitFor();
  await page.locator(".rf-tile").first().waitFor();
  await page.waitForFunction(() => [...document.images].some(img => img.src.startsWith("blob:") && img.naturalWidth === 8))
  await page.waitForTimeout(2700);
  for(const width of [1078,1440,768,390,360,1366]){
    await page.setViewportSize({width,height:width===1078?602:900});
    await page.waitForTimeout(300);
    await page.screenshot({path:"target/dashboard-"+width+".png",fullPage:true});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"overflow "+width);
  }
  const period=page.getByLabel("Dashboard period");
  const amount=page.locator(".rf-tile strong").first();
  assert.match(await amount.innerText(),/100.00/);
  for(const name of ["Yesterday","Last 7 Days","Last 30 Days","This Month","Last Month","Custom Range"])await period.selectOption(name);
  await page.getByLabel("Start date").fill("2025-01-01");
  await page.getByLabel("End date").fill("2024-01-01");
  await page.getByRole("alert").waitFor();
  await period.selectOption("Last 7 Days");
  assert.match(await amount.innerText(),/2,800.00/);
  await page.getByLabel("Chart period").selectOption("Yesterday");
  await page.locator(".rf-plot").hover();
  await page.locator(".rf-plot output").waitFor();
  for(const ext of ["PDF","PNG"]){
    const event=page.waitForEvent("download",{timeout:30000});
    await button("Download "+ext).click();
    const file=await event;
    assert.ok(file.suggestedFilename().endsWith("."+ext.toLowerCase()));
    await file.saveAs("target/dashboard."+ext.toLowerCase());
  }
  for(const name of ["Help","Notifications","Profile","Settings"]){
    await button(name).click();await button("Dismiss").click();
  }
  await page.keyboard.press("Control+k");
  await page.locator(".rf-find input").fill("Product 1");
  await page.locator(".rf-pop button").filter({hasText:"Product 1"}).click();
  await nav("Dashboard & Analytics");
  for(const [name,key] of [["New Sale","Create Billing"],["POS Billing","POS Billing"],["Add Product","Products & Categories"],["Add Customer","Customers"],["Record Expense","Expenses & Accounting"],["View Inventory","Inventory & Stock"],["View All Sales","Sales & Orders"]]){
    await page.locator(".rf-home").getByRole("button",{name,exact:true}).click();
    await page.locator(".rf-crumb b").getByText(key,{exact:true}).waitFor();
    if(name.startsWith("Add ")){
      await page.locator(".modal-backdrop").waitFor();
      await page.locator(".modal-backdrop button").first().click();
    }
    await nav("Dashboard & Analytics");
  }
  assert.deepEqual(errors,[]);
  await nav("POS Billing");
  await button("Invoice actions").waitFor();
  fail=true;
  await nav("Dashboard & Analytics");
  await page.getByText("Retry test",{exact:false}).first().waitFor();
  await button("Retry").click();
  await page.locator(".rf-tile").first().waitFor();
  assert.equal(errors.filter(e=>!e.includes("503")).length,0);
  console.log("Dashboard checks passed, including recovery from a deliberate 503");
}finally{await browser.close()}
