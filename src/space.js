/* Backdrop and orbit accents are drawn in screen space, separate from the geographic sphere. */
function halo(c,x,y,r,col,stops=[1,.24,.054,0],sq=1,angle=0){
    if(r<.025)return;
    c.save();c.translate(x,y);if(angle)c.rotate(angle);c.scale(1,sq);
    let grad=c.createRadialGradient(0,0,0,0,0,r);
    for(let j=0;j<stops.length;j++)grad.addColorStop([0,.19,.58,1][j],'rgba('+col+','+stops[j]+')');
    c.fillStyle=grad;c.fillRect(-r,-r,r*2,r*2);c.restore();
}
function makeSpace(){
    const c=fitCanvas($('#space'),W,H,ratio);
    const p=earthView;
    let seed=914831;
    const rand=()=>(seed=seed*16807%2147483647)/2147483647;
    let deep=c.createLinearGradient(0,0,W,H);
    deep.addColorStop(0,'#020916');deep.addColorStop(.54,'#061126');deep.addColorStop(1,'#020611');
    c.fillStyle=deep;c.fillRect(0,0,W,H);
    c.save();
    c.globalCompositeOperation='screen';
    const length=hypot(W,H);
    c.translate(W*.45,H*.59);c.rotate(-atan2(H*.88,W));
    c.globalAlpha=.54;c.drawImage(images[0],-length*.93,-length*.279,length*1.86,length*.558);
    c.restore();
    c.globalCompositeOperation='lighter';
    halo(c,p.x-.51*p.base,p.y-.31*p.base,p.base*1.84,'14,43,86',[.89,.67,.36,0]);
    halo(c,p.x+.55*p.base,p.y+.13*p.base,p.base*1.99,'35,35,81',[.43,.34,.14,0]);
    halo(c,p.x-1.12*p.base,p.y+.36*p.base,p.base*1.76,'57,28,48',[.45,.31,.11,0]);
    let skyColors=['#9bbaff','#cadffa','#faf5dc','#b7e9ff','#cdd2ff','#aabbff','#e6f4ff','#c3e1ff'];
    flickers.length=0;
    const n=Math.ceil(W*H*.0044);
    for(let i=0;i<n;i++){
        const x=W*rand(),y=H*rand(),q=rand()**6,t=rand(),sz=.19+t*.33+q*.6;
        let a=rand()*.41+.13+q*.41;
        const warm=rand()>.82,rgb=warm?'255,210,142':'130,182,255';
        if(q>.83&&t>.5){
            halo(c,x,y,sz*(q>.95?13:7),rgb,[.38,.115,.035,0]);
            if(t>.87){
                c.globalAlpha=.42;
                drawSpokes(c,x,y,sz*(4+rand()*4),skyColors[Math.floor(rand()*8)]);
                flickers.push([x,y,rand()*TAU,sz,rgb]);
            }
        }
        c.globalAlpha=min(1,a);
        c.fillStyle=skyColors[Math.floor(rand()*skyColors.length)];circle(c,x,y,sz);c.fill();
        c.globalAlpha=1;
    }
    c.globalCompositeOperation='source-over';
}
function drawSpokes(c,x,y,size,col){
    c.save();c.translate(x,y);c.fillStyle=col;
    for(let i=0;i<4;i++){
        c.rotate(PI*.5);c.beginPath();c.moveTo(0,.27);c.lineTo(-.39,.24);c.lineTo(0,-size*(i%2?.83:1));c.lineTo(.39,.24);c.fill();
    }
    c.restore();
}
function shine(c,g){
    c.save();c.globalCompositeOperation='lighter';
    const age=g.age,r=g.R,sz=min(r,560),sx=g.x-r*.8002,sy=g.y-r*.60015;
    for(let [x,y,f,s,rgb] of flickers){
        if((x-g.x)**2+(y-g.y)**2<(r*.995)**2)continue;
        const v=sin(f+age*1.42);
        c.globalAlpha=.44+.36*v;halo(c,x,y,s*12,rgb,[.6,.25,.04,0]);drawSpokes(c,x,y,s*6,'#a2bbd1');
    }
    const q=.96+.03*sin(age*1.12);
    c.globalAlpha=.96;
    if(sx>-sz*.8&&sy>-sz*.8){
        halo(c,sx,sy,sz*.73,'48,115,236',[.59,.29,.063,0]);
        halo(c,sx,sy,sz*.54,'243,161,76',[.55,.24,.049,0]);
        halo(c,sx,sy,sz*.32*q,'252,171,96',[.61,.235,.055,0],.41,-.93);
        c.save();c.beginPath();c.rect(-2,-2,W+4,H+4);c.arc(g.x,g.y,r-.4,0,TAU,true);c.clip('evenodd');
        halo(c,sx,sy,sz*.164,'255,209,137',[.9,.38,.096,0],.40,-.93);
        halo(c,sx,sy,sz*.081,'255,243,192',[1,.77,.27,0],.52,-.93);
        c.restore();
        halo(c,sx,sy,sz*.52,'255,218,134',[.79,.22,.083,0],.012);
        halo(c,sx,sy,sz*.81,'131,183,254',[.31,.12,.04,0],.022);
        halo(c,sx,sy,sz*.39,'255,219,178',[.95,.46,.079,0],.047,-.93);
        halo(c,sx,sy,sz*.22,'255,224,189',[.73,.2,.025,0],.027,.61);
        halo(c,sx,sy,sz*.055,'255,244,208',[1,.82,.26,0],.45,-.93);
        for(let i=0;i<4;i++){
            const t=[.32,.52,.56,.80][i];
            halo(c,sx+t*r*.79,sy+t*r*.61,sz*[.017,.034,.055,.106][i],i%2?'35,139,232':'223,158,97',[.09,.11,.085,0]);
        }
    }
    c.restore();
}
function orbitalRing(c,g,a,b,angle,phase,period,ink,opacity,second){
    c.save();c.translate(g.x,g.y);c.rotate(angle);
    const unit=g.R,A=a*unit,B=b*unit;
    c.lineWidth=.75;
    const stroke=c.createLinearGradient(-A,0,A,0);
    for(let [p,v] of [[0,.56],[.25,.078],[.64,.10],[1,.5]])stroke.addColorStop(p,'rgba('+ink+','+v*opacity+')');
    c.strokeStyle=stroke;
    for(let [first,last] of [[0,PI],[PI,TAU]]){
        c.beginPath();
        for(let i=0;i<=174;i++){
            const t=mix(first,last,i/174),u=A*cos(t),v=B*sin(t);
            if(i===0||i<174&&i>0&&first>=PI&&hypot(u,v)<unit+.25)c.moveTo(u,v);
            else c.lineTo(u,v);
        }
        c.stroke();
    }
    const t=mod(phase+g.age*TAU/period,TAU),u=A*cos(t),v=B*sin(t);
    if(t<PI||hypot(u,v)>=unit){
        c.globalCompositeOperation='lighter';c.globalAlpha=opacity;
        const dx=A*sin(t),dy=-B*cos(t);
        c.save();c.translate(u,v);c.rotate(atan2(dy,dx));
        const trail=c.createLinearGradient(0,0,unit*.117,0);
        trail.addColorStop(0,'rgba('+ink+',.74)');trail.addColorStop(1,'rgba('+ink+',0)');
        c.strokeStyle=trail;c.lineWidth=1;c.beginPath();
        c.moveTo(0,0);c.lineTo(unit*.11,0);c.stroke();c.restore();
        halo(c,u,v,second?12:21,ink,[.9,.43,.077,0]);
        c.fillStyle=second?'#e8f4ff':'#fff1bf';circle(c,u,v,second?1.35:1.85);c.fill();
    }
    c.restore();
}
function orbits(c,g){
    if(g.zoom>1.65)return;
    const opacity=.82*(1-smooth(1.03,1.65,g.zoom));
    orbitalRing(c,g,1.31,.39,-.392,2.58,68,'236,197,125',opacity,false);
    orbitalRing(c,g,1.156,.757,.765,5.92,97,'151,208,255',opacity*.74,true);
}
function cityMarks(c,g){
    const small=W<670,tall=W/H<1.05,side=tall?11:W<920?12:12.5;
    const area=[0,0,W,H],claimed=[],rows=[];
    c.save();c.textBaseline='middle';c.textAlign='left';c.font=side+'px '+cssSans;
    function overlapsAny(a,s=4){return claimed.some(b=>a[0]<b[2]+s&&a[2]>b[0]-s&&a[1]<b[3]+s&&a[3]>b[1]-s)}
    function mask(sel,pad){
        let box=$(sel).getBoundingClientRect();
        if(box.width)claimed.push([box.left-pad,box.top-pad,box.right+pad,box.bottom+pad]);
    }
    mask('.destination',tall?3:18);mask('.earthMenu',13);mask('.worldRail',6);mask('.brand',10);
    mask('.earthBottom',5);mask('.directions',7);
    const p=siteProjection(city,g);
    if(p)claimed.push([p.x-39,p.y-(small?35:49),p.x+39,p.y+18]);
    const quota=small?6:W<1040?8:10;
    const spread=(small?45:W>1350?67:55)*min(1.13,.85+g.zoom*.15);
    for(const label of (g.zoom>1.36?insetCities:globeCities)){
        if(label===city||rows.length>=quota+(g.zoom>1.4?5:0))continue;
        const v=siteProjection(label,g);
        if(!v||v.z<.46||v.x<10||v.y<17||v.x>W-10||v.y>H-17)continue;
        const {x,y,z}=v;
        if(p&&hypot(x-p.x,y-p.y)<spread*.84||rows.some(row=>hypot(x-row.x,y-row.y)<spread))continue;
        const w=c.measureText(label.zh).width;
        const direction=x>g.x+g.R*.64?-1:1;
        const off=direction<0?-w-8:8;
        let rect=[min(x-5,x+off-3),y-10,max(x+5,x+off+w+3),y+10];
        if(rect[0]<area[0]+6||rect[2]>area[2]-6||overlapsAny(rect,11))continue;
        rows.push({item:label,x,y,z,rect,off});claimed.push(rect);
    }
    marks=rows;
    for(let row of rows){
        let {x,y,z,item,off}=row;
        const hot=hoverCity===item;
        c.globalAlpha=hot?1:mix(.55,.96,smooth(.37,.85,z));
        let light=hot?'#ffdc93':'#d8e8f8';
        c.shadowColor='rgba(0,7,17,.98)';c.shadowBlur=4;
        c.fillStyle=light;
        circle(c,x,y,hot?3:1.85);c.fill();
        c.lineWidth=.82;c.strokeStyle=hot?'#ffcf79c9':'#deedff72';circle(c,x,y,hot?6.5:4.2);c.stroke();
        c.lineWidth=2.7;c.lineJoin='round';c.strokeStyle='#020b198c';
        c.strokeText(item.zh,x+off,y);c.fillText(item.zh,x+off,y);
    }
    if(p&&p.x>-28&&p.y>-28&&p.x<W+28&&p.y<H+44){
        let {x,y}=p;c.globalAlpha=1;c.shadowBlur=0;
        const type=small?12:14;
        const title=[...city.zh].length>12?'观测点':city.zh;
        c.font='500 '+type+'px '+cssSans;
        c.textAlign='center';
        const measured=c.measureText(title).width+21,h=small?23:26,cy=y-(small?33:46);
        const a=options.motion?mod(g.age*.56,1):.35,rr=(small?15:23);
        halo(c,x,y,rr*1.65,'244,154,47',[.85,.51,.16,0]);
        c.shadowColor='#261807';c.shadowBlur=4;
        c.strokeStyle='rgba(255,210,124,'+((1-a)*.87)+')';c.lineWidth=1.1;circle(c,x,y,9+a*rr);c.stroke();
        c.strokeStyle='#ffdf98';c.lineWidth=1.3;circle(c,x,y,8.4);c.stroke();
        c.fillStyle='#fff4cc';circle(c,x,y,3.65);c.fill();
        c.lineWidth=1;c.strokeStyle='#ffdf9eeb';c.beginPath();c.moveTo(x,y-9);c.lineTo(x,cy+h*.5);c.stroke();
        c.shadowBlur=14;c.fillStyle='#091422eb';c.strokeStyle='#f9d396c2';
        c.beginPath();c.roundRect(x-measured*.5,cy-h*.5,measured,h,5);c.fill();c.stroke();
        c.fillStyle='#ffdda0';c.shadowBlur=4;c.fillText(title,x,cy);
        marks.unshift({item:city,x,y,rect:[x-measured*.5,cy-h*.5,x+measured*.5,y+9],selected:true});
    }
    c.restore();
}
