from zipfile import ZipFile
from pathlib import Path
from ctypes import create_unicode_buffer,windll
import re,json,math
from PIL import Image
# Numerical gazetteer and names from GeoNames, CC BY 4.0.
lines=ZipFile('cities15000.zip').read('cities15000.txt').decode('utf8').splitlines()
rows=sorted([x.split('\t') for x in lines if x.strip()],key=lambda r:-int(r[14]))
sea=Image.open('water.tif')
mask=sea.convert('L').resize((2880,1440),Image.Resampling.BOX)
def costal(lat,lon,elevation):
    x,y=(lon+180)*8,(90-lat)*8
    def seaAt(i,j):return mask.getpixel((round(i)%2880,min(1439,max(0,round(j)))))
    if max(seaAt(x+i,y+j) for i in (-2,0,2) for j in (-2,0,2))>159 and elevation<550:return 1
    if (14<lat<36 and -18<lon<67 or 28<lat<48 and 73<lon<110 or -33<lat<-15 and 115<lon<145 or -37<lat<-12 and -72<lon<-66 or 30<lat<42 and -120<lon<-103) and elevation<2250:return 2
    return 0 if elevation>250 or abs(lat)>42 else 1
def simp(s):
    if not s:return s
    buf=create_unicode_buffer(180)
    windll.kernel32.LCMapStringW(0x804,0x2000000,s,-1,buf,180)
    return buf.value or s
