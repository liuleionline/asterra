/* Exposure paths: sample sidereal rotation at each instant, in the same
   geographic camera and the same lens as the real-time stars. */
const streakCanvas=$('#afterglow');
const trailPalette=['#ff9753','#ffd49e','#f1f6ff','#9cc9ff','#79b8ff'];
const exposureStars=astronomical
    .filter(s=>s.mag<5.78)
    .map(s=>[s.v,s.mag,s.temp<3800?0:s.temp<5300?1:s.temp<7900?2:s.temp<12200?3:4]);
let longShot=false,hours=2,beforeTrail,trailStart=0,prevTrail=null,trailEnding=false;
function facePole(){
    const tall=W/H<.92;
    selectFigure(null);followHome=autoIntro=false;
    flyTo(city.lat<0?PI:0,clamp(abs(city.lat)*.86,18,82)*D,(tall?104:91)*D,790);
    trailStart=performance.now()+(options.motion?520:0);prevTrail=null;
}
function exposure(on,returnView=true){
    if(on===longShot)return;
    longShot=on;
    const label=on?'退出星轨':'观看星轨';
    pressed($('#trail'),on,label,label+'  T');
    $('#exposure').hidden=streakCanvas.hidden=!on;
    prevTrail=null;tip(false);
    if(on){
        beforeTrail={yaw,pitch,fov,g:current,locked,followHome};
        facePole();
        if(time-night.start<45*MIN)announce('星轨从时间轴起点累积，可把时间调晚些',3700);
    }else{
        streakCanvas.width=streakCanvas.height=1;
        if(beforeTrail&&returnView){
            const v=beforeTrail;followHome=v.followHome;
            flyTo(v.yaw,v.pitch,v.fov,650);
            selectFigure(v.g,v.locked);
            if(v.g)startDrawing=performance.now()+(options.motion?430:0);
        }
        beforeTrail=null;
    }
    redraw=true;readWorld();refresh=true;
}
function initExposure(){
    $('#trail').onclick=()=>exposure(!longShot);
    $('#endExposure').onclick=()=>exposure(false);
    $('#pole').onclick=facePole;
    for(let btn of $$('#exposure [data-hours]'))btn.onclick=()=>{
        hours=Number(btn.dataset.hours);
        for(let b of $$('#exposure [data-hours]'))activeTab(b,Number(b.dataset.hours)===hours);
        prevTrail=null;redraw=true;trailStart=performance.now();
        if(time-night.start<hours*HOUR-MIN){
            const n=Math.round((time-night.start)/MIN);
            announce('当前可累积 '+n+' 分钟的星轨');
        }
    };
}
function tracePaths(c,portion,fast=false){
    const span=min(hours*HOUR,time-night.start)*portion;
    if(span<6500)return;
    const m=max(3,Math.ceil(span/HOUR*(fast?4.2:10.4)*clamp(1.15*sqrt(79*D/fov),1,2.3)));
    const frames=[];
    for(let j=0;j<=m;j++){
        const ut=time-span*j/m,M=orientation(ut,city);
        const a=projection(yaw,pitch,fov,W,H,M);
        const twilight=smooth(-.86,-16.5,solarAlt(ut,city));
        const taper=.175+.825*Math.pow(max(0,1-j/m),.44);
        frames.push([a.sky,M,(.13+.87*twilight)*taper]);
    }
    const {k,f,stretch}=camera;
    const bins=new Map(),halfW=W*.5,halfH=H*.5,land=world.land;
    const scale=clamp(sqrt(W*H)/1200,.76,1.35);
    const thick=[.58,.88,1.28,1.73];
    const limit=fast?4.84:W<600?5.31:5.78;
    for(const [v,mag,tint] of exposureStars){
        if(mag>limit)continue;
        const strength=clamp(1.35/(1+exp((mag-2.45)*.88))+.085,.08,.88);
        const weight=mag<1?3:mag<2.25?2:mag<3.85?1:0;
        let ox=0,oy=0,ok=false,lastKey=-1,prevPower=0;
        for(let j=0;j<=m;j++){
            const frm=frames[j],basis=frm[0],M=frm[1];
            const z=dot(M[2],v),depth=dot(basis[2],v)+k;
            if(z<=0||depth<.04){ok=false;continue}
            if(land>=0&&z<.31&&asin(z)<elev(atan2(dot(M[0],v),dot(M[1],v)),land)){ok=false;continue}
            const u=dot(basis[0],v)/depth;
            const x=halfW+f*u,y=halfH-f*(.785+(dot(basis[1],v)/depth-.785)*stretch(u));
            const power=strength*frm[2]*smooth(-.032,.23,z);
            if(ok&&max(x,ox)>-4&&max(y,oy)>-4&&min(x,ox)<W+4&&min(y,oy)<H+4){
                const light=clamp(Math.round(17*(power+prevPower)),1,31);
                const key=light*20+weight*5+tint;
                let path=bins.get(key);
                if(!path){path=new Path2D();bins.set(key,path)}
                if(lastKey!==key)path.moveTo(ox,oy);
                path.lineTo(x,y);lastKey=key;
            }else lastKey=-1;
            ox=x;oy=y;ok=true;prevPower=power;
        }
    }
    c.save();c.globalCompositeOperation='lighter';c.lineJoin='round';c.lineCap='butt';
    for(const [key,path] of bins){
        const i=key%5,j=Math.floor(key/5)%4,a=Math.floor(key/20)/34;
        c.strokeStyle=trailPalette[i];
        const w=thick[j]*scale;
        if(j>1){
            c.lineWidth=w*6.3;c.globalAlpha=.066*a;c.stroke(path);
            c.lineWidth=w*2.58;c.globalAlpha=.21*a;c.stroke(path);
        }
        c.lineWidth=w;c.globalAlpha=a;c.stroke(path);
    }
    c.restore();
}
function updateExposure(now){
    if(!longShot)return;
    const t=options.motion?clamp((now-trailStart)/2350,0,1):1;
    const progress=1-(1-t)**2.25;
    if(camera===prevTrail&&t===1&&trailEnding)return;
    const fast=!!flight||body.classList.contains('dragging');
    const c=fitCanvas(streakCanvas,W,H,min(2.45,max(1.45,ratio),sqrt(4900000/(W*H))));
    tracePaths(c,progress,fast);
    prevTrail=camera;trailEnding=t===1&&!fast;
    if(fast)prevTrail=null;
}
function poleInk(c){
    const p=camera.projectH(poleRay());
    if(!inside(p,46)||abs(city.lat)*D<=elev(city.lat<0?PI:0,world.land)||p[1]>H-113)return;
    c.save();c.translate(...p);
    c.strokeStyle='#f6d695bb';c.lineWidth=.85;
    for(let i=0;i<4;i++){
        c.beginPath();c.moveTo(0,4);c.lineTo(0,10);c.stroke();c.rotate(PI/2);
    }
    c.fillStyle='#ffe0a6';circle(c,0,0,1.25);c.fill();
    c.font='12px '+cssSans;c.textAlign='center';
    c.shadowColor='#000';c.shadowBlur=7;
    c.fillText(polarName(),0,30);c.restore();
}
