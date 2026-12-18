function getNight(date,city){
    // Keep the time axis monotonic in UTC, even across a missing or repeated local hour.
    const noon=localToUTC(date+12*HOUR,city),tomorrow=localToUTC(date+36*HOUR,city);
    const horizon=-.833,axisEnd=tomorrow>noon+18*HOUR?tomorrow:noon+DAY;
    const sun=t=>solarAlt(t,city);
    let low=noon,lowSun=sun(low),top=lowSun,before=noon,after=axisEnd;
    for(let t=noon;t<=axisEnd;t+=.5*HOUR){
        const h=sun(t);
        top=max(top,h);
        if(h<lowSun){lowSun=h;low=t}
    }
    let a=max(noon,low-HOUR),b=min(axisEnd,low+HOUR);
    for(let j=0;j<32;j++){
        let l=(a*2+b)/3,r=(a+2*b)/3;
        if(sun(l)<sun(r))b=r;else a=l;
    }
    low=(a+b)*.5;lowSun=sun(low);
    let kind=lowSun>=horizon?'day':top<horizon?'night':'normal';
    function edge(sign){
        let inner=low,outer=low,stop=sign<0?noon:axisEnd;
        while(outer!==stop&&sun(outer)<horizon){
            inner=outer;
            outer=clamp(outer+sign*HOUR*.5,noon,axisEnd);
        }
        if(sun(outer)<horizon)return null;
        for(let j=0;j<25;j++){
            const t=(inner+outer)/2;
            if(sun(t)<horizon)inner=t;else outer=t;
        }
        return Math.round(outer/MIN)*MIN;
    }
    const setting=kind==='normal'?edge(-1):null,rising=kind==='normal'?edge(1):null;
    let start=setting??before,end=rising??after;
    if(end-start<MIN){start=Math.floor(low/MIN)*MIN;end=start+MIN}
    const darkest=clamp(Math.round(low/MIN)*MIN,start,end),major=[];
    for(let t=Math.ceil(start/(15*MIN))*(15*MIN);t<end;t+=15*MIN){
        const l=wallTime(t,city);
        if(l%HOUR===0)major.push({at:t,h:mod(l/HOUR,24),day:l>=date+DAY});
    }
    const artificial=lowSun>-9;
    const label=kind==='day'?'极昼 · 模拟暗空':kind==='night'?('极夜'+(artificial?' · 模拟暗空':'')):artificial?'白夜 · 模拟暗空':'';
    return {date,city,start,end,major,darkest,mins:Math.round((end-start)/MIN),kind,lowSun,artificial,label,openStart:setting===null,openEnd:rising===null};
}
function darkDate(date,city){
    for(let n=1;n<=366;n++){
        const day=date+n*DAY;
        let midnight=localToUTC(day+DAY,city);
        if(solarAlt(midnight,city)>-3&&solarAlt(midnight-2*HOUR,city)>-3&&solarAlt(midnight+2*HOUR,city)>-3)continue;
        let nt=getNight(day,city);
        if(nt.lowSun<-11.5)return nt;
    }
    return null;
}
function poleRay(){
    const sign=city.lat<0?-1:1;
    return [0,cos(city.lat*D)*sign,sin(city.lat*D)*sign];
}
const polarName=()=>city.lat<0?'南天极':'北天极';
function seasonName(d,c=city){
    return (c.lat<0?['夏','秋','冬','春']:['冬','春','夏','秋'])[Math.floor((new Date(d).getUTCMonth()+1)%12/3)];
}
function seasonTitle(d,c=city){
    return c.lat===0?'赤道 · '+(new Date(d).getUTCMonth()+1)+' 月':(c.lat<0?'南半球':'北半球')+seasonName(d,c)+'季';
}
function nightRange(withLabels=true){
    const tag1=night.openStart?'起点':'日落',tag2=night.openEnd?'终点':'日出';
    return [(withLabels?tag1+'  ':'')+timeLabel(night.start,city),(withLabels?tag2+'  ':'')+timeLabel(night.end,city)];
}
