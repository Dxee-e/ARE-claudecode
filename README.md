# ARE Claude Code Agent

AI Remote Everywhere 的 Claude Code Agent 适配器。

## 概述

独立进程，通过 WebSocket 连入 ARE Core Bridge，将统一协议帧翻译为 Claude Code 的 Hook 交互。

核心能力：
- **多 Session 管理** — 同时维护多个 Claude Code 实例
- **Hook 机制** — 利用 Claude Code 的 PreToolUse / PostToolUse / Notification Hook 拦截 I/O
- **流式转发** — 将 Claude Code 的输出实时转为 stream 帧发回 Bridge

## 架构

```
┌─────────────┐     WebSocket      ┌──────────────────┐
│  Core Bridge │ ◄──────────────► │  ARE-claudecode  │
│  (Router)    │   统一协议帧       │  (本项目)         │
└─────────────┘                    └────────┬─────────┘
                                            │ spawn / hook
                                   ┌────────▼─────────┐
                                   │  Claude Code ×N   │
                                   │  (子进程实例)      │
                                   └──────────────────┘
```

## 快速开始

```bash
# 安装依赖
pnpm install

# 配置环境变量
cp .env.example .env
# 编辑 .env 填入实际配置

# 开发模式
pnpm dev

# 构建
pnpm build && pnpm start
```

## 环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `ARE_BRIDGE_URL` | Bridge WebSocket 地址 | `ws://127.0.0.1:9100` |
| `ARE_CLIENT_ID` | 客户端注册 ID | `agent-claude-1` |
| `ARE_CLAUDE_CMD` | Claude Code 命令 | `claude` |
| `ARE_WORK_DIR` | 工作目录 | 当前目录 |
| `ARE_LOG_LEVEL` | 日志级别 | `info` |

## 协议

通过 `@are/protocol` 定义的统一帧格式与 Bridge 通信：
- `register` — 注册为 agent 角色
- `request` — 接收用户消息，驱动 Claude Code
- `stream` — 流式转发 Claude Code 输出
- `system` — 心跳、错误处理

## 许可

Apache 2.0
