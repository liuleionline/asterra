/* Offline geographic lookup. Numerical index derived from @photostructure/tz-lookup.
   IANA rules for the chosen date are evaluated by Intl, including DST folds and gaps. */
const zoneCode=atob('@@asset/zone-index.dat@@'),zoneNames=@@file/zone-names.json@@;
const aliasesTZ={'America/Coyhaique':'America/Punta_Arenas','Asia/Qostanay':'Asia/Almaty','Pacific/Kanton':'Pacific/Enderbury','America/Ciudad_Juarez':'America/Denver','Europe/Kyiv':'Europe/Kiev','America/Nuuk':'America/Godthab','Asia/Yangon':'Asia/Rangoon','Asia/Kathmandu':'Asia/Katmandu','Asia/Kolkata':'Asia/Calcutta','Antarctica/McMurdo':'Pacific/Auckland','Arctic/Longyearbyen':'Europe/Oslo','Asia/Urumqi':'Asia/Shanghai'};
const legalTime=new Map();
function zoneId(name){
    if(name==='Asia/Urumqi')return 'Asia/Shanghai';
    if(legalTime.has(name))return legalTime.get(name);
    let tz='UTC';
    for(let key of [name,aliasesTZ[name]]){
        if(!key)continue;
        try{new Intl.DateTimeFormat('en',{timeZone:key});tz=key;break}catch{}
    }
    legalTime.set(name,tz);return tz;
}
function zoneHere(lat,lon){
    if(lat>=89.9999)return 'UTC';
    if(lat<=-89.9999)return 'Pacific/Auckland';
    // Resolve a 7.5 degree cell, then walk its two-bit quadrant tree.
    let u=(lon+180)/7.500000000000001,v=(90-lat)/7.500000000000001;
    let index=2*((u|0)+48*(v|0)),base=-1;
    for(let n=0;n<25;n++){
        const next=56*zoneCode.charCodeAt(index)+zoneCode.charCodeAt(index+1)-1995;
        if(next>=3136-zoneNames.length)return zoneId(zoneNames[next+zoneNames.length-3136]);
        base+=next+1;u=(u%1)*2;v=(v%1)*2;
        index=2304+8*base+2*(u|0)+4*(v|0);
    }
    return 'UTC';
}
const [regionClocks,locations]=@@places@@;
const countryNames=new Map([['CN','中国'],['TW','中国台湾'],['HK','中国香港'],['MO','中国澳门'],['AQ','南极洲'],['SJ','斯瓦尔巴群岛'],['','国际水域']]);
const cnRegions=typeof Intl.DisplayNames==='function'?new Intl.DisplayNames(['zh-CN'],{type:'region'}):null;
function region(cc){
    if(!countryNames.has(cc)){
        try{countryNames.set(cc,cnRegions?.of(cc)||cc)}catch{countryNames.set(cc,cc)}
    }
    return countryNames.get(cc);
}
const normalizeGeo=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\s'’·.,，_‑−-]/g,'').replaceAll('ø','o').replace('臺','台');
const recordsByName=new Map(),sites=new Map(),cities=locations.map(([cc,zh,en,y,x,t,land,rank,aliases=''],id)=>{
    const lat=y/10000,lon=x/10000,name=zh||en;
    let country=region(cc),tz=regionClocks[t];
    if(id===36)country='北冰洋';
    if(id===37)country='大西洋';
    if(cc==='CN'&&name==='乌鲁木齐')en='Ürümqi';
    const place={id,zh:name,en,country,cc,lat,lon,tz,land,rank,aliases};
    if(!recordsByName.has(name)||recordsByName.get(name).rank<rank)recordsByName.set(name,place);
    return place;
});
const named=s=>recordsByName.get(s);
const anchorCities='成都 北京 上海 拉萨 乌鲁木齐 东京 首尔 香港 台北 新加坡 曼谷 吉隆坡 河内 雅加达 加德满都 乌兰巴托 新德里 孟买 马尼拉 迪拜 特罗姆瑟 朗伊尔城 雷克雅未克 赫尔辛基 伦敦 巴黎 罗马 马德里 阿姆斯特丹 柏林 伊斯坦布尔 里斯本 莫斯科 开罗 开普敦 内罗毕 圣地亚哥 里约热内卢 利马 圣保罗 布宜诺斯艾利斯 乌斯怀亚 墨西哥城 纽约 旧金山 温哥华 洛杉矶 丹佛 多伦多 黄刀镇 费尔班克斯 檀香山 悉尼 珀斯 皇后镇 奥克兰 墨尔本 阿里天文台 冒纳凯阿山 麦克默多站'.split(' ').map(named).filter(Boolean);
const firstCity=named('成都');
const extraAliases=new Map([[0,'女王镇 huanghouzhen'],[1,'蒂卡波湖 蒂卡波 特卡波湖'],[4,'雪梨 xini'],[5,'moerben'],[7,'柏斯 佩斯'],[12,'好望角 kaipudun'],[15,'奈洛比'],[19,'阿塔卡马 阿塔卡玛 阿塔卡马沙漠'],[22,'火地岛 世界尽头'],[23,'里约'],[29,'巴厘岛 峇里岛'],[31,'大溪地 塔希提']]);
function geographic(p){
    const north=p.lat>=0?'N':'S',east=p.lon>=0?'E':'W',fix=p.custom?3:2;
    return [abs(p.lat).toFixed(fix)+'° '+north,abs(p.lon).toFixed(fix)+'° '+east];
}
function distanceTo(a,b,x,y){
    const p=sin((a-x)*.5*D),q=sin((b-y)*.5*D);
    return 12742*asin(min(1,sqrt(p*p+cos(a*D)*cos(x*D)*q*q)));
}
function nearestCity(a,b,maxD=180){
    let match=null,cost=maxD;
    const lim=maxD/110;
    for(let i=0;i<cities.length;i++){
        const row=cities[i];if(abs(row.lat-a)>lim)continue;
        let d=distanceTo(a,b,row.lat,row.lon);
        if(d<cost){cost=d;match=row}
    }
    return [match,cost];
}
function exactSite(lat,lon){
    lat=clamp(lat,-90,90);lon=clamp(lon,-180,180);
    const [near,dist]=nearestCity(lat,lon);
    if(abs(lat)===90)return lat===90?cities[36]:cities[35];
    const tz=zoneHere(lat,lon);
    const coast=tz.startsWith('Etc/')||tz==='UTC';
    const close=near&&dist<=95;
    return {id:-1,custom:true,lat,lon,land:coast?1:near?.land??(abs(lat)>44?0:2),tz,near,dist,
        country:close?near.country:coast?'海上坐标':'自选坐标',
        zh:close&&[...near.zh].length<10?near.zh+(dist>1?'附近':''):'自选地点',en:close?near.en:'Selected point'};
}
function parseCoordinates(s){
    let a=s.trim().toUpperCase().replace(/[，、；﹐]/g,',').replace(/−/g,'-').replace(/[度°]/g,'');
    const m=a.match(/^([NS])?\s*([+-]?(?:\d{1,3}(?:\.\d*)?|\.\d+))\s*([NS])?(?:\s*[,;]\s*|\s+)([EW])?\s*([+-]?(?:\d{1,3}(?:\.\d*)?|\.\d+))\s*([EW])?$/);
    if(!m)return null;
    let lat=+m[2],lon=+m[5];
    if(abs(lat)>90||abs(lon)>180)return false;
    if(m[1]||m[3])lat=abs(lat)*((m[1]||m[3])==='S'?-1:1);
    if(m[4]||m[6])lon=abs(lon)*((m[4]||m[6])==='W'?-1:1);
    return exactSite(lat,lon);
}
let searchData=null;
function ensureIndex(){
    if(searchData)return;
    searchData=cities.map(p=>{
        const zh=normalizeGeo(p.zh),en=normalizeGeo(p.en),regionName=normalizeGeo(p.country);
        return [zh,en,regionName,normalizeGeo(p.aliases+' '+(extraAliases.get(p.id)||'')),regionName+zh,p.cc.toLowerCase()];
    });
}
function searchPlaces(input){
    let q=normalizeGeo(input).replace(/市$/,'');
    if(!q)return [];
    ensureIndex();
    const res=[];
    for(let i=0;i<cities.length;i++){
        let [zh,en,cc,aliases,qualified,code]=searchData[i];
        const score=zh===q||en===q||qualified===q?200:zh.startsWith(q)||en.startsWith(q)?124:
            aliases===q?115:aliases.includes(q)?85:zh.includes(q)||en.includes(q)?73:
            qualified.startsWith(q)||cc.includes(q)||code===q?37:0;
        if(score>0)res.push([score+cities[i].rank,cities[i]]);
    }
    res.sort((a,b)=>b[0]-a[0]);
    return res.slice(0,70).map(r=>r[1]);
}
