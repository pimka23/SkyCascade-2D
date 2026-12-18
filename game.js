'use strict';
const canvas=document.getElementById('canvas'), ctx=canvas.getContext('2d'), stage=document.getElementById('stage');
const hint=document.getElementById('hint'), ropeBtn=document.getElementById('rope'), stats=document.getElementById('stats'), progress=document.getElementById('progress'), district=document.getElementById('district'), overlay=document.getElementById('overlay');
const platforms=[{x:-140,w:740,y:440},{x:865,w:430,y:420},{x:1580,w:430,y:465},{x:2300,w:390,y:405},{x:2980,w:400,y:450},{x:3670,w:620,y:420}];
const anchors=platforms.slice(0,-1).map((p,i)=>({x:(p.x+p.w+platforms[i+1].x)/2,y:Math.min(p.y,platforms[i+1].y)-258}));
const coins=[]; anchors.forEach((a,i)=>{for(let j=0;j<3;j++)coins.push({x:a.x-62+j*62,y:Math.max(a.y+155,platforms[i].y-110)-Math.sin(j*Math.PI/2)*22,got:false})});
let keys={}, pressed={}, p, cp=0, collected=0, won=false, cam=0, time=0, W=0,H=0,S=1,VW=800,VH=540,OY=0, last=performance.now(),acc=0, flash=0, failures=0, hasRoped=false;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), dist=(x,y)=>Math.hypot(x,y);
function spawn(i=0){const f=platforms[i];p={x:f.x+(i?55:275),y:f.y-18,vx:0,vy:0,ground:true,rope:null,len:0,face:1};cam=clamp(p.x-VW*.34,0,4300-VW);flash=.4;}
function reset(){cp=0;collected=0;coins.forEach(c=>c.got=false);won=false;failures=0;hasRoped=false;keys={};pressed={};overlay.classList.remove('show');spawn();}
function resize(){const r=stage.getBoundingClientRect(), dpr=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);S=Math.min(W/680,H/510);VW=W/S;VH=H/S;OY=(VH-540)*.58;}
window.addEventListener('resize',resize);new ResizeObserver(resize).observe(stage);resize();spawn();
function key(k,v){if(v&&!keys[k])pressed[k]=true;keys[k]=v;}
const map={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'jump',Space:'jump',KeyW:'jump',KeyE:'rope',ShiftLeft:'rope',ShiftRight:'rope'};
window.addEventListener('keydown',e=>{if(map[e.code]){e.preventDefault();key(map[e.code],true)}});window.addEventListener('keyup',e=>{if(map[e.code]){e.preventDefault();key(map[e.code],false)}});
document.querySelectorAll('[data-key]').forEach(b=>{const k=b.dataset.key;
b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);key(k,true);b.classList.add('active')});
for(const evt of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(evt,e=>{key(k,false);b.classList.remove('active')});});
window.addEventListener('blur',()=>{keys={};pressed={};document.querySelectorAll('.active').forEach(b=>b.classList.remove('active'))});
document.addEventListener('contextmenu',e=>e.preventDefault());document.getElementById('reset').onclick=reset;document.getElementById('again').onclick=reset;
function target(){let best=null,bd=350;for(const a of anchors){let d=dist(a.x-p.x,a.y-p.y);if(a.y<p.y-30&&d<bd&&a.x>p.x-135){best=a;bd=d}}return best}
function update(dt){time+=dt;if(won)return;const dir=(keys.right?1:0)-(keys.left?1:0);if(dir)p.face=dir;const a=target();
if(keys.rope&&!p.rope&&!p.blockRope&&a&&p.ground&&Math.abs(a.x-p.x)<215){p.vy=-420;p.ground=false;}
if(keys.rope&&!p.rope&&!p.blockRope&&a&&!p.ground){p.rope=a;p.len=clamp(dist(p.x-a.x,p.y-a.y),170,260);hasRoped=true; if(Math.abs(p.vx)<155)p.vx=p.face*155}
if(!keys.rope){if(p.rope){const sign=dir||p.face;p.vx=sign*Math.max(Math.abs(p.vx),350);p.vy=Math.min(p.vy,-210);p.rope=null;}p.blockRope=false;}
if(pressed.jump&&p.ground){p.vy=-420;p.ground=false;}pressed.jump=false;
const ox=p.x,oy=p.y;
if(p.rope){p.vx+=dir*440*dt;p.vy+=850*dt;p.vx=clamp(p.vx,-560,560);p.x+=p.vx*dt;p.y+=p.vy*dt;const ax=p.x-p.rope.x,ay=p.y-p.rope.y,d=dist(ax,ay)||1;if(d>p.len){const nx=ax/d,ny=ay/d;p.x=p.rope.x+nx*p.len;p.y=p.rope.y+ny*p.len;const radial=p.vx*nx+p.vy*ny;if(radial>0){p.vx-=radial*nx;p.vy-=radial*ny;}}p.ground=false;
}else{if(dir){p.vx+=dir*(p.ground?1250:720)*dt;}else{p.vx*=Math.pow(p.ground?.004:.68,dt);}p.vx=clamp(p.vx,-440,440);p.vy+=850*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;}
p.ground=false;for(let i=0;i<platforms.length;i++){const f=platforms[i];if(p.x+11>f.x&&p.x-11<f.x+f.w&&oy+18<=f.y+5&&p.y+18>=f.y&&p.vy>=0){p.y=f.y-18;p.vy=0;p.ground=true;if(p.rope){p.rope=null;p.blockRope=true}if(i>cp){cp=i;flash=.65;}break;}}
p.x=Math.max(15,p.x);if(p.y>780){failures++;spawn(cp);keys.rope=false;}
for(const c of coins)if(!c.got&&dist(c.x-p.x,c.y-p.y)<35){c.got=true;collected++;}
if(p.x>4100&&p.ground){won=true;document.getElementById('result').textContent='Кристаллы: '+collected+' из '+coins.length+'. Падения: '+failures+'.';overlay.classList.add('show');}
cam+=(clamp(p.x-VW*.34,0,4300-VW)-cam)*Math.min(1,dt*7);flash=Math.max(0,flash-dt);
stats.textContent='◆ '+collected+' / '+coins.length;district.textContent='Терраса '+(cp+1)+' / '+platforms.length;progress.style.width=clamp(p.x/4100*100,0,100)+'%';
ropeBtn.classList.toggle('ready',!!a||!!p.rope);
let edge=platforms[cp].x+platforms[cp].w;
hint.textContent= p.rope?'Держи направление вправо. Отпусти трос на взлёте!':a&&!p.ground?'Зажми ТРОС, пока кольцо светится!':p.x>edge-240&&p.x<edge+15&&cp<5?'У края удерживай ТРОС и двигайся вправо.':cp===5?'До финиша совсем близко!':hasRoped?'Следующее кольцо — дальше по маршруту.':'Двигайся вправо. Прыгай к светящимся кольцам!';
}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function poly(points,fill,stroke){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}}
function line(x1,y1,x2,y2,c,w=1){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();}
function circle(x,y,r,c){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();}
const rnd=n=>{let v=Math.sin(n*127.1+37.7)*43758.5453;return v-Math.floor(v)};
function skyline(factor,base,spacing,palette,detail){let offset=cam*factor,start=Math.floor((offset-180)/spacing);for(let i=start;i<start+Math.ceil(VW/spacing)+5;i++){
let x=i*spacing-offset, w=spacing*(.58+rnd(i+5)*.4),h=230+rnd(i*2+10)*380,y=base-h, col=palette[Math.floor(rnd(i*7+1)*palette.length)];
let taper=w*.15;poly([[x,base],[x,y+30],[x+taper,y+30],[x+taper,y],[x+w-taper,y],[x+w-taper,y+30],[x+w,y+30],[x+w,base]],col);
rect(x+w*.72,y+31,w*.28,h-31,'#21364a28');rect(x+taper,y-5,w-2*taper,5,detail?'#d3c3a6':'#c3c4c9');
if(rnd(i+21)>.55){poly([[x+taper,y],[x+w*.34,y-23],[x+w*.66,y-23],[x+w-taper,y]],col);rect(x+w*.40,y-37,w*.2,14,col);}
if(rnd(i+80)>.62){line(x+w*.52,y,x+w*.52,y-32,col,3);circle(x+w*.52,y-33,2,'#ffb070');}
if(detail){for(let yy=y+48;yy<base;yy+=19){for(let xx=x+8;xx<x+w-8;xx+=13){rect(xx,yy,7,9,rnd(xx+yy)>.48?'#e6d3a68a':'#314c626b')}}for(let yy=y+90;yy<base;yy+=105){rect(x-5,yy,w+10,5,'#c7c0ad7a');}}
}}
function draw(){ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#739ebc');sky.addColorStop(.46,'#c3dfda');sky.addColorStop(.76,'#efc59c');sky.addColorStop(1,'#858da4');rect(0,0,W,H,sky);
ctx.save();ctx.scale(S,S);ctx.translate(0,OY);
circle(VW*.77,105,73,'#ffe9b6aa');circle(VW*.77,105,55,'#fff5cfb5');
for(let i=0;i<12;i++){let x=((i*179-cam*.055)%(VW+350)+VW+350)%(VW+350)-200,y=35+rnd(i+9)*160;ctx.globalAlpha=.22;circle(x,y,28,'#fff5e3');circle(x+32,y-8,34,'#fff5e3');circle(x+76,y+4,25,'#fff5e3');ctx.globalAlpha=1;}
skyline(.12,720,72,['#9bb3bc','#a3b8c2','#bac7c7'],false);skyline(.27,735,103,['#7796a7','#91a9b5','#a1b3b6'],false);skyline(.48,790,135,['#516e83','#708e9e','#8599a1','#a1abb0'],true);
for(let i=0;i<17;i++){let speed=(i%2?70:-88),x=((i*193+time*speed-cam*.55)%(VW+260)+VW+260)%(VW+260)-130,y=142+(i%5)*55+rnd(i)*13;let d=speed>0?1:-1;line(x-d*29,y+2,x-d*8,y+2,'#ffedbc87',2);poly([[x-12,y],[x-6,y-5],[x+7,y-5],[x+14,y],[x+9,y+3],[x-11,y+3]],i%3?'#344d60':'#bc7347');rect(x-5,y-4,9,3,'#bde9eb');}
ctx.translate(-cam,0);
for(let i=0;i<platforms.length;i++){let f=platforms[i];if(f.x+f.w<cam-100||f.x>cam+VW+100)continue;
const x=f.x,y=f.y,w=f.w;poly([[x+15,y+25],[x+w-15,y+25],[x+w-65,y+105],[x+65,y+105]],'#43586e','#7899a6');
for(let j=x+75;j<x+w-65;j+=104){rect(j,y+75,35,330,'#344e64');rect(j+3,y+75,6,330,'#6e8d9f');rect(j+12,y+94,13,70,'#9cc0c380');}
rect(x,y,w,24,'#354658');rect(x,y,w,7,'#e1c7a2');rect(x,y+8,w,4,'#748e9c');rect(x+5,y+20,w-10,5,'#d58f51');
for(let j=x+16;j<x+w-15;j+=40){rect(j,y+11,21,5,'#89e0d9');}
for(let j=x+65;j<x+w-25;j+=150){line(j,y,j,y-35,'#364c60',3);circle(j,y-35,3.8,'#c9ffff');line(j-13,y-25,j+13,y-25,'#7696a2',2);}
if(i===0||i===5){const z=i===0?x+70:x+w-135;rect(z,y-105,76,105,'#58758b');rect(z+5,y-108,66,8,'#a2b9bc');rect(z+10,y-90,56,30,'#203c55');rect(z+13,y-87,50,24,'#78bcc4');rect(z+20,y-52,36,52,'#233c53');rect(z+24,y-47,28,44,'#99c4c5');ctx.fillStyle='#ffe2a1';ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.fillText(i===0?'DEPOT':'ARRIVALS',z+38,y-112);}
if(i>0){rect(x+35,y-65,4,65,'#344f64');poly([[x+39,y-65],[x+73,y-60],[x+39,y-45]],i<=cp?'#78f2cf':'#f4b65f');}
}
const t=target();for(const a of anchors){if(a.x<cam-100||a.x>cam+VW+100)continue;
line(a.x,a.y-66,a.x,a.y-26,'#536a7b',4);poly([[a.x-30,a.y-66],[a.x+30,a.y-66],[a.x+18,a.y-49],[a.x-18,a.y-49]],'#6b8394');rect(a.x-19,a.y-55,38,3,'#ffc782');
ctx.shadowBlur=a===t?23:9;ctx.shadowColor='#69ffec';circle(a.x,a.y,20,'#244761');ctx.beginPath();ctx.arc(a.x,a.y,14,0,Math.PI*2);ctx.lineWidth=5;ctx.strokeStyle=a===t?'#affff0':'#79cfcf';ctx.stroke();ctx.shadowBlur=0;circle(a.x,a.y,5,'#f1ffff');if(a===t){ctx.beginPath();ctx.arc(a.x,a.y,25+Math.sin(time*5)*3,0,Math.PI*2);ctx.strokeStyle='#e2ffffaa';ctx.lineWidth=1.5;ctx.stroke();}
}
for(const c of coins){if(c.got||c.x<cam-40||c.x>cam+VW+40)continue;let y=c.y+Math.sin(time*4+c.x)*4;ctx.shadowColor='#ffc75a';ctx.shadowBlur=10;poly([[c.x,y-10],[c.x+7,y],[c.x,y+10],[c.x-7,y]],'#ffd477','#fff4bd');ctx.shadowBlur=0;}
if(p.rope){ctx.shadowColor='#7dffed';ctx.shadowBlur=9;line(p.rope.x,p.rope.y,p.x,p.y-4,'#7dfbea',5);line(p.rope.x,p.rope.y,p.x,p.y-4,'#f5fff7',1.5);ctx.shadowBlur=0;}
ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.face,1);
let step=p.ground?Math.sin(time*17)*Math.min(Math.abs(p.vx)/300,1)*5:3;
line(-7,8,-9+step,17,'#24394e',6);line(7,8,9-step,17,'#24394e',6);rect(-12+step,15,12,4,'#d1a26d');rect(4-step,15,12,4,'#d1a26d');
poly([[-11,-6],[11,-6],[9,9],[-8,9]],'#d9a259','#835b3e');rect(-17,-8,6,17,'#3b5e72');circle(0,-12,13,'#e9c08a');rect(-8,-16,20,10,'#263f54');rect(-5,-14,14,5,'#9ef2e9');line(-2,-24,-4,-30,'#344b60',2);circle(-4,-30,3,'#ffdb83');line(8,0,16,p.rope?-12:6,'#cfbda3',5);circle(16,p.rope?-12:6,4,'#7dfbea');ctx.restore();
ctx.restore();if(flash>0){rect(0,0,W,H,'rgba(151,251,226,'+flash*.14+')');}
}
function loop(t){let dt=Math.min(.05,(t-last)/1000);last=t;acc+=dt;while(acc>=1/120){update(1/120);acc-=1/120;}draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
