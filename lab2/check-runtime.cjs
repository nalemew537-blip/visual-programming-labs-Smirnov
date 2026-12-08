const {prepareEditor,showFlow,dismissWelcomeTour}=require("./editor-capture.cjs");
const {chromium}=require("playwright");
const fs=require("fs");
const out="lab2/evidence";
const base="http://localhost:1880";
const flows=fs.readdirSync("lab2/flows").filter(f=>f.endsWith(".json")).sort().map(f=>({file:f,nodes:JSON.parse(fs.readFileSync("lab2/flows/"+f))}));
(async()=>{
 const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
 const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1.5});
 const results=[];
 try {
  await prepareEditor(page,base);
  for(const {file,nodes} of flows){
   const tab=nodes.find(n=>n.type==="tab");
   try{
    await showFlow(page,tab.id);
    await page.waitForTimeout(500);
    
    for(const n of nodes.filter(n=>n.type==="inject")) {
     const r=await page.request.post(base+"/inject/"+n.id);
     results.push({flow:file,inject:n.name,status:r.status()});
     await page.waitForTimeout(600);
    }
    await page.waitForTimeout(file.includes("mqtt")||file.includes("dashboard")?6500:1200);
    if(file.includes("context")) { const counter=nodes.find(n=>n.type==="inject"); await page.request.post(base+"/inject/"+counter.id); await page.request.post(base+"/inject/"+counter.id); await page.waitForTimeout(700); }
    
    await dismissWelcomeTour(page);
    await page.screenshot({path:out+"/"+file.replace("flow-","editor-").replace(".json",".png")});
   }catch(e){results.push({flow:file,error:String(e)});}
  }
  for(const [name,url,want] of [["text","/api/text",200],["info","/api/info",200],["items","/api/items?id=1",200],["invalid","/api/items?id=abc",400],["missing","/api/items?id=99",404]]){
   try{const r=await page.goto(base+url);results.push({url,status:r.status(),expected:want,body:await page.locator("body").innerText()});await page.screenshot({path:out+"/api-"+name+".png"});}catch(e){results.push({url,error:String(e)});}
  }
  try{await page.goto(base+"/ui/");await page.waitForTimeout(35000);await page.screenshot({path:out+"/dashboard.png"});}catch(e){results.push({dashboard:String(e)});}
  if(results.some(r=>r.error || r.dashboard || (r.expected && r.status!==r.expected) || (r.inject && r.status!==200))) throw Error("Runtime checks failed. See browser-results.json");
 }finally{fs.writeFileSync(out+"/browser-results.json",JSON.stringify(results,null,2));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
