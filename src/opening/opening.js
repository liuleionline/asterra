/* ASTERRA · 星临 | The first light.
   The opening has its own camera. The selected place, observing time and
   the interactive camera stay in the atlas throughout the shot. */
const opening=(()=>{
    const duration=7.35,stillDuration=1.85;
    const [curves,letters]=@@letters@@;
    const ivory='255,235,191',gold='251,190,102',ice='136,193,255';
    const serif='"Songti SC","STSong","SimSun","Source Han Serif SC",serif';
    let active=false,sky,ink,ctrl,soundBtn,skipBtn,elapsed=0,prev=0,memo=null,quiet=false,pen,beginning=true;
    let lastPlanet=-1,kind='',mask=null,paths,uiWas=-1;
    function random(s){
        return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
    }
    function layout(){
        const tall=1-smooth(.59,1.36,W/H),w=min(W*mix(.63,.856,tall),H*1.115);
        const D=min(W,H*1.6),S=min(W,H),x=W*.5,edge=mix(.755,.715,tall)*H;
        return {w,s:w/877,tall,x,y:mix(.387,.380,tall)*H,r:min(.077*H,.122*W),
            gy:mix(.195,.218,tall)*H,cy:mix(.507,.464,tall)*H,
            sy:mix(.603,.559,tall)*H,ey:mix(.655,.607,tall)*H,
            font:min(W*.073,H*.044),tag:min(W*.0465,max(13,H*.027)),by:min(W*.0235,max(8,H*.0123)),
            edge,D,S,arc:nearRadius(W,H),light:[],dust:[],threads:[]};
    }
    function point(c,x,y,r,col){
        c.fillStyle=col;circle(c,x,y,r);c.fill();
    }
    function flare(c,x,y,size,a,tint=gold,angle=0){
        if(a<=0||size<.1)return;
        c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=a;
        halo(c,x,y,size*2.38,tint,[.53,.24,.04,0]);
        halo(c,x,y,size*3.6,tint,[.95,.32,.043,0],.044,angle);
        halo(c,x,y,size*1.06,ivory,[.98,.46,.071,0],.071,angle+PI/2);
        halo(c,x,y,size*.39,ivory,[1,.94,.12,0]);
        point(c,x,y,max(.54,size*.066),'#fffff3');c.restore();
    }
    function line(c,x,y,X,Y,color,width){
        c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=color;c.lineWidth=width;c.stroke();
    }
    function diamond(c,x,y,s,col){
        c.fillStyle=col;c.beginPath();c.moveTo(x-s*.74,y);c.lineTo(x,y-s);c.lineTo(x+s*.74,y);c.lineTo(x,y+s);c.closePath();c.fill();
    }
    @@file/opening/dawn.js@@
@@file/opening/backdrop.js@@
    @@file/opening/title.js@@
    function sound(){
        if(!soundBtn)return;
        const label=soundOn?'关闭配乐':'开启配乐';
        soundBtn.setAttribute('aria-pressed',String(soundOn));soundBtn.setAttribute('aria-label',label);
        text($('#introSoundState'),label);
    }
    function finish(){
        if(!active)return;
        const focus=ctrl.contains(document.activeElement);
        active=false;ctrl.hidden=true;ink.hidden=sky.hidden=true;sphere.inert=false;
        body.classList.remove('prologue');sphere.style.removeProperty('--filmUI');
        geopad.style.removeProperty('opacity');
        ink.width=ink.height=sky.width=sky.height=1;pen=memo=null;
        earthT=0;earthDraw=0;lastHand=performance.now();orbitDirty=true;rested=false;
        if(focus&&ballEngine)geopad.focus({preventScroll:true});
    }
    function start(){
        if(active||travelling||!onGlobe||activeSheet)return;
        const again=!!ballEngine;
        active=true;prev=0;elapsed=0;memo=null;uiWas=-1;lastPlanet=-1;kind='';beginning=true;
        quiet=!options.motion||reduce.matches;
        if(again){
            if(glide){
                earthView.lon=glide.lon+glide.dx;earthView.lat=glide.lat+glide.dy;earthView.zoom=glide.zoom+glide.dz;globeMesh();
            }
            momentum=0;planetPointer=hoverCity=glide=null;marks=[];earthContacts.clear();earthGesture=null;
            geopad.style.cursor='';$('#toast').classList.remove('on');
        }
        ctrl.hidden=ink.hidden=sky.hidden=false;ctrl.style.opacity='1';sky.style.opacity='1';
        geopad.style.opacity='0';sphere.inert=true;
        body.classList.add('prologue');
        $('#skipTrack').style.strokeDashoffset='100';sound();
        if(again){
            skipBtn.focus({preventScroll:true});
            earthFrame(performance.now());
        }
    }
    function install(){
        surface.inert=true;warming();window.addEventListener('resize',warming);
        sky=$('#premiereSky');ink=$('#filmInk');ctrl=$('#filmControls');soundBtn=$('#introAudio');skipBtn=$('#skipIntro');
        skipBtn.onclick=finish;soundBtn.onclick=audioToggle;$('#replayIntro').onclick=start;
        document.addEventListener('visibilitychange',()=>{prev=0});
        document.addEventListener('keydown',e=>{
            if(!active||e.metaKey||e.ctrlKey||e.altKey)return;
            e.stopPropagation();
            const k=e.key.toLowerCase();
            if(k==='tab')return;
            if((k==='enter'||k===' ')&&ctrl.contains(e.target)&&!e.repeat)return;
            if(['escape',' ','enter','m','f'].includes(k)){
                e.preventDefault();if(e.repeat)return;
                if(k==='m')audioToggle();
                else if(k==='f'){if(document.fullscreenEnabled&&ballEngine)$('#expand').click()}
                else finish();
            }
        },true);
        start();
    }
    function camera(l,q){
        const final=earthView,a=smooth(.025,.985,q),x=mix(l.x,final.x,a),
            zoom=mix(1,final.zoom,smooth(.58,1,q)),
            R=exp(mix(Math.log(l.arc),Math.log(final.base),q))*zoom,
            y=mix(l.edge,final.y-final.base,q)+R/zoom,
            axis=smooth(.025,1,q),longitude=104*D,
            lon=longitude+wrap(final.lon,longitude)*axis,lat=mix(-24*D,final.lat,axis);
        return {x,y,R,lon,lat,age:final.age,zoom:R/final.base,B:localFrame(lon,lat),
            film:1-smooth(0,.91,q)};
    }
    function project(l,c,now,t){
        const q=smooth(5.48,7.31,t),pos=camera(l,q),qUI=smooth(6.69,7.33,t),end=smooth(6.44,7.16,t);
        if(lastPlanet<0||q>0&&(!ballEngine.soft||now-lastPlanet>44||q>=1)){
            ballEngine.draw(pos,!!(ballEngine.soft&&q>0&&q<.997));
            lastPlanet=now;
        }
        c.clearRect(0,0,W,H);
        const cut=1-smooth(.065,.87,q);
        if(cut>.001){
            c.save();c.globalAlpha=cut;
            twinkle(c,l,t,pos);
            dawn(c,l,t,pos,q);
            touchDown(c,l,t,pos);
            c.restore();
        }
        if(t<6.48){
            c.save();
            const a=1-smooth(5.48,6.33,t);
            c.globalAlpha=a;
            if(a>.0001){
                flightPath(c,l,t);
                dial(c,l,t);
                lettering(c,l,t);
                c.save();c.globalAlpha*=1-smooth(5.26,5.87,t);verses(c,l,t);c.restore();
            }
            c.restore();
        }
        if(q>0||uiWas===-1){
            sky.style.opacity=String(1-smooth(.035,.97,q));
            ctrl.style.opacity=String(1-smooth(5.49,6.19,t));
        }
        if(qUI!==uiWas){
            uiWas=qUI;sphere.style.setProperty('--filmUI',String(qUI));
        }
        if(end>.0001){
            geopad.style.opacity=String(end);
            drawGlobeInk(pos,now);
        }
    }
    function render(now){
        try{
            if(prev&&now>prev&&!document.hidden)elapsed+=min(.245,(now-prev)*.001);
            prev=now;
            if(!options.motion&&!quiet){quiet=true;elapsed=0;memo=null}
            const seconds=quiet?stillDuration:duration;
            if(elapsed>=seconds){finish();return false}
            const key=[W,H,ratio,ballEngine.soft].join('/');
            const rebuild=!memo||key!==kind;
            if(rebuild){
                memo=layout();kind=key;lastPlanet=-1;
                pen=fitCanvas(ink,W,H,min(2.65,max(1.25,ratio),sqrt(5250000/(W*H))));
                plate(memo);if(!paths)paths=Object.fromEntries(Object.entries(curves).map(([id,d])=>[id,new Path2D(d)]));
                if(!quiet)sample(memo);
            }
            const t=quiet?4.02:elapsed;
            if(!quiet||rebuild||lastPlanet<0)project(memo,pen,now,t);
            $('#skipTrack').style.strokeDashoffset=String(quiet?0:100-100*elapsed/seconds);
            if(beginning){prev=0;beginning=false}
            return true;
        }catch(err){
            console.warn('片头已跳过',err);finish();return false;
        }
    }
    return {install,get active(){return active},finish,render,sound,ready:fadeWarming,resized(){lastPlanet=-1}};
})();
