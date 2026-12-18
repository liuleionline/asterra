/* Sky interaction and clean, local, high-resolution snapshots. */
let saveBusy=false,soundOn=false,soundSeq=0;
function snapshot(markings=true){
    if(saveBusy||!engine)return;
    saveBusy=true;painter=true;
    const shot=document.createElement('canvas');
    const scale=Math.min(5,3840/Math.max(W,H),Math.sqrt(8294400/(W*H)));
    const filename=['ASTERRA·星临',city.zh,iso(wallTime(time,city)),timeLabel(time,city).replace(':',''),markings?'星图':'壁纸'].join('_')+'.png';
    const cached=captions;
    try{
        if(refresh)projectNow();
        engine.size(W,H,scale);
        engine.draw(camera,world,animTime,true);
        shot.width=mainCanvas.width;shot.height=mainCanvas.height;
        const c=shot.getContext('2d',{alpha:false});
        c.drawImage(mainCanvas,0,0);
        c.scale(scale,scale);
        if(longShot)tracePaths(c,1);
        if(markings){
            annotate(c,performance.now(),true);
            const bg=c.createLinearGradient(0,H-94,0,H);
            bg.addColorStop(0,'rgba(0,4,12,0)');bg.addColorStop(1,'rgba(0,5,14,.84)');
            c.fillStyle=bg;c.fillRect(0,H-94,W,94);
            const note=city.zh+'   /   '+iso(wallTime(time,city))+'   '+timeLabel(time,city)+'  '+zoneLabel(time,city);
            c.fillStyle='#efd9ad';c.font=(W<550?12:14)+'px '+cssSans;c.textBaseline='bottom';
            c.fillText(note,W*.034,H-21,W*.93);
            if(W>550&&current?.anchor){
                c.textAlign='right';c.font='16px '+cssSerif;c.fillText(current.zh+'   '+current.latin,W*.966,H-21,W*.4);
            }
        }
        announce('正在生成 '+shot.width+' × '+shot.height+' 图片…');
        shot.toBlob(blob=>{
            saveBusy=false;
            if(!blob){announce('图片生成失败，请缩小窗口后重试');return}
            const a=document.createElement('a'),url=URL.createObjectURL(blob);
            a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();
            setTimeout(()=>URL.revokeObjectURL(url),60000);
            announce(markings?'星图已生成':'壁纸已生成');
        },'image/png');
    }catch(e){saveBusy=false;announce('无法保存图片，请缩小窗口后重试');console.warn(e)}
    finally{
        captions=cached;painter=false;
        engine.size(W,H,skyScale);engine.draw(camera,world,animTime);redraw=true;
    }
}
function plainView(on){
    closeSheet(false,true);
    cleanMode=on;body.classList.toggle('hideHUD',on);$('#hud').inert=on;
    surface.focus({preventScroll:true});
    tip(false);redraw=true;
    if(on)announce('轻点画面或按 H 恢复界面',2100);
    else $('#toast').classList.remove('on');
}
async function audioToggle(){
    musicArmed=!soundOn;
    const b=$('#music'),seq=++soundSeq;
    soundOn=!soundOn;
    const started=await StarSound.setEnabled(soundOn);
    if(seq!==soundSeq)return;
    if(soundOn&&!started){soundOn=musicArmed=false;announce('当前浏览器无法播放声音')}
    let label=soundOn?'关闭声音':'开启声音';
    pressed(b,soundOn,label,label+'  M');
    syncAudio();
}
function applyZoom(mult,x=W*.5,y=H*.5){
    const {lo,hi}=cameraLimits(),v=clamp(fov*mult,lo,hi);
    if(abs(v-fov)<1e-6)return;
    const pr=projection(yaw,pitch,fov,W,H,mtx),[az,al]=azAlt(pr.ground(x,y));
    interruptView();
    fov=v;
    // Keep the star under the pointer when changing the field of view.
    if(Math.abs(al)<1.43&&pitch<79*D&&hypot(x-W*.5,y-H*.5)>2){
        for(let i=0;i<4;i++){
            const np=projection(yaw,pitch,fov,W,H,mtx),[a,b]=azAlt(np.ground(x,y));
            pitch=clamp(pitch+clamp(al-b,-.18,.18),3*D,PI*.5);
            yaw+=clamp(wrap(az,a),-.26,.26);
        }
    }
    refresh=true;justActivated=performance.now()+130;
}
function installInput(){
    const pointers=new Map();
    let initial,gesture=false,drag=false,hoverTimer,hoverStamp,leaveTimer,actionAt=-1;
    function stopHover(){
        clearTimeout(hoverTimer);clearTimeout(leaveTimer);hoverStamp=undefined;
        body.classList.remove('isOver');
    }
    function sample(){
        let pts=[...pointers.values()],a=pts[0],b=pts[1]||a;
        if(!a)return null;
        return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:hypot(b.x-a.x,b.y-a.y),
            y0:yaw,p0:pitch,v0:fov,rad:(camera.k+1)/camera.f};
    }
    function hover(e){
        if(e.pointerType==='touch'||cleanMode||activeSheet||flight||performance.now()<justActivated)return;
        const x=e.clientX,y=e.clientY;
        if(!x&&!y)return;
        const g=nearby(x,y);
        body.classList.toggle('isOver',!!g);
        if(locked)return;
        if(hoverStamp===g)return;
        clearTimeout(hoverTimer);clearTimeout(leaveTimer);
        hoverStamp=g;
        if(g===current)return;
        if(g)hoverTimer=setTimeout(()=>{
            if(!onGlobe&&!locked&&!activeSheet&&!cleanMode&&!flight){
                autoIntro=false;
                selectFigure(g);
            }
        },current?75:34);
        else if(!autoIntro)leaveTimer=setTimeout(()=>{
            if(!locked&&!activeSheet&&!$('#specimen').matches(':hover'))selectFigure(null);
        },470);
    }
    surface.addEventListener('pointerdown',e=>{
        if(e.button!==0||activeSheet)return;
        stopHover();
        surface.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
        if(pointers.size===1){gesture=drag=false;actionAt=performance.now()}
        else gesture=true;
        initial=sample();
    });
    surface.addEventListener('pointermove',e=>{
        if(!pointers.has(e.pointerId)){if(!pointers.size)hover(e);return}
        pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
        const cur=sample(),dx=cur.x-initial.x,dy=cur.y-initial.y;
        if(!drag&&!gesture&&hypot(dx,dy)<(e.pointerType==='touch'?6:3))return;
        if(!drag){
            drag=true;interruptView();tip(false);
            if(!locked)selectFigure(null);
            body.classList.add('dragging');
        }
        if(cur.d>3&&initial.d>3){
            const {lo,hi}=cameraLimits();
            fov=clamp(initial.v0*initial.d/cur.d,lo,hi);
        }
        yaw=initial.y0-dx*initial.rad/max(.49,cos(initial.p0));
        pitch=clamp(initial.p0+dy*initial.rad,3*D,PI/2);
        refresh=true;
    });
    function end(e,cancel){
        if(!pointers.has(e.pointerId))return;
        pointers.delete(e.pointerId);
        if(pointers.size){initial=sample();return}
        body.classList.remove('dragging');
        if(!drag&&!gesture&&!cancel){
            if(cleanMode){plainView(false);return}
            if(flight)interruptView();
            const g=nearby(e.clientX,e.clientY,e.pointerType==='touch');
            const release=locked&&current===g;
            autoIntro=false;
            if(g&&!release){
                selectFigure(g,true);StarSound.accent(e.clientX/W);
            }else{
                selectFigure(null);tip(true);
            }
        }else justActivated=performance.now()+150;
        drag=gesture=false;
    }
    surface.addEventListener('pointerup',e=>end(e,false));
    for(let ev of ['pointercancel','lostpointercapture'])surface.addEventListener(ev,e=>end(e,true));
    surface.addEventListener('pointerleave',()=>{if(!pointers.size)stopHover()});
    surface.addEventListener('wheel',e=>{
        if(activeSheet)return;
        e.preventDefault();stopHover();
        applyZoom(exp(clamp(e.deltaY*(e.deltaMode===1?.027:e.deltaMode===2?.25:.00124),-.27,.27)),e.clientX,e.clientY);
    },{passive:false});
    $('#intro').addEventListener('pointerenter',stopHover);
    $('#globe').addEventListener('earthreset',stopHover);
    $('#play').onclick=()=>setPlaying(!playing);
    $('#target').onclick=()=>centerOn(current);
    $('#pin').onclick=()=>{
        if(!current)return;
        autoIntro=false;
        selectFigure(current,!locked);
        if(locked)StarSound.accent(.7);
    };
    $('#recenter').onclick=()=>resetView(true);
    $('#north').onclick=()=>{
        interruptView();selectFigure(null);
        flyTo(city.lat<0?PI:0,clamp(abs(city.lat)*.81,22,77)*D,W/H<.94?97*D:83*D);
    };
    $('#closer').onclick=()=>applyZoom(.8);
    $('#wider').onclick=()=>applyZoom(1.25);
    $('#map').onclick=()=>setOption('allLines',!options.allLines);
    $('#music').onclick=audioToggle;
    $('#capture').onclick=()=>snapshot(true);
    $('#wallpaper').onclick=()=>{closeSheet();snapshot(false)};
    $('#clean').onclick=()=>plainView(true);
    const full=$('#screen');
    full.hidden=!document.fullscreenEnabled;
    full.onclick=async()=>{
        try{
            if(document.fullscreenElement)await document.exitFullscreen();
            else await document.documentElement.requestFullscreen();
        }catch{announce('当前浏览器未允许全屏')}
    };
    document.addEventListener('fullscreenchange',()=>{
        const yes=!!document.fullscreenElement,label=yes?'退出全屏':'全屏';
        pressed(full,yes,label,label+'  F');pressed($('#expand'),yes,label,label+'  F');
    });
    const range=$('#time'),tipBox=$('#timeTip');
    range.oninput=()=>setTime(night.start+Number(range.value)*MIN,true);
    range.addEventListener('pointermove',e=>{
        if(e.pointerType==='touch')return;
        const r=range.getBoundingClientRect(),dx=clamp(e.clientX-r.left,0,r.width);
        const t=night.start+Math.round(dx/r.width*night.mins)*MIN;
        tipBox.hidden=false;tipBox.style.left=clamp(dx,38,r.width-38)+'px';
        text(tipBox,(wallTime(t,city)>=date+DAY?'次日 ':'')+timeLabel(t,city));
    });
    range.onpointerleave=()=>tipBox.hidden=true;
    range.addEventListener('pointerdown',()=>{setPlaying(false);stopHover()});
    window.addEventListener('keydown',e=>{
        if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing)return;
        const k=e.key.toLowerCase();
        if(travelling)return;
        if(onGlobe&&!activeSheet){earthKeys(e,k);return}
        if(k==='escape'){
            stopHover();
            if(activeSheet)closeSheet(true,true);
            else if(cleanMode)plainView(false);
            else if(longShot&&!current)exposure(false);
            else{interruptView();selectFigure(null);tip(true)}
            return;
        }
        if(activeSheet){
            if(k==='tab'){
                const items=[...activeSheet.querySelectorAll('button,input,select,a')].filter(el=>!el.disabled&&el.getClientRects().length);
                const pos=items.indexOf(document.activeElement);
                if(pos<0||e.shiftKey&&pos===0||!e.shiftKey&&pos===items.length-1){
                    e.preventDefault();items[e.shiftKey?items.length-1:0]?.focus();
                }
            }
            return;
        }
        if(e.target===range&&(k.startsWith('arrow')||k==='home'||k==='end'))return;
        if(e.target?.matches?.('button:focus-visible')&&k===' ')return;
        const commands={
            ' ':()=>setPlaying(!playing),g:()=>{if(cleanMode)plainView(false);showSheet('guide')},
            h:()=>plainView(!cleanMode),s:()=>snapshot(!cleanMode),f:()=>{if(!full.hidden)full.click()},
            e:returnToEarth,m:audioToggle,l:()=>setOption('allLines',!options.allLines),r:()=>resetView(),t:()=>exposure(!longShot),
            '+':()=>applyZoom(.83),'=':()=>applyZoom(.83),'-':()=>applyZoom(1/.83)
        };
        if(k.startsWith('arrow')){
            e.preventDefault();stopHover();interruptView();
            const step=fov*(e.shiftKey?.18:.056);
            if(!locked)selectFigure(null);
            yaw+=step*((k==='arrowright')-(k==='arrowleft'))/max(.64,cos(pitch));
            pitch=clamp(pitch+step*((k==='arrowup')-(k==='arrowdown')),3*D,PI/2);
            refresh=true;return;
        }
        if(Object.hasOwn(commands,k)){e.preventDefault();if(!e.repeat||'=+-'.includes(k)){stopHover();commands[k]()}}
    });
    document.addEventListener('visibilitychange',()=>{lastTick=0;if(!document.hidden){refresh=redraw=true}});
    window.addEventListener('resize',()=>{stopHover();resizeScreen();if(onGlobe||travelling)resizeEarth()});
    reduce.addEventListener?.('change',e=>setOption('motion',!e.matches));
}
