// Run via npm test against the built preview and synthetic report fixture.
import {chromium} from "playwright-core";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";

const fixture=JSON.parse(readFileSync(process.env.ERP_FIXTURE || "target/browser-report.json"));
const browser=await chromium.launch({channel:"chrome",headless:true});
try{
  const page=await browser.newPage({viewport:{width:1232,height:627}});
  page.setDefaultTimeout(7000);
  const errors=[];
  page.on("pageerror",e=>{errors.push(e.message);console.error(e.stack)});
  page.on("console",msg=>{if(msg.type()==="error"){errors.push(msg.text());console.error(msg.text().slice(0,180))}});
  const paths=[],posts=[];
  const customers=["Himanshu Kumar","Nisha Roy","Amit Singh","Vikram","Pooja Sharma","Kiran","Ravi Kumar","Vikram"].map((name,i)=>({
    id:String(i),createdAt:new Date(Date.now()-(7-i)*86400000-(i<5?60:0)*86400000).toISOString(),
    data:{name,phone:"987650000"+(i===7?3:i),email:i===3?"":"customer"+i+"@example.in",address:i%2?"House 5, Model Town, Jalandhar":"D49, Block D, Sector 47",lastInvoiceNo:"INV"+i}
  }));
  const bills=customers.map(({data},i)=>({invoiceNo:data.lastInvoiceNo,customerPhone:data.phone,customer:data.name,grandTotal:[5200,3800,4200,2500,3750,1800,2300,1200][i],dueAmount:i===3?300:0}));
  const credits=[{invoiceNo:"INV3",dueApplied:300,refundAmount:300}];
  await page.route((process.env.ERP_API || "http://localhost:8080") + "/**",async route=>{
    const path=new URL(route.request().url()).pathname;
    paths.push(path);
    if(route.request().method()==="POST"&&!path.endsWith("/login"))posts.push(route.request().postDataJSON());
    const now=Date.now()/1000;
    const body=path.endsWith("/customers")?customers:path.endsWith("/pos/checkout")?fixture.invoices[0]:path.endsWith("/login")?{role:"ADMIN",token:"fixture."+Buffer.from(JSON.stringify({sub:"admin@example.invalid",iat:now,exp:now+3600})).toString("base64")+".fixture"}:
      path.endsWith("/bank/statement")?{lines:[],matched:0,unmatched:0}:path.endsWith("/financial")?fixture.report:path.endsWith("/pos/invoices")?bills:
      path.endsWith("/returns")?credits:path.endsWith("/overview")?{}:[];
    await route.fulfill({json:body,headers:{"Access-Control-Allow-Origin":"*"}});
  });
  await page.addInitScript(()=>{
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

  const snap=name=>page.screenshot({path:"target/"+name+".png",fullPage:true});
  await nav("Customers");
  await button("Edit Nisha Roy").waitFor();
  await page.getByText("Signed in successfully").waitFor({state:"hidden",timeout:10000});
  await snap("customers");
  const table=page.locator(".customer-list tbody");
  assert.equal(await table.locator("tr").count(),8);
  assert.match(await page.locator(".sp-stats").innerText(),/24,750.00/);
  await page.getByLabel("Customer filter").selectOption("due");
  assert.equal(await table.locator("tr").count(),0);
  credits[0].dueApplied=150;
  await button("Refresh").click();
  await table.getByText("Vikram").waitFor();
  assert.match(await table.innerText(),/150.00/);
  await page.getByLabel("Customer filter").selectOption("");
  await page.getByLabel("Search customers").fill("CUS-008");
  assert.equal(await table.locator("tr").count(),1);
  for(const name of ["Export Excel (CSV)","Export PDF"]){
    const event=page.waitForEvent("download");
    await button(name).click();
    const file=await event;
    assert.equal(await file.failure(),null);
  }
  await page.getByLabel("Search customers").fill("");
  await page.locator(".sp-pages select").selectOption("5");
  await button("Next page").click();
  assert.equal(await table.locator("tr").count(),3);
  await button("Previous page").click();
  await button("Edit Nisha Roy").click();
  await button("Save record").click();
  await page.locator(".record-modal").waitFor({state:"hidden"});
  assert.equal(posts.at(-1).id,"1");
  await button("Add New Customer").click();
  await page.locator(".record-modal input").first().fill("Sample");
  await page.locator(".record-modal input[type=tel]").fill("123456789012");
  await button("Save record").click();
  await page.locator(".record-modal").waitFor({state:"hidden"});
  assert.equal(posts.at(-1).data.phone,"1234567890");
  page.once("dialog",d=>d.accept());
  await button("Delete Nisha Roy").click();
  await page.waitForTimeout(300);
  assert.equal(posts.at(-1).action,"DELETE");
  await page.setViewportSize({width:390,height:844});
  await page.locator(".notice button").click();
  assert((await button("Edit Nisha Roy").boundingBox()).width>=36);
  await snap("customers-mobile");
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  console.log("Customer register, amounts, filters, pagination, exports, CRUD, mobile passed");
}finally{await browser.close()}
