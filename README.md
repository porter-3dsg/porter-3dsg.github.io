# PORTER · ICLR 2027 项目页

[项目主页](https://porter-3dsg.github.io/) · [算法与 Fig. 2 复现](https://github.com/porter-3dsg/porter-3dsg)

这是一个独立的中英文静态网站。浏览器端使用 Three.js 渲染预计算的 Replica Room 0，
不需要 Python、在线 LLM、模型权重、GPU 服务器或其他 PORTER 仓库。开发和构建使用 Node.js 20.19+ 或 22.12+。

## 本地预览

在本仓库根目录执行：

```bash
npm ci
npm run dev
```

打开 http://localhost:4187/ 。在 VS Code Remote 中转发服务器端口 4187 即可。
默认仅绑定服务器的 127.0.0.1，不对局域网开放。开发模式下，保存文件后浏览器自动更新。
若已在 screen 中启动，请不要重复运行。用 `screen -r porter_website_4187` 查看，
按 Ctrl+A 再按 D 离开并保留服务，按 Ctrl+C 停止服务。

## 内容与操作

- `index.html`：标题、作者与单位、论文链接、正文、实机结果、引用及搜索元数据。
  Paper 指向 OpenReview，arXiv 指向早期预印本，Code 指向算法仓库。
- Video 在页内播放 43.5 秒的项目介绍。点击后才加载 `public/porter-overview.mp4`
  和封面 `public/porter-overview.webp`，可下载 MP4，按 Esc 或点击遮罩关闭。
- `src/language.ts`：中英文切换及语言偏好。切换语言不会重置当前任务和图表滑块。
- `src/style.css`：排版、配色、响应式布局。Inter、Manrope 由 npm 打包到本地。
- `src/demo.ts`：任务切换、进度、物体信息和全屏。默认从 Cozy Reading → Art Display
  的 52% 暂停帧开始。选择任务将上一个目标集合视为起始集合；再点同一任务可重播。
  Push = 旧集合减新集合，Pull 反之，Keep 为交集，不包含双方均在云端的物体。
  默认切换时 Push 13、Pull 12、Keep 2；目标驻留数为 Keep + Pull，即 14。方法图随演示任务同步更新。
- `src/scene.ts`：点云、动态裁剪、标注、拾取。拖动旋转，点击物体查看详情，双指或
  全屏滚轮缩放。画布聚焦时可用左右箭头、+、-、Home。普通滚轮留给网页滚动。
  WebGL 2 或浏览器 gzip 解码不可用时显示预览图。
- `src/main.ts` 和 `src/data/compression.json`：Tier 3 的 0–100% 卸载比例滑块，
  步长 0.02 个百分点。可拖动、按左右键微调，或点刻度跳转。5,001 个采样点按
  连续相同的两位小数结果合并存储，不插值。数值为 25 个任务的 mRecall@3 均值与
  Keep-All 对应均值之比（%），不是绝对准确率；移除干扰项后可能超过 100%。

## 数据及复现

已包含渲染资源和实验数据，不依赖相邻仓库即可构建。可运行：

```bash
npm run check:data
npm run build
```

以下仅用于原作者工作空间，导出不会改动源仓库：

- 重新打包点云与比较曲线：`node scripts/prepare-assets.mjs`。两个可选参数依次为
  场景导出目录和实验 results 目录。此步骤不改动任务。
- 重新计算网站任务：在有 OpenCLIP 权重缓存的 `reshot` 环境里运行
  `HF_HUB_OFFLINE=1 OMP_NUM_THREADS=4 python scripts/prepare-tasks.py`。
  从 `../Porter_Viz_Paper/configs/room0_demo.json` 读取快照、配置及阅读和离开任务，
  Art Display 的五条需求定义在脚本中。沿用原有物体特征，仅在 CPU 上编码文本、
  运行 `../Porter` 的调度并导出 `src/data/tasks.json`。改动后运行 `npm run check:data`。

| 页面内容 | 来源 |
| --- | --- |
| 交互示例 | `../Porter_Viz_Paper/web/public/generated/room0` 的 45 个物体，三个任务另行预计算 |
| 方法与实验文字 | arXiv:2609.33258 的作者信息及本地实验结果；正式发布前以录用终稿核对 |
| 交互柱图 | `../Porter_CG/results/jitoma_tier3_residency/aggregate_oracle_dense_v2/aggregate_payload_byte_curves.csv` |
| Fig. 2 & 3 | [预印本 Fig. 2](https://arxiv.org/html/2609.33258v1/tier3_policy.svg) 与 [Fig. 3](https://arxiv.org/html/2609.33258v1/realworld_big_v1_cropped.png)，保存在 `public/`，可点击查看原图 |
| Fig. 4 | `../Porter_CG/results/agx_task_replay/agx_windows_comparison_large_fonts_v1/agx_local_objects.png` 原图 |

三个任务使用 `porter_treib_log_survival`，预算为完整 payload 字节数的 35%，
每条需求取 top-5，阈值 0.2。浏览器只重放驻留变化，不运行 ISE 或测量网络。调度按原始
`pcd_np` 和 `pcd_color_np` 的字节数计算，演示的计数和进度条按目标驻留物体数显示。
背景去除了天花板；前景保留原点位数量及对应关系，显示坐标量化到毫米。
淡色几何只提供位置参考，不代表把点云保存在 anchor 中。
Room 0、Tier 3 和实机重放是三个独立场景/协议。

## GitHub Pages 部署

在 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
向 `main` 推送后，[部署工作流](.github/workflows/pages.yml) 使用 Node.js 22 依次执行
`npm ci`、`npm run check:data` 和 `npm run build`，仅发布 `dist/` 的内容。
不要从仓库根目录直接发布：浏览器无法直接执行 TypeScript，点云和插图路径也会不正确。
可在 [Actions](https://github.com/porter-3dsg/porter-3dsg.github.io/actions/workflows/pages.yml)
查看日志，或选择 `main` 手动运行。

- 本地验证：构建后使用 `npm run preview -- --port 4188`，浏览器打开 http://localhost:4188/ 。
- 发布前核对终稿题名、作者顺序与单位、BibTeX、指标，以及 [Replica 派生点云的使用与分发条件](https://github.com/facebookresearch/Replica-Dataset/blob/main/LICENSE)。
- 更换任务示例时，同步更新静态预览图 `public/scene/preview.webp`。保留 `public/licenses/` 中 Three.js 和两款字体的许可。
