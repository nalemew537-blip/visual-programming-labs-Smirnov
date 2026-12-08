const {prepareEditor,showFlow,dismissWelcomeTour}=require("./editor-capture.cjs");
const {chromium}=require("playwright");
const fs=require("fs");
const out="lab2/evidence";
const base="http://localhost:1880";
const flows=fs.readdirSync("lab2/flows").filter(f=>f.endsWith(".json")).sort().map(f=>({file:f,nodes:JSON.parse(fs.readFileSync("lab2/flows/"+f))}));
const expectedTypes={
 "flow-01-inject-debug.json":["tab","inject","debug"],
 "flow-02-function.json":["tab","inject","function","debug"],
 "flow-03-switch.json":["tab","inject","inject","function","switch","debug","debug"],
 "flow-04-change.json":["tab","inject","change","debug"],
 "flow-05-template.json":["tab","inject","template","debug"],
 "flow-06-http-request.json":["tab","inject","http request","debug"],
 "flow-07-mqtt.json":["tab","mqtt-broker","inject","function","mqtt out","mqtt in","debug"],
 "flow-08-endpoints.json":["tab","http in","function","http response","http in","function","http response","http in","function","http response"],
 "flow-09-dashboard.json":["tab","ui_tab","ui_group","inject","function","ui_gauge","ui_chart"],
 "flow-10-telegram.json":["tab","telegram bot","telegram receiver","function","telegram sender","debug"],
 "flow-11-files.json":["tab","inject","function","file","debug","inject","file in","debug"],
 "flow-12-context.json":["tab","inject","function","debug"]
};
const actualFlowFiles=flows.map(f=>f.file).sort();
const expectedFlowFiles=Object.keys(expectedTypes).sort();
if(JSON.stringify(actualFlowFiles)!==JSON.stringify(expectedFlowFiles))throw Error("Expected all 12 mandatory Node-RED flow files; found "+actualFlowFiles.join(", "));
for(const {file,nodes} of flows){
 const types=nodes.map(n=>n.type).sort(),wanted=expectedTypes[file].slice().sort();
 if(JSON.stringify(types)!==JSON.stringify(wanted))throw Error(file+" node inventory mismatch: "+types.join(", "));
 const ids=new Set(nodes.map(n=>n.id));
 if(ids.size!==nodes.length)throw Error(file+" contains duplicate node IDs");
 const tab=nodes.find(n=>n.type==="tab");
 if(!tab||!tab.label.includes("Smirnov")||!tab.label.includes("СДП УИР 241"))throw Error(file+" is missing student/group identification");
 for(const n of nodes)for(const wire of n.wires||[])for(const target of wire)if(!ids.has(target))throw Error(file+" has dangling wire from "+n.id+" to "+target);
}
const get=(file,type)=>flows.find(f=>f.file===file).nodes.filter(n=>n.type===type);
const inject=(file)=>get(file,"inject");
const f1=inject("flow-01-inject-debug.json")[0],d1=get("flow-01-inject-debug.json","debug")[0];
if(f1.repeat!=="5"||f1.topic!=="lab2/Smirnov/basic"||d1.complete!=="true"||d1.targetType!=="full")throw Error("Flow 01 must repeat every 5 seconds and Debug must show the complete message");
const f2=get("flow-02-function.json","function")[0].func;
for(const token of ["const values","let sum","for (","if (","else","student:","group:"])if(!f2.includes(token))throw Error("Flow 02 is missing required JavaScript construct: "+token);
const sw=get("flow-03-switch.json","switch")[0];
if(sw.outputs!==2||sw.property!=="payload.category"||sw.rules.length!==2)throw Error("Flow 03 must have two Switch outputs");
const change=get("flow-04-change.json","change")[0];
for(const prop of ["topic","timestamp","payload"])if(!change.rules.some(r=>r.p===prop))throw Error("Flow 04 does not set msg."+prop);
const template=get("flow-05-template.json","template")[0];
if(template.syntax!=="mustache"||template.field!=="payload"||!template.template.includes("{{payload.student}}"))throw Error("Flow 05 Mustache configuration is incomplete");
const http=get("flow-06-http-request.json","http request")[0];
if(http.method!=="GET"||!/^https:\/\//.test(http.url))throw Error("Flow 06 must call a public HTTPS API using GET");
const mqtt=flows.find(f=>f.file==="flow-07-mqtt.json").nodes;
const broker=mqtt.find(n=>n.type==="mqtt-broker"),pub=mqtt.find(n=>n.type==="mqtt out"),sub=mqtt.find(n=>n.type==="mqtt in");
if(broker.broker!=="broker.hivemq.com"||broker.port!=="1883"||pub.topic!==sub.topic||!pub.topic.includes("Smirnov"))throw Error("Flow 07 MQTT publisher/subscriber configuration mismatch");
const routes=get("flow-08-endpoints.json","http in").map(n=>n.url).sort();
if(JSON.stringify(routes)!==JSON.stringify(["/api/info","/api/items","/api/text"]))throw Error("Flow 08 must expose exactly the three required GET routes");
const dashboard=flows.find(f=>f.file==="flow-09-dashboard.json").nodes;
if(!dashboard.some(n=>n.type==="ui_gauge")||!dashboard.some(n=>n.type==="ui_chart"))throw Error("Flow 09 requires both Gauge and Chart");
const bot=get("flow-10-telegram.json","telegram bot")[0];
const botFn=get("flow-10-telegram.json","function")[0].func;
if(bot.botname!=="tvl_lab2_smirnov_bot"||!botFn.includes("/start")||!botFn.includes("/info")||!botFn.includes("Echo:"))throw Error("Flow 10 bot commands or echo are incomplete");
const files=flows.find(f=>f.file==="flow-11-files.json").nodes.filter(n=>n.type==="file"||n.type==="file in");
if(files.length!==2||files.some(n=>n.filename!=="/data/smirnov-lab2.json"))throw Error("Flow 11 must read and write the same persistent /data file");
const context=get("flow-12-context.json","function")[0].func;
if(!context.includes("flow.get(")||!context.includes("flow.set("))throw Error("Flow 12 must demonstrate flow context");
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
