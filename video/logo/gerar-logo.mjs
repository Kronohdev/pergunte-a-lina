// Gera a logo do Team Cobalt em PNG (1920x1080, 16:9) a partir de logo-cobalt.html.
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
const dir = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
const b = await chromium.launch({ channel: "msedge" });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto(pathToFileURL(path.join(dir, "logo-cobalt.html")).href);
await p.evaluate(() => document.fonts.ready);
await p.waitForTimeout(300);
await p.screenshot({ path: path.join(dir, "team-cobalt.png") });
await b.close();
console.log("ok -> video/logo/team-cobalt.png");
