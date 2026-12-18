function sample(l){
        const rnd=random(23872);
        if(!mask){
            const m=document.createElement('canvas');m.width=882;m.height=110;
            const u=m.getContext('2d',{willReadFrequently:true});
            for(const [dx,id] of letters){
                u.setTransform(1,0,0,1,dx+2,5);u.fill(paths[id],'evenodd');
            }
            const d=u.getImageData(0,0,m.width,m.height).data;
            mask=[];
            for(let i=3;i<d.length;i+=4)if(d[i]>=145){
                const k=i>>2;mask.push([k%882-2,(k/882|0)-5]);
            }
            m.width=m.height=1;
        }
        const n=clamp(Math.floor(l.w*1.86),590,2300);
        for(let i=0;i<n;i++){
            const [x,y]=mask[Math.floor(rnd()*mask.length)],a=rnd()*TAU,b=rnd();
            const dist=(.064+.58*rnd()**2)*min(W,H*1.1);
            l.dust.push([x,y,cos(a)*dist,sin(a)*dist,rnd(),.25+rnd()**3*1.13,b*7.5,rnd()>.31]);
        }
        for(let i=0;i<113;i++)l.threads.push([rnd(),rnd()*TAU,.18+rnd()*.96,rnd()>.28]);
    }
    function flightPath(c,l,t){
        const f=smooth(.21,1.24,t);
        if(t>2.03||f===0)return;
        const path=(p,shift=0)=>{
            const a=sin(PI*p),s=min(l.S*.145,W*.136);
            return [l.x+a*s*(sin(TAU*(p-.08))*.51+shift),mix(l.edge,l.gy,p)];
        };
        c.save();c.globalCompositeOperation='lighter';
        const fade=1-smooth(1.05,1.79,t),amount=c.globalAlpha;
        for(let j=-1;j<=1;j++){
            c.beginPath();
            for(let i=0;i<=60;i++){
                const k=mix(max(0,f-.53),f,i/60),[x,y]=path(k,j*.064);
                if(!i)c.moveTo(x,y);else c.lineTo(x,y);
            }
            const [ax,ay]=path(max(0,f-.53)),[bx,by]=path(f),gr=c.createLinearGradient(ax,ay,bx,by);
            gr.addColorStop(0,'#789fff00');gr.addColorStop(.65,'#f8c88266');gr.addColorStop(1,'#fff7cf');
            c.globalAlpha=amount*fade*(j?.45:1);c.strokeStyle=gr;c.lineWidth=j?.61:1.26;c.stroke();
        }
        for(const [b,a,m,warm] of l.threads){
            let p=f-.49*b-.94*max(0,t-1.21);
            if(p<=0)continue;
            const [x,y]=path(p),e=l.S*(.004+.04*b)*sin(p*PI);
            c.globalAlpha=amount*fade*(1-b);
            point(c,x+cos(a+t*2.3)*e,y+sin(a)*e,m,warm?'#ffdc9c':'#add3fa');
        }
        const [x,y]=path(f);
        c.globalAlpha=amount;flare(c,x,y,.026*l.S,fade,ivory,-.04);c.restore();
    }
    function dial(c,l,t){
        const form=smooth(.71,1.86,t),open=smooth(.95,1.64,t);
        if(form<=0)return;
        const r=l.r*(.73+.27*form)*(1+.008*sin(t*1.38));
        c.save();c.translate(l.x,l.gy);c.globalAlpha*=form;
        const s=clamp(r/65,.77,1.68),tau=t-1.24;
        const metal=c.createLinearGradient(-r,-r,r,r);
        for(const [x,v] of [[0,'#ae8351'],[.18,'#dfaf69'],[.37,'#ffe4ab'],[.61,'#ffe9bd'],[.8,'#c8914c'],[1,'#ffde98']])metal.addColorStop(x,v);
        const ellipse=(a,b,k,start,end,color,weight)=>{
            c.beginPath();c.ellipse(0,0,a*r,b*r,k,start,end);
            c.lineWidth=s*weight;c.strokeStyle=color;c.stroke();
        };
        c.save();c.globalCompositeOperation='lighter';
        halo(c,0,0,r*2.1,'71,119,197',[.48,.26,.09,0]);
        halo(c,0,0,r*1.09,'252,170,68',[.40,.19,.019,0]);
        c.restore();
        const ath=-PI*.5;
        ellipse(.94,.94,0,ath,ath+form*TAU,metal,1.03);
        ellipse(.903,.903,0,ath-form*TAU,ath,'#edc28a8d',.57);
        ellipse(.746,.746,0,ath,ath+smooth(.91,1.72,t)*TAU,'#ffe39d6e',.53);
        c.save();c.rotate(.077*tau+.55*(1-form));
        const cnt=Math.floor(120*form);
        for(let i=0;i<cnt;i++){
            const q=i/120*TAU,k=i%10===0?.105:i%5===0?.066:.031;
            const co=i%10===0?'#ffdfa9':i%5===0?'#f8d29aaf':'#f6c78191';
            line(c,cos(q)*r*.861,sin(q)*r*.861,cos(q)*r*(.861-k),sin(q)*r*(.861-k),co,s*(i%5===0?.96:.59));
        }
        c.restore();
        const tilt=-.52-.025*tau+.52*(1-form);
        c.save();c.rotate(tilt);
        ellipse(1.34,.367,0,-.36*PI,-.36*PI+TAU*smooth(.81,1.95,t),metal,.96);
        const phi=-1.05+.639*tau;
        const u=r*1.34*cos(phi),v=r*.367*sin(phi);
        flare(c,u,v,r*.121,.94,ivory,-tilt);point(c,u,v,1.67*s,'#fff7de');
        c.restore();
        for(let j=0;j<4;j++){
            c.save();c.rotate(PI*.5*j);
            if(j%2)diamond(c,0,-r*.945,s*2.6,'#f8d8a7');
            const k=j*PI*.5-.87+.22*tau;
            point(c,r*.94*cos(k),r*.94*sin(k),s*(j%2?1.26:1.92),'#ffda95');
            c.restore();
        }
        c.save();c.rotate((1-form)*.88);c.scale(.32+.68*open,.32+.68*open);
        for(let j=0;j<8;j++){
            const h=(j%2===1?.564:j%4?.828:1.235)*r,rw=(j%2?.049:.119)*r;
            c.beginPath();c.moveTo(0,-h);c.lineTo(rw,-rw*1.12);c.lineTo(0,0);c.lineTo(-rw,-rw*1.12);c.closePath();
            c.fillStyle=j%2?'#f7cd81':metal;c.fill();
            c.beginPath();c.moveTo(0,-h);c.lineTo(-rw,-rw*1.12);c.lineTo(0,0);c.closePath();
            c.fillStyle=j%2?'#bf8848':'#a16c31b8';c.fill();
            c.rotate(PI*.25);
        }
        c.restore();
        const shine=.8+.17*cos(2.6*t);
        flare(c,0,0,r*(.183+.21*(1-open)),shine,ivory);
        halo(c,0,0,r*1.98,gold,[.49,.23,.051,0],.013);
        c.restore();
    }
    function lettering(c,l,t){
        if(t<.73)return;
        const s=l.s,x=l.x-l.w*.5,y=l.y-s*50;
        const group=smooth(1.08,2.63,t),expand=1+.049*(1-group);
        c.save();c.translate(l.x,l.y);c.scale(expand,expand);c.translate(-l.x,-l.y);
        if(t<2.94){
            c.save();c.globalCompositeOperation='lighter';
            const a=c.globalAlpha;
            for(const [tx,ty,dx,dy,f,r,b,warm] of l.dust){
                const start=.79+tx*.00036+f*.52;
                if(t<start)continue;
                const z=t-start,v=smooth(0,.98+f*.22,z),arrive=1-v;
                if(z>1.27)continue;
                const spin=sin(PI*v)*.255;
                const u=x+tx*s+arrive*(dx+dy*spin),w=y+ty*s+arrive*(dy-dx*spin);
                const bright=sin(4.32*t+b)**2;
                c.globalAlpha=a*smooth(0,.24,z)*(1-smooth(.89,1.27,z))*(.22+.77*bright);
                const size=r*(.76+.25*v)*clamp(l.S/820,.65,1.32);
                point(c,u,w,size,warm?'#ffe3a6':'#c0dcff');
                if(r>1.22&&bright>.69)halo(c,u,w,size*6,warm?gold:ice,[.69,.27,.021,0]);
            }
            c.restore();
        }
        if(t<1.09)return;
        const go=smooth(2.23,4.2,t),cross=go*1040-86;
        for(const [dx,id,ww] of letters){
            const start=1.18+dx*.00066,f=smooth(start,start+1.05,t);
            if(f<=0)continue;
            c.save();c.globalAlpha*=f;
            c.translate(x+dx*s,y+(1-f)*l.r*.14);c.scale(s,s);
            const metal=c.createLinearGradient(0,-3,6,103);
            for(const [p,v] of [[0,'#fffef1'],[.14,'#fff7df'],[.37,'#ffe9c1'],[.62,'#f0d3a5'],[.84,'#dfb97e'],[1,'#f9dba6']])metal.addColorStop(p,v);
            c.fillStyle=metal;
            c.shadowColor='#f6b9534a';c.shadowBlur=min(24,s*20);
            c.fill(paths[id],'evenodd');c.shadowBlur=0;c.shadowColor='transparent';
            c.lineWidth=.58/max(.5,s);c.strokeStyle='#fffce79d';c.stroke(paths[id]);
            if(t>2.23&&t<4.2&&abs(dx+.5*ww-cross)<190){
                c.save();c.clip(paths[id],'evenodd');
                const glint=c.createLinearGradient(cross-dx-105,0,cross-dx+82,47);
                glint.addColorStop(0,'#fff8cc00');glint.addColorStop(.39,'#fffcec39');
                glint.addColorStop(.5,'#ffffffa9');glint.addColorStop(.58,'#fff5cd7f');glint.addColorStop(1,'#ffebce00');
                c.fillStyle=glint;c.fillRect(-2,-5,ww+8,110);c.restore();
            }
            c.restore();
        }
        const sparkle=[[51,-1,2.51],[328,1,3.06],[599,95,3.44],[824,-1,3.78],[163,98,4.96]];
        for(const [a,b,at] of sparkle){
            const e=exp(-(((t-at)*6.21)**2));
            if(e>.008)flare(c,x+a*s,y+b*s,clamp(s*12,4,20),e*.78,ivory,.01);
        }
        c.restore();
    }
    function spaced(c,str,x,y,font,size,tracking,color,alpha=1){
        if(alpha<=0)return;
        c.save();c.globalAlpha*=alpha;c.font=font;c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
        const glyphs=[...str],widths=glyphs.map(ch=>ch==='，'?size*.685:c.measureText(ch).width);
        let u=x-(widths.reduce((a,b)=>a+b,0)+(glyphs.length-1)*tracking)*.5;
        for(let i=0;i<glyphs.length;i++){
            c.fillText(glyphs[i],u+widths[i]*(glyphs[i]==='，'?.77:.5),y);u+=widths[i]+tracking;
        }
        c.restore();
    }
    function verses(c,l,t){
        if(t<1.81)return;
        const appear=smooth(1.81,2.65,t),mid=l.cy+(1-appear)*l.r*.092;
        const size=l.font,gap=size*.74,F='normal '+size+'px '+serif;
        c.save();c.globalAlpha*=appear;
        c.shadowColor='#e6a5597a';c.shadowBlur=size*.42;
        spaced(c,'星临',l.x,mid,F,size,gap,'#f8d89f');c.shadowBlur=0;
        for(const sign of [-1,1]){
            const start=l.x+sign*size*1.99,finish=start+sign*min(size*3.18,l.w*.203)*appear;
            const grad=c.createLinearGradient(start,0,finish+sign,0);grad.addColorStop(0,'#f9dba5cf');grad.addColorStop(1,'#ffdf9c05');
            line(c,start,mid,finish,mid,grad,.84);
            diamond(c,start,mid,clamp(size*.078,1.65,4),'#e9bf81');
            point(c,start-sign*size*.21,mid,max(.71,size*.024),'#ffd78c');
        }
        c.restore();
        if(t<2.31)return;
        const f=l.tag,tracking=f*mix(.222,.184,l.tall),font='normal '+f+'px '+serif;
        const v='落指于地球，抬头见星河',adj=f*.708;
        const width=f*10+adj+tracking*10;
        c.save();c.textBaseline='middle';c.textAlign='center';c.font=font;c.shadowColor='#88b9ffaa';c.shadowBlur=11;
        c.fillStyle='#fbf1dc';
        let xx=l.x-width*.5;
        for(let j=0;j<v.length;j++){
            const d=j<6?2.31+j*.049:2.91+(j-6)*.051,a=smooth(d,d+.55,t);
            const w=j===5?adj:f;
            c.save();c.globalAlpha*=a;
            const cx=xx+w*.5+(j===5?f*.19:0);
            c.fillText(v[j],cx,l.sy+(1-a)*f*.29);
            c.restore();xx+=w+tracking;
        }
        c.restore();
        const a=smooth(3.06,3.86,t)*(1-smooth(5.2,5.72,t)),w=l.by;
        if(a>0)spaced(c,'ANYWHERE ON EARTH.  A UNIVERSE ABOVE.',l.x,l.ey,'500 '+w+'px "Segoe UI",Arial,sans-serif',w,w*mix(.285,.236,l.tall),'#bed4ec',a*.84);
    }
