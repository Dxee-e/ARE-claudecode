/**
 * ARE 统一协议帧定义（本地副本）
 *
 * 与 monorepo 中 @are/protocol 保持一致。
 * 后续可发布为 npm 包替换此文件。
 */

import { createHash, randomBytes } from 'node:crypto';

// ─── 帧类型 ───────────────────────────────────────────────────────────────────

export type FrameType = 'register' | 'request' | 'stream' | 'system';

export interface Frame<T = any> {
  id: string;
  type: FrameType;
  from: string;
  to: string;
  agent_session_id: string;
  payload: T;
}

export interface RegisterPayload {
  role: 'im' | 'agent';
  name: string;
  capabilities?: string[];
}

export interface RequestPayload {
  text: string;
  message_type?: 'text' | 'image' | 'file' | 'mixed';
  metadata?: Record<string, any>;
}

export interface StreamPayload {
  chunk?: string;
  status: 'start' | 'chunk' | 'end' | 'error';
  error?: string;
  full_text?: string;
}

export interface SystemPayload {
  event: 'heartbeat' | 'error' | 'status' | 'disconnect';
  message?: string;
  data?: any;
}

// ─── 编解码 ────────────────────────────────────────────────────────────────────

export function encodeFrame(frame: Frame): string {
  return JSON.stringify(frame);
}

export function decodeFrame(raw: string): Frame {
  const parsed = JSON.parse(raw);
  if (!parsed.id || !parsed.type || !parsed.from || !parsed.to) {
    throw new Error(`Invalid frame: missing required fields`);
  }
  return parsed as Frame;
}

// ─── Hash 工具 ─────────────────────────────────────────────────────────────────

export function agentHash(projectId: string, sessionId: string): string {
  return createHash('sha256').update(`agent:${projectId}:${sessionId}`).digest('hex').slice(0, 16);
}

export function imHash(channelId: string, threadId: string): string {
  return createHash('sha256').update(`im:${channelId}:${threadId}`).digest('hex').slice(0, 16);
}

// ─── ID 生成 ───────────────────────────────────────────────────────────────────

export function frameId(): string {
  return randomBytes(4).toString('hex');
}

export function sessionId(): string {
  return randomBytes(8).toString('hex');
}
