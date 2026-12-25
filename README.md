# 密闭空间 · Sealed Room

本格推理网页游戏：六宗密封空间命案，玩家扮演失忆新特工 0-7，在 FEI 档案局终端里勘验三维现场、接线推理、结案评级，并逐步揭穿「无档访客」暗线与双层终局（含双结局抉择）。

视觉对标《接线疑云 The Operator》FDI 接线终端：磷光绿 CRT、OS 桌面窗口壳、ORACLE 内部检索、上级通讯/实时来电/监控墙。

## 在线游玩（GitHub Pages）

仓库已含预构建 playable 于 `docs/`（根目录 `index.html` + 相对 `assets/`）。

1. 推送本仓库到 GitHub。
2. Settings → Pages → Build and deployment → Source 选 **Deploy from a branch**，Branch 选 `main` / 目录选 `/docs`。
3. 保存后访问 `https://<user>.github.io/<repo>/` 即可游玩。

进入口令：**0-7**（开机认证区工牌已展示）。进度存浏览器 localStorage。

## 本地开发

```bash
npm install
npm run dev          # 平台全栈 dev（含服务端会话/校验）
```

纯前端离线构建（无需服务端，进度存 localStorage）：

```bash
npx vite build --config vite.offline.config.ts --outDir public/offline --emptyOutDir
# 产物 public/offline/offline.html + assets/，经静态服务器打开：
python3 -m http.server -d public/offline 8080
```

可选单文件构建（内联全部资源，体积大）：

```bash
npx vite build --config vite.offline.single.config.ts
```

## 玩法速览

- OS 桌面：案卷档案 / 内部检索 / 成就档案 / 人物卷宗 / 上级通讯 / 监控墙 / 新人指引；窗口可拖动/拉伸/最小化/最大化。
- 案件工作台：拆解滑杆由外到内错峰拆解 → 达门槛后勘验取证 → 线索本（类别+关键词搜索）→ 推理板（接线板证据 + choice/order + 笔记 + 提示）→ 五节点锁定结案 → 评级 S/A/B + 真相回放。
- 暗线：每案触发线索解锁 trace、结案解锁 memory；五案集齐解锁《撕碎卷宗》与第六案《屏幕前的人》；第六案通关后双结局抉择（闭环 / 逃出）。
- 跨案纠缠：每案一条跨案线索（01→02→03→04→05→01、06→01），集齐达成「揭穿准备」。
- 检索 ORACLE：调谐 62.0MHz 建立链路 → 自然语言提问 → 语义综合；越界触发告警与全屏 glitch。

## 目录结构

```
client/          React 前端（GamePage / OS 壳 / 三维 viewer / 离线入口）
server/          NestJS 后端（案件校验 / 会话 / 检索 / 成就 / 终局）
shared/          前后端共享类型
docs/            预构建 playable（GitHub Pages）
scripts/         辅助脚本
```

## 素材与许可

- 人物模型：Grab3D「Man Base Mesh」等，CC0（见 `client/src/assets/victims/LICENSE.txt`、`client/src/assets/car/victim-LICENSE.txt`）。
- PBR 贴图：Poly Haven，CC0（`client/src/assets/textures/LICENSE.txt`）。
- Three.js r180 及 GLTFLoader/BufferGeometryUtils：MIT（`client/src/assets/loaders/`、`client/src/assets/car/vendor/`）。
- 终端字体：Share Tech Mono / VT323，OFL（`client/src/assets/fonts/LICENSE.txt`）。

代码许可由仓库所有者自行指定。
