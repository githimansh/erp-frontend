// Run via npm test against the built preview and synthetic report fixture.
import {chromium} from "playwright-core";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";

const fixture=JSON.parse(readFileSync(process.env.ERP_FIXTURE || "target/browser-report.json"));
const browser=await chromium.launch({channel:"chrome",headless:true});
try{
  const page=await browser.newPage({viewport:{width:1360,height:820}});
  page.setDefaultTimeout(15000);
  const errors=[];
  page.on("pageerror",e=>{errors.push(e.message);console.error(e.stack)});
  page.on("console",msg=>{if(msg.type()==="error"){errors.push(msg.text());console.error(msg.text().slice(0,180))}});
  // All requests to the API are intercepted. The test never submits a real sale or return.
  await page.route((process.env.ERP_API || "http://localhost:8080") + "/**",async route=>{
    const path=new URL(route.request().url()).pathname;
    const now=Date.now()/1000;
    const body=path.endsWith("/login")?{role:"USER",token:"fixture."+Buffer.from(JSON.stringify({iat:now,exp:now+3600})).toString("base64")+".fixture"}:
      path.endsWith("/bank/statement")?{lines:[],matched:0,unmatched:0}:path.endsWith("/financial")?fixture.report:path.endsWith("/pos/invoices")?fixture.invoices:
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
  if(process.env.DARK==="1"){await button("Profile").click();await page.locator(".theme-toggle").click();await button("Dismiss").click()}
  for(const control of await page.locator("nav button[aria-expanded]").all())await control.click();
  const labels=await page.locator("nav button[title]").evaluateAll(els=>els.map(el=>el.title).filter(name=>name!=="Settings"));
  const failures=[];
  const sizes=[360,375,390,430,768,1024,1366,1440,1920];
  for(const name of labels){
    await page.setViewportSize({width:1366,height:860});
    await page.locator("nav").getByRole("button",{name,exact:true}).click();
    await page.waitForTimeout(350);
    await page.locator(".content").waitFor();
    for(const width of sizes){
      await page.setViewportSize({width,height:840});
      const issue=await page.evaluate(async ()=>{
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        const main=document.querySelector("main");
        const nav=document.querySelector(".mobile-sidebar-toggle");
        const bad=Array.from(main.querySelectorAll("*")).filter(el=>{
          const rect=el.getBoundingClientRect();
          if(!rect.width||rect.right<=innerWidth+2)return false;
          return !el.closest('[class*="table-wrap"],.live-chart,[class*="scroll"],.table-responsive');
        }).slice(0,4).map(el=>el.tagName+"."+el.className);
        if(innerWidth<761&&!nav.offsetWidth)return "missing toggle";
        if(document.documentElement.scrollWidth>innerWidth+1||main.scrollWidth>main.clientWidth+2)return bad.join(",")||"overflow";
        if(main.innerText.includes("Module could not"))return "render error";
        return "";
      });
      if(issue)failures.push([name,width,issue]);
    }
  }
  console.log(labels.length+" modules, "+sizes.length+" widths, "+failures.length+" failures");
  console.log(JSON.stringify(Object.fromEntries(failures.map(([name,w,f])=>[name,w+" "+f]))));
  assert.equal(failures.length,0);
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
