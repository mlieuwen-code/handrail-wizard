// Handrail Wizard fuzz tester: random taps through the real app in jsdom, invariants checked after every action.
const {JSDOM,VirtualConsole}=require("jsdom");const fs=require("fs");const ORIG=require("./orig.js");
const HTML=fs.readFileSync(process.env.HTML_FILE||require("path").join(__dirname,"../index.html"),"utf8");
const CODES=new Set(["WR","BP","CP","O","g","bn","tn","rt","lt"]),ENDS=new Set(["WR","BP","CP","O"]);
const allowed=f=>ENDS.has(f)?["g","rt","lt"]:f==="g"?["bn"]:f==="bn"?["tn"]:(f==="tn"||f==="rt"||f==="lt")?["rt","lt","g","WR","BP","CP","O"]:[];
function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296}}
const BOARD={ok:true,state:{jobs:[{id:"a",name:"Astoria",builder:"Apcon",address:"12 Main"},{id:"b",name:"Vara Apartments",builder:"RF Properties",address:""},{id:"c",name:"Edge",builder:"Adera",address:"Surrey"},{id:"d",name:"Latimer",builder:"Vesta",address:"Langley"},{id:"e",name:"53A",builder:"RKDI",address:""}]}};
const tick=ms=>new Promise(r=>setTimeout(r,ms||0));

