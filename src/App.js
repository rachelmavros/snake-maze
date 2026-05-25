import React, { useEffect, useRef, useState } from "react";

const CELL = 18, COLS = 24, ROWS = 24;
const W = CELL * COLS, H = CELL * ROWS;

function hline(c1,r,c2){const a=[];for(let c=c1;c<=c2;c++)a.push(c+","+r);return a;}
function vline(c,r1,r2){const a=[];for(let r=r1;r<=r2;r++)a.push(c+","+r);return a;}
function bbox(c1,r1,c2,r2){const a=[];for(let c=c1;c<=c2;c++)for(let r=r1;r<=r2;r++)a.push(c+","+r);return a;}

const LEVELS=[
  {walls:[],                                                              movers:[],portals:[],                  target:8, spd:180,nf:1},
  {walls:[...hline(7,8,16),...vline(12,4,7),...vline(12,13,19)],         movers:[{sC:2,sR:12,len:3,axis:"h",min:2,max:19,sp:0.04,t:0}],             portals:[[1,2,22,2]],              target:12,spd:165,nf:1},
  {walls:[...bbox(1,1,4,4),...bbox(19,1,22,4),...bbox(1,19,4,22),...bbox(19,19,22,22)],movers:[{sC:11,sR:8,len:3,axis:"v",min:6,max:17,sp:0.05,t:0},{sC:13,sR:15,len:3,axis:"v",min:6,max:17,sp:0.05,t:Math.PI}],portals:[[0,11,23,11]],target:16,spd:150,nf:2},
  {walls:[...hline(2,3,21),...hline(2,9,20),...hline(3,15,21),...hline(2,20,21)],movers:[{sC:5,sR:6,len:4,axis:"h",min:3,max:20,sp:0.04,t:0},{sC:14,sR:12,len:4,axis:"h",min:3,max:20,sp:0.04,t:Math.PI}],portals:[[1,6,22,17]],target:20,spd:138,nf:1},
  {walls:[...hline(1,1,22),...vline(22,1,18),...hline(3,18,22),...vline(3,3,18),...hline(3,3,19),...vline(19,3,13),...hline(6,13,19)],movers:[{sC:7,sR:7,len:3,axis:"h",min:4,max:16,sp:0.06,t:0},{sC:10,sR:9,len:3,axis:"v",min:4,max:16,sp:0.06,t:1}],portals:[[2,10,21,10]],target:24,spd:125,nf:2},
  {walls:[...vline(5,0,10),...vline(5,14,23),...vline(12,0,8),...vline(12,12,23),...vline(19,0,11),...vline(19,15,23)],movers:[{sC:6,sR:11,len:3,axis:"h",min:6,max:11,sp:0.09,t:0},{sC:13,sR:11,len:3,axis:"h",min:13,max:18,sp:0.09,t:Math.PI},{sC:16,sR:4,len:3,axis:"v",min:1,max:10,sp:0.07,t:0}],portals:[[0,6,23,17],[6,0,17,23]],target:28,spd:112,nf:2},
];

const PU_TYPES=["speed","ghost","shrink"];
const PU_COL={speed:"#ffd700",ghost:"#88aaff",shrink:"#ff88cc"};
const PU_ICO={speed:"⚡",ghost:"👻",shrink:"✂"};
const PU_DUR={speed:5000,ghost:4000};

function rr(ctx,x,y,w,h,r){
  ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.arcTo(x+w,y,x+w,y+r,r);
  ctx.lineTo(x+w,y+h-r);ctx.arcTo(x+w,y+h,x+w-r,y+h,r);
  ctx.lineTo(x+r,y+h);ctx.arcTo(x,y+h,x,y+h-r,r);
  ctx.lineTo(x,y+r);ctx.arcTo(x,y,x+r,y,r);ctx.closePath();
}

