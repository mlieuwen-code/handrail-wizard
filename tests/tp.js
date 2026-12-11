require("fake-indexeddb/auto");const {JSDOM}=require("jsdom");const fs=require("fs");const posts=[];let online=true;
const R={r1:{id:"r1",job:"Astoria",name:"North stair",hand:"LHU",kind:"inside",standoff:2.125,out:{},createdAt:"1"},r2:{id:"r2",job:"Astoria",name:"South stair",hand:"RHU",kind:"inside",standoff:2.125,out:{},createdAt:"2"}};
const dom=new JSDOM(fs.readFileSync(require("path").join(__dirname,"../index.html"),"utf8"),{url:"https://x.test/",runScripts:"dangerously",pretendToBeVisual:true,virtualConsole:new (require("jsdom").VirtualConsole)(),beforeParse(w){
 w.indexedDB=indexedDB;w.IDBKeyRange=IDBKeyRange;w.matchMedia=()=>({matches:false,addEventListener(){}});w.sessionStorage.setItem("hwSplashSeen","1");w.localStorage.setItem("ridgeway-crew-pin","0000");w.localStorage.setItem("handrailWizard.openJobs",JSON.stringify({Astoria:1}));w.localStorage.setItem("handrailWizard.v1",JSON.stringify(R));
 Object.defineProperty(w.navigator,"onLine",{get:()=>online,configurable:true});
 w.fetch=async(u,o)=>{if(!online)throw new TypeError("offline");if(o&&o.method==="POST"){const b=JSON.parse(o.body);if(b.action==="jsonlist")return{json:async()=>({ok:true,files:[]})};posts.push(b.action+":"+b.name+(b.b64?" ("+b.b64.length+" b64)":""));return{json:async()=>({ok:true})}}return{json:async()=>({v:"x"})}}}});
const w=dom.window;w.scrollTo=()=>{};const T=()=>w.__t;const wait=t=>new Promise(r=>setTimeout(r,t));
const jpg="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==";
setTimeout(async()=>{
 await T().putPhoto({id:"a",railId:"r1",data:jpg,at:1});await T().putPhoto({id:"b",railId:"r1",data:jpg,at:2});await T().putPhoto({id:"c",railId:"r2",data:jpg,at:3});
 // review screen shows the photos
 w.document.querySelector("button.rl").click();[...w.document.querySelectorAll(".top button")].find(b=>b.textContent==="Review").click();await wait(150);console.log("review thumbs:",w.document.querySelectorAll(".pth img").length,"| button:",w.document.querySelector(".padd").textContent);
 w.document.querySelector(".top .home").click();
 // send one stair: its JSON + its 2 photos, not r2's
 w.document.querySelector(".stairsend").click();await wait(300);console.log("send stair:",posts.join(", "));posts.length=0;
 // offline send all: photos wait, then go when back online
 online=false;w.document.querySelector(".jobh .btn").click();await wait(200);console.log("offline posts:",posts.length,"| r2 photo queued:",(await T().photosOf("r2"))[0].queued);
 online=true;w.dispatchEvent(new w.Event("online"));await wait(400);console.log("back online:",posts.join(", "));
 w.document.querySelector("button.rl")&&0;
 console.log("sheet:",[...w.document.querySelectorAll(".ssheet .sbox")].map(t=>t.textContent).join(" | "));
},400);
