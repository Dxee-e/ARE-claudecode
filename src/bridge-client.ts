/**
 * Bridge WebSocket 客户端
 *
 * 连接到 ARE Core Bridge，处理 register / request / system 帧。
 * 自动重连。
 */

import WebSocket from 'ws';
import { encodeFrame, decodeFrame, frameId, type Frame, type StreamPayload, type RequestPayload } from './protocol.js';

export interface BridgeClientOptions {
  bridgeUrl: string;
  clientId: string;
  onRequest: (frame: Frame<RequestPayload>) => void;
  onSystem?: (frame: Frame) => void;
}

export class BridgeClient {
  private ws: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;

  constructor(private opts: BridgeClientOptions) {}

  connect(): void {
    this.ws = new WebSocket(this.opts.bridgeUrl);

    this.ws.on('open', () => {
      console.log(`[Bridge] Connected to ${this.opts.bridgeUrl}`);
      this.register();
      this.startHeartbeat();
    });

    this.ws.on('message', (data: Buffer) => {
      try {
        const frame = decodeFrame(data.toString());
        this.handleFrame(frame);
      } catch (err) {
        console.error('[Bridge] Frame decode error:', err);
      }
    });

    this.ws.on('close', () => {
      console.log('[Bridge] Disconnected');
      this.stopHeartbeat();
      this.scheduleReconnect();
    });

    this.ws.on('error', (err) => {
      console.error('[Bridge] Error:', err.message);
    });
  }

  sendFrame(frame: Frame): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(encodeFrame(frame));
    }
  }

  sendStream(requestId: string, to: string, agentSessionId: string, payload: StreamPayload): void {
    this.sendFrame({
      id: requestId,
      type: 'stream',
      from: this.opts.clientId,
      to,
      agent_session_id: agentSessionId,
      payload,
    });
  }

  disconnect(): void {
    this.stopHeartbeat();
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.ws?.close();
  }

  private register(): void {
    this.sendFrame({
      id: frameId(),
      type: 'register',
      from: this.opts.clientId,
      to: 'bridge',
      agent_session_id: '',
      payload: {
        role: 'agent',
        name: 'claude',
        capabilities: ['text', 'code', 'tool-use'],
      },
    });
  }

  private handleFrame(frame: Frame): void {
    switch (frame.type) {
      case 'request':
        this.opts.onRequest(frame as Frame<RequestPayload>);
        break;
      case 'system':
        this.opts.onSystem?.(frame);
        break;
      case 'stream':
        // agent 适配器一般不接收 stream，忽略
        break;
    }
  }

  private startHeartbeat(): void {
    this.heartbeatTimer = setInterval(() => {
      this.sendFrame({
        id: frameId(),
        type: 'system',
        from: this.opts.clientId,
        to: 'bridge',
        agent_session_id: '',
        payload: { event: 'heartbeat' },
      });
    }, 30_000);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, 3000);
  }
}
