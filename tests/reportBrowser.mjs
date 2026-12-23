// Run via npm test against the built preview and synthetic report fixture.
import {chromium} from "playwright-core";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import ExcelJS from "exceljs";
const fixture=JSON.parse(readFileSync(process.env.ERP_FIXTURE || "target/browser-report.json"));
const browser=await chromium.launch({channel:"chrome",headless:true});
try{
  const page=await browser.newPage({viewport:{width:1360,height:820}});
  page.setDefaultTimeout(25000);
  const errors=[];
  page.on("pageerror",e=>{errors.push(e.message);console.error(e.stack)});
  page.on("console",msg=>{if(msg.type()==="error"){errors.push(msg.text());console.error(msg.text().slice(0,180))}});
  // All requests to the API are intercepted. The test never submits a real sale or return.
  await page.route((process.env.ERP_API || "http://localhost:8080") + "/**",async route=>{
    const path=new URL(route.request().url()).pathname;
    const now=Date.now()/1000;
    if(path.endsWith("/returns")&&route.request().method()==="POST"){
      const request=route.request().postDataJSON();
      assert.equal(request.items[0].expectedReturned,1);
      assert.equal(request.items[0].quantity,1);
      assert.equal(request.invoiceNo,fixture.invoices[0].invoiceNo);
      const extra={...fixture.returns[0],returnNo:"RETURN-BROWSER-TEST",reason:request.reason};
      fixture.invoices[0].returnStatus="Full";
      fixture.returns.push(extra);
      await route.fulfill({json:extra,headers:{"Access-Control-Allow-Origin":"*"}});
      return;
    }
    const body=path.endsWith("/login")?{role:"USER",token:"fixture."+Buffer.from(JSON.stringify({iat:now,exp:now+3600})).toString("base64")+".fixture"}:
      path.endsWith("/financial")?fixture.report:path.endsWith("/pos/invoices")?fixture.invoices:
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
  assert.equal(await page.locator("nav button").filter({hasText:/Quality|Deployment|Development/}).count(),0);
  assert.equal(await page.locator("nav button").filter({hasText:"Payments & GST"}).count(),0);
  await button("Collapse sidebar").click();
  await button("Expand sidebar").click();
  await nav("POS Billing");
  await button("Invoice actions").click();
  await page.screenshot({path:"target/pos-screen.png"});
  assert.deepEqual(await page.locator(".pos-action-menu button").allTextContents(),["View","Return"]);
  await button("View").click();
  await page.locator(".invoice-preview-modal").waitFor();
  const original=page.waitForEvent("download");
  await button("Download Invoice").click();
  assert.equal((await original).suggestedFilename(),fixture.invoices[0].invoiceNo+".pdf");
  await button("Close").click();
  await button("Invoice actions").click();
  await button("Return").click();
  const qty=page.locator("dialog input[type=number]");
  await page.setViewportSize({width:360,height:800});
  await page.waitForTimeout(350);
  await page.screenshot({path:"target/return-mobile.png"});
  assert.ok(await page.locator("dialog").evaluate(d=>d.scrollWidth<=d.clientWidth+1));
  assert.ok(!(await page.locator("dialog").innerText()).includes("\uFFFD"));
  await qty.fill("2");
  assert.ok(await page.locator("dialog .btn-primary").isDisabled());
  await qty.fill("1");
  assert.equal(await qty.getAttribute("max"),"1");
  assert.match(await page.locator("dialog .btn-primary").innerText(),/105/);
  await page.locator("dialog input[name=reason]").fill("Second return");
  page.once("dialog",d=>d.accept());
  await page.locator("dialog .btn-primary").click();
  await page.locator("dialog.credit-note,dialog[aria-label='Return invoice']").waitFor();
  await page.getByText("RETURN-BROWSER-TEST",{exact:true}).first().waitFor();
  await button("Close").click();
  await page.locator(".pos-tag.state-2").waitFor();
  await button("Invoice actions").click();
  assert.ok(await button("Return").isDisabled());
  await page.keyboard.press("Escape");
  await page.setViewportSize({width:1366,height:860});
  await nav("Returns & Refunds");
  await page.locator(".credit-list").getByText("View",{exact:true}).first().click();
  assert.equal(await page.getByText("Customer credit",{exact:true}).count(),0);
  const returnDialog=page.locator("dialog.rf-dialog");
  assert.ok((await returnDialog.innerText()).includes(fixture.returns[0].returnNo));
  const downloadCredit=page.waitForEvent("download");
  await button("Download Invoice").click();
  const creditPdf=await downloadCredit;
  await creditPdf.saveAs("target/credit-note.pdf");
  assert.ok(readFileSync("target/credit-note.pdf").toString("latin1").includes(fixture.returns[0].returnNo));
  await button("Print Invoice").click();
  await button("Thermal Print").click();
  await button("Share on WhatsApp").click();
  assert.equal(await page.evaluate(()=>window.printJobs.length),2);
  assert.ok(await page.evaluate(()=>decodeURIComponent(window.shares[0]).includes("Original invoice")));
  await button("Close").click();
  await button("More Accounting & Financial Reports").click();
  await nav("Sales & Financial Reports");
  await button("Generate Reports").click();
  await page.locator(".figures").waitFor();
  assert.match(await page.locator(".figures").innerText(),/45\.00/);
  for(const [name,ext] of [["PDF","pdf"],["Excel","xlsx"]]){
    const download=page.waitForEvent("download",{timeout:15000}).catch(e=>e);
    await page.locator(".financial button").filter({hasText:"Download "+name}).click();
    const file=await download;
    if(file instanceof Error)throw new Error(await page.locator(".financial").innerText().then(t=>t.slice(0,220))); await file.saveAs("target/report."+ext);
    await page.locator(".financial [role=status]").waitFor({state:"hidden"});
  }
  const book=new ExcelJS.Workbook();
  await book.xlsx.readFile("target/report.xlsx");
  assert.equal(book.worksheets.length,Object.keys(fixture.report.sections).length);
  assert.equal(book.getWorksheet("Profit Analysis").getCell("H4").value,45);
  for(const [name,rows] of Object.entries(fixture.report.sections)){
    const sheet=book.getWorksheet(name);
    assert.ok(sheet);
    rows.forEach((row,i)=>Object.values(row).forEach((value,j)=>{
      if(typeof value==="number")assert.equal(sheet.getCell(i+4,j+1).value,value,name);
    }));
  }
  const pdf=readFileSync("target/report.pdf").toString("latin1");
  assert.ok(pdf.startsWith("%PDF")&&pdf.includes("INR 45.00"));
  assert.ok(pdf.includes("INR 105.00")&&pdf.includes("INR 210.00"));
  const firstTheme=await page.locator("html").getAttribute("data-theme");
  await button("Profile").click();await page.locator(".theme-toggle").click();await button("Dismiss").click();
  await page.waitForFunction(theme=>document.documentElement.dataset.theme!==theme,firstTheme);
  await page.locator(".financial select").selectOption({label:"Product Sales"});
  for(const width of [320,360,375,390,430,768,1024,1280,1440,1920]){
    await page.setViewportSize({width,height:850});
    await page.waitForTimeout(300);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width));
  }
  await page.setViewportSize({width:390,height:840});
  // The media-query listener closes desktop navigation on the first mobile frame.
  const backdrop = page.locator(".mobile-sidebar-backdrop")
  await backdrop.waitFor({state:"detached"})
  await page.locator(".mobile-sidebar-toggle").click()
  await backdrop.waitFor({state:"visible"})
  await backdrop.click({position:{x:380,y:300}})
  await backdrop.waitFor({state:"detached"})
  await page.locator(".mobile-sidebar-toggle").click();
  page.once("dialog",d=>d.accept());
  await button("Logout").click();
  await page.locator("#email").waitFor();
  assert.deepEqual(errors,[]);
  console.log("Browser report, POS, return history, downloads, widths, theme and logout checks passed");
}finally{await browser.close()}
