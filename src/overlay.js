const cssSerif='"Songti SC","STSong","SimSun",serif',cssSans='"Microsoft YaHei UI","PingFang SC",sans-serif';
const luminaries=astronomical.filter(s=>brightNames[s.hr]).sort((a,b)=>a.mag-b.mag);
const showcase='Ori Sco Cru Cyg Sgr Cas Cen UMa Car CMa Aql Lyr Per Aur Vel Gem Peg Tau Eri And TrA CrA Oph Lup Leo Vir Phe Pav Tuc Hyi Aqr Gru Dor Mus Cap PsA UMi Boo'.split(' ');
const pickNodes=[...new Set([...figures.flatMap(g=>g.stars),...luminaries])];
function mixSpherical(a,b,t){return unit([mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)])}
for(let g of figures){
    g.arcs=g.edges.map(([a,b])=>{
        const n=max(1,Math.ceil(acos(clamp(dot(a.v,b.v),-1,1))*DEG/.72));
        return Array.from({length:n+1},(_,i)=>mixSpherical(a.v,b.v,i/n));
    });
    g.order=showcase.indexOf(g.id);
    if(g.order<0)g.order=40+g.importance;
}
let accessible=[],captions=[],savedTarget=null;
function landmark(g,stars){
    if(g.id==='Cru')return stars.find(s=>s.hr===4730)||stars[0];
    if(g.id==='Peg')return stars.find(s=>s.hr!==15)||stars[0];
    return stars[0];
}
function clipSegment(a,b,w,h){
    const x=a[0],y=a[1],dx=b[0]-x,dy=b[1]-y;
    let t0=0,t1=1;
    for(let [p,q] of [[-dx,x],[dx,w-x],[-dy,y],[dy,h-y]]){
        if(abs(p)<1e-9){if(q<0)return null;continue;}
        const r=q/p;
        if(p<0)t0=max(t0,r);else t1=min(t1,r);
        if(t0>=t1)return null;
    }
    return [x+dx*t0,y+dy*t0,x+dx*t1,y+dy*t1];
}
function seen(v) {
    const z=dot(camera.M[2],v);
    if(z<=0)return false;
    if(z>.313||world.land<0)return true;
    return asin(z)>elev(atan2(dot(camera.M[0],v),dot(camera.M[1],v)),world.land);
}
function inside(p,m=1){return p&&p[0]>=m&&p[1]>=m&&p[0]<=W-m&&p[1]<=H-m}
function prepareAtlas(){
    savedTarget=null;
    for(const star of pickNodes){
        star.h=rot(camera.M,star.v);
        const [az,alt]=azAlt(star.h);
        star.az=az;star.alt=alt;
        star.up=alt>elev(az,world.land);
        star.p=star.up?camera.project(star.v):null;
        star.on=inside(star.p);
    }
    accessible=[];
    for(const g of figures){
        g.nodes=g.stars.filter(s=>s.on);
        g.above=g.stars.filter(s=>s.up);
        g.segs=[];
        g.length=0;
        g.anchor=null;
        if(!g.above.length)continue;
        let sumx=0,sumy=0,total=0;
        for(let s of g.nodes){
            const w=1.24-.076*s.mag;sumx+=w*s.p[0];sumy+=w*s.p[1];total+=w;
        }
        // Split great-circle arcs in equatorial coordinates and clip each part independently.
        for(const chain of g.arcs){
            let prev=null;
            for(const v of chain){
                const p=seen(v)?camera.project(v):null;
                if(p&&prev){
                    const line=clipSegment(prev,p,W,H);
                    if(line){
                        const len=hypot(line[0]-line[2],line[1]-line[3]);
                        if(len>.001){g.length+=len;g.segs.push([...line,len]);}
                    }
                }
                prev=p;
            }
        }
        if(total===0&&g.length<3)continue;
        if(total>0)g.anchor=[sumx/total,sumy/total];
        else{
            const m=g.segs[g.segs.length>>1];g.anchor=[m[0],m[1]];
        }
        g.extent=g.nodes.reduce((d,s)=>max(d,hypot(s.p[0]-g.anchor[0],s.p[1]-g.anchor[1])),0);
        accessible.push(g);
    }
    accessible.sort((a,b)=>a.order-b.order);
}
function pointDist(x,y,seg){
    const [ax,ay,bx,by]=seg;
    let dx=bx-ax,dy=by-ay;
    let p=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1);
    return hypot(x-ax-p*dx,y-ay-p*dy);
}
function nearby(x,y,finger=false){
    if(cleanMode||activeSheet||!camera)return null;
    if(savedTarget&&current===savedTarget.g&&abs(x-savedTarget.x)<savedTarget.w*.5+10&&abs(y-savedTarget.y)<17)return current;
    for(const r of captions)if(x>=r.x-r.w*.5-10&&x<=r.x+r.w*.5+10&&abs(y-r.y)<17){
        savedTarget=r;return r.g;
    }
    const v=camera.ground(x,y),[az,alt]=azAlt(v);
    if(alt<elev(az,world.land)-D)return null;
    const limit=clamp(min(W,H)*.052,26,54)*(finger?1.22:1);
    let winning=limit,found=null;
    for(const g of accessible){
        let d=1e6;
        for(const s of g.nodes)d=min(d,.86*hypot(x-s.p[0],y-s.p[1]));
        for(const l of g.segs)d=min(d,pointDist(x,y,l));
        const c=hypot(x-g.anchor[0],y-g.anchor[1]);
        if(g.nodes.length>=2&&c<min(85,g.extent*.86))d=min(d,.64*c+2);
        if(g===current)d=d*.91-1.6;
        if(d<winning){winning=d;found=g}
    }
    return found;
}
function circle(c,x,y,r){c.beginPath();c.arc(x,y,r,0,TAU)}
function glow(c,x,y,r,col,opacity){
    let g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba('+col+','+opacity+')');
    g.addColorStop(.21,'rgba('+col+','+opacity*.43+')');
    g.addColorStop(.62,'rgba('+col+','+opacity*.079+')');
    g.addColorStop(1,'rgba('+col+',0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function drawLines(c,g,p,hi){
    if(!g.segs.length||p<=0)return;
    let left=p*g.length,tip;
    c.beginPath();c.lineJoin='round';c.lineCap='round';
    let prevX=-1e5,prevY=-1e5;
    for(let [x,y,x1,y1,l] of g.segs){
        if(abs(prevX-x)+abs(prevY-y)>.04)c.moveTo(x,y);
        const q=min(left/l,1);
        prevX=x+(x1-x)*q;prevY=y+(y1-y)*q;
        c.lineTo(prevX,prevY);
        left-=l;if(left<=0){tip=[prevX,prevY];break}
    }
    if(hi){
        c.shadowBlur=9;c.shadowColor='#ffab3dcb';
        c.strokeStyle='rgba(129,76,26,.52)';c.lineWidth=2.75;c.stroke();
        c.strokeStyle='#ffdd92';c.lineWidth=1.26;c.stroke();
        c.shadowBlur=0;c.strokeStyle='#fef0bf';c.lineWidth=.59;c.stroke();
        if(tip&&p<.999){
            glow(c,tip[0],tip[1],25,'255,184,82',.92);c.fillStyle='#fffde2';circle(c,...tip,2);c.fill();
        }
    }else{
        c.lineWidth=.83;c.strokeStyle='#bbd6f266';c.stroke();
    }
}
function drawNodes(c,g,progress,ts){
    c.save();
    const count=g.nodes.length;
    for(let i=0;i<count;i++){
        const s=g.nodes[i],p=s.p;
        if(!p)continue;
        const [x,y]=p;
        let r=clamp(3.64-.42*s.mag,1.8,4.05);
        c.globalAlpha=.92*smooth(.01,.4,progress);
        glow(c,x,y,10+r*3.3,s.temp<4400?'255,130,45':'255,209,124',.68);
        c.fillStyle='#fff4cf';circle(c,x,y,r*.83);c.fill();
        c.lineWidth=.77;c.strokeStyle='#ffe2a7d1';circle(c,x,y,r+1.8);c.stroke();
    }
    if(count){
        const main=landmark(g,g.nodes);
        const [x,y]=main.p;
        const a=options.motion?.52+.2*sin(ts*1.88):.59;
        c.strokeStyle='rgba(255,230,169,'+a+')';c.lineWidth=.8;circle(c,x,y,10.5);c.stroke();
        c.fillStyle='#fff8d3';circle(c,x,y,3.2);c.fill();
    }
    c.restore();
}
function gridInk(c){
    c.save();
    c.strokeStyle='rgba(166,206,227,.27)';c.lineWidth=.7;
    c.setLineDash([3,5]);c.font='11px "Segoe UI",sans-serif';c.fillStyle='#afcad9a6';
    function trace(fn,steps){
        let ok=false,prev=null;c.beginPath();
        for(let i=0;i<=steps;i++){
            let val=fn(i);const p=camera.projectH(val);
            if(!p||!inside(p,-200)||asin(clamp(val[2],-1,1))<elev(atan2(val[0],val[1]),world.land)){ok=false;continue;}
            if(ok&&hypot(p[0]-prev[0],p[1]-prev[1])<W*.63)c.lineTo(...p);else c.moveTo(...p);
            ok=true;prev=p;
        }
        c.stroke();
    }
    for(let y=0;y<90;y+=15){
        trace(i=>vec(i*.5*D,y*D),720);
        const v=vec(PI*.5-yaw+D*4,y*D),p=camera.projectH(v);
        if(inside(p,44)&&y)c.fillText(y+'°',p[0],p[1]-6);
    }
    for(let x=0;x<360;x+=15)trace(i=>vec(x*D,i*.5*D),180);
    const pole=camera.projectH(poleRay());
    if(!longShot&&inside(pole,48)&&abs(city.lat)*D>elev(city.lat<0?PI:0,world.land)){
        c.setLineDash([]);c.strokeStyle='#99e1e6';circle(c,...pole,6);c.stroke();c.textAlign='center';c.fillStyle='#c4f6f1';
        c.fillText(polarName(),pole[0],pole[1]+22);
    }
    c.restore();
}
const deepSky=[
    ['大麦哲伦云','Dor',5.39294,-69.7561,4.8],['小麦哲伦云','Tuc',.87722,-72.8003,2.8],
    ['船底座大星云','Car',10.73333,-59.88333,1.8],['银河中心','Sgr',17.7611,-29.008,1.1],
    ['煤袋暗星云','Cru',12.8333,-62.8,2.5],['猎户座大星云','Ori',5.5881,-5.391,1.4],['仙女星系','And',.71222,41.268,1.15]
].map(([name,code,hr,dec,r])=>({name,g:byId[code],v:vec(15*hr*D,dec*D),size:r*D}));
function pointerAxis(c,now,exporting){
    const southern=city.lat<0;
    if(!locked||current?.id!==(southern?'Cru':'UMa')||cleanMode&&!exporting)return;
    const base=starMap.get(southern?4730:4301),top=starMap.get(southern?4763:4295);
    if(!base.on||!top.on||abs(city.lat)*D<=elev(city.lat<0?PI:0,world.land))return;
    const pole=poleRay(),p=camera.projectH(pole);
    if(!inside(p,32))return;
    const q=options.motion&&!exporting?smooth(380,990,now-startDrawing):1;
    if(q<=0)return;
    c.save();c.strokeStyle='#a9e0e7cb';c.lineWidth=.86;c.setLineDash([4,5]);
    c.beginPath();
    for(let j=0;j<=44;j++){
        const v=mixSpherical(base.h,pole,j*q/44),loc=camera.projectH(v);
        if(loc)c.lineTo(...loc);
    }
    c.stroke();c.setLineDash([]);
    if(!options.grid&&!longShot){
        c.globalAlpha=q*q;
        c.strokeStyle='#b0ebee';circle(c,...p,5.2);c.stroke();
        c.fillStyle='#e6ffff';circle(c,...p,1.35);c.fill();
        c.shadowBlur=5;c.shadowColor='#000';c.font='12px '+cssSans;
        c.fillText(polarName(),p[0]+10,p[1]-9);
    }
    c.restore();
}
function overlaps(r,s,pad=2){
    return r[0]<s[2]+pad&&r[2]>s[0]-pad&&r[1]<s[3]+pad&&r[3]>s[1]-pad;
}
function labels(c,alpha,exporting){
    captions=[];
    const mobile=W<=740,short=H<550;
    const reserve=exporting?[[0,0,W,19],[0,H-53,W,H]]:[[0,0,W,short?61:mobile?113:101],[0,H-(mobile?103:96),W,H]];
    if(!exporting){
        const rail=$('.rail').getBoundingClientRect();
        reserve.push([rail.left-5,rail.top-6,rail.right+3,rail.bottom+6]);
        if(!$('#skyWeather').hidden){
            const tab=$('#skyWeather').getBoundingClientRect();reserve.push([tab.left,tab.top,tab.right,tab.bottom]);
        }
        if(longShot){
            const m=$('#exposure').getBoundingClientRect();
            reserve.push([m.left,m.top,m.right,m.bottom]);
        }
    }
    if(!exporting&&current&&current.anchor){
        const box=$('#intro').getBoundingClientRect();
        reserve.push([box.left-10,box.top-9,box.right+9,box.bottom+4]);
    }
    const font=mobile?11.4:clamp(W*.00865,12.1,15),maxlabels=mobile?(W<440?4:6):Math.round(clamp(W*H/132000,6,13));
    c.save();c.textAlign='center';c.textBaseline='middle';
    c.shadowColor='#000918';c.shadowBlur=5;
    const taken=[];
    function write(str,x,y,style,clr,pad,alt=0){
        c.font=style;
        const w=c.measureText(str).width+4;
        const r=[x-w/2,y-10,x+w/2,y+10];
        if(r[0]<16||r[2]>W-16||reserve.some(t=>overlaps(t,r,4))||taken.some(t=>overlaps(t,r,pad)))return;
        if(camera.ground(x,y)[2]<alt)return;
        c.lineWidth=2.7;c.lineJoin='round';c.strokeStyle='#00081686';c.strokeText(str,x,y);
        c.fillStyle=clr;c.fillText(str,x,y);
        taken.push(r);
        return w;
    }
    // Only a few landmark names are shown at a time. Labels participate in picking.
    if(current?.nodes.length){
        const g=current,star=landmark(g,g.nodes);
        let [x,y]=star.p;
        c.globalAlpha=alpha;
        let label=brightNames[star.hr]||star.name;
        let sz=mobile?11:12.6;
        const dx=12+sz*label.length/2;
        const locs=[[dx+10,-18],[-dx-10,-18],[dx+10,19],[-dx-10,19],[0,25],[0,-26]];
        locs.sort((a,b)=>{
            const score=([u,v])=>g.segs.reduce((sum,seg)=>sum+max(0,19-pointDist(x+u,y+v,seg)),0);
            return score(a)-score(b);
        });
        for(let [u,v] of locs){
            const w=write(label,x+u,y+v,sz+'px '+cssSans,'#ffe3a5',4);
            if(w){
                c.strokeStyle='#ffdea078';c.lineWidth=.67;c.beginPath();
                if(abs(u)>15){c.moveTo(x+Math.sign(u)*8,y+Math.sign(v)*7);c.lineTo(x+Math.sign(u)*17,y+v);c.lineTo(x+u-Math.sign(u)*(w*.5+2),y+v);c.stroke()}
                captions.push({x:x+u,y:y+v,w,g});break;
            }
        }
        c.globalAlpha=1;
    }
    if(!longShot)for(const item of deepSky){
        const {name,g,v,size}=item;
        if(!options.deep&&!(g===current&&locked&&g.id!=='Cru'))continue;
        if(!seen(v))continue;
        const p=camera.project(v);if(!inside(p,34))continue;
        let [x,y]=p;
        const r=clamp(size*camera.f/(camera.k+1),7.5,55);
        const fontSize=mobile?10.5:11.9;
        const dx=r+8+fontSize*name.length*.5;
        const candidates=[[dx,-2],[-dx,-2],[0,r+14],[0,-r-14]];
        for(let [a,b] of candidates){
            const w=write(name,x+a,y+b,fontSize+'px '+cssSans,'#a4e2ea',11,.032);
            if(!w)continue;
            c.save();c.lineWidth=.88;c.strokeStyle='#b7eef1b8';
            for(let j=0;j<4;j++){
                c.beginPath();const angle=PI*(.25+.5*j);c.arc(x,y,r,angle-.25,angle+.25);c.stroke();
            }
            c.restore();
            if(g.anchor)captions.push({x:x+a,y:y+b,w,g});
            break;
        }
    }
    if(options.labels&&!longShot){
        let count=0;
        for(let g of accessible){
            if(count>=maxlabels||g===current||g.nodes.length<min(2,g.stars.length)||!g.anchor)continue;
            if(g.nodes.length<g.stars.length*.22&&g.nodes.length<4)continue;
            const [a,b]=g.anchor;
            let choices=[[0,0],[0,21],[0,-21],[23,0],[-23,0],[26,24],[-26,-24],[0,38],[0,-38]];
            if(g.id==='Cru'||g.extent<49)choices=[[0,g.extent+18],[0,-g.extent-18],[g.extent+33,0],[-g.extent-33,0],...choices];
            const clean=([dx,dy])=>{
                const x=a+dx,y=b+dy;
                let cost=(dx*dx+dy*dy)*.002;
                for(let s of g.nodes){
                    const score=hypot(.64*abs(x-s.p[0]),y-s.p[1]);
                    cost+=max(0,21-score)*2.1;
                }
                for(let seg of g.segs)cost+=max(0,12-pointDist(x,y,seg))*.27;
                return cost;
            };
            const candidates=choices.map(v=>[v,clean(v)]).sort((a,b)=>a[1]-b[1]);
            for(let [[u,v],score] of candidates){
                if(score>52)continue;
                const text=g.zh;
                const w=write(text,a+u,b+v,font+'px '+cssSans,g.order<9?'#e5eafaeb':'#c9d6e3c0',mobile?24:40,.081);
                if(w){captions.push({x:a+u,y:b+v,w,g});count++;break}
            }
        }
    }
    if(options.showStars){
        let shown=0;
        for(let s of luminaries){
            if(!s.on||current&&s===landmark(current,current.nodes)||shown>=15)continue;
            const x=s.p[0],y=s.p[1];
            if(write(s.name,x+7+s.name.length*6,y-12,'11px '+cssSans,'#e8d7b2',9,.03))shown++;
        }
    }
    const dist=min(W,H),size=dist<500?10:11.5;
    for(let az=0;az<360;az+=45){
        const a=az*D,p=camera.projectH([sin(a),cos(a),0]);
        if(!inside(p,23))continue;
        const [x,y]=p;
        let yy=y+15;
        if(yy>H-(mobile?114:103))yy=y-17;
        if(write(directions[az/45],x,yy,size+'px '+cssSans,'#eed4a0c7',11,-1)){
            c.strokeStyle='#f9da9d65';c.lineWidth=1;c.beginPath();
            c.moveTo(x,yy+(yy<y?10:-10));c.lineTo(x,y);c.stroke();
        }
    }
    c.restore();
}
function annotate(c,now,exporting=false){
    if(cleanMode&&!exporting)return;
    if(options.grid)gridInk(c);
    if(longShot)poleInk(c);
    pointerAxis(c,now,exporting);
    if(options.allLines){
        for(let g of accessible)if(g!==current)drawLines(c,g,1,false);
    }
    const t=options.motion&&!exporting?(now-startDrawing)/1000:5;
    const u=clamp(t/(current?clamp(.32+current.length/850,.43,.86):.5),0,1);
    if(current&&current.anchor){
        drawLines(c,current,u<.5?2*u*u:1-2*(1-u)*(1-u),true);
        drawNodes(c,current,u,options.motion?now*.001:0);
    }
    labels(c,smooth(.09,.38,t),exporting);
}
