# 操作说明

以下命令从工作仓库根目录执行，`python`须为已安装Pillow与numpy的解释器。脚本也可用绝对路径运行；资源相对脚本定位，不依赖当前目录。全局 `--palette`、`--overrides`、`--font` 参数放在子命令**之前**。中文字体自动寻找Windows微软雅黑、Linux Noto Sans CJK或macOS苹方；没有时需传入自有字体，不悄悄生成方框字。

## 公开仓库与本地草稿

公开索引启用 final_only，仅接受已确认的定稿。将下方转换结果保存在 work/，试作归档用 --library work/library/index.json。通过检查并确认后，把 pattern.json、pattern.png、preview.png 复制到 library/finished/ 下以作品 ID 命名的目录，再使用下方 record 命令。后文的待审和历史功能适用于独立工作库。

## 图片转图纸

```powershell
python skills/bead-patterns/scripts/bead.py convert input.png --size 40 --max-colors 8 --outline none --title "我的图纸" --id my-pattern-v1 --out work/my-pattern-v1/pattern.json
python skills/bead-patterns/scripts/bead.py validate work/my-pattern-v1/pattern.json --report work/my-pattern-v1/report.json
python skills/bead-patterns/scripts/bead.py render work/my-pattern-v1/pattern.json --out work/my-pattern-v1/pattern.png --preview work/my-pattern-v1/preview.png
```

`convert`总会保存可修改矩阵和初稿检查结果，返回成功表示转换完成，不表示适合交付；其中 `passed` 是机器检查结果，`validate` 不通过则退出码2。`render`只在检查通过时输出最终图。`render --draft`可生成显著标有“草图”的图片；非法色号或破损矩阵连草图也拒绝。

常用转换参数：

| 参数 | 含义 |
| --- | --- |
| `--pixel-art` | 已有像素画最近邻采样，保留硬边 |
| `--alpha-threshold 128` | 1–255；低于阈值留空 |
| `--outline dark --outline-code H6` | 在原形外侧空格增加一格四邻接描边，预留一圈空间，计入预算 |
| `--outline none` | 不新增描边；不自动去掉原图中已有线条 |
| `--allow-codes H2,H6,E18,B25` | 限定可用色号，可用于用户现有豆子库存 |
| `--crop X Y W H` | 原图像素坐标裁剪，左上为0；不含图例或截图界面 |
| `--remove-bg "#FFFFFF" --bg-tolerance 16` | 仅从边缘去掉相近底色，先人工确认不侵蚀白色主体 |
| `--keep-largest` | 显式删除最大四邻接组件之外的格子，记录删除数；只用于确认是背景残渣的情形 |

普通图片缩小后仍需重整色块与五官；工具不自动完成角色语义、背景分割或姿势迁移。

## 矩阵格式

```json
{
  "schema": "bead-pattern/v1",
  "id": "tiny-v1",
  "title": "小图示例",
  "n": 3,
  "palette": {"id":"mard-221-community","version":"1.0.0"},
  "max_colors": 3,
  "outline": "none",
  "piece_mode": "single",
  "grid": [[null,"H6",null],["H6","H2","H6"],[null,"E18",null]]
}
```

`grid[行][列]`从左到右、从上到下。JSON数组索引从0开始；检查报告坐标和布局契约从1开始。ID用稳定的主题与版本，例如`bouquet-cat-40-v1`。不同矩阵不可用同ID覆盖历史。`piece_mode:separate`仅用于明确独立多件，并要求非空的 `separate_pieces_reason`。

本模板的格数为1–300；高分辨率导出限制总像素，避免产生难以打开的巨图。默认56px/格，`render --cell 40`可降低大图尺寸，最低36。导出不会改变图纸的n×n格数。

## 参考图纸采样与锁定

```powershell
python skills/bead-patterns/scripts/bead.py sample-grid reference.png --size 40 --box 100 200 1600 1600 --mask occupied.json --max-colors 12 --out work/reference/pattern.json
```

`--box`是网格外边界的原图像素 `[左,上,宽,高]`，不是主体边界；`occupied.json`为n×n布尔矩阵，白豆true、空格false。每格至少6像素，色号必须可辨；此命令只采样主色，不识别文字，不自动推断白色占格。输出标记需要人工复核。

新图的可选布局契约：

```json
{
  "layout_contract": {
    "reference_pattern": "../reference/pattern.json",
    "editable_regions": [[9,2,24,10]],
    "locked_cells": [[14,13],[14,27],[17,20]]
  }
}
```