preferred="""CN:Chengdu:成都
CN:Beijing:北京
CN:Shenzhen:深圳
CN:Xi'an:西安
CN:Guiyang:贵阳
CN:Chongqing:重庆
CN:Shanghai:上海
CN:Guangzhou:广州
CN:UEruemqi:乌鲁木齐
CN:Lijiang:丽江
CN:Dali:大理
CN:Lhasa:拉萨
CN:Nagqu:那曲
CN:Hohhot:呼和浩特
CN:Xining:西宁
CN:Hangzhou:杭州
CN:Kashgar:喀什
CN:Chengde:承德
CN:Xiamen:厦门
CN:Dunhuang:敦煌
CN:Wuhan:武汉
CN:Harbin:哈尔滨
CN:Shenyang:沈阳
CN:Huai'an:淮安
CN:Shantou:汕头
CN:Shigatse:日喀则
CN:Changsha:长沙
CN:Guilin:桂林
CN:Sanya:三亚
CN:Kunming:昆明
CN:Haikou:海口
CN:Taiyuan:太原
CN:Yangshuo:阳朔
CN:Urumqi:乌鲁木齐
CN:Suzhou:苏州
CN:Nanjing:南京
CN:Qingdao:青岛
HK:Hong Kong:香港
MO:Macao:澳门
TW:Taipei:台北
SJ:Longyearbyen:朗伊尔城
NO:Tromso:特罗姆瑟
IS:Reykjavik:雷克雅未克
CA:Yellowknife:黄刀镇
US:Fairbanks:费尔班克斯
FI:Rovaniemi:罗瓦涅米
NO:Oslo:奥斯陆
NO:Bergen:卑尔根
FI:Helsinki:赫尔辛基
DK:Copenhagen:哥本哈根
US:New York City:纽约
US:Los Angeles:洛杉矶
US:Las Vegas:拉斯维加斯
US:Seattle:西雅图
US:Washington:华盛顿
US:San Francisco:旧金山
US:Chicago:芝加哥
US:Boston:波士顿
US:San Jose:圣何塞
US:Houston:休斯敦
US:Honolulu:檀香山
US:Miami:迈阿密
US:Denver:丹佛
US:Anchorage:安克雷奇
GB:London:伦敦
GB:Edinburgh:爱丁堡
GB:Manchester:曼彻斯特
JP:Tokyo:东京
JP:Osaka:大阪
JP:Sapporo:札幌
JP:Kyoto:京都
JP:Nagoya:名古屋
JP:Okinawa:冲绳
JP:Naha:那霸
KR:Seoul:首尔
KR:Busan:釜山
FR:Paris:巴黎
FR:Nice:尼斯
UA:Kyiv:基辅
ES:Madrid:马德里
ES:Barcelona:巴塞罗那
DE:Berlin:柏林
DE:Munich:慕尼黑
IT:Rome:罗马
IT:Venice:威尼斯
IT:Milan:米兰
SE:Stockholm:斯德哥尔摩
NL:Amsterdam:阿姆斯特丹
AT:Vienna:维也纳
CH:Zurich:苏黎世
CZ:Prague:布拉格
GL:Nuuk:努克
PT:Lisbon:里斯本
MX:Mexico City:墨西哥城
CA:Vancouver:温哥华
CA:Montreal:蒙特利尔
CA:Toronto:多伦多
CA:Ottawa:渥太华
CA:Calgary:卡尔加里
EG:Cairo:开罗
MA:Marrakesh:马拉喀什
MA:Casablanca:卡萨布兰卡
GR:Athens:雅典
TR:Istanbul:伊斯坦布尔
TR:Ankara:安卡拉
RU:Moscow:莫斯科
RU:Saint Petersburg:圣彼得堡
RU:Irkutsk:伊尔库茨克
RU:Vladivostok:符拉迪沃斯托克
RU:Murmansk:摩尔曼斯克
MN:Ulaanbaatar:乌兰巴托
IN:New Delhi:新德里
IN:Mumbai:孟买
IN:Bengaluru:班加罗尔
IN:Kolkata:加尔各答
NP:Kathmandu:加德满都
TH:Bangkok:曼谷
TH:Chiang Mai:清迈
SG:Singapore:新加坡
VN:Hanoi:河内
VN:Ho Chi Minh City:胡志明市
PH:Manila:马尼拉
MY:Kuala Lumpur:吉隆坡
AE:Dubai:迪拜
AE:Abu Dhabi:阿布扎比
IL:Jerusalem:耶路撒冷
BD:Dhaka:达卡
SA:Riyadh:利雅得
TZ:Dar es Salaam:达累斯萨拉姆
CD:Kinshasa:金沙萨
CO:Bogota:波哥大
NG:Lagos:拉各斯
ET:Addis Ababa:亚的斯亚贝巴
IE:Dublin:都柏林
MV:Male:马累
ID:Denpasar:登巴萨"""
override={(cc,name):title for cc,name,title in [l.split(':') for l in preferred.splitlines()]}
manual=json.loads(Path('sites.json').read_text('utf8'))
codes='NZ NZ NZ NZ AU AU AU AU AU AU AU AU ZA ZA NA KE TZ MU CL CL CL AR AR BR BR PE PE BO EC ID ID PF'.split()
out=[];zones=[];custom=[]
def write(c,zh,en,a,b,t,land,rank,other=''):
    if t not in zones:zones.append(t)
    rec=[c,zh,en,round(a*10000),round(b*10000),zones.index(t),land,rank]
    if other:rec.append(other)
    out.append(rec)
for code,(_,zh,en,a,b,t,land) in zip(codes,manual):
    write(code,zh,en,a,b,t,land,36)
    custom.append((code,en.split(' ·')[0],a,b))
