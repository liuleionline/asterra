/* The first paint uses only a few pinpricks of light and the silhouette.
       The panorama and Earth textures can decode underneath it. */
    function warming(){
        const panel=$('#loading'),cv=$('#earlySky');
        if(body.dataset.ready)return;
        const w=innerWidth,h=innerHeight;
        const edge=mix(.755,.715,1-smooth(.59,1.36,w/h))*h;
        const radius=nearRadius(w,h);
        panel.style.setProperty('--dawnY',edge+'px');
        panel.style.setProperty('--dawnD',2*radius+'px');
        const ctx=fitCanvas(cv,w,h,min(1.4,devicePixelRatio||1,sqrt(1900000/(w*h))));
        const rnd=random(521180),n=min(4300,max(720,Math.floor(w*h*.0028)));
        ctx.globalCompositeOperation='lighter';
        for(let i=0;i<n;i++){
            const x=rnd()*w,y=rnd()*h,z=rnd(),r=.19+rnd()*.24+.55*z**10,p=rnd();
            const alpha=.17+rnd()*.24+.44*z**3;
            rnd();if(y>edge)continue;
            ctx.globalAlpha=alpha;
            point(ctx,x,y,r,p>.64?'#ddcb9b':'#b1d2ff');
            if(z>.987){
                halo(ctx,x,y,10,'108,158,242',[.33,.10,.018,0]);
                if(p>.65)drawSpokes(ctx,x,y,4.4,'#d7e6ff');
            }
        }
        ctx.globalAlpha=1;
        halo(ctx,w/2,edge,w*.32,'16,53,108',[.83,.39,.097,0],.35);
        halo(ctx,w/2,edge,w*.139,'242,130,54',[.48,.12,.027,0],.36);
        halo(ctx,w/2,edge,w*.043,'255,190,92',[.51,.24,.056,0],.35);
    }
    function fadeWarming(){
        const cv=$('#earlySky');
        window.removeEventListener('resize',warming);
        setTimeout(()=>{cv.width=cv.height=1;cv.hidden=true},690);
    }
    function nearRadius(w,h){
        return max(.81*h,1.02*w,(.977+.17*(1-smooth(412,760,h)))*w*w/h);
    }
    function touchDown(c,l,t,p){
        if(t<5.039||t>5.93)return;
        const q=smooth(5.04,5.635,t),tail=smooth(5.24,5.90,t);
        const x=l.x,y=mix(l.gy,p.y-p.R,q),top=mix(l.gy,p.y-p.R,tail);
        const a=smooth(5.04,5.23,t)*(1-smooth(5.635,5.91,t));
        c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=a;
        let ray=c.createLinearGradient(x,top,x,y+1);
        ray.addColorStop(0,'#ffedc000');ray.addColorStop(.5,'#ffc6723c');ray.addColorStop(1,'#fff3c2');
        line(c,x,top,x,y,ray,clamp(l.S*.00126,.8,1.5));
        const dist=y-top;
        if(dist>2)halo(c,x,y-.32*dist,dist*.69,gold,[.21,.075,.010,0],.025,PI*.5);
        const size=min(l.D*.011,l.S*.02);
        flare(c,x,y,size*(.55+.65*q),.87,ivory);
        c.restore();
    }
