<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#030b17">
<meta name="description" content="落指于地球，抬头见星河。在地球仪上选择任意地点和夜晚，在银河下认出星座。依据耶鲁亮星表绘制的离线互动星图。">
<title>ASTERRA·星临</title>
<link rel="icon" href="@@favicon@@">
<style>
@@file/style.css@@
@@file/globe.css@@
@@file/opening/opening.css@@
</style>
</head>
<body class="globe-open prologue">
<main id="sky" aria-label="全球交互星图">
  <canvas id="field" aria-hidden="true"></canvas>
  <canvas id="afterglow" aria-hidden="true" hidden></canvas>
  <canvas id="ink" aria-label="拖动转向，滚轮缩放。将鼠标移近星座可查看介绍，单击锁定，按 Esc 取消。也可以从星座图鉴选择。" tabindex="0"></canvas>
  <div id="softShade"></div>
  <div id="hud" inert>
    <header>
      <h1 id="signature" class="atlasBrand" aria-label="ASTERRA·星临">@@lockup@@</h1>
      <div class="choose">
        <button id="place" class="textbtn picker" aria-label="返回地球仪">@@icon/world@@<span id="cityName"></span><span id="country"></span>@@icon/chevron-down@@</button>
        <b></b>
        <button id="calendar" class="textbtn picker" aria-label="选择日期或季节" aria-haspopup="dialog" aria-expanded="false">@@icon/calendar@@<span id="dateText"></span>@@icon/chevron-down@@</button>
      </div>
      <nav class="navbox" aria-label="观星工具">
        <button id="guide" aria-haspopup="dialog" aria-expanded="false" class="textbtn tool" aria-label="星座图鉴" data-tip="星座图鉴  G">@@icon/telescope@@<span>星座图鉴</span></button>
        <b></b>
        <button id="music" aria-pressed="false" class="tool" aria-label="开启声音" data-tip="开启声音  M">@@icon/volume-off@@@@icon/volume@@</button>
        <button id="capture" class="tool" aria-label="保存星图" data-tip="保存星图  S">@@icon/camera@@</button>
        <button id="screen" aria-pressed="false" class="tool" aria-label="全屏" data-tip="全屏  F">@@icon/maximize@@@@icon/minimize@@</button>
      </nav>
    </header>
    <button id="skyWeather" class="polar" hidden></button>
    <aside class="rail" aria-label="视野工具">
      <button class="tool" id="map" aria-pressed="false" aria-label="全部连线" data-tip="全部连线  L">@@icon/topology-star-3@@</button>
      <button class="tool" id="trail" aria-label="观看星轨" aria-pressed="false" data-tip="观看星轨  T"><svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-width="1.55" fill="none"><path d="M3 12a9 9 0 0 1 14.8-6.9M21 12a9 9 0 0 1-14.9 6.8M7.4 14.4a5.2 5.2 0 0 1 5.3-7.5M16.5 9.4a5.2 5.2 0 0 1-5.4 7.7"/><g fill="currentColor" stroke="none"><circle cx="3" cy="12" r="1.7"/><circle cx="21" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.25"/></g></svg></button>
      <button class="tool" id="layers" aria-haspopup="dialog" aria-expanded="false" aria-label="显示设置" data-tip="显示设置">@@icon/adjustments-horizontal@@</button>
      <b></b>
      <button class="tool" id="closer" aria-label="放大" data-tip="放大  +">@@icon/plus@@</button>
      <button class="tool" id="wider" aria-label="缩小" data-tip="缩小  −">@@icon/minus@@</button>
      <button class="tool" id="recenter" aria-label="恢复视野" data-tip="恢复视野  R">@@icon/focus@@</button>
    </aside>
    <aside id="exposure" aria-label="星轨曝光时间" hidden>
      <button id="pole" aria-label="朝向天极">星轨</button><i></i>
      <button data-hours="1" aria-pressed="false">1 小时</button>
      <button data-hours="2" aria-pressed="true">2 小时</button>
      <button data-hours="4" aria-pressed="false">4 小时</button>
      <button id="endExposure" aria-label="退出星轨">@@icon/x@@</button>
    </aside>
    <aside id="intro" aria-label="星座简介">
      <div id="specimen">
        <div class="introTitle">
          <h2 id="zh"></h2><span id="latin"></span>
          <button id="target" class="tool" data-tip="居中看" aria-label="居中看">@@icon/viewfinder@@</button>
          <button id="pin" class="tool" aria-pressed="false" aria-label="锁定星座" data-tip="锁定星座">@@icon/pin@@@@icon/pinned-off@@</button>
        </div>
        <div id="story"></div>
        <div class="skyFacts"><span id="keyStar"></span><i></i><span id="bearing"></span><i></i><span id="elevation"></span></div>
      </div>
    </aside>
    <div id="prompt"><span></span></div>
    <footer>
      <div class="player">
        <button class="tool bigplay" id="play" aria-label="播放这一夜" data-tip="播放这一夜  空格" aria-pressed="false">@@icon/player-play@@@@icon/player-pause@@</button>
        <button id="clock" class="textbtn" aria-label="输入当地时间" aria-haspopup="dialog" aria-expanded="false">
          <strong><span id="localTime">22:00</span><small id="tomorrow" hidden>次日</small></strong>
          <span id="clockZone">当地时间</span>
        </button>
      </div>
      <div id="axis">
        <canvas aria-hidden="true" id="timeInk"></canvas>
        <input id="time" type="range" min="0" max="720" value="140" step="1" aria-label="调整日落到日出之间的观测时间">
        <div id="timeTip" hidden></div>
      </div>
      <button class="textbtn" id="north" aria-label="朝向所在半球的天极方向">
        <canvas id="compass" aria-hidden="true"></canvas>
        <span><strong id="heading"></strong><small id="tiltText"></small></span>
      </button>
    </footer>
  </div>
  @@file/globe.tpl@@
  <div id="scrim" hidden></div>
  <section class="sheet" id="places" role="dialog" aria-labelledby="cTitle" hidden>
    <div class="hd"><h2 id="cTitle">观测地点</h2><button class="close" aria-label="关闭">@@icon/x@@</button></div>
    <label class="query">@@icon/search@@<input type="search" id="cityQuery" autocapitalize="off" autocomplete="off" placeholder="城市、国家或坐标，如 30.66, 104.06" aria-label="搜索城市或经纬度"></label>
    <div id="cities" class="scroll"></div>
    <div class="sheetFoot placeFoot"><span>坐标按纬度、经度输入，南纬和西经用负数。</span></div>
  </section>
  <section class="sheet" id="dates" role="dialog" aria-labelledby="dTitle" hidden>
    <div class="hd"><h2 id="dTitle">观测日期</h2><button class="close" aria-label="关闭">@@icon/x@@</button></div>
    <div id="pickSeason" aria-label="季节">
       <button data-season="0">春<small>9 – 11 月</small></button>
       <button data-season="1">夏<small>12 – 2 月</small></button>
       <button data-season="2">秋<small>3 – 5 月</small></button>
       <button data-season="3">冬<small>6 – 8 月</small></button>
    </div>
    <div id="monthSwitch">
      <button id="prevMonth" aria-label="上个月">@@icon/chevron-left@@</button>
      <div><select id="pickYear" aria-label="年份"></select><select id="pickMonth" aria-label="月份"></select></div>
      <button id="nextMonth" aria-label="下个月">@@icon/chevron-right@@</button>
    </div>
    <div id="monthDays"></div>
    <div class="sheetFoot"><span id="calNote">当地日落日期</span><button id="findDark" class="inline" hidden>寻找暗夜</button><button class="inline" id="today">当地今晚</button></div>
  </section>
  <section class="sheet" id="times" role="dialog" aria-labelledby="tTitle" hidden>
    <div class="hd"><h2 id="tTitle">当地时间</h2><button class="close" aria-label="关闭">@@icon/x@@</button></div>
    <p id="timeRange"></p>
    <form id="timeForm">
      <input type="time" id="typedTime" required aria-label="时间">
      <button class="submit">前往</button>
    </form>
    <div id="timeHelp" aria-live="polite"></div>
    <div class="sheetFoot"><span>播放速度</span>
      <div id="rate"><button data-rate="2">2 分/秒</button><button data-rate="8">8 分/秒</button><button data-rate="25">25 分/秒</button></div>
    </div>
  </section>
  <section class="sheet" id="catalog" role="dialog" aria-labelledby="gTitle" hidden>
    <div class="hd"><h2 id="gTitle">星座图鉴</h2><button class="close" aria-label="关闭">@@icon/x@@</button></div>
    <label class="query">@@icon/search@@<input type="search" id="figQuery" placeholder="星座名、亮星名或拉丁名" autocapitalize="off" autocomplete="off" aria-label="查找星座"></label>
    <div class="tabs"><button id="visibleTab" aria-pressed="true"></button><button id="allTab" aria-pressed="false">全天 88</button></div>
    <div class="scroll" id="figList"></div>
    <div id="readMore" hidden></div>
  </section>
  <section class="sheet" id="settings" role="dialog" aria-labelledby="sTitle" hidden>
    <div class="hd"><h2 id="sTitle">显示设置</h2><button class="close" aria-label="关闭">@@icon/x@@</button></div>
    <div class="scroll">
      <div id="toggles">
        <button data-option="labels" role="switch" aria-checked="true">星座名称<i></i></button>
        <button data-option="showStars" role="switch" aria-checked="false">亮星名称<i></i></button>
        <button data-option="deep" role="switch" aria-checked="false">深空天体标记<i></i></button>
        <button data-option="allLines" role="switch" aria-checked="false">全部星座连线<i></i></button>
        <button data-option="grid" role="switch" aria-checked="false">地平坐标网<i></i></button>
        <button data-option="scenery" role="switch" aria-checked="true">地景与倒影<i></i></button>
        <button data-option="motion" role="switch" aria-checked="true">星光与水波动画<i></i></button>
      </div>
      <label class="intensity">银河亮度<input id="intensity" type="range" min="0" max="1.6" value="1" step=".05" aria-label="银河亮度"></label>
      <div class="actionlist">
        <button id="clean">@@icon/eye-off@@纯净观星 <kbd>H</kbd></button>
        <button id="wallpaper">@@icon/photo@@保存无标注壁纸</button>
        <button id="how">@@icon/help@@操作与数据来源</button>
      </div>
    </div>
  </section>
  <section class="sheet" id="about" role="dialog" aria-labelledby="aTitle" hidden>
    <div class="hd"><h2 id="aTitle">观星手册</h2><button class="close" aria-label="关闭">@@icon/x@@</button></div>
    <div class="scroll copy">
     <h3>从这里开始</h3>
     <p>点地球仪左上角的 ASTERRA 标志可重播片头。按 Esc 或点“跳过片头”可直接选址。</p>
     <p>拖动地球旋转，点选地表任意位置或城市名。滚轮或双指缩放，准星回到观测地。按 / 搜索城市或输入十进制度数，例如 30.66, 104.06。星空左上方的地球按钮可返回选址。</p>
     <p>点日期可切换当地季节、日期，或跳到当地今晚。按观测地的日落日期计，午夜后会标为次日。点时间可输入时分、调整播放速度。赤道使用北半球的月份分组。</p>
     <p>普通夜晚从日落延伸到日出。极昼、极夜以当地正午至次日正午为轴。太阳最低高度仍高于 −9° 时，为便于识星，画面会模拟暗空。点“模拟暗空”提示可寻找之后更暗的一夜。</p>
     <p>点击左下角的播放键可试听《星海序曲》。这段原创配乐时长 2 分 48 秒，取用 <a href="https://versilian-studios.com/vsco-community/" target="_blank" rel="noreferrer">Versilian Studios · VSCO 2 社区版</a> 的 CC0 乐器单音，加入合成音色和空间混响。扬声器控制入场配乐，按 M 可随时开关。</p>
     <p>指向星座、星点或它们之间的空隙，等连线亮起。单击或轻触锁定星座，再点空白处解除。用星座图鉴查找视野外的目标。</p>
     <p>拖动天空转向，滚轮或双指缩放。指南针转向所在半球的天极方向，取景框恢复推荐视野。纯净观星时，轻点画面即可返回。</p>
     <p>点右侧的双环图标观看星轨。每条弧线都按观测地过去一段时间的星位生成，终点为当前星位，最早追溯到时间轴起点。点“星轨”回到天极方向，点 × 返回之前的视野。</p>
     <p>打开显示设置中的“深空天体标记”，可以找大小麦哲伦云、银河中心和几处星云、星系。青色标记指示它们所在的方向。在北半球锁定大熊座，或在南半球锁定南十字座，可看到指向相应天极的虚线，前提是指极星和天极都在视野内。</p>
     <h3>快捷键</h3>
     <p>方向键转向，＋ 和 − 缩放。空格播放，G 打开图鉴，L 切换连线，T 观看星轨，M 切换声音，F 全屏，H 隐藏界面，R 复位，E 返回地球仪，S 保存星图，Esc 退出当前操作。</p>
     <h3>地球与时间</h3>
     <p>地球底图取自 NASA Earth Observatory 和 Reto Stöckli 的 <a href="https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/" target="_blank" rel="noreferrer">Blue Marble</a>，夜灯取自 NASA / Suomi NPP VIIRS 的 <a href="https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/" target="_blank" rel="noreferrer">Black Marble 2016</a>。云层、地表凹凸与水陆图取自 <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noreferrer">Solar System Scope</a>，依 <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a> 缩放、提取亮度与地形数据。地球仪上的光照、云层和轨道是艺术效果，未同步实时天气或昼夜。</p>
     <p>地点库据 <a href="https://www.geonames.org/export/" target="_blank" rel="noreferrer">GeoNames</a> 整理，已筛选、翻译并补充部分地点，沿用 <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>。选城市使用城市时区，点地球使用落点坐标，附近城市仅作方位参考。坐标时区使用 <a href="https://github.com/photostructure/tz-lookup" target="_blank" rel="noreferrer">tz-lookup</a> 离线索引估算，边界、海岛与海上可能存在偏差。数据参考 <a href="https://github.com/evansiroky/timezone-boundary-builder" target="_blank" rel="noreferrer">Timezone Boundary Builder</a> 及 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap 贡献者</a>。中国大陆使用北京时间，北极点使用 UTC，南极点使用新西兰时间。</p>
     <h3>星图如何绘制</h3>
     <p>采用 <a href="https://github.com/brettonw/YaleBrightStarCatalog" target="_blank" rel="noreferrer">耶鲁亮星表 BSC5</a> 的 9,096 条记录，用 J2000 赤道坐标、岁差、当地恒星时和观测地经纬度换算地平坐标。时区和夏令时按浏览器内置规则计算。日出日落参考<a href="https://aa.usno.navy.mil/faq/sun_approx" target="_blank" rel="noreferrer">美国海军天文台的近似太阳坐标算法</a>，按开阔地平线估算。</p>
     <p>星座连线改编自 Marc van der Sluys 的 <a href="https://github.com/MarcvdSluys/ConstellationLines" target="_blank" rel="noreferrer">ConstellationLines</a>，采用 <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>，去除了重复线段，并调整了个别多星系统的端点。连线帮助辨认图形，<a href="https://www.iau.org/IAU/Astronomy-FAQs/Constellations.aspx" target="_blank" rel="noreferrer">国际天文学联合会</a>以天区边界定义星座。</p>
     <p>中文名称参考香港太空馆的<a href="https://hk.space.museum/sc/web/spm/resources/teachers-corner/constellations-and-myths/glossary-of-bright-stars.html" target="_blank" rel="noreferrer">亮星表</a>和<a href="https://hk.space.museum/sc/web/spm/resources/teachers-corner/constellations-and-myths/glossary-of-western-constellations.html" target="_blank" rel="noreferrer">星座表</a>等资料。星色、明暗和银河尘带经过艺术处理，银河按银道坐标定位。山、水和聚落均为示意地景，与当地实景有别。</p>
     <p>深空天体的参考方向依据 <a href="https://simbad.cds.unistra.fr/simbad/" target="_blank" rel="noreferrer">SIMBAD</a>、<a href="https://science.nasa.gov/asset/hubble/carina-nebula-details-great-clouds/" target="_blank" rel="noreferrer">哈勃</a>和<a href="https://chandra.si.edu/photo/2026/csc/" target="_blank" rel="noreferrer">钱德拉</a>等公开资料。银河的细碎星光为模拟纹理，星团、星云没有逐一还原。</p>
     <p>按晴朗暗空模拟，忽略月光、光污染与天气。未绘制月亮、行星和人造卫星，未逐星修正自行、大气折射或变星光变。</p>
    </div>
  </section>
  <div id="toast" role="status"></div>
  <div id="loading" aria-label="正在绘制星空"><canvas id="earlySky" aria-hidden="true"></canvas><span class="dawn"></span><span class="loadError"></span></div>
