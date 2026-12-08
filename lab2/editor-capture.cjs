async function prepareEditor(page, base) {
    await page.goto(base);
    await page.waitForFunction(() => window.RED?.settings?.set && RED.nodes?.workspace);
    await page.evaluate(() => {
        RED.settings.set("editor.view.view-show-welcome-tours", false);
        RED.settings.set("debug.filter", "filterCurrent");
    });
    await page.reload();
    await page.waitForFunction(() => window.RED?.nodes?.workspace?.("lab2-tab-01") && RED.debug?.clearMessageList);
    const tour = page.locator(".red-ui-tourGuide-popover");
    await tour.waitFor({state: "visible", timeout: 3500}).catch(() => {});
    if (await tour.isVisible()) await page.keyboard.press("Escape");
    await tour.waitFor({state: "hidden"});
    const decline = page.getByText("No, do not enable notifications", {exact: true});
    if (await decline.isVisible()) await decline.click();
    await page.evaluate(() => {
        RED.actions.invoke("core:toggle-palette", false);
        RED.sidebar.show("debug");
    });
}

async function showFlow(page, id) {
    await page.evaluate(id => {
        RED.workspaces.show(id);
    }, id);
    await page.waitForTimeout(300);
    await page.evaluate(() => {
        RED.debug.clearMessageList(true);
        RED.actions.invoke("core:zoom-fit");
    }, id);
    await page.waitForTimeout(500);
}

module.exports = {prepareEditor, showFlow};
