/* Positions in J2000 equatorial Cartesian coordinates. Local axes: east, north, up. */
const PI=Math.PI, TAU=PI*2, D=PI/180, DEG=180/PI, HOUR=3600000, MIN=60000, DAY=24*HOUR;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), mod=(a,b)=>((a%b)+b)%b;
const smooth=(a,b,x)=>{let q=clamp((x-a)/(b-a),0,1);return q*q*(3-2*q)};
const mix=(a,b,t)=>a+(b-a)*t;
const {cos,sin,atan2,sqrt,tan,asin,acos,hypot,exp,abs,max,min}=Math;
const dot=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2],add=(u,v)=>[u[0]+v[0],u[1]+v[1],u[2]+v[2]];
const unit=v=>{let r=hypot(...v)||1;return [v[0]/r,v[1]/r,v[2]/r]};
const vec=(ra,dec)=>[cos(ra)*cos(dec),sin(ra)*cos(dec),sin(dec)];
const rot=(m,v)=>[dot(m[0],v),dot(m[1],v),dot(m[2],v)];
const tr=m=>[[m[0][0],m[1][0],m[2][0]],[m[0][1],m[1][1],m[2][1]],[m[0][2],m[1][2],m[2][2]]];
const wrap=(a,b)=>mod(a-b+PI,TAU)-PI;
const zero=x=>String(x).padStart(2,'0'), iso=d=>new Date(d).toISOString().slice(0,10);
const directions=['北','东北','东','东南','南','西南','西','西北'], shortDir=a=>directions[mod(Math.round(a/(PI/4)),8)];
const dirDeg=a=>(mod(Math.round(a*DEG),360)+'').padStart(3,'0')+'°';
const azAlt=v=>[mod(atan2(v[0],v[1]),TAU),asin(clamp(v[2],-1,1))];
@@file/geo.js@@
@@file/night.js@@
const formats=new Map();
function wallTime(utc,city){
    let fmt=formats.get(city.tz);
    if(!fmt){
        fmt=new Intl.DateTimeFormat('en-GB-u-nu-latn',{timeZone:zoneId(city.tz),year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
        formats.set(city.tz,fmt);
    }
    const parts=fmt.formatToParts(new Date(utc)),o={};
    for(let p of parts)if(p.type!=='literal')o[p.type]=+p.value;
    return Date.UTC(o.year,o.month-1,o.day,o.hour%24,o.minute,o.second);
}
function offsetAt(utc,c){return wallTime(utc,c)-Math.floor(utc/1000)*1000}
function zoneLabel(t,c){
    let n=Math.round(offsetAt(t,c)/MIN);
    return 'UTC'+(n<0?'−':'+')+Math.floor(abs(n)/60)+(n%60?':'+zero(abs(n)%60):'');
}
function localToUTC(stamp,c){
    let utc=stamp;
    for(let i=0;i<4;i++){
        const next=stamp-offsetAt(utc,c);
        if(utc===next)break;utc=next;
    }
    return utc;
}
function timeLabel(utc,city){
    const dt=new Date(wallTime(utc,city));
    return zero(dt.getUTCHours())+':'+zero(dt.getUTCMinutes());
}
function fromJ2000(utc){return utc/DAY-10957.5}
function sidereal(utc,lon){
    const d=fromJ2000(utc),T=d/36525;
    return mod((280.46061837+360.98564736629*d+.000387933*T*T-T*T*T/38710000+lon)*D,TAU);
}
function orientation(utc,city){
    const lst=sidereal(utc,city.lon),lat=city.lat*D,cl=cos(lat),sl=sin(lat),ct=cos(lst),st=sin(lst);
    // IAU 1976 precession J2000 -> mean equator and equinox of date.
    const T=fromJ2000(utc)/36525,S=T*D/3600;
    const zeta=(2306.2181+T*(.30188+.017998*T))*S,z=(2306.2181+T*(1.09468+.018203*T))*S,theta=(2004.3109+T*(-.42665-.041833*T))*S;
    const c=cos(z),s=sin(z),a=cos(zeta),b=sin(zeta),g=cos(theta),j=sin(theta);
    const P=[[c*g*a-s*b,-c*g*b-s*a,-c*j],[s*g*a+c*b,-s*g*b+c*a,-s*j],[a*j,-b*j,g]];
    const inv=tr(P);
    return [[-st,ct,0],[-sl*ct,-sl*st,cl],[cl*ct,cl*st,sl]].map(row=>rot(inv,row));
}
function solarAlt(utc,city){
    const d=fromJ2000(utc);
    const g=mod(357.529+.98560028*d,360)*D;
    const L=mod(280.459+.98564736*d+1.915*sin(g)+.02*sin(2*g),360)*D;
    const e=(23.439-.00000036*d)*D;
    const ra=atan2(cos(e)*sin(L),cos(L)),dec=asin(sin(e)*sin(L)),p=city.lat*D;
    return asin(clamp(sin(p)*sin(dec)+cos(p)*cos(dec)*cos(sidereal(utc,city.lon)-ra),-1,1))*DEG;
}
function pickTime(night,minutes){
    let {date,start,end,city,darkest}=night;
    const stamp=date+minutes*MIN+(minutes<720?DAY:0);
    const t=localToUTC(stamp,city);
    if(t>=start&&t<=end)return t;
    return Math.round((t<start?mix(start,darkest,.49):mix(end,darkest,.49))/MIN)*MIN;
}
function projection(yaw,tilt,vfov,w,h,M){
    const ca=cos(yaw),sa=sin(yaw),ct=cos(tilt),st=sin(tilt);
    const B=[[ca,-sa,0],[-st*sa,-st*ca,ct],[ct*sa,ct*ca,st]];
    const Mt=tr(M),sky=B.map(v=>rot(Mt,v));
    const k=.51+.49*smooth(29*D,81*D,tilt);
    const f=h*.5*(k+cos(vfov/2))/sin(vfov/2);
    const bend=.92*(1.-smooth(31*D,64*D,tilt));
    const skyTop=.785,K=k*k,B0=1-K/(ct*ct),Y=-st/(k+ct),T=tan(tilt);
    function stretch(x){
        if(bend<=0)return 1;
        const Q=max(.04,1.-K*x*x),s=Q/(1+sqrt(max(0,1-B0*Q)));
        return 1+bend*((skyTop-Y)/(skyTop+T*s)-1);
    }
    function forward(b,v){
        const z=k+dot(b[2],v);
        if(z<.001)return null;
        const u=dot(b[0],v),y=dot(b[1],v);
        return [w*.5+f*u/z,h*.5-f*(skyTop+(y/z-skyTop)*stretch(u/z))];
    }
    function invert(b,x,y){
        const xn=(x-w*.5)/f,yn=skyTop+((h*.5-y)/f-skyTop)/stretch(xn),r=xn*xn+yn*yn;
        const z=(sqrt(1+(1-k*k)*r)-k*r)/(1+r),q=z+k;
        return [0,1,2].map(i=>b[0][i]*xn*q+b[1][i]*yn*q+b[2][i]*z);
    }
    return {w,h,B,sky,k,f,M,bend,stretch,project:v=>forward(sky,v),projectH:v=>forward(B,v),at:(x,y)=>invert(sky,x,y),ground:(x,y)=>invert(B,x,y)};
}