可改矩形为从1开始的 `[列,行,宽,高]`，例如发型区；矩形以外必须保持参考图**占格轮廓**。空的可改区锁住所有占格。`locked_cells`为从1开始的 `[行,列]`，保留参考色号，即使在可改区也不能修改。五官位置需要改色但不能移动时，人工保持位置并只锁确实需保留的格子，别错误锁死必须变的肤色。合同只检查明确写下的内容，不证明视觉风格完全一致。

局部修订按 REV-01 使用上一版的 `reference_pattern` 和本轮的 `editable_regions`，并在同一 `layout_contract` 中加入 `"lock_outside_colors": true`。这样区外每格的色号与空格都必须和底稿一致，任何差异都会阻止正式导出。多处独立修改可分别列出紧凑矩形。

## 模板、色板与归档

需要整张高清 PNG 为正方形时，在矩阵顶层设置 `"chart_aspect": "1:1"` 后运行 `render`。每格仍为正方形，底部用豆清单按纸宽分栏。

```powershell
python skills/bead-patterns/scripts/bead.py template --size 52 --out templates/blank-52.png
python skills/bead-patterns/scripts/bead.py palette-chart --out palettes/mard-221-reference.png
python skills/bead-patterns/scripts/bead.py record library/finished/my-pattern-v1/pattern.json --chart library/finished/my-pattern-v1/pattern.png --preview library/finished/my-pattern-v1/preview.png --library library/index.json --feedback accepted
```

`record`验证矩阵、图纸与预览的对应关系，文件须位于该工作仓库内。索引仅存相对路径与元数据，不复制用户原图。通过校验的无草图标识 PNG 才能作为最终图归档。默认反馈为 `unreviewed`，用户指定暂存旧稿时记为 `saved`，作品库显示「已暂存」。用户认可定稿后记为 `accepted`，要求返工记为 `needs-revision`，决定不收录记为 `not-selected`。不收录的版本留作历史，从当前图集、预览和交付包中撤下。只更新反馈时可直接编辑索引的对应条目。改动矩阵时使用新版本 ID。

完整校验输出内的 `passed` 仅指机器检查；`manual_checks`仍需执行。人工看图的结论存入矩阵 `review_notes` 与案例记录中。

## 作品库页面

图纸的五格线用深芯浅边绘制。用豆表按粒数降序，同量按色号的字母与数字排序。在仓库根目录运行 `python skills/bead-patterns/scripts/reprint_gallery.py` 可以给旧图重排版。脚本从原色号矩阵渲染，把新版下载图放在 `library/prints/` 并更新索引中的 `print_chart`。原版 PNG、历史审阅记录和作品版本号保留不变。

完整解压作品库，双击 `index.html` 即可搜索、查看各色用量并下载原始 PNG。下载名带作品名、格数和版本。历史版本可以单独浏览。页面不需要账号或网络。

在带作品页的仓库中，`record` 和通过 `bead.write_json` 保存索引的反馈流程会刷新目录。手工编辑 `library/index.json` 后，可从仓库根目录运行第一条命令。第二条同时导出收藏用的完整作品库和仅含已确认定稿的作品库。

```powershell
python skills/bead-patterns/scripts/build_gallery.py
python skills/bead-patterns/scripts/build_gallery.py --archive ../bead-pattern-gallery.zip --approved-archive ../bead-pattern-gallery-approved.zip
```

完整包保留试作状态和历史版本。定稿包每款只选一张已确认图纸。新版待确认时，如需保留同款旧定稿，在新版索引条目中填写 `approved_fallback` 为旧版 ID。这样仍能在定稿包和新版详情中下载那张旧图。新版获确认后，定稿包会选新版。没有指定旧定稿的试作不会进入定稿包。

两个包都只带浏览页面、图标、显示和下载所需的数据、原始高清图纸及许可文件。私藏参考图、制作笔记、源矩阵和本机路径均不打包。Windows 工作仓库自带 `install-gallery-shortcut.ps1`，可为本机桌面建立指向首页的捧花小猫快捷方式，移动仓库后可再运行一次。

用户明确撤下一款时，可以在索引为它设置 `gallery_visibility` 为 `archive-only`。色号矩阵和反馈仍可在本地工作仓库追溯，作品页、离线完整包和定稿包都略去该条目。只需保留旧版对照的普通迭代继续使用原先的历史版本状态。

部署时把所选包的内容放在静态站点根目录或项目子目录，保留文件结构即可。公开站点可放在 GitHub Pages。想保留私人访问时可选择有登录保护的托管，并将保护范围设为全站，包括 PNG 文件。后续用新包同步站点。生成压缩包本身不会上传或发布文件。
