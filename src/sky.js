const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],body=document.body;
let mainCanvas=$('#field'),surface=$('#ink'),ctx=surface.getContext('2d'),engine;
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
const options={grid:false,labels:true,allLines:false,showStars:false,deep:false,scenery:true,motion:!reduce.matches,dust:1};
let city=firstCity,date=Date.UTC(2026,7,12),night=getNight(date,city),time=pickTime(night,22*60+30);
let W=0,H=0,ratio=1,quality=1,skyScale=1;
let camera=null,world={},yaw=238*D,pitch=28*D,fov=82*D;
let mtx=orientation(time,city),activeSheet=null,lastAnchor=null,cleanMode=false,playing=false,rate=8,animTime=3.8,simClock=0;
let current=null,locked=false,startDrawing=0,autoIntro=true,flight=null,tracking=null,justActivated=0;
let refresh=true,redraw=true,infoWanted=false,idleTipTimer=0,noticeTimer=0,lastClockStamp='',painter=false,hasUI=false;
let followHome=true,captionDelay=0;
const localNight=(city,now=Date.now())=>{
    let clock=wallTime(now,city),stamp=Math.floor(clock/DAY)*DAY;
    if((clock-stamp)<12*HOUR&&now<getNight(stamp-DAY,city).end)return stamp-DAY;
    return stamp;
};
function text(el,content){if(el.textContent!==content)el.textContent=content}
function announce(str,duration=2100){
    clearTimeout(noticeTimer);text($('#toast'),str);$('#toast').classList.add('on');
    noticeTimer=setTimeout(()=>$('#toast').classList.remove('on'),duration);
}
function tip(show){
    clearTimeout(idleTipTimer);
    $('#prompt').classList.toggle('on',show&&!current&&!activeSheet&&!playing);
    if(show){
        text($('#prompt span'),matchMedia('(pointer:coarse)').matches?'轻触识星　·　拖动转向　·　双指缩放':'悬停识星　·　拖动转向　·　滚轮缩放');
        idleTipTimer=setTimeout(()=>$('#prompt').classList.remove('on'),4200);
    }
}
function pressed(btn,flag,label,tipText){
    btn.setAttribute('aria-pressed',String(flag));
    if(label)btn.setAttribute('aria-label',label);
    if(tipText)btn.dataset.tip=tipText;
}
function pinState(){
    pressed($('#pin'),locked,locked?'解除锁定':'锁定星座',locked?'解除锁定':'锁定星座');
}
function hideIntro(){
    const el=$('#intro');
    if(el.contains(document.activeElement))surface.focus({preventScroll:true});
    el.classList.remove('on');el.inert=true;el.setAttribute('aria-hidden','true');
}
function selectFigure(g,fix=false){
    const changed=current!==g;
    if(changed){
        current=g;startDrawing=performance.now();tracking=null;
        if(g){
            text($('#zh'),g.zh);text($('#latin'),g.latin);text($('#story'),g.story);
            tip(false);
        }else{
            $('#intro').classList.remove('right');
        }
    }
    if(!fix)tracking=null;
    locked=!!g&&fix;pinState();
    if(changed||!g){
        hideIntro();
        infoWanted=!!g;
        captionDelay=options.motion?performance.now()+210:0;
    }
    redraw=true;
}
function positionStory(){
    if(!current?.anchor||cleanMode||activeSheet){
        hideIntro();
        return;
    }
    const g=current;
    const star=landmark(g,g.nodes)||landmark(g,g.above);
    let az,alt;
    if(star){az=star.az;alt=star.alt;}
    else [az,alt]=azAlt(rot(mtx,g.center));
    const box=$('#intro');
    if(!box.classList.contains('on')||!playing){
        const overlap=(W>740||W>=540&&H<=540)&&(g.nodes.some(s=>s.p[0]<min(W*.44,460)&&s.p[1]>H*.51)||g.anchor[0]<.29*W);
        box.classList.toggle('right',overlap);
    }
    text($('#keyStar'),star?.name||'星座中心');
    text($('#bearing'),shortDir(az)+' '+mod(Math.round(az*DEG),360)+'°');
    text($('#elevation'),'高度 '+Math.round(alt*DEG)+'°');
    if(captionDelay<=performance.now()){
        box.classList.add('on');box.inert=false;box.setAttribute('aria-hidden','false');infoWanted=false;
    }
}
function readWorld(){
    mtx=orientation(time,city);
    const sun=solarRay(time,city),alt=asin(sun[2])*DEG;
    world={sun,land:options.scenery?city.land:-1,light:night.artificial?0:smooth(-17.45,-.83,alt),richness:options.dust*(longShot?.52:1.035),dim:1};
}
function cameraLimits(){
    const aspect=W/H;
    return {lo:14*D,hi:(aspect<.86?clamp(245-155*aspect,120,194):aspect<1.38?132:aspect>2.45?100:116)*D};
}
function homePose(){
    const compact=W/H<.92;
    let best=null,high=-1e5;
    const canSee=city.lat>=0?['Ori','Sgr','Sco','Cyg','Cas','UMa','Aql','Gem','Per','Tau','Lyr','Leo','Boo','And','CMa','Aur','Peg','Vir','Cep','UMi','Dra','Her']:['Sco','Cru','Ori','Car','Cen','CMa','Sgr','Vel','TrA','Eri','Cyg','Lyr','Tau','Gem','Aql','Pav','Leo','Gru','Aqr'];
    for(let i=0;i<canSee.length;i++){
        const g=byId[canSee[i]],v=rot(mtx,g.center);
        const [az,al]=azAlt(v),hh=al*DEG;
        if(hh<10||hh>74)continue;
        const portion=g.stars.filter(s=>rot(mtx,s.v)[2]>.127).length/g.stars.length;
        const score=36-i*1.42-abs(hh-35)*.193+portion*17-(hh>56?12:0)-(hh<18?5:0);
        if(score>high){high=score;best={az,hh,g};}
    }
    const initial=city.id===0&&date===Date.UTC(2026,8,21)&&abs(time-pickTime(night,1320))<MIN;
    if(city===firstCity&&date===Date.UTC(2026,7,12)&&abs(time-pickTime(night,1350))<MIN){
        return {yaw:(compact?184:177)*D,pitch:(compact?33:29.5)*D,fov:(compact?104:84)*D,featured:byId.Sgr};
    }
    if(initial){
        return {yaw:(compact?253:238)*D,pitch:(compact?31:28.4)*D,fov:(compact?99:82)*D,featured:byId.Sco};
    }
    if(!best)return {yaw:PI,pitch:29*D,fov:(compact?99:82)*D,featured:null};
    const {az,hh,g}=best;
    const shift=compact?0:({Cru:14,Sco:-14,Ori:12,CMa:16,Cen:13,Car:12,Sgr:-14}[g.id]||-4);
    return {yaw:mod(az+shift*D,TAU),pitch:(compact?clamp(hh-4,31,51):clamp(hh-9,27,47))*D,fov:(compact?99:81)*D,featured:g};
}
function projectNow(){
    if(tracking){
        const [a,t]=azAlt(rot(mtx,tracking));
        if(t>0){yaw=a;pitch=clamp(t,3*D,PI/2)}else tracking=null;
    }
    camera=projection(yaw,pitch,fov,W,H,mtx);
    prepareAtlas();
    if(current&&!current.anchor&&!flight){
        if(locked&&playing)announce(current.zh+'已离开视野');
        selectFigure(null);
    }
    updateCompass();
    refresh=false;redraw=true;
}
function flyTo(y,p,v,duration=720,lockPoint=null){
    const {lo,hi}=cameraLimits();
    const y0=mod(yaw,TAU),ty=y0+wrap(y,y0),tp=clamp(p,3*D,PI/2),tv=clamp(v,lo,hi);
    tracking=null;
    if(!options.motion||duration<=0){
        yaw=ty;pitch=tp;fov=tv;flight=null;tracking=lockPoint;refresh=true;
    }else{
        flight={start:performance.now(),duration,y0,p0:pitch,f0:fov,ty,tp,tv,lockPoint};
    }
    justActivated=performance.now()+(options.motion?duration:0)+160;
    refresh=true;
}
function resetView(animated=true){
    if(longShot)exposure(false,false);
    followHome=true;autoIntro=true;tracking=null;
    const p=homePose();
    flyTo(p.yaw,p.pitch,p.fov,animated?770:0);
    selectFigure(p.featured);
    if(!animated){projectNow();refresh=true}
}
function framedView(vs,az,alt,initial){
    // Fit extremal stars, including separated parts of Serpens, with the active
    // projection. Small targets retain their natural centre and visual scale.
    const narrow=W/H<.86,{hi}=cameraLimits();
    const padX=narrow?min(31,W*.068):min(70,W*.053);
    const padY=min(H*.125,narrow?123:96);
    const l=W*.5-padX,r=W*.5-max(padX,min(W*.15,58));
    const top=H*.5-max(padY,narrow?min(116,H*.18):0),bottom=H*.5-min(H*(narrow?.252:.135),narrow?210:126);
    function ratePose(heading,tilt){
        const pr=projection(heading,tilt,PI*.5,2,2,mtx);
        let fmax=Infinity;
        for(const v of vs){
            const p=pr.project(v);
            if(!p)return {yaw:heading,pitch:tilt,fov:4,score:18};
            const ax=(p[0]-1)/pr.f,ay=(p[1]-1)/pr.f;
            fmax=min(fmax,(ax<0?l:r)/max(1e-9,abs(ax)),(ay<0?top:bottom)/max(1e-9,abs(ay)));
        }
        // Solve f/(h/2) = (k+cos(theta))/sin(theta), where theta = vfov/2.
        const u=2*fmax/H;
        const field=2*(atan2(1,u)+asin(pr.k/hypot(u,1)));
        const turn=abs(wrap(az,heading))*max(.19,cos(alt)),rise=abs(alt-tilt);
        const cost=field+.10*turn+.21*rise+.6*max(0,rise-.25)+.4*max(0,turn-.34);
        return {yaw:heading,pitch:tilt,fov:field,score:cost};
    }
    let best=ratePose(az,clamp(alt,3*D,PI*.5));
    if(best.fov>initial){
        for(let step of [12,6,3,1.5,.8,.4,.2]){
            const seed=best;
            for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
                if(!i&&!j)continue;
                const p=ratePose(seed.yaw+i*D*step/max(.4,cos(seed.pitch)),clamp(seed.pitch+j*step*D,3*D,PI*.5));
                if(p.score<best.score)best=p;
            }
        }
    }
    best.fov=clamp(max(best.fov,initial),14*D,hi);
    return best;
}
function centerOn(g,zoomIn=true){
    if(!g)return;
    if(!g.above.length){announce('这个星座此时在地平线下');return}
    const vs=g.above.map(s=>s.v);
    let center=unit(vs.reduce(add,[0,0,0]));
    let [az,al]=azAlt(rot(mtx,center));
    const extent=vs.reduce((r,v)=>max(r,acos(clamp(dot(v,center),-1,1))),0);
    const needed=clamp((extent*2.95+7*D)/min(1,W/H),21*D,98*D);
    let field=zoomIn?needed:fov;
    if(W/H<.83 && al<72*D){
        // Move the target a little above the story on narrow screens.
        al=max(5*D,al-field*.06);
    }
    const goal=zoomIn?framedView(vs,az,al,field):{yaw:az,pitch:al,fov:field};
    autoIntro=false;followHome=false;selectFigure(g,true);
    startDrawing=performance.now()+(options.motion?385:0);
    flyTo(goal.yaw,goal.pitch,goal.fov,800,playing?center:null);
    tip(false);
}
function interruptView(){
    tracking=flight=null;followHome=false;autoIntro=false;refresh=true;
}
function changeNight(nextCity,nextDate,minutes){
    setPlaying(false);closeSheet();$('#toast').classList.remove('on');
    const carry=wallTime(time,city);
    const saved=minutes??Math.round(mod(carry,DAY)/MIN);
    const changedPlace=city!==nextCity;
    city=nextCity;date=nextDate;
    night=getNight(date,city);
    time=pickTime(night,saved);
    readWorld();updateClock(true);
    selectFigure(null);autoIntro=true;followHome=true;
    resetView(false);redraw=true;
    const shift=mod(wallTime(time,city),DAY)/MIN;
    if(onGlobe)syncPlanet(changedPlace);
    if(abs(shift-saved)>.9)announce('原时刻不在这一夜，已调至当地 '+timeLabel(time,city));
    else if(!onGlobe)announce(city.zh+'　·　'+(night.label||seasonTitle(date)));
}
function setTime(t,byUser=false){
    const nt=clamp(t,night.start,night.end);
    if(nt===time&& !byUser)return;
    time=nt;
    if(byUser){setPlaying(false);autoIntro=false;}
    if(!locked&&current&&byUser)selectFigure(null);
    readWorld();updateClock();refresh=true;
}
function setPlaying(flag){
    if(flag&&time>=night.end-MIN*.01){time=night.start;readWorld();updateClock(true);refresh=true;}
    playing=!!flag;tip(false);
    const desc=playing?'暂停':'播放这一夜';
    pressed($('#play'),playing,desc,desc+'  空格');
    if(!playing){
        tracking=null;
        if(time%MIN!==0){time=Math.round(time/MIN)*MIN;readWorld();updateClock(true);refresh=true}
    }
}
function fitCanvas(el,w,h,px){
    const ww=Math.max(1,Math.round(w*px)),hh=Math.max(1,Math.round(h*px));
    if(el.width!==ww)el.width=ww;
    if(el.height!==hh)el.height=hh;
    const c=el.getContext('2d');c.setTransform(px,0,0,px,0,0);c.clearRect(0,0,w,h);return c;
}
function updateCompass(){
    const el=$('#compass'),w=el.offsetWidth,h=el.offsetHeight;
    if(!w||!h)return;
    const c=fitCanvas(el,w,h,max(2,ratio));
    const d=w/2;
    c.translate(d,d);c.scale(w/56,w/56);
    c.strokeStyle='#edd6a773';c.lineWidth=.8;circle(c,0,0,25);c.stroke();
    c.save();c.rotate(-yaw);
    for(let i=0;i<40;i++){
        c.strokeStyle=i%10?'#cbd4db75':'#eed09c';c.beginPath();c.moveTo(0,-23);
        c.lineTo(0,i%5?-22:-19.5);c.stroke();c.rotate(TAU/40);
    }
    c.fillStyle='#ffd78a';c.beginPath();c.moveTo(0,-18);c.lineTo(4,2);c.lineTo(0,.5);c.lineTo(-4,2);c.fill();
    c.fillStyle='#aabbd0';c.beginPath();c.moveTo(0,18);c.lineTo(3.4,3);c.lineTo(0,1.5);c.lineTo(-3.4,3);c.fill();
    c.restore();
    text($('#heading'),shortDir(yaw)+' '+dirDeg(yaw));text($('#tiltText'),'仰角 '+Math.round(pitch*DEG)+'°');
}
function timeline(){
    const el=$('#timeInk'),w=el.offsetWidth,h=el.offsetHeight;
    if(w<2)return;
    const c=fitCanvas(el,w,h,min(3,max(2,ratio))),n=night;
    const lineY=Math.floor(h*.41)+.5;
    const X=t=>(t-n.start)/(n.end-n.start)*w;
    let x=clamp(X(time),3,w-3);
    const many=w>520,medium=w>385,ls=w>750?12:11;
    c.lineCap='round';
    function line(a,b,d,e,col,l=1){
        c.lineWidth=l;c.strokeStyle=col;c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke();
    }
    line(1,lineY,w-1,lineY,'rgba(209,224,239,.40)');
    const tints=c.createLinearGradient(0,lineY,w,lineY);
    tints.addColorStop(0,'#fea5719f');tints.addColorStop(.28,'#fee2a3');tints.addColorStop(1,'#ffc982cf');
    line(1,lineY,x,lineY,tints,1.18);
    const delta=n.end-n.start,sp=delta/HOUR;
    const grad=many?10:20;
    for(let t=Math.ceil(n.start/(grad*MIN))*grad*MIN;t<n.end;t+=grad*MIN){
        const u=X(t),h1=t%(MIN*30)===0?5:2.5;
        if(abs(u-x)<7||u<3||u>w-3)continue;
        line(u,lineY-1,u,lineY-h1,u<x?'#f8d89d80':'#ccdef258',.85);
    }
    c.font=ls+'px "Segoe UI",sans-serif';c.textBaseline='middle';c.fillStyle='#dce5ec';
    const baseline=h-8.5;
    c.textAlign='left';
    const marks=nightRange(many);c.fillText(marks[0],0,baseline);
    c.textAlign='right';
    c.fillText(marks[1],w,baseline);
    let lastX=-1e4;
    for(let {h:hr,at} of n.major){
        const u=X(at);
        if(abs(x-u)>5)line(u,lineY-10,u,lineY+3,u<x?'#fde2a6a8':'#c8d9e2a8',1);
        let step=w/sp>76?1:w/sp>32?2:w/sp>16?3:4;
        if(hr%step||u<(many?91:53)||w-u<(many?91:53)||u-lastX<(medium?49:35))continue;
        lastX=u;c.textAlign='center';
        c.fillStyle=hr===0?'#efce91':'#b0c0cf';c.fillText(zero(hr)+(medium?':00':''),u,baseline);
    }
    c.save();c.shadowBlur=13;c.shadowColor='#ffca67';
    c.fillStyle='#ffdf9c';circle(c,x,lineY,4.25);c.fill();c.restore();
    c.strokeStyle='#f2cf91b8';c.lineWidth=1;circle(c,x,lineY,7.5);c.stroke();
}
function updateClock(force=false){
    const minute=Math.floor(time/MIN);
    if(!force&&minute===lastClockStamp)return;
    lastClockStamp=minute;
    const local=wallTime(time,city),tom=local>=date+DAY,clock=timeLabel(time,city);
    const parts=iso(date).split('-');
    text($('#cityName'),city.zh);text($('#country'),city.country);
    text($('#dateText'),parts.join(' / '));
    $('#calendar').title=iso(date)+' · '+seasonTitle(date);
    $('#place').title='返回地球仪 · '+city.zh+' · '+geographic(city).join('  ');
    $('#place').setAttribute('aria-label','返回地球仪更换地点，当前为'+city.zh);
    $('#pole').setAttribute('aria-label','朝向'+polarName());
    $('#north').setAttribute('aria-label',city.lat<0?'朝向正南':'朝向正北');
    text($('#skyWeather'),night.label);$('#skyWeather').hidden=!night.label;
    $('#time').setAttribute('aria-label',night.openStart||night.openEnd?'调整观测时间':'调整日落到日出之间的观测时间');
    text($('#localTime'),clock);$('#tomorrow').hidden=!tom;
    text($('#clockZone'),'当地时间 '+zoneLabel(time,city));
    const el=$('#time');
    el.max=night.mins;el.value=minute-night.start/MIN;
    el.setAttribute('aria-valuetext',(tom?'次日 ':'')+clock);
    timeline();
}
function resizeScreen(){
    const wasTall=W&&W/H<.92;
    W=surface.clientWidth||innerWidth;H=surface.clientHeight||innerHeight;
    ratio=min(2.6,devicePixelRatio||1,Math.sqrt(5500000/(W*H)));
    skyScale=min(2.4,max(1.15,devicePixelRatio||1),sqrt((engine.gl?3500000:1400000)/(W*H)))*quality;
    engine.size(W,H,skyScale);
    ctx=fitCanvas(surface,W,H,ratio);
    if(!hasUI||((W/H<.92)!==!!wasTall&&followHome&&!locked)){
        const pose=homePose();yaw=pose.yaw;pitch=pose.pitch;fov=pose.fov;
    }
    const {lo,hi}=cameraLimits();fov=clamp(fov,lo,hi);
    updateClock(true);projectNow();refresh=true;redraw=true;
}
function paintInk(now){
    ctx.clearRect(0,0,W,H);
    positionStory();
    annotate(ctx,now);
    redraw=false;
}
let lastTick=0,lastDraw=0,lastOverlay=0,expectedFrames=0,timed=0;
function frame(now){
    requestAnimationFrame(frame);
    if(document.hidden||!engine||painter)return;
    if(onGlobe||travelling){earthFrame(now);if(onGlobe)return}
    const elapsed=lastTick?min(.125,(now-lastTick)*.001):0;
    lastTick=now;
    if(options.motion)animTime+=elapsed;
    if(playing){
        setTime(min(night.end,time+elapsed*rate*MIN));
        if(time>=night.end){setPlaying(false);announce(night.openEnd?'已到时间轴终点':'天亮了　·　再按播放重看这一夜')}
    }
    if(flight){
        const q=clamp((now-flight.start)/flight.duration,0,1);
        const v=(1-cos(PI*q))*.5;
        yaw=mix(flight.y0,flight.ty,v);pitch=mix(flight.p0,flight.tp,v);
        fov=mix(flight.f0,flight.tv,v)+min(12*D,(abs(flight.ty-flight.y0)*.13))*sin(v*PI);
        if(q>=1){tracking=flight.lockPoint;flight=null}
        refresh=true;
    }
    const moving=refresh;
    if(refresh)projectNow();
    if(longShot)updateExposure(now);
    if(moving||options.motion&&(now-lastDraw>32)){
        engine.draw(camera,world,animTime);lastDraw=now;
        if(engine.gl&&elapsed>0&&!activeSheet){
            timed+=elapsed;expectedFrames++;
            if(timed>3){
                if(expectedFrames/timed<16&&quality>.61&&W*H*skyScale**2>590000){
                    quality*=.8;resizeScreen();
                }
                timed=0;expectedFrames=0;
            }
        }
    }
    if(redraw||infoWanted||current&&options.motion&&!cleanMode&&(now-startDrawing<1150||now-lastOverlay>75)){
        paintInk(now);lastOverlay=now;
    }
}
async function launch(){
    try{
        opening.install();
        await Promise.all([received,earthReady]);
        try{engine=renderEngine(mainCanvas)}catch(e){
            console.warn(e.message);
            const next=mainCanvas.cloneNode(false);mainCanvas.replaceWith(next);mainCanvas=next;
        }
        if(!engine)engine=fallbackEngine(mainCanvas);
        mainCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();recover()});
        readWorld();resizeScreen();initPanels();initExposure();installInput();hasUI=true;
        resetView(false);
        if(current)startDrawing=performance.now()+115;
        initGlobe();
        // Upload only the backdrop and terrain in use, once the globe is visible.
        if(engine.material){
            let stage=0;
            function readyTexture(){
                if(!engine.material||stage>2||!onGlobe)return;
                engine.material([0,1+city.land,4][stage++]);
                if(stage<=2)requestAnimationFrame(readyTexture);
            }
            requestAnimationFrame(()=>requestAnimationFrame(readyTexture));
        }
        body.dataset.ready=engine.gl?'gl':'canvas';opening.ready();
        requestAnimationFrame(frame);
    }catch(err){
        opening.finish();console.error(err);text($('#loading span:last-child'),'星图未能加载，请用新版 Chrome 或 Edge 打开');
    }
}
function recover(){
    const next=mainCanvas.cloneNode(false);mainCanvas.replaceWith(next);mainCanvas=next;
    engine=fallbackEngine(mainCanvas);resizeScreen();body.dataset.ready='canvas';
}
