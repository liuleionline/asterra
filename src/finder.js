function renderCities(){
    const value=$('#cityQuery').value.trim(),coord=value&&parseCoordinates(value);
    const list=$('#cities');list.replaceChildren();list.scrollTop=0;
    const recent=visited.filter(x=>x!==city).slice(0,4);
    const blocks=value?
        [[coord?'坐标定位':'搜索结果',coord?[coord]:coord===false?[]:searchPlaces(value)]]:
        [['当前地点 · 最近访问',[city,...recent]],
         ['城市夜空','成都 北京 上海 香港 乌鲁木齐 拉萨 东京 新加坡 纽约 巴黎 伦敦 开普敦 悉尼 圣地亚哥 雷克雅未克'.split(' ').map(named)],
         ['暗夜与山巅',[cities[1],cities[19],cities[32],cities[33],cities[0],named('黄刀镇'),cities[22]]],
         ['赤道与两极',[cities[28],named('朗伊尔城'),cities[36],cities[34],cities[35],cities[37]]]];
    let count=0;
    for(const [name,items] of blocks){
        const places=items.filter(Boolean).filter(it=>value||name.startsWith('当前')||it!==city&&!recent.includes(it));
        if(!places.length)continue;
        let head=document.createElement('div');head.className='group';text(head,name);
        list.append(head);
        for(const item of places){
            const btn=document.createElement('button');btn.className='row';
            btn.dataset.city=item.id;
            if(item===city)btn.setAttribute('aria-current','true');
            const title=document.createElement('span'),sub=document.createElement('em'),coords=document.createElement('small');
            title.textContent=item.zh;
            sub.textContent=(item.zh===item.en||item.custom?'':item.en+' · ')+item.country;
            coords.textContent=geographic(item).join('　');
            title.append(sub);btn.append(title,coords);
            btn.onclick=()=>{if(item===city){closeSheet();orbitHome()}else choosePlace(item)};
            list.append(btn);count++;
        }
    }
    if(!count){
        let p=document.createElement('p');p.className='empty';
        p.textContent=coord===false?'纬度应在 ±90° 内，经度应在 ±180° 内。':'未找到匹配地点，可用英文名或输入经纬度。';
        list.append(p);
    }
}
function quarter(i){
    return (city.lat<0?[[8,21,22],[0,17,23.5],[3,16,21.5],[6,16,21]]:[[3,16,21.5],[6,16,22],[9,16,21.5],[0,17,21]])[i];
}
function nextDarkNight(){
    const alt=darkDate(date,city);
    if(!alt){announce('近期未找到更暗的夜晚');return}
    if(alt.date>Date.UTC(2050,11,31)){announce('下一次暗夜超出日期范围，请先调整年份');return}
    changeNight(city,alt.date,mod(wallTime(alt.darkest,city),DAY)/MIN);
    announce('已转到 '+iso(alt.date)+' 最暗的时刻');
}
