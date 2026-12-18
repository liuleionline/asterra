@@file/space.js@@
@@file/journey.js@@
let pointerStamp=0;
let onGlobe=true,travelling=null,ballEngine=null,hoverCity=null,marks=[],musicArmed=true;
let earthView={x:0,y:0,base:0,R:1,lon:112*D,lat:22*D,age:0,zoom:1,B:localFrame(112*D,22*D)};
const flickers=[],visited=[],geopad=$('#pins'),sphere=$('#globe');
const globeCities=[...new Set([
    ...'北京 东京 上海 新加坡 新德里 曼谷 乌鲁木齐 悉尼 乌兰巴托 雅加达 香港 拉萨 南极点 伦敦 纽约 巴黎 开罗 开普敦 莫斯科 内罗毕 迪拜 圣地亚哥 布宜诺斯艾利斯 里约热内卢 旧金山 温哥华 雷克雅未克 罗马 利马 墨西哥城 檀香山 奥克兰 珀斯 马尼拉 伊斯坦布尔 斯德哥尔摩 约翰内斯堡 拉各斯 佛得角 里斯本 德黑兰 西雅图 旧金山 芝加哥 达拉斯 基多 费尔班克斯 达尔文 惠灵顿 努克 阿克拉 成都 西安'.split(' ').map(named),
    ...anchorCities,...cities.slice(0,38),...cities.slice(38,390).filter(c=>c.zh!==c.en&&c.zh.length<=5)
].filter(Boolean))];
const insetCities=[...new Set([...globeCities,...cities.slice(38,1750).filter(c=>c.zh!==c.en&&c.zh.length<=6)])];
let inkGlobe,earthT=0,earthDraw=0,ballDraw=0,orbitDirty=true,lastHand=0,glide=null,momentum=0,rested=true,canIdle=false,planetPointer=null;
const earthContacts=new Map();
let earthGesture=null,panned=false,busyFingers=false,pressAt=0,moveAt=0,lastDelta=0;
function globeMesh(g=earthView){
    g.R=g.base*g.zoom;
    g.lat=clamp(g.lat,-PI*.5,PI*.5);
    g.B=localFrame(g.lon,g.lat);
}
function resizeEarth(){
    const probe=document.createElement('div');
    probe.style.cssText='position:absolute;left:var(--planet-x);top:var(--planet-y);width:var(--disc);height:0;visibility:hidden';
    sphere.append(probe);
    const bb=probe.getBoundingClientRect();probe.remove();
    let g=earthView;
    g.base=bb.width*.5;g.x=bb.left;g.y=bb.top;
    g.layoutX=g.x;g.layoutY=g.y;
    globeMesh();makeSpace();if(opening.active)opening.resized();
    ballEngine.size();inkGlobe=fitCanvas(geopad,W,H,ratio);
    orbitDirty=true;earthDraw=0;
}
function activity(){lastHand=performance.now();orbitDirty=true}
function spin(lon,lat,zoom,ms=850){
    const g=earthView;
    momentum=0;activity();
    const target=g.lon+wrap(lon,g.lon);
    if(!options.motion||ms===0){
        glide=null;g.lon=target;g.lat=lat;g.zoom=zoom;globeMesh();return;
    }
    glide={start:performance.now(),lon:g.lon,lat:g.lat,zoom:g.zoom,dx:target-g.lon,dy:lat-g.lat,dz:zoom-g.zoom,ms};
}
function orbitHome(){
    spin(city.lon*D,city.lat*D,1,730);
}
function choosePlace(c){
    if(!c)return;
    if(c===city){orbitHome();return}
    visited.unshift(city);
    for(let j=visited.length-1;j>0;j--)if(visited.indexOf(visited[j])!==j)visited.splice(j,1);
    visited.length=min(9,visited.length);hoverCity=null;planetPointer=null;
    changeNight(c,date);
    if(soundOn)StarSound.accent(.5+.36*sin(c.lon*D));
}
function syncPlanet(reposition=false){
    const name=city.zh;
    text($('#nation'),city.country);
    text($('#roman'),city.en);
    $('.station i').hidden=$('#roman').hidden=city.en===name||city.country==='自选坐标';
    text($('#destinationName'),name);
    const visual=[...name].reduce((sum,c)=>sum+(/[\x00-\xFF]/.test(c)?.57:1),0);
    $('#cityButton').classList.toggle('wide',visual>3.1&&visual<=4.05);
    $('#cityButton').classList.toggle('long',visual>4.05);
    $('#cityButton').classList.toggle('verylong',visual>7.11);
    $('#cityButton').title=name+' · '+city.country+'　更换地点';
    $('#cityButton').setAttribute('aria-label','更换观测地点，当前为'+name);
    $('#destinationName').scrollTop=0;
    const [a,b]=geographic(city);
    text($('#latitude'),a);text($('#longitude'),b);
    text($('#globeDate span'),iso(date).replaceAll('-',' / '));
    text($('#globeTime span'),timeLabel(time,city));
    text($('#whenSeason'),seasonTitle(date));
    text($('#whenZone'),(wallTime(time,city)>=date+DAY?'次日 ':'')+'当地时间 '+zoneLabel(time,city));
    $('#globeTime').title=city.tz+'　'+zoneLabel(time,city);
    $('#globeDate').title='切换日期或季节 · '+seasonTitle(date);
    $('#polar').hidden=!night.label;
    text($('#polar'),night.label+(night.artificial?'　寻找暗夜 →':''));
    if(reposition){
        const g=earthView;
        const d=acos(clamp(dot(g.B[2],vec(city.lon*D,city.lat*D)),-1,1));
        let z=city.custom?g.zoom:Math.min(1.45,g.zoom);
        spin(city.lon*D,city.lat*D,z,clamp(425+d*310,480,1310));
    }
    activity();
}
function syncAudio(){
    opening.sound();
    pressed($('#mute'),musicArmed,musicArmed?'关闭配乐':'开启配乐',(musicArmed?'关闭配乐':'开启配乐')+'  M');
    pressed($('#listen'),soundOn,soundOn?'暂停星海序曲':'播放星海序曲');
    text($('#scoreState'),soundOn?'正在播放':musicArmed?'进入时播放':'已静音');
}
function silence(){
    if(soundOn){audioToggle();return}
    if(musicArmed){musicArmed=false;syncAudio()}
    else audioToggle();
}
function arrival(){
    if(!onGlobe||travelling)return;
    if(musicArmed&&!soundOn)audioToggle();
    StarSound.travel(true);
    const g=earthView;
    glide=null;momentum=0;planetPointer=null;hoverCity=null;earthContacts.clear();earthGesture=null;
    onGlobe=false;sphere.inert=true;
    body.classList.remove('globe-open');
    $('#toast').classList.remove('on');
    resetView(false);refresh=true;
    const now=performance.now();
    if(current){startDrawing=now+(options.motion?985:0);captionDelay=startDrawing+(options.motion?185:0);infoWanted=true;hideIntro()}
    justActivated=now+(options.motion?1610:170);
    travelling={start:now,ms:options.motion?1370:0,z:g.zoom,lon:g.lon,lat:g.lat,dx:wrap(city.lon*D,g.lon),dy:city.lat*D-g.lat};
    sphere.classList.add('boarding');
    lastTick=0;
    if(!options.motion)endArrival();
}
function endArrival(){
    const t=travelling;if(!t)return;
    travelling=null;sphere.hidden=true;sphere.classList.remove('boarding');
    const g=earthView;g.x=g.layoutX;g.y=g.layoutY;g.lon=t.lon+t.dx;g.lat=t.lat+t.dy;g.zoom=min(t.z,1.48);globeMesh(g);
    surface.inert=false;$('#hud').inert=false;
    surface.focus({preventScroll:true});updateClock(true);updateCompass();refresh=redraw=true;
    if(!current)tip(true);
}
function returnToEarth(){
    if(onGlobe||travelling||painter)return;
    closeSheet();setPlaying(false);if(cleanMode)plainView(false);if(longShot)exposure(false,false);
    tip(false);surface.inert=true;$('#hud').inert=true;
    StarSound.travel(false);
    sphere.dispatchEvent(new Event('earthreset'));sphere.classList.add('landing');
    onGlobe=true;sphere.inert=false;sphere.hidden=false;
    body.classList.add('globe-open');$('#toast').classList.remove('on');
    syncPlanet();syncAudio();resizeEarth();
    const g=earthView;g.lon=city.lon*D;g.lat=city.lat*D;globeMesh(g);
    earthT=0;earthFrame(performance.now());sphere.getBoundingClientRect();
    sphere.classList.remove('landing');geopad.focus({preventScroll:true});
}
function paintGlobe(g,fast){
    if(!ballEngine)return;
    ballEngine.draw(g,fast);ballDraw=performance.now();orbitDirty=false;rested=!fast;
}
function drawGlobeInk(g,now){
    const c=inkGlobe;
    c.clearRect(0,0,W,H);c.save();
    shine(c,g);
    if(travelling)c.globalAlpha=1-smooth(0,.36,(now-travelling.start)/travelling.ms);
    if(c.globalAlpha>.001){orbits(c,g);if(!travelling){cityMarks(c,g);inspectSite(c,g)}}
    if(travelling){c.globalAlpha=1;atmosphere(c,g,travelling,now)}
    c.restore();earthDraw=now;
}
function earthFrame(now){
    let g=earthView;
    if(!ballEngine||!g.base)return;
    if(opening.active&&opening.render(now))return;
    const dt=earthT?min(.085,max(0,(now-earthT)*.001)):0;earthT=now;
    if(options.motion)g.age+=dt;
    if(travelling){
        const t=travelling,q=t.ms?clamp((now-t.start)/t.ms,0,1):1;
        if(q>=1){endArrival();return}
        const a=smooth(0,.57,q);
        g.lon=t.lon+t.dx*a;g.lat=t.lat+t.dy*a;
        let center=smooth(.07,.71,q);
        g.x=mix(g.layoutX,W*.5,center);g.y=mix(g.layoutY,H*.49,center);
        g.zoom=mix(t.z,max(1.16,t.z),a)*(1+.15*q+3.65*q*q*q+3.55*q**5);
        globeMesh();orbitDirty=true;
    }else if(glide){
        const t=glide,q=options.motion?clamp((now-t.start)/t.ms,0,1):1,a=(1-cos(q*PI))*.5;
        g.lon=t.lon+t.dx*a;g.lat=t.lat+t.dy*a;
        g.zoom=t.zoom+t.dz*a;
        if(abs(t.dx)>1.1&&t.ms>500)g.zoom-=min(.27,g.zoom*.22)*sin(PI*a);
        if(q>=1)glide=null;
        globeMesh();orbitDirty=true;
    }else if(options.motion&&abs(momentum)>.002&&earthContacts.size===0){
        g.lon+=momentum*dt;momentum*=exp(-dt*4.25);globeMesh();orbitDirty=true;
    }else if(options.motion&&!ballEngine.soft&&!activeSheet&&!planetPointer&&!earthContacts.size&&now-lastHand>1e4&&g.zoom<1.4&&abs(g.lat)<1.42){
        g.lon+=dt*.00185*cos((now-lastHand-10000)*.00008);globeMesh();orbitDirty=true;
    }
    const fast=!!(glide||travelling||earthContacts.size||abs(momentum)>.002&&options.motion);
    let drawn=false;
    if(orbitDirty||!fast&&!rested||!ballEngine.soft&&options.motion&&!activeSheet&&now-ballDraw>155){
        paintGlobe(g,fast);drawn=true;
    }
    if(drawn||!earthDraw||options.motion&&now-earthDraw>(activeSheet?160:33))drawGlobeInk(g,now);
    if(!travelling){
        $('#earthOut').disabled=g.zoom<.745;
        $('#earthIn').disabled=g.zoom>7.99;
    }
}
function markAt(x,y,finger=false){
    const px=finger?6:2;
    for(let m of marks){
        let r=m.rect;
        if(x>=r[0]-px&&y>=r[1]-px&&x<=r[2]+px&&y<=r[3]+px)return m.item;
    }
    return null;
}
function zoomEarth(amount,x=earthView.x,y=earthView.y,anchor=true){
    const g=earthView,old=anchor&&earthRay(x,y,g);glide=null;momentum=0;
    const z=clamp(g.zoom*amount,.74,8);
    if(abs(z-g.zoom)<.0001)return;
    g.zoom=z;globeMesh();
    if(old){
        for(let j=0;j<4;j++){
            const ray=earthRay(x,y,g);if(!ray)break;
            const dlat=(old.lat-ray.lat)*D,dlon=wrap(old.lon*D,ray.lon*D);
            if(abs(dlon)>.62||abs(g.lat)>86*D)break;
            g.lat+=clamp(dlat,-.35,.35);g.lon+=clamp(dlon,-.46,.46);globeMesh();
        }
    }
    activity();
}
function earthKeys(e,k){
    if(e.target?.matches?.('button')&&(k===' '||k==='enter'))return;
    const g=earthView;
    const actions={'/':()=>$('#finder').click(),'m':silence,'f':()=>$('#expand').click(),'r':orbitHome,
        enter:arrival,' ':arrival,'+':()=>zoomEarth(1.23),'=':()=>zoomEarth(1.23),'-':()=>zoomEarth(1/1.23)};
    if(k.startsWith('arrow')){
        e.preventDefault();const step=(e.shiftKey?40:12)*D/g.zoom;
        spin(g.lon+step*((k==='arrowright')-(k==='arrowleft')),clamp(g.lat+step*((k==='arrowup')-(k==='arrowdown')),-PI*.5,PI*.5),g.zoom,e.repeat?0:235);
    }else if(Object.hasOwn(actions,k)){
        e.preventDefault();if(!e.repeat||'+=-'.includes(k))actions[k]();
    }
}
function globeGestures(){
    function gesture(){
        const pts=[...earthContacts.values()],a=pts[0],b=pts[1]||a;
        if(!a)return null;
        let g=earthView,x=(a.x+b.x)*.5,y=(a.y+b.y)*.5;
        return {x,y,d:hypot(a.x-b.x,a.y-b.y),lat:g.lat,lon:g.lon,z:g.zoom,r:g.R,ray:earthRay(x,y,g)};
    }
    geopad.onpointerdown=e=>{
        if(e.button!==0||!onGlobe||activeSheet)return;
        geopad.setPointerCapture(e.pointerId);activity();planetPointer=e.pointerType==='touch'?null:e;
        glide=null;momentum=0;hoverCity=null;
        earthContacts.set(e.pointerId,{x:e.clientX,y:e.clientY});
        if(earthContacts.size===1){
            panned=busyFingers=false;pressAt=moveAt=performance.now();lastDelta=0;
        }else busyFingers=panned=true;
        earthGesture=gesture();
    };
    geopad.onpointermove=e=>{
        if(!onGlobe)return;
        const x=e.clientX,y=e.clientY,g=earthView;
        if(!earthContacts.has(e.pointerId)){
            if(e.pointerType!=='touch'&&!earthContacts.size){
                const mark=markAt(x,y);
                if(!planetPointer)pointerStamp=performance.now();
                planetPointer=earthRay(x,y,g)?e:null;
                if(!options.motion)earthDraw=0;
                if(mark!==hoverCity){hoverCity=mark;geopad.style.cursor=mark?'pointer':'';earthDraw=0}
                if(planetPointer)lastHand=performance.now();
            }
            return;
        }
        const now=performance.now(),p=earthGesture,then=earthContacts.get(e.pointerId);
        earthContacts.set(e.pointerId,{x,y});
        const n=gesture(),dx=n.x-p.x,dy=n.y-p.y;
        if(!panned&&hypot(dx,dy)<(e.pointerType==='touch'?7:4))return;
        panned=true;
        g.zoom=p.d>2&&n.d>2?clamp(p.z*n.d/p.d,.74,8):p.z;
        let d=.84/p.r;
        g.lon=p.lon-dx*d/max(.42,cos(p.lat));
        g.lat=clamp(p.lat+dy*d,-PI*.5,PI*.5);globeMesh();
        if(p.ray&&abs(p.lat)<1.24&&hypot(x-g.x,y-g.y)<g.R*.91){
            for(let i=0;i<3;i++){
                let r=earthRay(n.x,n.y,g);if(!r)break;
                let dl=wrap(p.ray.lon*D,r.lon*D),da=(p.ray.lat-r.lat)*D;
                if(abs(dl)>.46||abs(da)>.33||abs(g.lat)>1.39)break;
                g.lon+=dl;g.lat+=da;globeMesh();
            }
        }
        if(!busyFingers&&now-moveAt>0)lastDelta=mix(lastDelta,clamp(-(x-then.x)*d*1000/max(6,now-moveAt),-2.28,2.28),.45);
        moveAt=now;activity();
    };
    function end(e,cancel){
        if(!earthContacts.has(e.pointerId))return;
        earthContacts.delete(e.pointerId);
        if(geopad.hasPointerCapture(e.pointerId))geopad.releasePointerCapture(e.pointerId);
        const now=performance.now(),g=earthView;
        if(!earthContacts.size){
            if(!panned&&!cancel&&now-pressAt<800){
                const x=e.clientX,y=e.clientY,m=markAt(x,y,e.pointerType==='touch');
                if(m)choosePlace(m);
                else {
                    const ray=earthRay(x,y,g);
                    if(ray)choosePlace(exactSite(ray.lat,ray.lon));
                }
            }
            if(panned&&!busyFingers&&!cancel&&options.motion&&now-moveAt<85)momentum=lastDelta;
        }
        earthGesture=gesture();activity();
    }
    geopad.onpointerup=e=>end(e,false);
    geopad.onpointercancel=e=>end(e,true);
    geopad.onlostpointercapture=e=>end(e,true);
    geopad.onpointerleave=()=>{geopad.style.cursor='';hoverCity=null;planetPointer=null;earthDraw=0};
    geopad.addEventListener('wheel',e=>{
        if(!onGlobe||activeSheet)return;
        e.preventDefault();
        zoomEarth(exp(-clamp(e.deltaY*(e.deltaMode?16:1),-180,180)*.00168),e.clientX,e.clientY);
    },{passive:false});
}
function initGlobe(){
    let cvs=$('#planet');
    try{ballEngine=earthRenderer(cvs)}catch(err){console.warn(err.message)}
    function fallback(){
        const node=cvs.cloneNode(false);cvs.replaceWith(node);cvs=node;
        ballEngine=softEarth(cvs);sphere.dataset.engine='canvas';
    }
    if(!ballEngine)fallback();
    else{
        sphere.dataset.engine='gl';
        cvs.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();if(onGlobe)resizeEarth()});
    }
    surface.inert=true;$('#hud').inert=true;
    for(let [el,which] of [['finder','place'],['cityButton','place'],['globeDate','calendar'],['globeTime','clock'],['handbook','how']]){
        const anchor=$('#'+el);
        anchor.onclick=()=>showSheet(which,anchor);
    }
    $('#enter').onclick=arrival;$('#listen').onclick=audioToggle;$('#mute').onclick=silence;
    $('#earthIn').onclick=()=>zoomEarth(1.38);
    $('#earthOut').onclick=()=>zoomEarth(1/1.38);
    $('#earthCenter').onclick=orbitHome;
    $('#expand').hidden=!document.fullscreenEnabled;$('#expand').onclick=()=>$('#screen').click();
    $('#polar').onclick=()=>night.artificial?nextDarkNight():$('#globeDate').click();
    if(matchMedia('(pointer:coarse)').matches)text($('#zoomLabel'),'双指缩放');
    globeGestures();syncAudio();syncPlanet();resizeEarth();earthFrame(performance.now());
    if('requestIdleCallback'in window)requestIdleCallback(ensureIndex,{timeout:3000});
}
