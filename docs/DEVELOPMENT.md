# 开发与测试

## 运行和构建

直接打开根目录的 `index.html`。这是已打包的成品，内嵌了所有运行资源。修改源码后用 Python 3.10+ 重新构建，构建过程只读取仓库内的文件。

```sh
python tools/build.py
python tools/build.py --check
```

第一条命令写入 `index.html`。第二条命令在内存中构建并比对文件，发现不一致会返回非零退出码。提交时请同时提交源码和更新后的成品。

## 从哪里开始改

| 目标 | 文件 |
| --- | --- |
| 页面、控件和观星手册 | `src/index.tpl`、`src/globe.tpl`、`src/style.css`、`src/globe.css` |
| 片头、晨光和标题 | `src/opening/`、`tools/identity.py` |
| 地球渲染、射线选址、镜头转场 | `src/planet.js`、`src/planet.frag`、`src/globe.js`、`src/journey.js` |
| 坐标、夜间时间轴、时区 | `src/astro.js`、`src/night.js`、`src/geo.js` |
| 星空与银河渲染 | `src/gpu.js`、`src/sky.glsl`、`src/stars.vert`、`src/stars.frag`、`src/portable.js` |
| 星座交互、标注和星轨 | `src/sky.js`、`src/overlay.js`、`src/input.js`、`src/trails.js` |
| 城市和星座检索 | `src/finder.js`、`src/panels.js`、`data/places.json` |
| 星表、星座名称、连线和故事 | `data/stars.data`、`data/names.json`、`data/segments.json`、`data/stories.txt` |
| 配乐与声音控制 | `src/sound.js`、`assets/overture.mp3` |

模板标记 `@@file/…@@` 递归引入 `src/` 下的文本，`@@icon/…@@` 引入 `assets/icons/` 的 SVG，`@@asset/…@@` 嵌入二进制资源。星表在构建时压缩为每条 14 字节的小端记录，读写布局见 `tools/build.py` 和 `src/data.js`。星座介绍使用三字符星座缩写作为键，每行一个星座。

## 测试

用 Node.js 18+ 执行数值测试，无需安装软件包。

```sh
node tests/astronomy.cjs
```

测试用独立的球面公式核对赤道坐标到地平坐标的换算，检查地球投影和反投影、当地日落日出时间、三种屏幕比例下的星座取景。程序会加载并执行仓库里的 `index.html`，请在可信版本中运行。

如需测试交互，在仓库根目录安装可选的 Playwright 和 Chromium。

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/browser.cjs
node tests/browser.cjs --mobile
node tests/browser.cjs --software
```

可设置环境变量 `BROWSER_CHANNEL` 为 `chrome` 或 `msedge`，使用已安装的对应浏览器。测试在禁网的浏览器上下文中打开本地文件，检查片头、跳过与重播、搜索、当地时间、图鉴、星轨和返回地球。`--mobile` 模拟触屏与减少动态效果，`--software` 禁用 WebGL。手动验证时还可检查悬停连线、全屏和保存 PNG。

## 可选素材工具

这些工具不参与默认构建。请分别进入各子目录运行。输出先留在当前子目录，确认效果后再更新 `assets/` 或 `data/` 中对应的文件。重新编码时，软件版本可能影响文件哈希。请保留[第三方来源与许可](../THIRD_PARTY.md)。

### 银河与地景

在 `extras/artwork/` 安装 NumPy 和 Pillow，运行以下命令生成银河、山地、海岸、高原与水面纹理。

```sh
python -m pip install numpy pillow
python galaxy.py
python horizon.py
python ocean.py
```

`horizon.py` 会为三张全景纹理写出同名的 `.dat` 地平线遮挡表。更新其中一张纹理时请同时更新对应的表。

### 星海序曲

进入 `extras/score/`，安装 NumPy，确保 FFmpeg 含 libmp3lame 并可从命令行调用。

```sh
python fetch_samples.py
python symphony.py
```

第一条命令从指定版本的 VSCO 2 Community Edition 下载 29 个 CC0 单音，并逐一校验 SHA-256。已有校验匹配的单音时可离线运行。第二条命令依据 48 小节的乐谱合成音轨，写入 `atlas.wav` 和 `overture.mp3`。`tonecheck.py` 还可单独查看各乐器的音高与包络。

### 地球与地点

进入 `extras/earth/`。`fetch_maps.py` 按 `sources.json` 下载 NASA、Solar System Scope 和 GeoNames 的原始文件。`maps.cjs` 依赖 sharp，输出四张 WebP。更新地点表的 `locations.py` 还依赖 Pillow 和 Windows 的简繁转换接口，因此这一步在 Windows 上运行。

```sh
python fetch_maps.py
npm install --no-save --package-lock=false sharp
node maps.cjs
python locations.py
```

GeoNames 会更新地点数据，重新下载后的结果可能与仓库快照不同。`sites.json` 包含一组人工校对的观测地。时区索引和星表使用仓库内的快照，具体来源见许可清单。
