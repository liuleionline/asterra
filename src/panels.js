const sheets={place:'places',calendar:'dates',clock:'times',guide:'catalog',layers:'settings',how:'about'};
let calendarYear,calendarMonth,allCatalog=false,priorPlayback=false,selectionBefore=null;
function closeSheet(restore=false,resume=false){
    if(!activeSheet)return;
    activeSheet.hidden=true;
    activeSheet=null;$('#scrim').hidden=true;
    $('#globe').inert=!onGlobe;
    $('#hud').inert=onGlobe||cleanMode;surface.inert=onGlobe;
    if(lastAnchor){
        lastAnchor.setAttribute('aria-expanded','false');
        if(restore)lastAnchor.focus({preventScroll:true});
    }
    if(priorPlayback&&resume)setPlaying(true);
    priorPlayback=false;redraw=true;justActivated=performance.now()+90;
}
function showSheet(id,anchor){
    let box=$('#'+sheets[id]);
    if(activeSheet===box){closeSheet(true,true);return}
    const oldAnchor=lastAnchor,wasPlaying=playing||priorPlayback;
    closeSheet();priorPlayback=wasPlaying;
    if(playing)setPlaying(false);
    lastAnchor=anchor||(id!=='how'?$('#'+id):oldAnchor||$('#layers'));
    lastAnchor.setAttribute('aria-expanded','true');
    activeSheet=box;box.hidden=false;
    $('#scrim').hidden=false;$('#hud').inert=true;surface.inert=true;$('#globe').inert=true;
    if(id==='place'){$('#cityQuery').value='';renderCities()}
    if(id==='calendar'){
        calendarYear=new Date(date).getUTCFullYear();calendarMonth=new Date(date).getUTCMonth();
        renderMonth();
    }
    if(id==='clock'){
        $('#typedTime').value=timeLabel(time,city);text($('#timeHelp'),'');
        const [s,e]=nightRange();
        text($('#timeRange'),s+'　至　'+(wallTime(night.end,city)>=date+DAY?'次日 ':'')+e);
        showRate();
    }
    if(id==='guide'){
        $('#figQuery').value='';allCatalog=false;renderCatalog();
    }
    if(id==='layers')syncOptions();
    const target=box.querySelector('input[type=search]');
    if(target&&!matchMedia('(pointer:coarse)').matches)target.focus({preventScroll:true});
    else box.querySelector('.close').focus({preventScroll:true});
    const sc=box.querySelector('.scroll');if(sc)sc.scrollTop=0;
    redraw=true;
}
function activeTab(el,on){el.setAttribute('aria-pressed',String(on))}
function norm(s){return s.toLowerCase().trim().normalize('NFD').replace(/[\u0300-\u036f\s·.\-]/g,'')}
@@file/finder.js@@
function renderMonth(){
    const monthStart=Date.UTC(calendarYear,calendarMonth,1),next=Date.UTC(calendarYear,calendarMonth+1,1);
    const offset=mod(new Date(monthStart).getUTCDay()+6,7),now=localNight(city);
    $('#pickYear').value=calendarYear;$('#pickMonth').value=calendarMonth;
    $('#prevMonth').disabled=calendarYear===2000&&calendarMonth===0;
    $('#nextMonth').disabled=calendarYear===2050&&calendarMonth===11;
    const months=['3 – 5 月','6 – 8 月','9 – 11 月','12 – 2 月'];
    text($('#calNote'),night.artificial?night.label:seasonTitle(date));
    $('#findDark').hidden=!night.artificial;
    $('#pickSeason').setAttribute('aria-label',city.lat<0?'南半球季节':'北半球季节');
    $$('#pickSeason button').forEach((el,i)=>{
        activeTab(el,['春','夏','秋','冬'][i]===seasonName(date));
        text(el.querySelector('small'),months[(i+(city.lat<0?2:0))%4]);
        const md=quarter(i);el.title='跳至 '+(md[0]+1)+' 月 '+md[1]+' 日';
    });
    let cal=$('#monthDays');
    cal.innerHTML=[...'一二三四五六日'].map(s=>'<span>'+s+'</span>').join('')+'<i></i>'.repeat(offset);
    for(let t=monthStart;t<next;t+=DAY){
        let b=document.createElement('button');b.textContent=(t-monthStart)/DAY+1;b.setAttribute('aria-label',iso(t));
        if(t===now)b.className='now';
        if(t===date)b.setAttribute('aria-current','true');
        b.onclick=()=>changeNight(city,t);
        cal.append(b);
    }
}
function moveMonth(i){
    const dt=new Date(Date.UTC(calendarYear,calendarMonth+i,1));
    calendarYear=dt.getUTCFullYear();calendarMonth=dt.getUTCMonth();renderMonth();
}
function showRate(){$$('#rate button').forEach(btn=>activeTab(btn,rate===+btn.dataset.rate))}
function setTyped(e){
    e.preventDefault();
    const value=$('#typedTime').value;
    if(!/^\d\d:\d\d$/.test(value))return;
    const candidates=[];
    for(let t=night.start;t<=night.end;t+=MIN){
        if(timeLabel(t,city)===value)candidates.push(t);
    }
    if(!candidates.length){
        text($('#timeHelp'),'该时刻不在这一夜内，或当地时钟跳过了此时刻。');return;
    }
    closeSheet();setTime(candidates[0],true);if(onGlobe){syncPlanet(false);resetView(false)}
    if(candidates.length>1)announce('夏令时结束，这个时刻出现两次。已选择第一次。');
}
const synonyms={Sgr:'射手座 茶壶',Vir:'处女座',Aqr:'水瓶座',Cap:'山羊座',Sco:'蝎子 天蝎 宿心',CrA:'南冠 南方王冠',CrB:'北冠',Crux:'南十字星座',Cru:'南十字星 十字架 Southern Cross',Oct:'南天极',Cam:'长颈鹿',Lib:'天平座',CMa:'天狼 Sirius',Cen:'比邻星 半人马座阿尔法星 阿尔法半人马',UMa:'大北斗 北斗七星 北斗星 Big Dipper',UMi:'小北斗 北极星 北天极 Little Dipper',Cyg:'北十字 夏季大三角',Cas:'W形 仙后',Lyr:'织女',Aql:'牛郎',Dor:'大麦哲伦云 LMC',Men:'大麦哲伦云 LMC',Tuc:'小麦哲伦云 SMC 巨嘴鸟',Tau:'昴星团 七星姐妹',Ori:'猎户三星',Phe:'火鸟 凤凰星',Scl:'雕刻家 雕塑家',Cha:'变色龙',Gem:'双子星',Boo:'大角 牧牛'};
function thumbnail(el,g,big=false){
    const w=el.offsetWidth||48,h=el.offsetHeight||40;
    const c=fitCanvas(el,w,h,2),v=g.center;
    const ax=atan2(v[1],v[0]),de=asin(v[2]);
    const right=[sin(ax),-cos(ax),0],up=[-sin(de)*cos(ax),-sin(de)*sin(ax),cos(de)];
    const all=g.stars.map(s=>[dot(right,s.v),-dot(up,s.v)]);
    const xs=all.map(p=>p[0]),ys=all.map(p=>p[1]);
    const box=[min(...xs),min(...ys),max(...xs),max(...ys)];
    const r=min((w-11)/max(.00001,box[2]-box[0]),(h-11)/max(.00001,box[3]-box[1]));
    const points=new Map(g.stars.map((s,i)=>[s,[w*.5+(all[i][0]-.5*(box[0]+box[2]))*r,h*.5+(all[i][1]-.5*(box[1]+box[3]))*r]]));
    c.strokeStyle=g.above.length?'#edc27fbb':'#708393';c.lineWidth=big?1.18:.82;
    c.beginPath();for(const [a,b] of g.edges){c.moveTo(...points.get(a));c.lineTo(...points.get(b));}c.stroke();
    c.fillStyle=g.above.length?'#ffe5ad':'#b8c7d9';
    for(let [s,p] of points){
        circle(c,...p,clamp(1.78-.145*s.mag,1.,1.9)*(big?1.65:1));c.fill();
    }
}
function renderCatalog(){
    const list=$('#figList'),q=norm($('#figQuery').value);
    const filtering=q.length>0;
    $('#readMore').hidden=true;$('.tabs').hidden=false;list.hidden=false;
    list.replaceChildren();list.scrollTop=0;
    const visible=figures.filter(g=>g.above.length>0);
    text($('#visibleTab'),'地平线上 '+visible.length);
    activeTab($('#allTab'),allCatalog||filtering);activeTab($('#visibleTab'),!allCatalog&&!filtering);
    const items=(allCatalog||filtering?figures:visible).filter(g=>{
        return !filtering||norm([g.zh,g.latin,g.id,synonyms[g.id]||'',...g.stars.map(s=>s.name+' '+(navigationStars[s.hr]||''))].join(' ')).includes(q);
    }).sort((a,b)=>{
        const rank=g=>(!!g.anchor?-280:g.above.length?-140:0)+g.order+(filtering&&[g.zh,g.latin,g.id].some(s=>norm(s)===q)?-700:0);
        return rank(a)-rank(b);
    });
    const thumbs=[];
    for(let g of items){
        let btn=document.createElement('button');btn.className='row'+(g.above.length?'':' low');
        const above=landmark(g,g.nodes)||landmark(g,g.above),pos=above?(g.anchor?'视野内':shortDir(above.az)):null;
        const status=above?pos+'　'+max(0,Math.round(above.alt*DEG))+'°':'当前不可见';
        btn.dataset.fig=g.id;
        if(g===current)btn.setAttribute('aria-current','true');
        btn.innerHTML='<canvas aria-hidden="true"></canvas><span>'+g.zh+'<em>'+g.latin+'</em></span><small>'+status+'</small>';
        btn.title=above?above.name+'的高度，点击定位':'查看介绍和当晚可见时段';
        btn.onclick=()=>{
            if(g.above.length){closeSheet();centerOn(g,true)}
            else readEntry(g);
        };
        list.append(btn);thumbs.push([btn.firstElementChild,g]);
    }
    for(let [el,g] of thumbs)thumbnail(el,g);
    if(!items.length)list.innerHTML='<p class="empty">没有找到，试试“南十字”或“猎户”。</p>';
}
function readEntry(g){
    const box=$('#readMore');box.hidden=false;box.scrollTop=0;$('#figList').hidden=true;$('.tabs').hidden=true;
    let when=null,score=0;
    for(let t=night.start;t<=night.end;t+=5*MIN){
        const M=orientation(t,city);let tot=0;
        for(let s of g.stars){
            const [az,alt]=azAlt(rot(M,s.v));
            if(alt>elev(az,world.land))tot+=.42+alt;
        }
        if(tot>0)tot*=1-.79*smooth(-15,-.78,solarAlt(t,city));
        if(tot>score){score=tot;when=t}
    }
    const dt=when?((wallTime(when,city)>=date+DAY?'次日 ':'')+timeLabel(when,city)):'';
    const msg=when?'<button class="submit" id="goLater">转到 '+dt+' 观测</button>':'<p>这一夜，星图中的连线星都在地平线或地景以下。</p>';
    box.innerHTML='<button class="inline" id="backList">返回星座列表</button><canvas></canvas><h3>'+g.zh+'</h3><p>'+g.story+'</p>'+msg;
    thumbnail(box.querySelector('canvas'),g,true);
    $('#backList').onclick=renderCatalog;
    if(when)$('#goLater').onclick=()=>{closeSheet();setTime(when,true);projectNow();centerOn(g,true)};
}
function syncOptions(){
    for(let btn of $$('#toggles button'))btn.setAttribute('aria-checked',String(options[btn.dataset.option]));
    const label=options.allLines?'隐藏全部连线':'全部连线';
    pressed($('#map'),options.allLines,label,label+'  L');
    $('#intensity').value=options.dust;
}
function setOption(key,value){
    options[key]=value;syncOptions();
    if(key==='motion'&&!value&&flight){
        yaw=flight.ty;pitch=flight.tp;fov=flight.tv;flight=null;
    }
    if(key==='scenery'||key==='dust')readWorld();refresh=true;redraw=true;
}
function initPanels(){
    Object.keys(sheets).forEach(id=>$('#'+id).onclick=()=>showSheet(id));
    $('#place').onclick=()=>returnToEarth();
    $('#findDark').onclick=nextDarkNight;
    $('#skyWeather').onclick=()=>showSheet('calendar');
    $$('.close').forEach(el=>el.onclick=()=>closeSheet(true,true));
    $('#scrim').onclick=()=>closeSheet(false,true);
    $('#cityQuery').addEventListener('input',renderCities);
    $('#cityQuery').addEventListener('keydown',e=>{
        if(e.key!=='Enter'||e.isComposing)return;
        e.preventDefault();e.stopPropagation();$('#cities .row')?.click();
    });
    for(let i=2000;i<=2050;i++)$('#pickYear').add(new Option(i+' 年',i));
    for(let i=0;i<12;i++)$('#pickMonth').add(new Option((i+1)+' 月',i));
    $('#pickYear').onchange=e=>{calendarYear=+e.target.value;renderMonth()};
    $('#pickMonth').onchange=e=>{calendarMonth=+e.target.value;renderMonth()};
    $('#prevMonth').onclick=()=>moveMonth(-1);$('#nextMonth').onclick=()=>moveMonth(1);
    $('#today').onclick=()=>changeNight(city,localNight(city));
    $$('#pickSeason button').forEach((el,i)=>{
        el.onclick=()=>{const md=quarter(i);changeNight(city,Date.UTC(calendarYear,md[0],md[1]),md[2]*60)};
    });
    $('#timeForm').onsubmit=setTyped;
    $$('#rate button').forEach(el=>el.onclick=()=>{rate=+el.dataset.rate;showRate()});
    $('#figQuery').oninput=renderCatalog;
    $('#figQuery').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!$('#figList').hidden)$('#figList .row')?.click()};
    $('#visibleTab').onclick=()=>{allCatalog=false;$('#figQuery').value='';renderCatalog()};
    $('#allTab').onclick=()=>{allCatalog=true;renderCatalog()};
    for(let el of $$('#toggles button'))el.onclick=()=>{const key=el.dataset.option;setOption(key,!options[key])};
    $('#intensity').oninput=e=>setOption('dust',+e.target.value);
    syncOptions();
}
