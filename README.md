# 密闭空间 · Closed-Archive

本格推理游戏：《密闭空间》，玩家扮演失忆新特工0-7，在FEI档案局终端里勘验三维现场、接线推理、结案评级，并逐步揭穿最终真相。

## 在线游玩（GitHub Pages）

该游戏访问 `https://mmmmalo.github.io/Closed-Archive/` 即可直接在线游玩。

## 玩法速览

- OS 桌面：案卷档案 / 内部检索 / 成就档案 / 人物卷宗 / 上级通讯 / 监控墙 / 新人指引；窗口可拖动/拉伸/最小化/最大化。
- 案件工作台：拆解滑杆由外到内错峰拆解 → 达门槛后勘验取证 → 线索本（类别+关键词搜索）→ 推理板（接线板证据 + choice/order + 笔记 + 提示）→ 五节点锁定结案 → 评级 S/A/B + 真相回放。
- 暗线：每案触发线索解锁 trace、结案解锁 memory。
- 检索 ORACLE：调谐 62.0MHz 建立链路 → 自然语言提问 → 语义综合；越界触发告警与全屏 glitch。

## 目录结构

```
client/          React 前端（GamePage / OS 壳 / 三维 viewer / 离线入口）
server/          NestJS 后端（案件校验 / 会话 / 检索 / 成就 / 终局）
shared/          前后端共享类型
docs/            预构建 playable（GitHub Pages）
scripts/         辅助脚本
```
