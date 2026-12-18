/* A single panorama behind the near-Earth camera, with independently
       scintillating foreground stars. Only regenerate on resize or replay. */
    function plate(l){
        const c=fitCanvas(sky,W,H,min(2,ratio,sqrt(4800000/(W*H))));
        const rnd=random(521180),spread=hypot(W,H),field=c.createLinearGradient(0,0,W*.04,H);
        field.addColorStop(0,'#020613');field.addColorStop(.32,'#03091a');
        field.addColorStop(.62,'#071429');field.addColorStop(1,'#05152d');
        c.fillStyle=field;c.fillRect(0,0,W,H);
        c.save();c.globalCompositeOperation='lighter';
        halo(c,W*.08,H*.45,spread*.51,'21,51,92',[.92,.73,.33,0],.67,-.44);
        halo(c,W*.81,H*.23,spread*.52,'49,46,95',[.67,.49,.23,0],.6,-.42);
        halo(c,W*.86,H*.36,spread*.31,'30,88,145',[.46,.26,.13,0],.53,-.58);
        halo(c,W*.16,H*.57,spread*.38,'100,55,48',[.36,.24,.08,0],.38,-.35);
        halo(c,l.x,l.edge,l.D*.49,'23,69,141',[.84,.64,.17,0],.37);
        c.restore();
        // The existing panorama's luminous central dust lanes run behind the type.
        c.save();c.globalCompositeOperation='screen';
        c.translate(W*.751,H*.185);c.rotate(-atan2(H*.84,W));
        c.globalAlpha=.83;c.drawImage(images[0],-spread*.88,-spread*.264,spread*1.76,spread*.528);
        c.restore();
        c.save();c.globalCompositeOperation='screen';
        c.translate(W*.092,H*.436);c.rotate(atan2(H*.56,W));
        c.globalAlpha=.32;c.drawImage(images[0],-spread*.9,-spread*.27,spread*1.8,spread*.54);c.restore();
        halo(c,W*.49,H*.422,max(W*.51,H*.38),'1,6,16',[.86,.83,.51,0],min(1.24,H*.427/(W*.51)));
        halo(c,l.x,(l.sy+l.ey)*.5,min(.49*W,max(l.tag*13,l.by*30)),'1,7,22',[.42,.37,.20,0],.25);
        halo(c,W*.5,H*.383,l.w*.7,'2,9,23',[.70,.59,.24,0],.30);
        const colors=['#dcefff','#c1cefd','#96caff','#d4e6f3','#e8e2d8','#9aabc7','#ffe6bd','#d4cbfd'];
        const n=min(25500,max(2200,Math.floor(W*H*.0085)));
        c.globalCompositeOperation='lighter';
        for(let i=0;i<n;i++){
            const x=W*rnd(),y=H*rnd(),chance=rnd(),r=.16+rnd()*.27+.54*chance**12,glow=rnd();
            const inWords=abs(x-l.x)<l.w*.50&&abs(y-l.y)<l.w*.09;
            const inPoem=abs(x-l.x)<max(l.tag*7.43,l.by*17.3)&&y>l.sy-l.tag*1.13&&y<l.ey+l.by*1.62;
            const inName=abs(x-l.x)<l.font*5.5&&abs(y-l.cy)<l.font*.86;
            const a=(.13+.24*rnd()+.57*chance**4)*(inWords?.29:inPoem?.135:inName?.2:1);
            c.globalAlpha=a;
            const col=colors[Math.floor(rnd()*8)];
            if(chance>.959&&glow>.49&&!inWords){
                const blue=glow>.63,rgb=blue?ice:'246,202,143';
                const mag=chance>.994?1.25:.75;
                halo(c,x,y,mag*12,rgb,[.42,.15,.025,0]);
                point(c,x,y,r*mag,col);
                if(chance>.987&&y<l.edge+.025*H){
                    if(inPoem||inName){rnd();continue}
                    l.light.push([x,y,rnd()*5,mag,rgb]);
                    if(chance>.998)drawSpokes(c,x,y,mag*4.5,col);
                }
            }else point(c,x,y,r,col);
        }
        c.globalAlpha=1;c.globalCompositeOperation='source-over';
        const vignette=c.createLinearGradient(0,0,W,0);
        vignette.addColorStop(0,'#02040d5e');vignette.addColorStop(.17,'#03081300');
        vignette.addColorStop(.84,'#03081300');vignette.addColorStop(1,'#02040d55');
        c.fillStyle=vignette;c.fillRect(0,0,W,H);
    }
    function twinkle(c,l,t,p){
        c.save();c.globalCompositeOperation='lighter';
        const opacity=c.globalAlpha;
        for(const [x,y,b,r,rgb] of l.light){
            if((x-p.x)**2+(y-p.y)**2<p.R*p.R)continue;
            const v=.5+.5*sin(b*4+t*(.6+.41*b));
            c.globalAlpha=opacity*(.10+.61*v**2);
            halo(c,x,y,r*(7+7*v),rgb,[.61,.19,.029,0]);
            if(v>.79)drawSpokes(c,x,y,r*(1+6*v),rgb===ice?'#daeaff':'#fff5e1');
        }
        c.restore();
        const spots=[[.142,.252,.68,0],[.839,.178,.74,1.91],[.082,.573,.50,3.51],[.904,.506,.55,5.34],[.297,.115,.38,4.51]];
        for(const [a,b,s,f] of spots){
            if(abs(W*a-l.x)<l.w*.55&&abs(H*b-l.sy)<l.tag*1.85)continue;
            const v=.6+.4*cos(t*1.46+f);flare(c,W*a,H*b,s*min(l.S*.018,18),(.35+.57*v),f>2.9?gold:ice,-.06);
        }
        if(t>3.61&&t<4.96){
            const z=(t-3.61)/1.35,q=1-(1-z)**1.85,sz=min(W*.20,H*.31);
            c.save();c.translate(W*.965-sz*.84*q,H*.04+sz*.53*q);
            c.globalAlpha*=sin(z*PI)**1.4;c.globalCompositeOperation='lighter';c.rotate(-.563);
            let len=sz*min(.57,.77*q),ray=c.createLinearGradient(0,0,len,0);
            ray.addColorStop(0,'#ffe8c4');ray.addColorStop(.23,'#c9e3ffa4');ray.addColorStop(1,'#80b2ff00');
            line(c,0,0,len,0,ray,.84);
            halo(c,len*.18,0,len*.87,ice,[.22,.11,.03,0],.022);
            flare(c,0,0,4.6,.88,ivory);
            c.restore();
        }
    }
    function dawn(c,l,t,p,q){
        const d=l.D,x=p.x,y=p.y-p.R;
        const peak=exp(-(((t-.48)*3.5)**2)),pulse=exp(-(((t-5.64)*5.6)**2));
        const a=(.79+.045*cos(2.33*t)+.16*peak+.23*pulse)*(1-smooth(.015,.59,q));
        if(a<.001)return;
        c.save();c.globalAlpha*=min(1,a);c.globalCompositeOperation='lighter';
        c.save();c.beginPath();c.rect(-1,-1,W+2,H+2);c.arc(p.x,p.y,p.R-.4,0,TAU,true);c.clip('evenodd');
        halo(c,x,y,d*.287,'60,115,224',[.8,.32,.092,0],.335);
        halo(c,x,y,d*.205,'235,117,53',[.89,.39,.081,0],.38);
        halo(c,x,y,d*.094,'255,149,79',[1,.58,.12,0],.45);
        halo(c,x,y,d*.045,'255,221,169',[1,.88,.21,0],.55);c.restore();
        halo(c,x,y,d*.31,'153,190,255',[.53,.16,.035,0],.008);
        halo(c,x,y,d*.16,'255,188,104',[.83,.42,.075,0],.009);
        halo(c,x,y,d*.076,ivory,[.99,.64,.17,0],.021);
        halo(c,x,y,d*.032,ivory,[.95,.53,.17,0],.045,-.91);
        halo(c,x,y,d*.035,ivory,[.95,.53,.17,0],.047,.91);
        flare(c,x,y,d*(.010+peak*.019+pulse*.030),.95);
        c.restore();
        if(t>5.25&&t<6.5){
            const z=(t-5.25)/1.25;
            c.save();c.globalCompositeOperation='lighter';
            for(let j=0;j<3;j++){
                const r=z-j*.131;if(r<0)continue;
                c.save();c.globalAlpha*=.57*(1-r)**1.6;
                c.beginPath();c.ellipse(x,y,d*(.02+r*.265),d*(.005+r*.037),0,0,TAU);
                c.strokeStyle='#ffe3a7';c.lineWidth=1;c.stroke();c.restore();
            }
            c.restore();
        }
    }
