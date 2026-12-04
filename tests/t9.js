const {JSDOM}=require("jsdom");const fs=require("fs");let posts=[],office=[];
const R={r1:{id:"r1",job:"Astoria",name:"North stair",hand:"LHU",kind:"inside",standoff:2.125,out:{},createdAt:"1"},r2:{id:"r2",job:"Astoria",name:"South stair",hand:"RHU",kind:"inside",standoff:2.125,out:{},createdAt:"2"}};
const dom=new JSDOM(fs.readFileSync(require("path").join(__dirname,"../index.html"),"utf8"),{url:"https://x.test/",runScripts:"dangerously",pretendToBeVisual:true,virtualConsole:new (require("jsdom").VirtualConsole)(),
 beforeParse(w){w.matchMedia=()=>({matches:false,addEventListener(){}});w.sessionStorage.setItem("hwSplashSeen","1");w.localStorage.setItem("ridgeway-crew-pin","0000");w.localStorage.setItem("handrailWizard.openJobs",'{"Astoria":1}');w.localStorage.setItem("handrailWizard.v1",JSON.stringify(R));
  w.fetch=async(u,o)=>{if(o&&o.method==="POST"){const b=JSON.parse(o.body);if(b.action==="jsonlist")return{json:async()=>({ok:true,files:office.map(n=>({name:n,updated:1}))})};posts.push(b.name+" ["+JSON.parse(b.json).rails.length+" rails]");office.push(b.name);return{json:async()=>({ok:true})}}return{json:async()=>({v:"x"})}}}});
const w=dom.window;w.scrollTo=()=>{};const wait=t=>new Promise(r=>setTimeout(r,t));const tabs=()=>[...w.document.querySelectorAll(".tabs button")].map(b=>b.textContent).join(" ");
const btns=()=>[...w.document.querySelectorAll(".jobh .btn,.stairsend")].map(b=>b.textContent).join(" / ");
setTimeout(async()=>{console.log("buttons:",btns());
 w.document.querySelector(".stairsend").click();await wait(200);console.log("sent one:",posts.join(", "),"| buttons:",btns(),"| tabs:",tabs());
 posts=[];w.document.querySelector(".jobh .btn").click();await wait(200);
 const sh=w.document.getElementById("repsheet");if(sh){console.log("unexpected prompt",sh.textContent);}
 console.log("send all:",posts.join(", "),"| tabs:",tabs());
 // open the rail from Sent tab, check review buttons
 [...w.document.querySelectorAll(".tabs button")][2].click();w.document.querySelector("button.rl").click();w.__t&&0;
 const S=w.document.querySelectorAll(".top button");[...S].find(b=>b.textContent==="Review")&&[...S].find(b=>b.textContent==="Review").click();
 console.log("review buttons:",[...w.document.querySelectorAll(".next .btn")].map(b=>b.textContent).join(" / "));
},400);