@@file/opening/film.html@@
  <noscript>请用启用了 JavaScript 的浏览器打开星图。</noscript>
</main>
<!--
ASTERRA · 星临 — https://github.com/liuleionline/asterra
Original project code and artwork, copyright (c) 2026 liuleionline.
Data derived from Hoffleit & Warren, The Bright Star Catalogue, 5th Revised Edition (1991).
BSC5 JSON preparation, copyright (c) 2016 Bretton Wade.
Tabler Icons, copyright (c) 2020-2026 Paweł Kuna and contributors.
The original project code, the BSC5 JSON preparation and Tabler Icons use the MIT License.
Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
Additional sources and their separate terms
ConstellationLines, copyright (c) 2005-2026 Marc van der Sluys. CC BY 4.0. Deduplicated and adjusted for unresolved stars.
https://github.com/MarcvdSluys/ConstellationLines  https://doi.org/10.5281/zenodo.10397192
GeoNames city data (translated, filtered and supplemented) and Solar System Scope textures (resampled and repacked) use CC BY 4.0.
https://www.geonames.org/export/  https://www.solarsystemscope.com/textures/  https://creativecommons.org/licenses/by/4.0/
Earth imagery from NASA Earth Observatory, Reto Stöckli and the Suomi NPP VIIRS team. See 观星手册 for source links.
VSCO 2 Community Edition samples and the tz-lookup library are CC0. https://creativecommons.org/publicdomain/zero/1.0/
Boundary data from Timezone Boundary Builder and © OpenStreetMap contributors. Derived lookup data available under ODbL 1.0.
https://www.openstreetmap.org/copyright  https://opendatacommons.org/licenses/odbl/1-0/
https://github.com/liuleionline/asterra/blob/v1.0.0/THIRD_PARTY.md
-->
<script>
@@file/sound.js@@
(()=>{'use strict';
@@file/astro.js@@
@@file/data.js@@
@@file/gpu.js@@
@@file/portable.js@@
@@file/overlay.js@@
@@file/sky.js@@
@@file/panels.js@@
@@file/trails.js@@
@@file/input.js@@
@@file/planet.js@@
@@file/globe.js@@
@@file/opening/opening.js@@
launch();
})();
</script>
</body></html>
