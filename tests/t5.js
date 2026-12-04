const {JSDOM}=require("jsdom");const fs=require("fs");
const dom=new JSDOM(fs.readFileSync(require("path").join(__dirname,"../index.html"),"utf8"),{url:"https://x.test/",runScripts:"dangerously",pretendToBeVisual:true},{virtualConsole:new (require("jsdom").VirtualConsole)()});w0=0;
const w=dom.window;w.scrollTo=()=>{};setTimeout(()=>{
const T=w.__t;const click=t=>{const b=[...w.document.querySelectorAll("button")].find(b=>(b.querySelector("b")?b.querySelector("b").textContent:b.textContent).trim()===t);if(!b)throw "no button "+t+" | "+[...w.document.querySelectorAll("button")].map(b=>b.textContent).join(",");b.click()};
const q=()=>w.document.querySelector(".q").textContent;
const type=s=>{for(const ch of s)click(ch)};
w.document.querySelector(".newrail").click();
const inp=w.document.querySelector("input");inp.value="Astoria";inp.dispatchEvent(new w.Event("input"));click("Next ›");
const i2=w.document.querySelector("input");i2.value="North";i2.dispatchEvent(new w.Event("input"));click("Next ›");
click("Inside only");click("Left hand");click('2 1/8"');click("Wall return");click("One turn");
console.log(q());type("12");click("Next ›");     // WR->lt
type("6");click("1/2");click("Next ›");           // lt->g
type("7");click("Next ›");                         // riser
type("120");click("Next ›");type("70");click("Next ›");

click("U-turn landing");
console.log(q());type("5");click("Next ›");type("40");click("Next ›");type("5");click("Next ›");

type("7");click("Next ›");type("118");click("Next ›");type("69");click("Next ›");
click("End of rail");
click("Straight");click("Bent post");console.log(q());type("12");click("Next ›");click("Fascia");click("Single (SF)");type("3");click("Next ›");
console.log(q());
const r=Object.values(T.rails)[0];console.log(T.check(r));
console.log(JSON.stringify(T.payload("Astoria")));
},300);