async function run(seed,steps){
  const R=rng(seed),pick=a=>a[Math.floor(R()*a.length)],chance=p=>R()<p;const careful=seed%2===0;   // even seeds behave like a careful crew member
  const errors=[],log=[];let office=new Set(chance(.5)?["Astoria (North stair).json","Astoria.json"]:[]);let online=true;let net="ok";
  let store={"handrailWizard.theme":pick(["auto","ridgeway","night","sun","hivis","wizard","classic"]),"ridgeway-board-jobs":chance(.7)?JSON.stringify({at:1,jobs:BOARD.state.jobs}):undefined};
  if(chance(.6))store["ridgeway-crew-pin"]="0000";
  let dom,w,gen=0;
  const boot=async()=>{const my=++gen;
    const vc=new VirtualConsole();vc.on("jsdomError",e=>{if(my!==gen)return;if(!/Not implemented|navigation/i.test(e.message))errors.push("jsdomError: "+(e.detail&&e.detail.stack||e.message))});
    vc.on("error",(...a)=>{if(my!==gen)return;const m=a.map(x=>x&&x.stack||String(x)).join(" ");errors.push("console.error: "+m)});
    dom=new JSDOM(HTML,{url:"https://mlieuwen-code.github.io/handrail-wizard/",runScripts:"dangerously",pretendToBeVisual:true,virtualConsole:vc,beforeParse(win){
      win.matchMedia=()=>({matches:false,addEventListener(){}});win.sessionStorage.setItem("hwSplashSeen","1");
      for(const k in store)if(store[k]!=null)win.localStorage.setItem(k,store[k]);
      Object.defineProperty(win.navigator,"onLine",{get:()=>online,configurable:true});
      win.navigator.clipboard={writeText:async()=>{}};win.scrollTo=()=>{};win.HTMLElement.prototype.scrollIntoView=function(){};
      win.URL.createObjectURL=()=>"blob:x";win.URL.revokeObjectURL=()=>{};win.HTMLAnchorElement.prototype.click=function(){};
      win.fetch=async(u,o)=>{await tick(1);
        if(net==="throw"||!online)throw new TypeError("Failed to fetch");
        if(/action=board/.test(String(u)))return{json:async()=>net==="garbage"?{ok:false}:BOARD};
        if(o&&o.method==="POST"){const b=JSON.parse(o.body);
          if(b.pin!=="0000")return{json:async()=>({ok:false,error:"bad pin"})};
          if(net==="fail")return{json:async()=>({ok:false,error:"Server busy"})};
          if(b.action==="jsonlist")return{json:async()=>({ok:true,files:[...office].map(n=>({name:n,updated:Date.now()}))})};
          if(b.action==="savejson"){JSON.parse(b.json);if(b.name.length>200)return{json:async()=>({ok:false,error:"Bad file name"})};if(!/\.json$/.test(b.name))errors.push("bad file name "+b.name);office.add(b.name);if(/[\\/:*?"<>|]/.test(b.name)||b.name.length>200)errors.push("unsafe file name: "+b.name);return{json:async()=>({ok:true})}}
          return{json:async()=>({ok:false,error:"Unknown request"})}}
        return{json:async()=>({v:"same"})}};
    }});
    w=dom.window;await tick(30);
  };
  await boot();
  const $$=s=>[...w.document.querySelectorAll(s)];
  const click=el=>{if(el){el.dispatchEvent(new w.MouseEvent("click",{bubbles:true}))}};
  const btn=t=>$$("button").find(b=>b.textContent.trim()===t);
  const T=()=>w.__t;
  const check=(where)=>{
    const app=w.document.getElementById("app");
    if(app&&/Something went wrong on this screen/.test(app.textContent))errors.push("CRASH SCREEN at "+where+": "+(app.querySelector("pre")||{}).textContent);
    let raw;try{raw=JSON.parse(w.localStorage.getItem("handrailWizard.v1")||"{}")}catch(e){errors.push("storage not JSON")}
    const rails=T().rails;
    for(const r of Object.values(rails)){if(!r)continue;
      try{T().derive(r)}catch(e){errors.push("derive threw: "+e.message+" rail "+JSON.stringify(r).slice(0,300));continue}
      const rows=r.rows||[];
      rows.forEach((x,i)=>{if(!CODES.has(x.from)||!CODES.has(x.to))errors.push("bad code "+x.from+">"+x.to);
        if(i>0&&x.from!==rows[i-1].to)errors.push("chain gap at "+i+" "+rows[i-1].to+"/"+x.from);
        for(const k of["len","rise","angle","stud","standoff"])if(x[k]!=null&&!Number.isFinite(x[k]))errors.push("non-number "+k+"="+x[k]);
        if(x.angle!=null&&!(x.angle>-180&&x.angle<180))errors.push("angle out of range "+x.angle)});
      let iss;try{iss=T().check(r)}catch(e){errors.push("check threw "+e.message);continue}
      let out;try{out=T().toV3(r);JSON.stringify(out)}catch(e){errors.push("toV3 threw "+e.message);continue}
      if(!iss.length){
        if(!rows.length)errors.push("ready with no rows");
        else{if(!ENDS.has(rows[0].from))errors.push("ready but starts at "+rows[0].from);if(!ENDS.has(rows[rows.length-1].to))errors.push("ready but ends at "+rows[rows.length-1].to);
          rows.forEach((x,i)=>{if(i>0&&ENDS.has(x.from))errors.push("end code in middle");if(x.from==="bn"&&x.to==="tn"&&!(x.rise>0&&x.rise<x.len))errors.push("ready with bad rise")});
          if(r.kind==="outside")rows.forEach((x,i)=>{if(!allowed(x.from).includes(x.to))errors.push("freehand rule broken but ready: "+x.from+">"+x.to)})}
        if(!(r.job||"").trim()||!(r.name||"").trim()||!r.hand||!r.kind)errors.push("ready without job/name/hand/kind")}
      // same file as the Field Sheet's own exporter (guided rails; freehand both-sides adds an extra copy on purpose)
      if(r.job&&r.name&&!(r.kind==="outside"&&r.both)){try{const a=JSON.stringify(out),b=JSON.stringify(ORIG.toV3(JSON.parse(JSON.stringify(r))));if(a!==b)errors.push("export differs from Field Sheet: "+a.slice(0,200)+" VS "+b.slice(0,200))}catch(e){}}
      if(r.kind==="outside"&&r.both&&out.length!==2)errors.push("both sides should export 2 rails, got "+out.length);
    }
    if(w.document.querySelector(".top")&&!w.document.querySelector(".q"))errors.push("wizard screen without a question at "+where);
  };
  const typeSane=()=>{const q=w.document.querySelector(".q").textContent,code=(w.document.querySelector(".code")||{}).textContent||"";
    const dig=v=>{for(const ch of String(v))click($$(".kp button").find(b=>b.textContent===ch))};
    if(/n-n/.test(q))dig(90+Math.floor(R()*60));else if(/Rise/.test(q))dig(40+Math.floor(R()*30));else if(/tread height/i.test(q))dig(6+Math.floor(R()*3));
    else if(/Standoff/.test(q))dig(2);else dig(1+Math.floor(R()*48));if(chance(.5))click(pick($$(".fr button")))};
  const typeKeypad=()=>{if(careful&&chance(.9))return typeSane();const n=Math.floor(R()*4);const digits=$$(".kp button").filter(b=>/^\d$/.test(b.textContent));
    if(chance(.1)){click($$(".kp button").find(b=>b.textContent==="Clear"));return}
    for(let i=0;i<n;i++)click(pick(digits));
    if(chance(.4))click(pick($$(".fr button")));
    if(chance(.08))click($$(".kp button").find(b=>/minus/.test(b.textContent)));
    if(chance(.1))click($$(".kp button").find(b=>b.getAttribute("aria-label")==="Backspace"));};
  const words=["Astoria","Edge","53A","Vara Apartments","","   ","North","South stair","A/B:\\*?<>|","Ünïcode ✓","x".repeat(120),"North","N","Back"];
  // careful crew member: answer every screen sensibly until the rail reaches review
  const finish=async()=>{let flights=0;for(let k=0;k<80;k++){
      if(w.document.getElementById("brksheet")){click($$("#brksheet button")[0]);continue}
      if(w.document.getElementById("pinsheet")){const i=w.document.querySelector("#pinsheet input");i.value="0000";click($$("#pinsheet button")[0]);continue}
      if(!w.document.querySelector(".top")||w.document.querySelector(".rv"))return;
      const q=w.document.querySelector(".q").textContent;
      if(w.document.querySelector(".kp")){typeSane();click($$(".next .btn").find(b=>!b.classList.contains("codes")))}
      else if(w.document.querySelector("input[type=text]")){const i=w.document.querySelector("input[type=text]");if(!i.value.trim()){i.value=pick(["Astoria","Edge","Latimer","53A"]);i.dispatchEvent(new w.Event("input"))}
        if(/stair/.test(q)){i.value=pick(["North","South stair","Front steps","Back"]);i.dispatchEvent(new w.Event("input"))}click($$(".next .btn").find(b=>!b.classList.contains("codes")))}
      else if(w.document.querySelector(".opt")){const o=$$(".opt");let c;
        if(/At the top of flight/.test(q)){flights++;c=flights>=1+Math.floor(R()*2)?o.find(b=>/End of rail/.test(b.textContent)):pick(o.filter(b=>!/End of rail/.test(b.textContent)))}
        else if(/where does the rail go next/.test(q)){const names=o.map(b=>b.querySelector("b").textContent);flights++;
          c=flights>6&&o.find(b=>/ends/.test(b.textContent))?pick(o.filter(b=>/ends/.test(b.textContent))):pick(o.filter(b=>!/ends/.test(b.textContent)).length?o.filter(b=>!/ends/.test(b.textContent)):o)}
        else c=pick(o);
        click(c);const n=$$(".next .btn").find(b=>!b.classList.contains("codes"));if(n&&w.document.querySelector(".opt[aria-pressed=true]")&&w.document.querySelector(".q").textContent===q)click(n)}
      else click($$(".next .btn").find(b=>!b.classList.contains("codes")));
      await tick(1);check("finish "+q)}};
  for(let s=0;s<steps;s++){
    const before=errors.length;let act="";
    try{
      if(chance(.015)){act="reload";store={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}const keep=JSON.stringify(T().rails);const old=w;await tick(20);await boot();setTimeout(()=>{try{old.close()}catch(e){}},200);
        const after=JSON.stringify(T().rails);for(const id of Object.keys(JSON.parse(keep)))if(!(id in JSON.parse(after)))errors.push("rail lost after reload "+id)}
      else if(chance(.03)){act="net";online=chance(.7);net=pick(["ok","ok","ok","fail","throw","garbage"]);if(online)w.dispatchEvent(new w.Event("online"))}
      // pop-ups first
      else if(w.document.getElementById("brksheet")){act="break-sheet";click(pick($$("#brksheet button")))}
      else if(w.document.getElementById("repsheet")){act="replace-sheet";click(pick($$("#repsheet button")))}
      else if(w.document.getElementById("pinsheet")){act="pin";const i=w.document.querySelector("#pinsheet input");i.value=chance(.7)?"0000":"1111";click($$("#pinsheet button")[chance(.85)?0:1])}
      else if(w.document.getElementById("clrsheet")){act="clear-sheet";click(pick($$("#clrsheet button")))}
      else if(w.document.getElementById("bsheet")){act="board-picker";const q=w.document.querySelector("#bsheet input");if(chance(.4)){q.value=pick(["a","ve","zzz",""]);q.dispatchEvent(new w.Event("input"))}const rs=$$("#bsheet .brow");if(rs.length&&chance(.8))click(pick(rs));else click(btn("Cancel"))}
      else if(w.document.getElementById("setsheet")){act="settings";const opts=$$("#setsheet button");click(pick(opts))}
      else if(w.document.getElementById("gsheet")){act="codes-close";click(w.document.getElementById("gsheet"))}
      else if(!w.document.querySelector(".top")){ // home
        const r=R();
        if(r<.25||!Object.keys(T().rails).length){act="new";click(w.document.querySelector(".newrail"))}
        else if(r<.45){act="open rail";const rl=$$("button.rl");if(rl.length)click(pick(rl));else click(pick($$(".jobh")))}
        else if(r<.55){act="toggle job";click(pick($$(".jobh h2")))}
        else if(r<.62){act="tab";click(pick($$(".tabs button")))}
        else if(r<.70){act="send all";click(pick($$(".jobh .btn")))}
        else if(r<.76){act="send stair";click(pick($$(".stairsend")))}
        else if(r<.79){act="clear";click(w.document.querySelector(".clr"))}
        else if(r<.84){act="swipe";const c=pick($$(".sw .rl"));if(c){const ev=(t,x)=>c.dispatchEvent(new w.MouseEvent(t,{bubbles:true,clientX:x,clientY:10}));ev("pointerdown",300);ev("pointermove",250);ev("pointermove",chance(.5)?100:220);ev("pointerup",100);if(chance(.5))click(w.document.querySelector(".sw.act .del"))}}
        else if(r<.88){act="undo";click(w.document.querySelector(".toast button"))}
        else if(r<.92){act="settings";click(w.document.querySelector(".icbtn"))}
        else {act="check updates";click(w.document.getElementById("chk"))}
      } else { // wizard
        const q=w.document.querySelector(".q").textContent;const r=R();
        if(careful&&!w.document.querySelector(".rv")&&r<.25){act="finish";await finish()}
        else if(careful&&!w.document.querySelector(".rv")&&r<.30){act="careful-next";if(w.document.querySelector(".kp"))typeSane();else if(w.document.querySelector("input[type=text]")&&!w.document.querySelector(".mini input")){const i=w.document.querySelector("input[type=text]");if(!i.value.trim()){i.value=pick(["Astoria","Edge","Latimer"]);i.dispatchEvent(new w.Event("input"))}}else if(w.document.querySelector(".opt")){click(pick($$(".opt")));}click($$(".next .btn").find(b=>!b.classList.contains("codes")))}
        else if(r<(careful?.13:.04)){act="home";click(w.document.querySelector(".top .home"))}
        else if(r<(careful?.15:.10)){act="back";click(btn("‹ Back"))}
        else if(r<(careful?.16:.14)){act="review";click(btn("Review"))}
        else if(r<(careful?.165:.16)){act="codes";click(w.document.querySelector(".next .codes"))}
        else if(w.document.querySelector(".rv")){ // review screen
          const rr=R();
          if(rr<.45){act="jump";click(pick($$(".rv button")))}
          else if(rr<.6){act="first blank";click(btn("Go to the first blank ›"))}
          else if(rr<.75){act="review send";click(pick($$(".next .btn").filter(b=>!b.classList.contains("codes"))))}
          else if(rr<.8){act="share";click(btn("Share file"))}
          else if(rr<.82){act="sketch";click(w.document.querySelector(".plan.tapme"));const sk=w.document.getElementById("sksheet");if(sk)click(sk.querySelector(".btn"))}
          else if(rr<.85){act="delete rail";click(btn("Delete this rail"));click(btn("Delete"))}
          else {act="home";click(w.document.querySelector(".top .home"))}
        }
        else if(w.document.querySelector("input[type=text]")&&!w.document.querySelector(".kp")&&!w.document.querySelector(".mini input")){
          act="text "+q;const inp=w.document.querySelector("input[type=text]");
          if(chance(.2)&&w.document.querySelector(".bpick")){click(w.document.querySelector(".bpick"))}
          else{inp.value=careful&&chance(.8)?pick(["Astoria","Edge","53A","North","South stair","Front steps"]):pick(words);inp.dispatchEvent(new w.Event("input"));const sg=$$(".bsug .brow");if(sg.length&&chance(.4))click(pick(sg));else click(pick($$(".next .btn").filter(b=>!b.classList.contains("codes"))))}
        }
        else if(w.document.querySelector(".kp")){act="number "+q;typeKeypad();
          if(w.document.querySelector(".mini")&&chance(.3)){const segs=$$(".mini .seg button");if(segs.length)click(pick(segs));const mi=w.document.querySelector(".mini input");if(mi&&chance(.6)){mi.value=pick(["135","90","180","0","-5","abc","45.5","999",""]);mi.dispatchEvent(new w.Event("input"))}}
          if(w.document.querySelector(".opts")&&chance(.3))click(pick($$(".opt")));      // post mount on keypad screens
          if(chance(.08))click(btn("Rail ends here instead ›"));
          else if(chance(.85))click($$(".next .btn").find(b=>!b.classList.contains("codes")));
        }
        else if(w.document.querySelector(".opt")){act="choice "+q;click(pick($$(".opt")));if(w.document.querySelector(".next .btn.pri")&&chance(.3))click(w.document.querySelector(".next .btn.pri"))}
        else {act="next";click($$(".next .btn").find(b=>!b.classList.contains("codes")))}
      }
      await tick(3);
      check(act);
    }catch(e){errors.push("harness/app threw during "+act+": "+(e.stack||e.message))}
    log.push(act);
    if(errors.length>before){return{seed,errors:[...new Set(errors)],last:log.slice(-12),step:s,rails:Object.values(T()?T().rails:{}).length}}
  }
  // final: all rails, a full export through the app's own payload path
  const res={seed,errors:[...new Set(errors)],rails:Object.values(T().rails).length,ready:Object.values(T().rails).filter(r=>{try{return !T().check(r).length}catch(e){return false}}).length,office:office.size,steps};
  w.close();return res;
}
module.exports={run};
process.on('unhandledRejection',e=>{if(!/getElementById|closed/.test(String(e&&e.message)))console.log('UNHANDLED',e&&e.stack)});
if(require.main===module){(async()=>{const from=+process.argv[2]||1,n=+process.argv[3]||10,steps=+process.argv[4]||150;const out=[];
  for(let k=0;k<n;k++){const r=await run(from+k,steps);out.push(r);if(r.errors.length)console.log("FAIL seed",r.seed,"step",r.step,"\n  ",r.errors.slice(0,3).join("\n   ").slice(0,900),"\n   last:",r.last&&r.last.join(" | "))}
  const fails=out.filter(r=>r.errors.length);console.log(JSON.stringify({runs:n,fails:fails.length,rails:out.reduce((a,r)=>a+(r.rails||0),0),ready:out.reduce((a,r)=>a+(r.ready||0),0),filesSent:out.reduce((a,r)=>a+(r.office||0),0)}));
  fs.writeFileSync("results-"+from+".json",JSON.stringify(out));process.exit(0)})()}
