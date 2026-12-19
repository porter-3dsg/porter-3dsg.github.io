# PORTER · ICLR 2027 项目页

这是一个独立的英文静态网站。浏览器端使用 Three.js 渲染预计算的 Replica Room 0，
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
  Paper 指向 OpenReview，arXiv 指向早期预印本。代码仓库未发布，当前的
  `span.pill.pending` 不包含链接。发布时将它改成指向新地址的 `a.pill`。
- `src/style.css`：排版、配色、响应式布局。Inter、Manrope 由 npm 打包到本地。
- `src/demo.ts`：任务切换、进度、物体信息和全屏。默认从 Cozy Reading → Welcome Guests
  的 52% 暂停帧开始。选择任务将上一个目标集合视为起始集合；再点同一任务可重播。
  Push = 旧集合减新集合，Pull 反之，Keep 为交集，不包含双方均在云端的物体。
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

如需在原作者工作空间重新生成点云与比较点，可在本目录执行
`node scripts/prepare-assets.mjs`。可选的两个位置参数依次为场景导出目录和实验 results 目录。
该脚本会覆盖本仓库里对应的生成文件，不会改动源仓库。

| 页面内容 | 来源 |
| --- | --- |
| 交互示例 | `../Porter_Viz_Paper/web/public/generated/room0`，45 个物体及 3 个预计算任务 |
| 方法与实验文字 | arXiv:2609.33258 的作者信息及本地实验结果；正式发布前以录用终稿核对 |
| 交互柱图 | `../Porter_CG/results/jitoma_tier3_residency/aggregate_oracle_dense_v2/aggregate_payload_byte_curves.csv` |
| Fig. 2 & 3 | [预印本 Fig. 2](https://arxiv.org/html/2609.33258v1/tier3_policy.svg) 与 [Fig. 3](https://arxiv.org/html/2609.33258v1/realworld_big_v1_cropped.png)，保存在 `public/`，可点击查看原图 |
| Fig. 4 | `../Porter_CG/results/agx_task_replay/agx_windows_comparison_large_fonts_v1/agx_local_objects.png` 原图 |

网页保留早期可视化导出的目标集合（manifest 中为 `porter_treib`，35% payload 预算），
只演示驻留变化，不在浏览器里运行新版 ISE 或测量网络。示例中 MiB 统计的是原始
`pcd_np` 和 `pcd_color_np`，不是网页压缩包、实机传输字节或进程 RAM。
背景去除了天花板；前景保留原点位数量及对应关系，显示坐标量化到毫米。
淡色几何只提供位置参考，不代表把点云保存在 anchor 中。
Room 0、Tier 3 和实机重放是三个独立场景/协议。

## 发布前

1. 核对终稿题名、作者顺序与单位、BibTeX、指标，以及 Replica 派生点云的公开分发许可。
2. 需要更换任务示例时，同步更新静态预览图 `public/scene/preview.webp`。
3. `npm run build` 后将 **dist 的内容** 部署到任意静态站点即可，例如 GitHub Pages。
   构建使用相对路径，允许站点部署在仓库名子路径下；不能双击 HTML 用 file:// 加载点云。
   停止开发服务器后，使用 `npm run preview` 可在同一端口检查构建产物。
4. 保留 `public/licenses/` 中 Three.js 和两款字体的许可。该仓库没有绑定远程或触发自动发布。
