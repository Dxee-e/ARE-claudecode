/**
 * Claude Code Session 管理器
 *
 * 管理多个 Claude Code 子进程实例。
 * 每个 session 对应一个独立的 Claude Code 进程，支持：
 * - 创建新 session
 * - 向已有 session 发送消息
 * - 关闭 session
 */

import { spawn, type ChildProcess } from 'node:child_process';
import { sessionId } from './protocol.js';

export interface ClaudeSession {
  id: string;
  process: ChildProcess | null;
  outputBuffer: string;
  createdAt: number;
  lastActivity: number;
}

export interface SessionManagerOptions {
  claudeCmd: string;
  workDir: string;
  onOutput: (sessionId: string, chunk: string) => void;
  onError: (sessionId: string, error: string) => void;
  onEnd: (sessionId: string) => void;
}

export class SessionManager {
  private sessions = new Map<string, ClaudeSession>();

  constructor(private opts: SessionManagerOptions) {}

  /**
   * 获取或创建 session
   */
  getOrCreate(sid: string): ClaudeSession {
    let session = this.sessions.get(sid);
    if (!session) {
      session = this.createSession(sid);
    }
    return session;
  }

  /**
   * 向 session 发送用户消息
   *
   * TODO: 实际实现需要通过 Hook stdin 将消息传给 Claude Code
   */
  sendMessage(sid: string, text: string): void {
    const session = this.getOrCreate(sid);
    session.lastActivity = Date.now();

    // TODO: 实际实现 — 通过 Hook 机制发送消息
    // session.process?.stdin?.write(JSON.stringify({ type: 'user_message', text }) + '\n');

    console.log(`[Session:${sid}] Message sent: ${text.slice(0, 50)}...`);

    // 模拟输出（占位）
    setTimeout(() => {
      this.opts.onOutput(sid, `[Claude placeholder] Echo: ${text}`);
      setTimeout(() => this.opts.onEnd(sid), 100);
    }, 200);
  }

  /**
   * 关闭指定 session
   */
  close(sid: string): void {
    const session = this.sessions.get(sid);
    if (session) {
      session.process?.kill();
      this.sessions.delete(sid);
      console.log(`[Session:${sid}] Closed`);
    }
  }

  /**
   * 关闭所有 session
   */
  closeAll(): void {
    for (const sid of this.sessions.keys()) {
      this.close(sid);
    }
  }

  /**
   * 活跃 session 数量
   */
  get size(): number {
    return this.sessions.size;
  }

  private createSession(sid: string): ClaudeSession {
    console.log(`[Session:${sid}] Creating...`);

    // TODO: 实际实现 — spawn Claude Code 进程
    //
    // const proc = spawn(this.opts.claudeCmd, [
    //   '--print',
    //   '--output-format', 'stream-json',
    //   '--dangerously-skip-permissions',
    // ], {
    //   cwd: this.opts.workDir,
    //   stdio: ['pipe', 'pipe', 'pipe'],
    //   env: { ...process.env, ARE_SESSION_ID: sid },
    // });
    //
    // proc.stdout?.on('data', (data: Buffer) => {
    //   this.opts.onOutput(sid, data.toString());
    // });
    //
    // proc.stderr?.on('data', (data: Buffer) => {
    //   this.opts.onError(sid, data.toString());
    // });
    //
    // proc.on('close', () => {
    //   this.opts.onEnd(sid);
    //   this.sessions.delete(sid);
    // });

    const session: ClaudeSession = {
      id: sid,
      process: null, // TODO: 替换为 proc
      outputBuffer: '',
      createdAt: Date.now(),
      lastActivity: Date.now(),
    };

    this.sessions.set(sid, session);
    return session;
  }
}
