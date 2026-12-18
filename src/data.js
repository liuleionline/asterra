const raw64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const starMap=new Map(), astronomical=[], buffer=raw64('@@catalog@@'), view=new DataView(buffer.buffer);
const hrLabel=@@names@@;
const brightNames={2491:'天狼星',2326:'老人星',5340:'大角星',5459:'南门二',7001:'织女星',1708:'五车二',1713:'参宿七',2943:'南河三',472:'水委一',2061:'参宿四',5267:'马腹一',7557:'牛郎星',1457:'毕宿五',6134:'心宿二',5056:'角宿一',2990:'北河三',8728:'北落师门',4853:'十字架三',7924:'天津四',4730:'十字架二',3982:'轩辕十四',2618:'弧矢七',4763:'十字架一',4656:'十字架四',6527:'尾宿八',1790:'参宿五',1791:'五车五',3685:'南船五',1903:'参宿二',8425:'鹤一',4905:'玉衡',3207:'天社一',1017:'天船三',4301:'天枢',2693:'弧矢一',6879:'箕宿三',3307:'海石一',5191:'摇光',2088:'五车三',6217:'三角形三',7790:'孔雀十一',3485:'天社三',2891:'北河二',3748:'星宿一',424:'北极星',1948:'参宿一',1852:'参宿三',6556:'候',7121:'斗宿四',
  168:'王良四',21:'王良一',403:'阁道三',542:'阁道二',4295:'天璇',4554:'天玑',4660:'天权',5054:'开阳',5563:'北极二',5735:'北极一',15:'壁宿二',337:'奎宿九',603:'天大将军一',8308:'危宿三',8775:'室宿二',8781:'室宿一',39:'壁宿一',8650:'离宫四',8162:'天钩五',7525:'河鼓三',617:'娄宿三',553:'娄宿一',936:'大陵五',5793:'贯索四',7796:'天津一',7417:'辇道增七',6705:'天棓四',5506:'梗河一',5435:'招摇',4534:'五帝座一',2421:'井宿三',2004:'参宿六',2890:'北河二'};
const navigationStars={424:'Polaris 勾陈一',4301:'Dubhe',4295:'Merak',4554:'Phecda',4660:'Megrez',4905:'Alioth',5054:'Mizar',5191:'Alkaid',168:'Schedar',21:'Caph',403:'Ruchbah',2491:'Sirius',7001:'Vega 织女一',7557:'Altair 河鼓二',7924:'Deneb',5459:'Alpha Centauri',2326:'Canopus',1457:'Aldebaran',1713:'Rigel',2061:'Betelgeuse',5340:'Arcturus',6134:'Antares',5056:'Spica',2990:'Pollux',2890:'Castor',1708:'Capella',3982:'Regulus',2943:'Procyon',8728:'Fomalhaut',936:'Algol',4730:'Acrux',15:'Alpheratz',337:'Mirach',8308:'Enif',39:'Algenib'};
for(let i=0;i<buffer.byteLength;i+=14){
    const hr=view.getUint16(i,true),ra=view.getUint32(i+2,true)*15*D/1e8,dec=(view.getUint32(i+6,true)/1e7-90)*D;
    const mag=view.getInt16(i+10,true)*.01,temp=view.getUint16(i+12,true);
    const star={hr,ra,dec,v:vec(ra,dec),mag,temp,name:brightNames[hr]||hrLabel[hr]||('HR '+hr)};
    starMap.set(hr,star);astronomical.push(star);
}
const figures=(@@groups@@).map(([id,zh,latin,pairs,story])=>{
    const edges=pairs.map(pair=>pair.map(hr=>starMap.get(hr)));
    const stars=Array.from(new Set(edges.flat())).sort((a,b)=>a.mag-b.mag);
    const center=unit(stars.map(s=>s.v).reduce(add,[0,0,0]));
    const bright=stars[0],importance=bright.mag-.38*Math.log(stars.length);
    return {id,zh,latin,edges,story,stars,center,bright,importance};
});
const byId=Object.fromEntries(figures.map(g=>[g.id,g]));
const gallery=['@@asset/alpine.webp@@','@@asset/coast.webp@@','@@asset/mesa.webp@@'];
const ridges=['@@asset/alpine.dat@@','@@asset/coast.dat@@','@@asset/mesa.dat@@'].map(raw64);
const atlas='@@asset/galaxy.webp@@';
const waterMap='@@asset/ocean.png@@';
function elev(az,region){
    if(region<0)return 0;
    let m=ridges[region],u=mod(az/TAU,1)*m.length,j=Math.floor(u);
    return mix(m[j],m[(j+1)%m.length],u-j)*18/255*D;
}
function solarRay(t,c){
    const d=fromJ2000(t);
    const g=mod(357.529+.98560028*d,360)*D,L=mod(280.459+.98564736*d+1.915*sin(g)+.02*sin(2*g),360)*D;
    const e=(23.439-.00000036*d)*D;
    const ha=sidereal(t,c.lon)-atan2(cos(e)*sin(L),cos(L)),dc=asin(sin(e)*sin(L)),p=c.lat*D;
    return [-cos(dc)*sin(ha),cos(p)*sin(dc)-sin(p)*cos(dc)*cos(ha),sin(p)*sin(dc)+cos(p)*cos(dc)*cos(ha)];
}
const images=[atlas,...gallery,waterMap].map(url=>{let im=new Image();im.src=url;return im;});
const received=Promise.all(images.map(im=>im.decode()));
