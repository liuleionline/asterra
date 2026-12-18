function inspectSite(c,g){
    if(!planetPointer||activeSheet||hoverCity||earthContacts.size||glide||abs(momentum)>.009||travelling)return;
    const x=planetPointer.clientX,y=planetPointer.clientY,point=earthRay(x,y,g);
    if(!point||x<10||y<12)return;
    const a=options.motion?smooth(60,260,performance.now()-pointerStamp):1;
    if(!a)return;
    const ac=abs(point.lat).toFixed(2)+'° '+(point.lat<0?'S':'N')+'   '+abs(point.lon).toFixed(2)+'° '+(point.lon<0?'W':'E');
    c.save();c.globalAlpha=.94*a;c.translate(x,y);
    c.shadowColor='#000b18';c.shadowBlur=5;c.strokeStyle='#ffe3aa';c.lineWidth=.82;
    for(let i=0;i<4;i++){
        c.beginPath();c.arc(0,0,11.5,.27,PI*.5-.27);c.stroke();
        c.beginPath();c.moveTo(10,0);c.lineTo(15,0);c.stroke();c.rotate(PI/2);
    }
    c.font='500 11.5px "Segoe UI", sans-serif';
    const hw=c.measureText(ac).width*.5+10,xx=clamp(x,hw+11,W-hw-11)-x;
    const yy=y>H-96||y>H*.63&&W/H<1.05?-33:33;
    c.fillStyle='#051225e0';c.strokeStyle='#fff1d249';
    c.beginPath();c.roundRect(xx-hw,yy-11.5,hw*2,23,5);c.fill();c.stroke();
    c.fillStyle='#ffe9bc';c.shadowBlur=0;c.textAlign='center';c.textBaseline='middle';c.fillText(ac,xx,yy);
    c.restore();
}
const orbitDust=Array.from({length:108},(_,i)=>{
    const t=i*2.39996323;
    return [cos(t),sin(t),mod(i*.13761468+.041,1),.27+.74*mod(i*.37086,1),i%4===0];
});
function atmosphere(c,g,t,now){
    const q=clamp((now-t.start)/t.ms,0,1),site=siteProjection(city,g);
    if(!site||q>=.96)return;
    const {x,y}=site;const k=smooth(0,.64,q),large=min(W,H);
    c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
    const aura=smooth(.17,.64,q)*(1-smooth(.67,.94,q)),dim=1-smooth(.31,.70,q);
    if(dim>0){
        c.globalAlpha=dim;
        halo(c,0,0,large*.069,'255,158,62',[.94,.4,.09,0]);
        c.lineWidth=1.3;c.strokeStyle='#ffe5a6';
        circle(c,0,0,8.5+48*k**3);c.stroke();c.fillStyle='#fff3c7';circle(c,0,0,3.6+2*k);c.fill();
        c.globalAlpha=dim*.49;
        circle(c,0,0,15+k**2*large*.26);c.stroke();
    }
    if(aura>.001){
        c.globalAlpha=aura;
        halo(c,0,0,large*(.15+k*.24),'255,189,105',[1,.36,.081,0]);
        halo(c,0,0,large*.54,'78,164,255',[.93,.48,.164,0]);
        halo(c,0,0,large*.167,'255,229,158',[1,.81,.21,0]);
        halo(c,0,0,large*.65,'255,230,156',[.92,.44,.12,0],.012);
        halo(c,0,0,large*.24,'255,250,238',[.92,.36,.04,0],.033,-.85);
        const f=large*(.14+.88*q*q);
        c.lineCap='round';
        for(const [dx,dy,m,light,warm] of orbitDust){
            const a=mod(m+q*.89,1),distance=f*(.12+1.13*a*a);
            const power=sin(a*PI)*aura;
            c.globalAlpha=power*light*.89;
            const tail=distance*(.975-.18*a*a*k);
            c.lineWidth=.48+.99*light*light;
            c.strokeStyle=warm?'#ffe2b7':'#b7daff';
            c.beginPath();c.moveTo(dx*tail,dy*tail);c.lineTo(dx*distance,dy*distance);c.stroke();
        }
    }
    c.restore();
}
