const { chromium } = require("playwright");
const b = await chromium.launch(); const p = await b.newPage();
await p.goto("http://localhost:8080"); await p.waitForSelector("#status.pill-ok");