for layer in [
    ('CN','阿里天文台','Ali Observatory',32.32167,80.0275,'Asia/Shanghai',0,40,'阿里 狮泉河 西藏'),
    ('US','冒纳凯阿山','Mauna Kea',19.8233,-155.4733,'Pacific/Honolulu',0,36,'夏威夷 莫纳克亚 Maunakea Hawaii'),
    ('AQ','麦克默多站','McMurdo Station',-77.8333,166.6667,'Antarctica/McMurdo',0,33,'南极洲'),
    ('AQ','南极点','South Pole',-90,0,'Pacific/Auckland',0,33,'阿蒙森 斯科特站 南极洲'),
    ('','北极点','North Pole',90,0,'UTC',1,33,'北冰洋 北极地区'),
    ('','零度经纬点','Null Island',0,0,'UTC',1,20,'零度点 赤道 本初子午线 大西洋')
]:write(*layer)
for x in rows:
    key,name,ascii_name,other,lat,lon,kind,typ,cc=x[:9]
    a,b=float(lat),float(lon)
    if "DUPLICATE OF" in name or cc=="BR" and name=="São Paulo" and abs(a+23.55)<.04:continue
    if any(cc==q and abs(a-l)<.15 and abs(b-e)<.15 and (ascii_name.lower() in title.lower() or title.lower() in ascii_name.lower()) for q,title,l,e in custom):continue
    if not(-90<=a<=90 and -180<=b<=180):raise ValueError(key)
    pop=int(x[14]);tz=x[17]
    if cc=='CN':tz='Asia/Shanghai'
    zh0=[s for s in other.split(',') if re.fullmatch('[\u4e00-\u9fff·]{2,18}',s)]
    zh=list(dict.fromkeys(simp(s) for s in zh0))
    title=override.get((cc,ascii_name))
    if not title:
        if cc=='CN':
            title=next((s[:-1] for s in zh if s.endswith('市') and len(s)>2 and s[:-1] in zh),None)
        if not title:title=next((s for s in zh if len(s)<12 and not s.startswith('中国')),'')
        if cc in ('CN','JP','TW') and title and len(title)>2 and title.endswith('市'):title=title[:-1]
    aliases=([ascii_name] if not name.isascii() and ascii_name!=name else [])+list(dict.fromkeys(s for s in zh0[:5]+zh[:3] if s!=title and len(s)<=15))
    if cc=='AR' and name=='Catamarca':aliases+=['San Fernando del Valle de Catamarca']
    if title=='乌鲁木齐':aliases+=['urumqi','wulumuqi']
    if title=='纽约':aliases+=['NYC','New York']
    if title=='洛杉矶':aliases+=['洛城','Los Angeles']
    if title=='香港':aliases+=['Hongkong']
    if title=='北京':aliases+=['京城','北京市']
    if title=='成都':aliases+=['四川成都','成都市区']
    if title=='重庆':aliases+=['山城']
    if title=='符拉迪沃斯托克':aliases.append('海参崴')
    if title=='旧金山':aliases.append('三藩市')
    if title=='檀香山':aliases.append('火奴鲁鲁 夏威夷')
    if title=='朗伊尔城':aliases.append('斯瓦尔巴 斯瓦巴')
    if title=='黄刀镇':aliases.append('耶洛奈夫 黄刀市')
    elev=int(x[16]) if x[16].lstrip('-').isdigit() else 0
    land=costal(a,b,elev)
    if title in ('北京','成都','西安','拉萨','东京','杭州','重庆','昆明','丽江','黄刀镇','特罗姆瑟','雷克雅未克','朗伊尔城','费尔班克斯','大理','首尔','日喀则','温哥华'):land=0
    if title in ('上海','纽约','洛杉矶','香港','新加坡','吉隆坡','巴黎','悉尼','伦敦','檀香山','旧金山','里斯本','巴塞罗那','澳门','苏州','青岛'):land=1
    rank=min(34,round(math.log10(max(100,pop))*3.5)+(5 if typ=='PPLC' else 2 if typ=='PPLA' else -4 if typ=='PPLX' else 0)+(4 if (cc,ascii_name) in override else 0))
    write(cc,title,name,a,b,tz,land,rank,' '.join(aliases))
print('places',len(out),'zones',len(zones),'localized',sum(bool(j[1]) for j in out))
Path('places.json').write_text(json.dumps([zones,out],ensure_ascii=False,separators=(',',':')),'utf8')
print('size',Path('places.json').stat().st_size)
print('missing',[(k[1],title) for k,title in override.items() if not any(z[1]==title and z[0]==k[0] for z in out)])
