# 素材与数据来源 · Credits

ASTERRA 的原创代码、图文、程序生成的银河与地景、配乐编排和混音采用 [MIT](LICENSE)。下列素材各自沿用原许可。打包到同一 HTML 中不会改变这些条款。重新发布相关素材时，请一并保留署名、来源链接、许可和改动说明。成品的「观星手册」和 HTML 注释也保留了主要出处。

## 星空

- **恒星数据**源自 D. Hoffleit 与 W. H. Warren Jr. 的 *The Bright Star Catalogue*, 5th Revised Edition (1991)。使用 [Bretton Wade 的 JSON 整理版](https://github.com/brettonw/YaleBrightStarCatalog)，Copyright © 2016 Bretton Wade，按 [MIT](https://github.com/brettonw/YaleBrightStarCatalog/blob/master/LICENSE) 分发。`data/stars.data` 摘取坐标、星等、色温和编号。打包时按 HR 编号储存，北冕座 T 使用宁静期亮度。
- **星座连线**来自 Marc van der Sluys 的 [ConstellationLines](https://github.com/MarcvdSluys/ConstellationLines)，Copyright © 2005–2026 Marc van der Sluys，[DOI 10.5281/zenodo.10397192](https://doi.org/10.5281/zenodo.10397192)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。`data/segments.json` 和生成的线段表采用 HR 编号，去除重复边并调整部分多星系统的端点。连线只用于识别图形。
- **中文名称**参考香港太空馆的[亮星表](https://hk.space.museum/sc/web/spm/resources/teachers-corner/constellations-and-myths/glossary-of-bright-stars.html)和[星座表](https://hk.space.museum/sc/web/spm/resources/teachers-corner/constellations-and-myths/glossary-of-western-constellations.html)。深空目标方向参考 [SIMBAD](https://simbad.cds.unistra.fr/simbad/)、[Hubble](https://science.nasa.gov/asset/hubble/carina-nebula-details-great-clouds/) 和 [Chandra](https://chandra.si.edu/photo/2026/csc/)。太阳位置计算参考 [USNO](https://aa.usno.navy.mil/faq/sun_approx)。

## 地球、地名与时间

- **日间底图**取自 NASA Earth Observatory 的 [Blue Marble Next Generation](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/)，Reto Stöckli, NASA Goddard Space Flight Center。`assets/ocean-day.webp` 由 8 月影像缩放、转码而成。
- **夜间灯光**取自 NASA Earth Observatory 的 [Black Marble 2016](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/)，NASA / Suomi NPP VIIRS。`assets/lights.webp` 从影像提取亮度并压缩。上述影像遵循 [NASA Earth Science 的使用说明](https://science.nasa.gov/earth/faq/)。NASA 未参与本项目。
- **云层与地表**取自 [Solar System Scope](https://www.solarsystemscope.com/textures/)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。云图转为灰度图 `assets/overcast.webp`，法线图与水陆反射图合成为 `assets/orography.webp`，水陆信息也用于粗略选择地景。原始文件地址见 [sources.json](extras/earth/sources.json)。
- **地点库**依据 [GeoNames](https://www.geonames.org/export/) 的 `cities15000` 编制，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 署名。`data/places.json` 包含筛选、转写、翻译、别名、排序权重和补充地点。GeoNames 的[数据来源说明](https://www.geonames.org/about.html)列出了各地数据提供者。
- **时区定位**采用 [@photostructure/tz-lookup](https://github.com/photostructure/tz-lookup) 的紧凑查询表，库本身使用 [CC0](https://creativecommons.org/publicdomain/zero/1.0/)。边界数据由 [Timezone Boundary Builder](https://github.com/evansiroky/timezone-boundary-builder) 基于 [© OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright) 等来源生成。拆分后的离线索引 [zone-index.dat](assets/zone-index.dat) 和[时区表](src/zone-names.json) 按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。两份数据均可单独下载。浏览器通过 Intl 计算选定日期的本地时间。

## 声音与界面

- **《星海序曲》**的单音乐器样本由 Versilian Studios 提供，取自 [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e)，[CC0](https://creativecommons.org/publicdomain/zero/1.0/)。[乐器清单](extras/score/instruments/notes.json)列出 29 个样本。项目对它们进行移调、剪辑、合成、混响和立体声混音。
- **界面图标**取自 [Tabler Icons](https://github.com/tabler/tabler-icons)，Copyright © 2020–2026 Paweł Kuna and contributors，[MIT](https://github.com/tabler/tabler-icons/blob/main/LICENSE)。[图标目录](assets/icons)保留选用的 SVG，调整了描边及辅助属性。ASTERRA 字标与星盘由项目单独绘制。

Bretton Wade 和 Paweł Kuna 的上述 MIT 授权均适用 [LICENSE](LICENSE) 中的许可正文及免责条款，版权归各自作者。截图和视频中的素材也保留相应署名。

The original application is MIT-licensed. The underlying data, textures, icons and samples retain the terms linked above. The derived timezone database is available in full under ODbL 1.0 as the two linked files. The running app does not download these resources.
