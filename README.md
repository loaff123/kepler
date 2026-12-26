# Kepler · Release lab

[Open Kepler · 在线体验](https://loaff123.github.io/kepler/)

**English** · Can an extra release tell similar oscillators apart? Click **Design next release**, compare the two predicted curves, then **Reveal observation**. The shaded window maximizes model disagreement over half a dimensionless time unit. White dots are simulated positions. The lower plot shows observed minus predicted displacement. The first observation is a shared warmup. Subsequent predictions are locked before new samples. Drag the mass or choose a preset. Select a different equation before revealing the observation. Play or Space toggles playback, Enter advances and R resets outside controls. Reset terminates a running worker.

Three buttons rerun five coverage decisions on selected seeds. The comparisons against grid use the saved results of the frozen offline experiment. Press Save run to export the current state. This is a laboratory for 924 candidate equations, with a finite support library. A spring is a visual representation of displacement across all five families, including the angular coordinate of a pendulum.

## Run and verify

Linux CPU, Node 24.24.0 and Python 3.12.16 standard libraries. No dependencies to install. Run from the project root. A clean rebuild takes roughly one minute. A current browser with Canvas, JavaScript and Blob workers can open dist/kepler/index.html directly. The archive dist/Kepler-Preview.zip has index.html at its root. For a local project path, run the final command and open http://127.0.0.1:8080/kepler/ . Stop with Ctrl+C.

```bash
node tests/core.mjs && node tests/random.mjs && node pilot.mjs
bash tests/reproduce.sh
python3 build.py
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Resume an interrupted campaign with `node campaign.mjs --resume && python3 analyze.py && python3 tests/check.py && python3 build.py`. The frozen manifest prevents reuse after protocol changes. Full reproduction reruns all shards. experiments/decisions.csv has one row per budget, system and policy. experiments/independent contains raw records. The saved SHA-256 comparison targets the pinned runtimes. Optional `bash tests/reproduce.sh --browser` adds a local fixture using system PyQt5 with QtDesigner, QtTest and Slicer 5.12.4's Qt WebEngine 5.15.2 designer widget, at 1310×1024 and 390×844. Its software Chromium 83 checks keyboard controls, accessible names, download contents and interaction. Real mobile hardware and screen readers are untested.

```mermaid
flowchart TD
  A[Bounded actions] --> P[Sensor]
  S[Hidden system] --> P
  P --> O[Positions]
  O --> F[Sparse grid fit]
  F --> D[Next release]
  D --> L[Lock prediction]
  L --> P
  S --> T[Separate holdout]
  F --> E[Final scorer]
  T --> E
```

See [report](REPORT.md), [protocol](FREEZE.md), [references and scope](DESIGN.md) and [rights](NOTICE.txt). Uniform random had the lowest observed mean prediction error at five releases. Coverage improved over disagreement but trailed grid. All figures refer to synthetic data. No prior Five Experiment Lab files were available in the authorized workspace.

## 中文

先点“设计下一次释放”，比较两条预测线，再点“揭示观测”。阴影表示分歧最大的半个无量纲时间单位，白点来自模拟观测，下方是残差。可拖动质量块或用滑块指定初值。空格暂停，回车继续，R 重置。三个案例在浏览器重算覆盖策略，与单独保存的网格实验结果比较。模型只在 924 个候选方程中选择。300 个独立系统上，覆盖策略平均误差低于纯分歧策略，高于固定网格和均匀随机。实验包含拒答和库外系统。第一版随机数偏差已记录，正式结果使用新种子。

使用 Node 24.24.0 与 Python 3.12.16，无额外安装。在项目根目录执行下列快速验证、完整重建及静态构建命令，随后打开 dist/kepler/index.html。中断后使用上文的分片续跑命令。原始记录在 experiments/independent，决策表在 experiments/decisions.csv。浏览器测试另需上文列出的 Qt 环境。

```bash
node tests/core.mjs && node tests/random.mjs && node pilot.mjs
bash tests/reproduce.sh
python3 build.py
```
