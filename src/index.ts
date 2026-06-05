#!/usr/bin/env node

/**
 * ARE Agent Claude Code — 入口
 *
 * 启动流程：
 * 1. 加载环境变量
 * 2. 初始化 Session 管理器和 Hook 处理器
 * 3. 连接 Core Bridge
 * 4. 等待 request 帧，驱动 Claude Code 处理
 */

import 'dotenv/config';
import { BridgeClient } from './bridge-client.js';
import { SessionManager } from './session-manager.js';
import { HookHandler } from './hook-handler.js';
import type { Frame, RequestPayload, StreamPayload } from './protocol.js';

const BRIDGE_URL = process.env.ARE_BRIDGE_URL ?? 'ws://127.0.0.1:9100';
const CLIENT_ID = process.env.ARE_CLIENT_ID ?? 'agent-claude-1';
const CLAUDE_CMD = process.env.ARE_CLAUDE_CMD ?? 'claude';
const WORK_DIR = process.env.ARE_WORK_DIR ?? process.cwd();

function main() {
  console.log('╔══════════════════════════════════════╗');
  console.log('║   ARE Claude Code Agent Adapter      ║');
  console.log('╚══════════════════════════════════════╝');
  console.log(`  Bridge:  ${BRIDGE_URL}`);
  console.log(`  Claude:  ${CLAUDE_CMD}`);
  console.log(`  WorkDir: ${WORK_DIR}`);
  console.log();

  // Hook 处理器
  const hookHandler = new HookHandler();

  // Session 管理器
  const sessionManager = new SessionManager({
    claudeCmd: CLAUDE_CMD,
    workDir: WORK_DIR,
    onOutput: (sid, chunk) => {
      // 流式输出 → stream chunk 帧
      const pendingFrame = pendingRequests.get(sid);
      if (pendingFrame) {
        bridge.sendStream(pendingFrame.id, pendingFrame.from, sid, {
          status: 'chunk',
          chunk,
        });
      }
    },
    onError: (sid, error) => {
      const pendingFrame = pendingRequests.get(sid);
      if (pendingFrame) {
        bridge.sendStream(pendingFrame.id, pendingFrame.from, sid, {
          status: 'error',
          error,
        });
        pendingRequests.delete(sid);
      }
    },
    onEnd: (sid) => {
      const pendingFrame = pendingRequests.get(sid);
      if (pendingFrame) {
        bridge.sendStream(pendingFrame.id, pendingFrame.from, sid, {
          status: 'end',
        });
        pendingRequests.delete(sid);
      }
    },
  });

  /** 等待响应的请求：sessionId → 原始 request 帧 */
  const pendingRequests = new Map<string, Frame<RequestPayload>>();

  // Bridge 客户端
  const bridge = new BridgeClient({
    bridgeUrl: BRIDGE_URL,
    clientId: CLIENT_ID,
    onRequest: (frame) => {
      const sid = frame.agent_session_id;
      console.log(`[Claude] Request: session=${sid}, from=${frame.from}`);
      console.log(`[Claude] Text: ${frame.payload.text.slice(0, 80)}...`);

      // 记录待响应请求
      pendingRequests.set(sid, frame);

      // 发送 stream start
      bridge.sendStream(frame.id, frame.from, sid, { status: 'start' });

      // 驱动 session 处理
      sessionManager.sendMessage(sid, frame.payload.text);
    },
    onSystem: (frame) => {
      const event = frame.payload.event;
      if (event === 'heartbeat') return;
      console.log(`[Claude] System: ${event} - ${frame.payload.message}`);
    },
  });

  bridge.connect();

  // 优雅退出
  process.on('SIGINT', () => {
    console.log('\n[Claude] Shutting down...');
    sessionManager.closeAll();
    bridge.disconnect();
    setTimeout(() => process.exit(0), 500);
  });
  process.on('SIGTERM', () => {
    sessionManager.closeAll();
    bridge.disconnect();
    setTimeout(() => process.exit(0), 500);
  });
}

main();
