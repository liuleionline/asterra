const fs=require('fs'),assert=require('node:assert/strict'), fname=require('node:path').join(__dirname,'..','index.html');
const src=fs.readFileSync(fname,'utf8').split('<script>')[1].split('</script>')[0];
const el={classList:{add(){},remove(){},toggle(){},contains(){return true}},style:{},getContext(){return this},getBoundingClientRect(){return {left:0,top:0,right:0,bottom:0}},contains(){return false},setAttribute(){},offsetWidth:0};
el.dataset={};
global.document={addEventListener(){},body:el,querySelector(){return el}};
global.window=global;global.matchMedia=()=>({matches:true});global.Image=class {decode(){return Promise.resolve()}};
const code=src.slice(0,src.lastIndexOf("launch();"))+String.raw`
const assert=global.assert;
function coordError(instant,c,v){
    // Direct hour angle test. Precession included independently in spherical coordinates.
    const t=(instant-946728000000)/86400000/36525,q=Math.PI/(180*3600);
    const a=(2306.2181*t+.30188*t*t+.017998*t*t*t)*q,b=(2306.2181*t+1.09468*t*t+.018203*t*t*t)*q,h=(2004.3109*t-.42665*t*t-.041833*t*t*t)*q;
    const ra=atan2(v[1],v[0]),dec=asin(v[2]);
    const right=atan2(cos(dec)*sin(ra+a),cos(h)*cos(dec)*cos(ra+a)-sin(h)*sin(dec))+b;
    const delta=asin(sin(h)*cos(dec)*cos(ra+a)+cos(h)*sin(dec));
    const day=instant/86400000+2440587.5,ut=mod(instant/3600000,24);
    const JD0=Math.floor(day-.5)+.5;
    const st=(6.697374558+.06570982441908*(JD0-2451545)+1.00273790935*ut+.000026*t*t)*15*D;
    const ha=st+c.lon*D-right,lat=c.lat*D;
    const az=atan2(sin(ha),cos(ha)*sin(lat)-tan(delta)*cos(lat))+PI;
    const alt=asin(sin(delta)*sin(lat)+cos(delta)*cos(lat)*cos(ha));
    const ang=azAlt(rot(orientation(instant,c),v));
    return max(abs(wrap(az,ang[0])),abs(alt-ang[1]))*3600*DEG;
}
let peak=0;let maxDiff=[0];let count=0;let rbase=51415;const rnd=()=>(rbase=rbase*16807%2147483647)/2147483647;
for(let i=0;i<64000;i++){
    const g={B:localFrame((rnd()-.5)*TAU,(rnd()-.5)*PI),x:560,y:280,R:35+rnd()*1880};
    const c=cities[(rnd()*cities.length)|0],p=siteProjection(c,g);
    if(!p)continue;
    const geo=earthRay(p.x,p.y,g);assert(geo);const diff=distanceTo(c.lat,c.lon,geo.lat,geo.lon);if(diff>maxDiff[0])maxDiff=[diff,c.zh,c.lat,c.lon,p.z,geo];count++;
}
console.log('geographical matches',count,maxDiff);assert(maxDiff[0]<.00001);
// Timeanddate local city tables, dates of sunset, next-day sunrise.
for(let [cid,d,ss,sr] of [[0,'2026-09-21','18:40','06:36'],[4,'2026-01-17','20:08','06:02'],[12,'2026-07-16','17:56','07:48']]){
    city=cities[cid];night=getNight(Date.parse(d),city);time=pickTime(night,1320);
    const convert=(str)=>60*Number(str.slice(0,2))+Number(str.slice(3));
    console.log('night',city.zh,d,timeLabel(night.start,city),timeLabel(night.end,city),'table',ss,sr);
    assert(abs(convert(timeLabel(night.start,city))-convert(ss))<=1);
    assert(abs(convert(timeLabel(night.end,city))-convert(sr))<=1);
    for(let s of astronomical)peak=max(peak,coordError(time,city,s.v));
}
console.log('angle arithmetic check max difference arcsec',peak);assert(peak<.3);
const all=new Set();
let homes=0,guide=0,hinges=0,partial=0,noAnchor=[],failed=[],bare=[],corner=[],homeMask=[],c0=0,badSet=new Set();
for(const [w,h] of [[1440,810],[390,844],[844,390]]){
    W=w;H=h;
    for(city of new Set([...anchorCities,...cities.slice(0,38),named('努克'),named('斯德哥尔摩'),named('阿克苏'),named('圣彼得堡')].filter(Boolean))){
        for(let [month,mins] of [[0,1410],[3,1290],[6,1260],[8,1320]]){
            date=Date.UTC(2026,month,month===8?21:16);
            night=getNight(date,city);time=pickTime(night,mins);readWorld();
            resetView(false);homes++;
            const label=city.zh+' '+month+' '+W+' '+(current?.id||'-');
            if(!current?.anchor||!current?.nodes?.length)bare.push(label);
            else{
                if(current.nodes.length<current.stars.length*.65)homeMask.push(label+' '+current.nodes.length+'/'+current.stars.length);
                if(current.anchor[1]<55||current.anchor[1]>H-120||current.anchor[0]<30||current.anchor[0]>W-30)corner.push(label);
            }
            if(![0,12,28,22,4,15,19,35,36,37].includes(city.id)&&!['成都','伦敦','特罗姆瑟','加德满都','纽约','朗伊尔城'].includes(city.zh))continue;
            const original=figures.filter(g=>g.above.length>0);
            for(const g of original){
                all.add(g.id);
                centerOn(g,true);projectNow();guide++;
                const info=[w,h,city.zh,month,g.id,g.nodes.length,g.above.length,Math.round(fov*DEG)];
                if(!g.anchor||current!==g||!g.nodes.length)noAnchor.push(info);
                if(g.nodes.length<g.above.length){
                    partial++;badSet.add(g.id);
                    if(g.nodes.length<g.above.length*.75)failed.push(info);
                }
                for(let s of g.nodes){
                    assert(s.up);const v=camera.at(...s.p);
                    assert(abs(dot(v,s.v)-1)<2e-8);
                    assert(seen(v));hinges++;
                }
                c0+=Number(g.nodes.length===1);
            }
        }
    }
}
console.log({homes,guide,hinges,accessible:all.size,missing:figures.filter(g=>!all.has(g.id)).map(g=>g.id),noAnchor:noAnchor.length,partial,failed:failed.length,bare:bare.length,homeMask:homeMask.length,corner:corner.length,c0});
console.log('bad anchor',noAnchor.slice(0,5),'preview',bare.slice(0,6),'cropped home',homeMask.slice(0,10),'corners',corner.slice(0,6));
console.log('off-screen',Array.from(badSet).join(' '),failed.slice(0,10));
assert.equal(all.size,88);
assert.equal(noAnchor.length+bare.length+homeMask.length+failed.length+corner.length,0);
})();`;
global.assert=assert;
eval(code);
