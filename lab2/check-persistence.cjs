const {chromium} = require("playwright");
const {prepareEditor, showFlow, dismissWelcomeTour} = require("./editor-capture.cjs");
(async () => {
    const browser = await chromium.launch({headless:true, args:["--no-sandbox"]});
    try {
        const page = await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1.5});
        await prepareEditor(page, "http://localhost:1880");
        await showFlow(page, "lab2-tab-11");
        const response = await page.request.post("http://localhost:1880/inject/l2-11-read");
        if (!response.ok()) throw Error("Read inject failed: " + response.status());
        await page.waitForTimeout(1500);
        await dismissWelcomeTour(page);
        await page.screenshot({path:"lab2/evidence/file-after-restart.png"});
    } finally {
        await browser.close();
    }
})().catch(error => {console.error(error);process.exitCode=1;});
