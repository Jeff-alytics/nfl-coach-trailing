'use strict';
const fs=require('node:fs');
const rows=require('./schedule.json');
const file=require('node:path').join(__dirname,'site','live.json');
const feed=JSON.parse(fs.readFileSync(file,'utf8'));
const endpoint='https://site.api.espn.com/apis/site/v2/sports/football/nfl/';
async function get(path){
 const response=await fetch(endpoint+path,{signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw Error('ESPN returned '+response.status);
 return response.json();
}
function elapsed(q,t){
 const pair=String(t).split(':').map(Number),rem=pair[0]*60+pair[1];
 if(!(q>=1&&q<=5&&rem>=0&&rem<=(q===5?600:900)&&pair[1]<60))throw Error('Clock unavailable');
 return (q===5?4200:q*900)-rem;
}
function parseGame(ev,sm,row){
 const c=sm.header.competitions[0],s=ev.status,fin=s.type.completed;
 const teams=['away','home'].map(side=>c.competitors.find(t=>t.homeAway===side));
 const normalize=t=>({WSH:'WAS',LAR:'LA',JAC:'JAX'}[t]||t);
 if(String(sm.header.id)!==row[6]||teams.some((t,i)=>normalize(t.team.abbreviation)!==row[2+i])||!!c.status.type.completed!==!!fin)throw Error('Game mismatch');
 let end=fin&&s.period<=4?3600:elapsed(s.period,s.displayClock);
 if(fin&&s.period===5){
  const plays=[...(sm.drives?.previous||[]),sm.drives?.current].filter(Boolean).flatMap(d=>d.plays||[]).filter(p=>p.period.number===5);
  if(!plays.length)throw Error('Missing OT');
  end=Math.max(...plays.map(p=>elapsed(5,p.clock.displayValue)));
 }
 const scores=(sm.scoringPlays||[]).map(p=>[elapsed(p.period.number,p.clock.displayValue),Number(p.awayScore),Number(p.homeScore)]).sort((a,b)=>a[0]-b[0]);
 let prev=0,a=0,h=0,at=0,ht=0;
 function add(t){if(a<h)at+=t-prev;if(h<a)ht+=t-prev;prev=t}
 for(const [t,away,home] of scores){
  if(t>end||!(away>=a&&home>=h))throw Error('Invalid scoring sequence');
  add(t);a=away;h=home;
 }
 add(end);
 if(!end||a!==+teams[0].score||h!==+teams[1].score)throw Error('Incomplete scoring data');
 return {values:[end,at,ht,!fin],final:fin};
}
async function update(){
 const today=new Date().toLocaleDateString('sv-SE',{timeZone:'America/New_York'});
 const open=rows.filter(r=>!feed[r[6]]?.final&&r[0]<=today);
 const weeks=new Set(open.map(r=>r[1]));
 if(!weeks.size&&process.env.GITHUB_EVENT_NAME!=='schedule'){
  const next=rows.find(r=>!feed[r[6]]?.final);
  if(next)weeks.add(next[1]);
 }
 let changed=0,issues=0,checked=false;
 for(const week of weeks){
  try{
   const board=await get('scoreboard?dates=2026&seasontype=2&week='+week);
   if(!Array.isArray(board.events)||!board.events.length)throw Error('No scoreboard events');
   checked=true;
   console.log('Week',week,'events',board.events.length);
   for(const row of rows.filter(r=>r[1]===week&&!feed[r[6]]?.final)){
    const id=row[6],event=board.events.find(e=>String(e.id)===id);
    if(!event){console.warn('Missing event',id);issues++;continue}
    if(event.status.type.state==='pre'||Date.parse(event.date)>Date.now())continue;
    try{
     const result=parseGame(event,await get('summary?event='+id),row);
     if(JSON.stringify(result.values)===JSON.stringify(feed[id]?.values))continue;
     feed[id]={...result,source:'ESPN',asOf:new Date().toISOString()};changed++;
    }catch(err){issues++;console.warn('Could not update',id,err.message)}
   }
  }catch(err){issues++;console.warn(err.message)}
 }
 console.log('Changed games',changed,'issues',issues);
 // Publish the poll time even when no game clock moved. Keep the previous
 // timestamp if ESPN returned no usable scoreboard.
 if(checked){
  feed._check={at:new Date().toISOString(),issues};
  fs.writeFileSync(file,JSON.stringify(feed,null,2)+'\n');
 }
 if(issues)console.warn('::warning::Some ESPN requests failed. Previously validated results were retained.');
}
if(require.main===module)update().catch(err=>{console.error(err);process.exitCode=1});
module.exports={parseGame};

