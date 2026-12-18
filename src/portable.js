/* Offline 2D renderer. It uses the same inverse lens, elevation profiles, star
   catalogue and equatorial-to-galactic rotation as the WebGL path. */
function fallbackEngine(canvas){
    const c=canvas.getContext('2d',{alpha:false}),flat=document.createElement('canvas');
    const bc=flat.getContext('2d',{alpha:false});
    let previous=null,worldPrev=null,dpr=1,timer,lastUpdate=-1000,coarse=false,marks=[],lastDrawn=-500;
    const cachedImages=new Map(),dots=new Map();
    function pixels(i){
        if(cachedImages.has(i))return cachedImages.get(i);
        const im=images[i],t=document.createElement('canvas');t.width=im.width;t.height=im.height;
        const g=t.getContext('2d',{willReadFrequently:true});
        g.drawImage(im,0,0);
        const data=g.getImageData(0,0,t.width,t.height).data;
        const ans={data,w:t.width,h:t.height};
        cachedImages.set(i,ans);
        t.width=t.height=1;
        return ans;
    }
    const milky=pixels(0);
    const sat=n=>n>186?186+69*(1-exp((186-n)/69)):n;
    function size(w,h,ratio){
        dpr=ratio;previous=null;
        canvas.width=max(1,Math.round(w*ratio));canvas.height=max(1,Math.round(h*ratio));
    }
    function background(pr,state,budget){
        const fac=min(dpr,sqrt(budget/(pr.w*pr.h)));
        const w=flat.width=Math.ceil(pr.w*fac),h=flat.height=Math.ceil(pr.h*fac);
        const {sun,light,land,richness}=state;
        const pic=land>=0?pixels(1+land):null;
        const colors=bc.createImageData(w,h),res=colors.data;
        const origin=[-.0548755604,-.8734370902,-.4838350155],east=[.4941094279,-.44482963,.7469822445],pole=[-.867666149,-.1980763734,.4559837762];
        const u=rot(pr.sky,origin),v=rot(pr.sky,east),l=rot(pr.sky,pole);
        const m=milky.data,mw=milky.w,mh=milky.h;
        const [b0,b1,b2]=pr.B;
        const k=pr.k,one=1-k*k,dusk=light**1.19,dim1=1-dusk*.68;
        const sA=new Float64Array(w),warp=new Float64Array(w);
        for(let x=0;x<w;x++){
            sA[x]=((x+.5)/w-.5)*pr.w/pr.f;warp[x]=1/pr.stretch(sA[x]);
        }
        let i=0;
        for(let y=0;y<h;y++){
            const sy=(.5-(y+.5)/h)*pr.h/pr.f-.785;
            let rn=(y+147)*17231;
            for(let x=0;x<w;x++){
                const xi=sA[x],yi=.785+sy*warp[x],dd=xi*xi+yi*yi;
                const z=(sqrt(1+one*dd)-k*dd)/(1+dd),a=xi*(z+k),b=yi*(z+k);
                const E=b0[0]*a+b1[0]*b+b2[0]*z,N=b0[1]*a+b1[1]*b+b2[1]*z,hh=b1[2]*b+b2[2]*z;
                const sky=hh>=0;
                const d=abs(hh);
                let R,G,B;
                rn=(Math.imul(rn,1664525)+1013904223)|0;
                const rand=rn/2147483648;
                if(!sky&&land===-1){R=2;G=5;B=11}
                else if(!sky&&land===2){
                    const near=exp(-d*9)*(.55+rand*.11+light);
                    R=3+16*near;G=5+13*near;B=8+9*near;
                }else{
                    const ripple=sky?0:(sin(y*2.37+sin(x*.027+y*1.2))+sin(x*.142+y*.54)+rand)*min(.024,.002+d*.19);
                    const alt=sky?hh:abs(d+ripple);
                    const inv=1/sqrt(max(.0001,1-hh*hh)),ex=E*inv,ny=N*inv;
                    const gLat=a*l[0]+b*l[1]+z*l[2];
                    const air=exp(-alt*8.9),fog=exp(-alt*4.28),low=exp(-alt*20);
                    const town=alt>.52?0:Math.pow(.5-.431*ex-.2535*ny,11)*.83+Math.pow(.5-.5*ex,6)*.38+.58*Math.pow(max(0,ex*.837+ny*.547),9);
                    const band=.5+.5*sin(ny*3.96+ex*2.25);
                    R=1.53+3.1*(1-alt)+7.14*fog+air*(9.18+17.6*band+130*town)+106*low;
                    G=3.57+9.95*(1-alt)+34.94*fog+air*(36.5+19.6*band+49*town)+49*low;
                    B=11.22+18.6*(1-alt)+44.88*fog+air*(36.5+18.36*band+11.73*town)+17*low;
                    if(abs(gLat)<.808&&richness>0){
                        const lat=asin(gLat),lon=atan2(a*v[0]+b*v[1]+z*v[2],a*u[0]+b*u[1]+z*u[2]);
                        const tx=(.5+lon/TAU)*mw,ty=(.5-lat/(.6*PI))*mh;
                        const j=4*((ty|0)*mw+min(mw-1,tx|0));
                        const fade=exp(-abs(lat)*4.8);
                        const inner=Math.pow(m[j+1]/255,1.23)*exp(-lon*lon*2.87);
                        const amount=(1-smooth(.84,.938,abs(lat)))*richness*(.21+.79*smooth(-.055,.244,alt));
                        R+=(1.24*m[j]+3*fade+75*inner)*amount;
                        G+=(1.14*m[j+1]+9.69*fade+23*inner)*amount;
                        B+=(1.02*m[j+2]+18*fade-23*inner)*amount;
                    }
                    if(dusk>0){
                        const back=max(0,E*sun[0]+N*sun[1]+alt*sun[2]);
                        const red=back**2.8*exp(-3.3*alt),yellow=back**12*exp(-7.5*alt);
                        R=R*dim1+(7.65+42.33*(1-alt)+45.9*air+109.65*red+117.3*yellow)*dusk;
                        G=G*dim1+(32.64+45.14*(1-alt)+36.72*air+30.1*red+76.8*yellow)*dusk;
                        B=B*dim1+(73.7+47.43*(1-alt)+27*air+16.32*red+26.27*yellow)*dusk;
                    }
                    R=sat(R);G=sat(G);B=sat(B);
                    if(pic&&alt<.309){
                        const xx=mod(atan2(E,N)/TAU+(sky?0:ripple*.042),1);
                        const xx1=min(pic.w-1,Math.floor(xx*pic.w)),yy1=min(pic.h-1,Math.floor((1-asin(alt)/(.1*PI))*pic.h));
                        const j=(yy1*pic.w+xx1)*4,p=pic.data,alpha=p[j+3]/255;
                        R=mix(R,p[j]*(.975+.2*light),alpha);G=mix(G,p[j+1]*(1.02+.22*light),alpha);B=mix(B,p[j+2]*(1.06+.2*light),alpha);
                        if(!sky){
                            const strength=clamp(.86-2.8*d,.16,.86)*(.81+.16*rand+.15*sin(x*.092+y*2.3));
                            const jx=((pic.h-4)*pic.w+xx1)*4;
                            const shine=max(0,.68*p[jx]+.35*p[jx+1]-.66*p[jx+2]-12)*exp(-20*d)*(.7+.3*rand);
                            R=1+R*strength*.79+4*light+shine;
                            G=5+G*strength*.94+10*light+.56*shine;
                            B=10+B*strength+20*light+.24*shine;
                        }
                    }else if(!sky){R*=.11;G=5+G*.14;B=10+B*.2}
                }
                const distance=(x/w-.5)**2+(y/h-.5)**2;
                const shade=1-.27*distance-.53*distance*distance;
                res[i++]=R*shade+rand;res[i++]=G*shade+rand;res[i++]=B*shade+rand;res[i++]=255;
            }
        }
        bc.putImageData(colors,0,0);
    }
    function starDot(hue,fire){
        let key=hue[0]+'-'+fire;if(dots.has(key))return dots.get(key);
        const s=document.createElement('canvas');s.width=s.height=64;
        const dc=s.getContext('2d'),g=dc.createRadialGradient(32,32,0,32,32,32);
        const color='rgba('+hue.join(',')+',';
        g.addColorStop(0,'rgba(255,255,255,1)');
        g.addColorStop(.039,color+'1)');
        g.addColorStop(.095,color+'.79)');
        g.addColorStop(.21,color+(fire?.31:.11)+')');
        g.addColorStop(.5,color+(fire?.073:.014)+')');
        g.addColorStop(1,color+'0)');
        dc.fillStyle=g;dc.fillRect(0,0,64,64);
        if(fire){
            dc.fillStyle=color+'.45)';
            for(let i=0;i<4;i++){
                dc.beginPath();dc.moveTo(32,1);dc.lineTo(30.94,32);dc.lineTo(33.06,32);dc.fill();
                dc.translate(32,32);dc.rotate(PI/2);dc.translate(-32,-32);
            }
        }
        dots.set(key,s);return s;
    }
    function fromAtlas(pr,state){
        marks=[];
        const factor=clamp(sqrt(pr.w*pr.h)/1230,.88,1.34)*clamp((pr.f/pr.h)**.38,.94,1.6)*dpr;
        for(const s of astronomical){
            if(s.mag>8||!seen(s.v))continue;
            const p=pr.project(s.v);
            if(!inside(p,-10))continue;
            const alt=dot(pr.M[2],s.v),lt=exp(-.073*(1/max(.03,alt+.025)-1));
            const a=clamp((.135+1.3/(1+exp(s.mag-4.07)))*lt*(1-state.light*.92),.014,1);
            const hue=s.temp<4500?[255,181,111]:s.temp<6500?[254,236,210]:s.temp<10300?[201,218,255]:[147,192,255];
            const r=max(2.7,factor*(3.62+max(0,4.38-s.mag)**1.94*.86));
            marks.push([starDot(hue,s.mag<2.6),p[0]*dpr,p[1]*dpr,r,a,s.hr]);
        }
    }
    function draw(pr,state,tm,print=false){
        const now=performance.now();
        if(previous!==pr||worldPrev!==state||print){
            const active=!print&&previous!==null&&(playing||!!flight||body.classList.contains('dragging')||now-lastUpdate<200);
            lastUpdate=now;coarse=active;
            background(pr,state,print?4700000:active?125000:1650000);
            fromAtlas(pr,state);previous=pr;worldPrev=state;
            clearTimeout(timer);
            if(active)timer=setTimeout(()=>{if(coarse){previous=null;refresh=true}},230);
        }else if(!options.motion||now-lastDrawn<72)return;
        c.globalCompositeOperation='source-over';c.globalAlpha=1;
        c.drawImage(flat,0,0,canvas.width,canvas.height);
        c.globalCompositeOperation='lighter';
        for(const [sprite,x,y,r,a,phase] of marks){
            c.globalAlpha=min(1,a*(1+.122*sin(phase+tm*(1.45+phase%32*.045))));
            c.drawImage(sprite,x-r,y-r,2*r,2*r);
        }
        c.globalAlpha=1;lastDrawn=now;
    }
    return {size,draw,gl:null};
}
