const {chromium}=require("playwright");
const fs=require("fs"),cp=require("child_process"),crypto=require("crypto");
const base="http://localhost:5678",evidence="lab4/evidence",shots="lab4/screenshots";
const compose=(args,opts={})=>cp.execFileSync("docker",["compose","-f","lab4/compose.yaml",...args],{encoding:"utf8",timeout:120000,...opts});
const flows=fs.readdirSync("lab4/flows").filter(x=>x.endsWith(".json")).sort().map(x=>({file:x,w:JSON.parse(fs.readFileSync("lab4/flows/"+x))}));
const expected = {
 "flow-01-manual-set.json":["n8n-nodes-base.manualTrigger","n8n-nodes-base.set","n8n-nodes-base.code"],
 "flow-02-code.json":["n8n-nodes-base.manualTrigger","n8n-nodes-base.code","n8n-nodes-base.noOp"],
 "flow-03-if.json":["n8n-nodes-base.manualTrigger","n8n-nodes-base.code","n8n-nodes-base.if","n8n-nodes-base.noOp","n8n-nodes-base.noOp"],
 "flow-04-set.json":["n8n-nodes-base.manualTrigger","n8n-nodes-base.set","n8n-nodes-base.code"],
 "flow-05-http.json":["n8n-nodes-base.manualTrigger","n8n-nodes-base.httpRequest","n8n-nodes-base.code"],
 "flow-06-schedule.json":["n8n-nodes-base.scheduleTrigger","n8n-nodes-base.code"],
 "flow-09-redis.json":["n8n-nodes-base.manualTrigger","n8n-nodes-base.redis","n8n-nodes-base.redis"],
 "flow-10-redis.json":["n8n-nodes-base.manualTrigger","n8n-nodes-base.redis","n8n-nodes-base.redis","n8n-nodes-base.code"]
};
const actualFiles=flows.map(x=>x.file).sort();
if(JSON.stringify(actualFiles)!==JSON.stringify(Object.keys(expected).sort()))throw Error("Expected exactly eight lab4 workflows; found "+actualFiles.join(", "));
for(const {file,w} of flows){
 const types=w.nodes.map(n=>n.type).sort(),wanted=expected[file].slice().sort();
 if(JSON.stringify(types)!==JSON.stringify(wanted))throw Error(file+" node types mismatch: "+types.join(", "));
 if(!w.id||new Set(w.nodes.map(n=>n.id)).size!==w.nodes.length)throw Error(file+" has missing or duplicate node IDs");
 const nodeNames=new Set(w.nodes.map(n=>n.name));
 if(nodeNames.size!==w.nodes.length)throw Error(file+" has duplicate node names");
 if(!JSON.stringify(w).includes("Smirnov")||!JSON.stringify(w).includes("СДП УИР 241"))throw Error(file+" is missing student identification");
 for(const [source,outputs] of Object.entries(w.connections||{})){
  if(!nodeNames.has(source))throw Error(file+" connection source does not exist: "+source);
  for(const output of outputs.main||[])for(const edge of output||[])if(!nodeNames.has(edge.node))throw Error(file+" connection target does not exist: "+edge.node);
 }
}
(async()=>{
 const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 const res=[];
 try{
  const password=crypto.randomBytes(24).toString("hex")+"A1!";
  const email="lab4-test@example.invalid";
  const owner=await page.request.post(base+"/rest/owner/setup",{data:{email,firstName:"Arseniy",lastName:"Smirnov",password}});
  res.push({ownerSetup:owner.status()});
  if(!owner.ok())throw Error("Owner setup HTTP "+owner.status());
  const auth=await page.request.post(base+"/rest/login",{data:{emailOrLdapLoginId:email,password}});
  res.push({login:auth.status()});
  // Import using the official CLI, keeping credentials in the disposable container only.
  fs.writeFileSync("lab4/data/redis-credential.json",JSON.stringify([{id:"lab4redis0000001",name:"Lab4 Redis Smirnov",type:"redis",data:{host:"host.docker.internal",port:6379,database:0,password:"",ssl:false}}]));
  compose(["exec","-T","n8n","n8n","import:credentials","--input=/data/redis-credential.json"]);
  fs.unlinkSync("lab4/data/redis-credential.json");
  compose(["exec","-T","n8n","n8n","import:workflow","--separate","--input=/imports"]);
  await page.goto(base+"/home/workflows",{waitUntil:"domcontentloaded"});await page.waitForTimeout(3000);
  const version=fs.readFileSync(evidence+"/n8n-version.txt","utf8").trim();
  await page.screenshot({path:shots+"/01-version-editor.png"});
  for(const {file,w} of flows){
   const record={file,id:w.id};res.push(record);
   try{
    await page.goto(base+"/workflow/"+w.id,{waitUntil:"domcontentloaded"});
    const execute=page.getByRole("button",{name:/^Execute(?: workflow)?$/i}).last();
    await execute.waitFor({timeout:30000});
    await page.waitForTimeout(1200);
    await execute.click();
    await page.waitForTimeout(6500);
    // Browser evidence and actual independent Redis assertions.
    const statusText=(await page.locator("body").innerText()).slice(-12000);
    record.editorUrl=page.url();
    record.visibleStatus=statusText.split("\n").filter(x=>/execut|success|error|fail/i.test(x)).slice(-12);
    await page.screenshot({path:shots+"/"+file.replace("flow-","").replace(".json",".png")});
    if(file.startsWith("flow-09")){record.redisGet=compose(["exec","-T","redis","redis-cli","GET","smirnov"]).trim();if(record.redisGet!=="Smirnov / СДП УИР 241")throw Error("Redis GET mismatch");}
    if(file.startsWith("flow-10")){record.redisExists=compose(["exec","-T","redis","redis-cli","EXISTS","smirnov"]).trim();if(record.redisExists!=="0")throw Error("Redis key still exists");}
    // Fetch actual stored execution summaries where the editor API exposes them.
    const q=new URLSearchParams({filter:JSON.stringify({workflowId:w.id}),limit:"5"});
    let rows=[];
    for(let attempt=0;attempt<12;attempt++){
      const ex=await page.request.get(base+"/rest/executions?"+q);
      if(ex.ok()){
        const x=await ex.json();
        const found=x.data?.results||x.data?.data||x.data||x.results||[];
        if(Array.isArray(found))rows=found;
      }
      if(rows.some(z=>z.status==="success"||z.status==="error"||z.status==="crashed"))break;
      await page.waitForTimeout(1000);
    }
    record.executions=rows.map(z=>({id:z.id,status:z.status,finished:z.finished,workflowId:z.workflowId}));
    if(!rows.length)throw Error("No execution record was stored for "+file);
    if(!rows.some(z=>z.status==="success"))throw Error("Execution did not finish successfully for "+file+": "+JSON.stringify(record.executions));
    // Inspect the same executed nodes a student opens during the defense.
    const demoNodes = file.startsWith("flow-03") ? ["True", "False"] :
      file.startsWith("flow-09") ? ["Redis Set", "Redis Get"] :
      file.startsWith("flow-10") ? ["Redis Delete", "Exists check"] :
      [w.nodes.at(-1).name];
    record.outputScreens = [];
    for (const [index, name] of demoNodes.entries()) {
      await page.locator('[data-test-id="canvas-node"][data-node-name=' + JSON.stringify(name) + ']').dblclick();
      const output = page.locator('[data-test-id="output-panel"]');
      await output.waitFor({timeout:10000});
      const table = output.getByText("Table", {exact:true}).first();
      if (await table.isVisible()) await table.click();
      const expected = name === "True" ? "high" : name === "False" ? "low" :
        name === "Redis Get" ? "Smirnov / СДП УИР 241" : null;
      if (expected) await output.getByText(expected, {exact:false}).first().waitFor();
      const filename = file.slice(5,7) + "-output-" + (index + 1) + ".png";
      await page.screenshot({path:shots + "/" + filename, animations:"disabled"});
      record.outputScreens.push({node:name,file:filename});
      await page.locator('[data-test-id="ndv-close-button"]').click();
    }
   }catch(e){record.error=String(e.message).slice(0,500);}

  }
  // Export roundtrip, so the actual n8n format is available separately.
  compose(["exec","-T","n8n","n8n","export:workflow","--all","--pretty","--output=/data/n8n-export.json"]);
  fs.copyFileSync("lab4/data/n8n-export.json",evidence+"/n8n-export.json");
 }finally{fs.writeFileSync(evidence+"/results.json",JSON.stringify(res,null,2));await browser.close();}
 if(res.some(x=>x.error||x.screenshotError))process.exitCode=1;
})().catch(e=>{console.error(e.message);process.exitCode=1;});
