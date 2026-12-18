<section id="globe" aria-label="地球仪选址">
    <canvas id="space" aria-hidden="true"></canvas>
    <canvas id="premiereSky" aria-hidden="true"></canvas>
    <canvas id="planet" aria-hidden="true"></canvas>
    <canvas id="pins" tabindex="0" aria-label="点选地球表面或城市名。用方向键旋转，加减号缩放，按斜杠搜索，回车进入星空。"></canvas>
    <canvas id="filmInk" aria-hidden="true"></canvas>
    <div class="earthTools">
        <button type="button" class="brand atlasBrand" id="replayIntro" aria-label="重播片头 ASTERRA·星临" title="重播片头">@@lockup@@</button>
        <div class="earthMenu">
            <button id="finder" aria-label="搜索城市或经纬度" aria-haspopup="dialog" aria-expanded="false">@@icon/search@@<span>搜索城市或经纬度</span><kbd>/</kbd></button>
            <button id="handbook" class="tool" aria-label="观星手册" data-tip="观星手册" aria-haspopup="dialog" aria-expanded="false">@@icon/help@@</button>
            <button id="expand" class="tool" aria-pressed="false" aria-label="全屏" data-tip="全屏  F">@@icon/maximize@@@@icon/minimize@@</button>
        </div>
    </div>
    <div class="destination">
        <div id="from">
            <div class="station">@@icon/map-pin@@<span id="nation"></span><i></i><span id="roman"></span></div>
            <button id="cityButton" aria-haspopup="dialog" aria-expanded="false" aria-label="选择观测地点"><span id="destinationName"></span>@@icon/chevron-down@@</button>
            <div class="coords"><span id="latitude"></span><i></i><span id="longitude"></span></div>
        </div>
        <div class="departure">
            <button id="globeDate" aria-label="选择日期或季节" aria-haspopup="dialog" aria-expanded="false">@@icon/calendar@@<span></span>@@icon/chevron-down@@</button>
            <b></b>
            <button id="globeTime" aria-label="设置当地时间" aria-haspopup="dialog" aria-expanded="false">@@icon/clock@@<span></span>@@icon/chevron-down@@</button>
        </div>
        <div id="almanac"><span id="whenSeason"></span><i></i><span id="whenZone"></span></div>
        <button id="enter"><span>进入星空</span>@@icon/arrow-narrow-right@@</button>
        <button class="polar" id="polar" hidden></button>
    </div>
    <div class="worldRail">
        <button class="tool" id="earthIn" aria-label="放大地球" data-tip="放大  +">@@icon/plus@@</button>
        <b></b>
        <button class="tool" id="earthOut" aria-label="缩小地球" data-tip="缩小  −">@@icon/minus@@</button>
        <button class="tool" id="earthCenter" aria-label="定位观测地" data-tip="定位观测地  R">@@icon/focus-2@@</button>
    </div>
    <div class="earthBottom">
        <button class="score" id="listen" aria-label="播放星海序曲" aria-pressed="false">
            <span class="playScore">@@icon/player-play@@@@icon/player-pause@@</span>
            <span><strong>星海序曲</strong><small id="scoreState">进入时播放</small></span>
            <span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>
        </button>
        <button id="mute" aria-label="关闭入场配乐" class="tool" data-tip="关闭入场配乐  M" aria-pressed="true">@@icon/volume-off@@@@icon/volume@@</button>
    </div>
    <div class="directions">@@icon/hand-move@@<span>拖动旋转</span><i></i><span id="zoomLabel">滚轮缩放</span><i></i><span>点击地球选址</span></div>
    <div class="passage"></div>
</section>