function moverKeys(m,tick){
  const amp=(m.max-m.min)/2, mid=m.min+amp;
  const off=Math.round(amp*Math.sin(tick*m.sp+m.t));
  const keys=[];
  for(let i=0;i<m.len;i++)
    keys.push(m.axis==="h"?(m.sC+i+off)+","+m.sR : m.sC+","+(m.sR+i+off));
  return keys;
}

function wallSet(sw,movers,tick){
  const s=new Set(sw);
  movers.forEach(m=>moverKeys(m,tick).forEach(k=>s.add(k)));
  return s;
}

function findEmpty(ws,sn,occ){
  for(let i=0;i<400;i++){
    const c=1+Math.floor(Math.random()*(COLS-2));
    const r=1+Math.floor(Math.random()*(ROWS-2));
    if(!ws.has(c+","+r)&&!sn.some(([a,b])=>a===c&&b===r)&&!occ.some(([a,b])=>a===c&&b===r))
      return[c,r];
  }
  return[2,2];
}

function drawFrame(ctx,G,tick){
  const ws=wallSet(G.sw,G.movers,tick);
  const ghost=G.fx.ghost>Date.now();
  ctx.fillStyle="#0d0d12";ctx.fillRect(0,0,W,H);
  ctx.fillStyle="#161620";
  for(let c=0;c<COLS;c++)for(let r=0;r<ROWS;r++)
    ctx.fillRect(c*CELL+CELL/2-1,r*CELL+CELL/2-1,2,2);
  // static walls
  G.sw.forEach(k=>{
    const[c,r]=k.split(",").map(Number);
    ctx.fillStyle="#252535";rr(ctx,c*CELL+1,r*CELL+1,CELL-2,CELL-2,2);ctx.fill();
    ctx.fillStyle="#353550";ctx.fillRect(c*CELL+2,r*CELL+2,CELL-4,2);
  });
  // moving walls
  G.movers.forEach(m=>{
    moverKeys(m,tick).forEach(k=>{
      const[c,r]=k.split(",").map(Number);
      ctx.fillStyle="#6633aa";rr(ctx,c*CELL+1,r*CELL+1,CELL-2,CELL-2,2);ctx.fill();
      ctx.fillStyle="#bb77ff";ctx.fillRect(c*CELL+2,r*CELL+2,CELL-4,2);
      ctx.fillStyle="#dd99ff";ctx.font="9px monospace";ctx.textAlign="center";ctx.textBaseline="middle";
      ctx.fillText(m.axis==="h"?"↔":"↕",c*CELL+CELL/2,r*CELL+CELL/2);
    });
  });
  // portals
  const pcols=["#00e5ff","#ff44cc"];
  G.portals.forEach(([c1,r1,c2,r2],i)=>{
    const col=pcols[i%pcols.length],pulse=0.55+0.45*Math.sin(tick*0.14);
    [[c1,r1],[c2,r2]].forEach(([c,r])=>{
      ctx.save();ctx.globalAlpha=pulse*0.35;ctx.fillStyle=col;
      ctx.beginPath();ctx.arc(c*CELL+CELL/2,r*CELL+CELL/2,CELL*.85,0,Math.PI*2);ctx.fill();ctx.restore();
      ctx.fillStyle=col;ctx.beginPath();ctx.arc(c*CELL+CELL/2,r*CELL+CELL/2,CELL/2-1,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(c*CELL+CELL/2,r*CELL+CELL/2,3,0,Math.PI*2);ctx.fill();
    });
  });
  // food
  G.foods.forEach(([fc,fr])=>{
    ctx.fillStyle="#ff5533";ctx.beginPath();ctx.arc(fc*CELL+CELL/2,fr*CELL+CELL/2,CELL/2-2,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="rgba(255,200,180,.5)";ctx.beginPath();ctx.arc(fc*CELL+CELL/2-2,fr*CELL+CELL/2-2,2.5,0,Math.PI*2);ctx.fill();
  });
  // powerups
  G.pups.forEach(([pc,pr,type])=>{
    const col=PU_COL[type],pulse=0.75+0.25*Math.sin(tick*0.18);
    ctx.save();ctx.globalAlpha=pulse;ctx.fillStyle=col;
    rr(ctx,pc*CELL+2,pr*CELL+2,CELL-4,CELL-4,4);ctx.fill();ctx.restore();
    ctx.font="12px serif";ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillText(PU_ICO[type],pc*CELL+CELL/2,pr*CELL+CELL/2+1);
  });
  // snake
  for(let i=G.sn.length-1;i>=0;i--){
    const[sc,sr]=G.sn[i],t=i/G.sn.length;
    ctx.globalAlpha=i===0?1:Math.max(0.3,1-t*0.7);
    ctx.fillStyle=ghost?(i===0?"#aaccff":"#4466aa"):(i===0?"#eeff99":"#c8f060");
    const p=i===0?1:2,rad=i===0?4:2;
    rr(ctx,sc*CELL+p,sr*CELL+p,CELL-p*2,CELL-p*2,rad);ctx.fill();
  }
  ctx.globalAlpha=1;
  // fx timers
  let ix=4;
  ["speed","ghost"].forEach(type=>{
    if(G.fx[type]>Date.now()){
      const rem=Math.ceil((G.fx[type]-Date.now())/1000);
      ctx.fillStyle=PU_COL[type];ctx.globalAlpha=0.9;rr(ctx,ix,4,36,16,3);ctx.fill();
      ctx.globalAlpha=1;ctx.fillStyle="#000";ctx.font="bold 9px monospace";ctx.textAlign="left";ctx.textBaseline="middle";
      ctx.fillText(PU_ICO[type]+" "+rem+"s",ix+3,12);ix+=42;
    }
  });
  // length / target HUD inside canvas
  ctx.fillStyle="rgba(0,0,0,0.5)";ctx.fillRect(W-68,4,64,16);
  ctx.fillStyle="#c8f060";ctx.font="bold 10px monospace";ctx.textAlign="right";ctx.textBaseline="middle";
  ctx.fillText("len "+G.sn.length+" / "+G.tgt,W-6,12);
  // progress bar
  const prog=Math.min(1,G.sn.length/G.tgt);
  ctx.fillStyle="#1a1a28";ctx.fillRect(0,H-6,W,6);
  ctx.fillStyle="#c8f060";ctx.fillRect(0,H-6,Math.floor(W*prog),6);
}

export default function SnakeLevels(){
  const cvRef   = useRef(null);
  const G       = useRef(null);   // single mutable game object — no stale closures
  const tidRef  = useRef(null);
  const tick    = useRef(0);
  const [ui, setUi] = useState({ screen:"title", lv:1, score:0, tgt:8,
    ovTitle:"SNAKE LEVELS", ovSub:"Arrow keys or WASD\n\n⚡ Speed  👻 Ghost  ✂ Shrink\n🔵 Portals teleport  🟣 Purple walls move", ovBtn:"Play" });

  function showOv(screen,ovTitle,ovSub,ovBtn,lv,score,tgt){
    setUi(u=>({...u,screen,ovTitle,ovSub,ovBtn,lv:lv??u.lv,score:score??u.score,tgt:tgt??u.tgt}));
  }

  function loadLevel(lv,score){
    clearInterval(tidRef.current);
    tick.current=0;
    const def=LEVELS[Math.min(lv-1,LEVELS.length-1)];
    const sw=def.walls;
    const movers=def.movers;
    const ws=wallSet(sw,movers,0);
    const m=Math.floor(COLS/2);
    const sn=[[m,m],[m-1,m],[m-2,m]];
    const foods=[];
    for(let i=0;i<def.nf;i++) foods.push(findEmpty(ws,sn,foods));
    G.current={
      sn, dir:{x:1,y:0}, nd:{x:1,y:0},
      sw, movers, foods, pups:[],
      portals:def.portals||[],
      score, lv, tgt:def.target, alive:true,
      fx:{speed:0,ghost:0}, spTimer:0,
    };
    setUi(u=>({...u,screen:"playing",lv,score,tgt:def.target}));
    tidRef.current=setInterval(step,def.spd);
    requestAnimationFrame(()=>{
      const cv=cvRef.current;if(!cv)return;
      drawFrame(cv.getContext("2d"),G.current,tick.current);
    });
  }

  function step(){
    const g=G.current; if(!g||!g.alive) return;
    const cv=cvRef.current; if(!cv) return;
    tick.current++;
    const t=tick.current;
    const ws=wallSet(g.sw,g.movers,t);

    // maybe spawn powerup
    g.spTimer++;
    if(g.spTimer>45&&g.pups.length<2&&Math.random()<0.2){
      g.spTimer=0;
      const type=PU_TYPES[Math.floor(Math.random()*PU_TYPES.length)];
      const occ=[...g.foods,...g.pups.map(p=>[p[0],p[1]])];
      g.pups.push([...findEmpty(ws,g.sn,occ),type]);
    }

    const spd=g.fx.speed>Date.now();
    const steps=spd?2:1;

    for(let s=0;s<steps;s++){
      if(!g.alive) break;
      g.dir={...g.nd};
      let hc=g.sn[0][0]+g.dir.x;
      let hr=g.sn[0][1]+g.dir.y;
      const gh=g.fx.ghost>Date.now();

      // portal check
      for(const[c1,r1,c2,r2]of g.portals){
        if(hc===c1&&hr===r1){hc=c2;hr=r2;break;}
        if(hc===c2&&hr===r2){hc=c1;hr=r1;break;}
      }

      if(gh){
        hc=(hc+COLS)%COLS; hr=(hr+ROWS)%ROWS;
      } else if(hc<0||hc>=COLS||hr<0||hr>=ROWS||ws.has(hc+","+hr)){
        g.alive=false; clearInterval(tidRef.current);
        drawFrame(cv.getContext("2d"),g,t);
        showOv("over","GAME OVER","Score: "+g.score,"Try again",g.lv,g.score,g.tgt);
        return;
      }

      if(g.sn.slice(1).some(([a,b])=>a===hc&&b===hr)){
        g.alive=false; clearInterval(tidRef.current);
        drawFrame(cv.getContext("2d"),g,t);
        showOv("over","GAME OVER","Score: "+g.score,"Try again",g.lv,g.score,g.tgt);
        return;
      }

      g.sn.unshift([hc,hr]);
      let ate=false;
      for(let i=0;i<g.foods.length;i++){
        if(g.foods[i][0]===hc&&g.foods[i][1]===hr){
          g.foods.splice(i,1);
          g.score+=10+g.lv*2;
          g.foods.push(findEmpty(ws,g.sn,g.foods));
          ate=true; break;
        }
      }
      for(let i=0;i<g.pups.length;i++){
        const[pc,pr,type]=g.pups[i];
        if(pc===hc&&pr===hr){
          g.pups.splice(i,1);
          if(type==="speed") g.fx.speed=Date.now()+PU_DUR.speed;
          if(type==="ghost") g.fx.ghost=Date.now()+PU_DUR.ghost;
          if(type==="shrink") g.sn=g.sn.slice(0,Math.max(3,Math.floor(g.sn.length/2)));
          break;
        }
      }
      if(!ate) g.sn.pop();
    }

    setUi(u=>({...u,score:g.score}));

    // level clear check
    if(g.sn.length>=g.tgt){
      g.alive=false; clearInterval(tidRef.current);
      drawFrame(cv.getContext("2d"),g,t);
      if(g.lv>=LEVELS.length){
        showOv("win","YOU WIN!","Final score: "+g.score,"Play again");
      } else {
        const bonus=50*g.lv; g.score+=bonus;
        showOv("clear","LEVEL CLEAR!","+"+bonus+" bonus — get ready for level "+(g.lv+1)+"!","Continue",g.lv,g.score,g.tgt);
      }
      return;
    }

    drawFrame(cv.getContext("2d"),g,t);
  }

  function handleBtn(){
    const g=G.current;
    const sc=ui.screen;
    if(sc==="title"||sc==="over"||sc==="win") loadLevel(1,0);
    else if(sc==="clear"&&g) loadLevel(g.lv+1,g.score);
  }

  useEffect(()=>{
    const onKey=e=>{
      if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","w","a","s","d"].includes(e.key))e.preventDefault();
      const g=G.current; if(!g) return;
      if((e.key==="ArrowUp"   ||e.key==="w")&&g.dir.y!==1)  g.nd={x:0,y:-1};
      if((e.key==="ArrowDown" ||e.key==="s")&&g.dir.y!==-1) g.nd={x:0,y:1};
      if((e.key==="ArrowLeft" ||e.key==="a")&&g.dir.x!==1)  g.nd={x:-1,y:0};
      if((e.key==="ArrowRight"||e.key==="d")&&g.dir.x!==-1) g.nd={x:1,y:0};
    };
    window.addEventListener("keydown",onKey);
    return()=>window.removeEventListener("keydown",onKey);
  },[]);

  useEffect(()=>{
    const cv=cvRef.current; if(!cv) return;
    const ctx=cv.getContext("2d");
    ctx.fillStyle="#0d0d12"; ctx.fillRect(0,0,W,H);
  },[]);

  const showOvLayer = ui.screen!=="playing";

  return(
    <div style={{background:"#0a0a0f",padding:"12px",fontFamily:"'Syne',sans-serif",maxWidth:W+"px",margin:"0 auto"}}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Syne:wght@700;800&display=swap');`}</style>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:"6px",color:"#e8e8e0"}}>
        {[["LEVEL",ui.lv],["SCORE",ui.score],["TARGET",ui.tgt]].map(([l,v],i)=>(
          <div key={i} style={{textAlign:i===1?"center":i===2?"right":"left"}}>
            <div style={{fontSize:"10px",letterSpacing:"0.1em",color:"#444",textTransform:"uppercase"}}>{l}</div>
            <div style={{fontFamily:"'Share Tech Mono',monospace",fontSize:"18px",color:i===1?"#c8f060":"#e8e8e0"}}>{v}</div>
          </div>
        ))}
      </div>
      <div style={{position:"relative",width:W+"px",height:H+"px"}}>
        <canvas ref={cvRef} width={W} height={H} style={{display:"block",width:W+"px",height:H+"px"}}/>
        {showOvLayer&&(
          <div style={{position:"absolute",top:0,left:0,width:"100%",height:"100%",background:"rgba(10,10,15,.92)",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"14px"}}>
            <div style={{fontSize:"28px",fontWeight:800,color:ui.screen==="win"||ui.screen==="clear"?"#c8f060":"#e8e8e0",textAlign:"center",lineHeight:1.2}}>{ui.ovTitle}</div>
            <div style={{fontSize:"13px",color:"#888",textAlign:"center",lineHeight:1.8,whiteSpace:"pre-line"}}>{ui.ovSub}</div>
            <button onClick={handleBtn} style={{background:"#c8f060",color:"#0a0a0f",border:"none",fontFamily:"inherit",fontWeight:700,fontSize:"15px",padding:"9px 28px",borderRadius:"4px",cursor:"pointer"}}>{ui.ovBtn}</button>
          </div>
        )}
      </div>
      <div style={{display:"flex",justifyContent:"center",gap:"7px",marginTop:"6px"}}>
        {LEVELS.map((_,i)=>(
          <div key={i} style={{width:9,height:9,borderRadius:2,background:i<ui.lv-1?"#c8f060":i===ui.lv-1?"#fff":"#1e1e2a"}}/>
        ))}
      </div>
    </div>
  );
}