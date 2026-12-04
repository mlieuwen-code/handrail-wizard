// Verbatim export functions from the Handrail Field Sheet
const ENDS=["WR","BP","CP","O"],isEnd=c=>ENDS.includes(c);
const postEnd=(rows,i)=>{const x=rows[i];return (i===0&&(x.from==="BP"||x.from==="CP"))||(i===rows.length-1&&(x.to==="BP"||x.to==="CP"))};
function flights(r){const f=[];r.rows.forEach((x,i)=>{if(x.from==="bn"&&x.to==="tn")f.push(i)});return f}
function postOut(m,o){const mount=m.mount||"top";if(mount!=="top")o.mount=mount;
  if(mount==="top"){if(m.plateAlong)o.plateAlong=m.plateAlong;if(m.plateCross)o.plateCross=m.plateCross}
  else{if(m.standoff!=null)o.standoff=m.standoff;if(m.flange)o.flange=m.flange;if(m.flange==="SF"&&m.flangeFace)o.flangeFace=m.flangeFace;if(m.postAdjust)o.postAdjust=m.postAdjust}
  return o}
function rowOut(x,first,post,last){const o={from:x.from,to:x.to};["len","rise","angle","h","ms","stud"].forEach(k=>{if(x[k]!=null)o[k]=x[k]});if(first&&x.hFrom!=null)o.hFrom=x.hFrom;if(post)postOut(x,o);
  const lvl=isLevelRow(x);
  if(lvl&&x.needsPosts)o.needsPosts=true;
  if((first||last)&&x.wallMount!=null)o.wallMount=x.wallMount;
  if(lvl&&x.posts&&x.posts.length){const ps=x.posts.filter(p=>p.at!=null).map(p=>postOut(p,{at:p.at}));if(ps.length)o.posts=ps}
  if(x.fieldSplices&&x.fieldSplices.length)o.fieldSplices=x.fieldSplices.map(f=>f.at==null?{}:{at:f.at});
  return o}
const isLevelRow=x=>!(x.from==="bn"&&x.to==="tn")&&!(x.from==="g"&&x.to==="bn");
function toV3(r){
  const rail={version:3,id:r.id,job:r.job.trim(),name:r.name.trim(),hand:r.hand,side:"inside",chain:r.rows.map((x,i)=>rowOut(x,i===0,postEnd(r.rows,i),i===r.rows.length-1))};
  if(r.standoff!=null&&r.standoff!==2.125)rail.standoff=r.standoff;
  const mps=(r.mp||[]).filter(m=>m.fromBn!=null&&m.dropFromTn!=null).map(m=>{return postOut(m,{flight:m.flight,fromBn:m.fromBn,dropFromTn:m.dropFromTn})});
  if(mps.length)rail.midPosts=mps;
  const list=[rail];
  if(r.kind==="inout"){flights(r).forEach((_,k)=>{const f=k+1,o=(r.out||{})[f]||{mode:"standard"};if(o.mode==="none")return;
    const or={version:3,id:r.id+"-out"+f,job:rail.job,name:rail.name,hand:r.hand==="RHU"?"LHU":"RHU",side:"outside",outsideOf:r.id,flight:f,standard:true};
    if(o.mode==="obstruction"){if(o.botLen!=null)or.bottom={kind:"obstruction",len:o.botLen,end:o.botEnd||"WR"};if(o.topLen!=null)or.top={kind:"obstruction",len:o.topLen,end:o.topEnd||"WR"};if(or.bottom||or.top)or.standard=false}
    if(o.mode==="custom"){const b=(o.botRows||[]).map(x=>rowOut(x)),t=(o.topRows||[]).map(x=>rowOut(x));if(b.length)or.bottom={kind:"custom",rows:b};if(t.length)or.top={kind:"custom",rows:t};if(b.length||t.length)or.standard=false}
    if(r.standoff!=null&&r.standoff!==2.125)or.standoff=r.standoff;
    list.push(or)})}
  return list;
}
module.exports={toV3};
