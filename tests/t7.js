const {JSDOM}=require("jsdom");const fs=require("fs");
const dom=new JSDOM(fs.readFileSync(require("path").join(__dirname,"../index.html"),"utf8"),{url:"https://x.test/",runScripts:"dangerously",pretendToBeVisual:true,virtualConsole:new (require("jsdom").VirtualConsole)(),beforeParse(w){w.matchMedia=()=>({matches:false,addEventListener(){}})}});
const w=dom.window;w.scrollTo=()=>{};const click=t=>{const b=[...w.document.querySelectorAll("button")].find(b=>(b.querySelector("b")?b.querySelector("b").textContent:b.textContent).trim()===t);if(!b)throw new Error("no "+t+" on "+q());b.click()};const q=()=>(w.document.querySelector(".code")?w.document.querySelector(".code").textContent+" ":"")+w.document.querySelector(".q").textContent;const type=s=>{for(const c of s)click(c)};
setTimeout(()=>{w.document.querySelector(".newrail").click();let i=w.document.querySelector("input");i.value="Vara";i.dispatchEvent(new w.Event("input"));click("Next ›");i=w.document.querySelector("input");i.value="Odd stair";i.dispatchEvent(new w.Event("input"));click("Next ›");
click("Outside/Freehand");click("Right hand");click('2 1/8"');
console.log(q());click("Coped post");
console.log(q(),"|",[...w.document.querySelectorAll(".opt b")].map(b=>b.textContent).join(" "));click("Ground under nose");type("6");click("Next ›");   // CP->g
click("Top mount");
console.log(q());w.document.querySelector(".pcell[aria-label='Plate centred']").click();
console.log(q());click("Bottom nose");type("7");click("Next ›");
click("Top nose");type("100");click("Next ›");type("60");click("Next ›");
console.log(q());click("Left turn");type("30");click("Not square");const inp=w.document.querySelector(".mini input");inp.value="135";inp.dispatchEvent(new w.Event("input"));click("Next ›");
click("Ground under nose");type("20");click("Next ›");click("Bottom nose");type("5");click("Next ›");
click("Top nose");type("50");click("Next ›");type("30");click("Next ›");
click("Wall return");click("No obstruction");
console.log("now:",q());
const r=Object.values(w.__t.rails)[0];console.log("issues:",w.__t.check(r));console.log(JSON.stringify(w.__t.payload("Vara").rails[0].chain));
// change a code in the middle via review jump
},300);
setTimeout(()=>{const T=w.__t,r=Object.values(T.rails)[0];
 w.eval("1");const S=T.steps(r);const i=S.findIndex(s=>s.id==="fc:3");console.log("fc:3 opts sum:",S[i].sum());S[i].set("rt");T.derive(r);console.log(r.rows.map(x=>x.from+">"+x.to).join(" "));
 S[S.findIndex(s=>s.id==="fc:2")].set("O");T.derive(r);console.log("after end in middle:",r.rows.map(x=>x.from+">"+x.to).join(" "));
 // old outside rail made with the guided flow converts
 const old={id:"o1",job:"X",name:"Old",hand:"LHU",kind:"outside",standoff:2.125,out:{},w:{start:{end:"WR",turn:0,legs:[{len:12}]},pipes:[{riser:7,nn:90,rise:50,mids:[],after:"end",land:{legs:[]}}],end:{turn:0,code:"BP",legs:[{len:12}]}}};
 T.rails.o1=old;T.steps(old);T.derive(old);console.log("old converted:",old.rows.map(x=>x.from+">"+x.to+(x.len!=null?"("+x.len+")":"")).join(" "),T.check(old));
},900);
