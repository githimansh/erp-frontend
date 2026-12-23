// Run via npm test against the built preview and synthetic report fixture.
import {chromium} from "playwright-core";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";

const fixture=JSON.parse(readFileSync(process.env.ERP_FIXTURE || "target/browser-report.json"));
const browser=await chromium.launch({channel:"chrome",headless:true});
try{
  const page=await browser.newPage({viewport:{width:1145,height:613}});
  page.setDefaultTimeout(7000);
  const errors=[];
  page.on("pageerror",e=>{errors.push(e.message);console.error(e.stack)});
  page.on("console",msg=>{if(msg.type()==="error"){errors.push(msg.text());console.error(msg.text().slice(0,180))}});
  const paths=[],posts=[];
  const products=["Banana","Tomato","Grapes","Apple"].map((name,i)=>({id:String(i+1),data:{
    name,productCode:name.slice(0,3).toUpperCase()+"-00"+(i+1),stock:[250,180,120,75][i],category:i===1?"Vegetables":"Fruits",sellingPrice:[500,20,50,100][i],costPrice:[400,16,45,75][i]
  }}));
  await page.route((process.env.ERP_API || "http://localhost:8080") + "/**",async route=>{
    const path=new URL(route.request().url()).pathname;
    paths.push(path);
    if(route.request().method()==="POST"&&!path.endsWith("/login"))posts.push(route.request().postDataJSON());
    const now=Date.now()/1000;
    const body=path.endsWith("/products")?products:path.endsWith("/pos/checkout")?fixture.invoices[0]:path.endsWith("/login")?{role:"ADMIN",token:"fixture."+Buffer.from(JSON.stringify({sub:"admin@example.invalid",iat:now,exp:now+3600})).toString("base64")+".fixture"}:
      path.endsWith("/bank/statement")?{lines:[],matched:0,unmatched:0}:path.endsWith("/financial")?fixture.report:path.endsWith("/pos/invoices")?fixture.invoices:
      path.endsWith("/returns")?fixture.returns:path.endsWith("/overview")?{}:[];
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
  await nav("Store Profile");
  await button("Update Profile").waitFor();
  await page.getByText("Signed in successfully").waitFor({state:"hidden",timeout:10000});
  await snap("store-profile");
  assert(!paths.some(p=>p.includes("storeProfile")));
  await button("Remove Logo").click();
  await page.locator(".sp input[type=file]").first().setInputFiles({name:"logo.svg",mimeType:"image/svg+xml",buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12"/>')});
  await button("Change Logo").waitFor();
  await page.locator(".sp input[type=tel]").fill("111234567890");
  await button("Update Profile").click();
  await page.locator(".notice").waitFor();
  assert.equal(posts.at(-1).data.phone,"1112345678");
  await page.setViewportSize({width:390,height:844});
  await snap("profile-mobile");
  await page.setViewportSize({width:1236,height:592});
  const tomato=products.splice(1,1)[0];
  await nav("Products & Categories");
  await button("Edit Banana").waitFor();
  products.splice(1,0,tomato);
  await button("Refresh").click();
  await button("Edit Tomato").waitFor();
  assert.equal(await page.locator(".sp-change").count(),3);
  await snap("products");
  await page.locator(".sp select").last().selectOption("low");
  assert.equal(await page.locator(".sp tbody tr").count(),0);
  await page.locator(".sp select").last().selectOption("");
  const count=()=>page.locator(".sp tbody tr").count();
  await page.locator(".sp select").first().selectOption("Vegetables");
  assert.equal(await count(),1);
  await page.locator(".sp select").first().selectOption("");
  await page.getByLabel("Search catalog").fill("BAN-");
  assert.equal(await count(),1);
  await page.getByLabel("Search catalog").fill("");
  await button("Product Code").click();
  assert.equal(await page.locator(".sp tbody tr:first-child td:nth-child(2)").textContent(),"APP-004");
  await button("Edit Banana").click();
  await button("Save record").click();
  await page.locator(".record-modal").waitFor({state:"hidden"});
  assert.equal(posts.at(-1).id,"1");
  await button("Add New Product").click();
  await page.locator(".record-modal input").first().fill("New");
  await button("Save record").click();
  await page.locator(".record-modal").waitFor({state:"hidden"});
  assert.equal(posts.at(-1).data.name,"New");
  page.once("dialog",d=>d.accept());
  await button("Delete Banana").click();
  await page.waitForTimeout(300);
  assert.equal(posts.at(-1).action,"DELETE");
  products.push(...Array.from({length:8},(_,i)=>({id:String(i+5),data:{name:"More"+i,stock:0}})));
  await button("Refresh").click();
  await button("Next page").click();
  assert.equal(await count(),2);
  assert.match(await page.locator(".sp-change").first().innerText(),/200[.]0%/);
  await page.setViewportSize({width:390,height:844});
  await snap("products-mobile");
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  console.log("Store profile, request paths, product filters, sorting, CRUD, pagination and mobile passed");
}finally{await browser.close()}
