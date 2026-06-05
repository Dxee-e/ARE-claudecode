/**
 * Claude Code Hook 处理器
 *
 * Claude Code 支持以下 Hook 事件：
 * - PreToolUse   — 工具调用前，可拦截/修改
 * - PostToolUse  — 工具调用后，可后处理
 * - Notification — 通知事件
 *
 * Hook 通过 stdin 接收 JSON，通过 stdout 返回决策。
 *
 * 本模块提供 Hook 事件的解析和决策框架。
 * 实际集成时，需要在 Claude Code 的 settings.json 中配置 Hook 命令。
 */

// ─── Hook 事件类型 ─────────────────────────────────────────────────────────────

export interface HookEvent {
  /** Hook 类型 */
  hook_type: 'PreToolUse' | 'PostToolUse' | 'Notification';
  /** 会话 ID */
  session_id: string;
  /** 工具名称（PreToolUse / PostToolUse） */
  tool_name?: string;
  /** 工具输入（PreToolUse） */
  tool_input?: any;
  /** 工具输出（PostToolUse） */
  tool_output?: any;
  /** 通知消息（Notification） */
  message?: string;
}

export interface HookDecision {
  /** 是否阻止工具调用（仅 PreToolUse） */
  block?: boolean;
  /** 阻止原因 */
  reason?: string;
  /** 修改后的工具输入 */
  modified_input?: any;
}

// ─── Hook 处理器 ───────────────────────────────────────────────────────────────

export class HookHandler {
  /**
   * 处理 PreToolUse Hook
   *
   * 在工具调用前拦截，可以：
   * - 允许（返回 undefined）
   * - 阻止（返回 { block: true, reason: '...' }）
   * - 修改输入（返回 { modified_input: {...} }）
   */
  onPreToolUse(event: HookEvent): HookDecision | undefined {
    console.log(`[Hook] PreToolUse: ${event.tool_name} (session=${event.session_id})`);

    // TODO: 实现自定义拦截逻辑
    // 例如：阻止危险命令、修改参数等
    return undefined; // 允许
  }

  /**
   * 处理 PostToolUse Hook
   *
   * 在工具调用后处理输出，可以后处理或记录。
   */
  onPostToolUse(event: HookEvent): void {
    console.log(`[Hook] PostToolUse: ${event.tool_name} (session=${event.session_id})`);

    // TODO: 实现后处理逻辑
    // 例如：记录工具使用、提取关键信息等
  }

  /**
   * 处理 Notification Hook
   *
   * 接收 Claude Code 的通知事件。
   */
  onNotification(event: HookEvent): void {
    console.log(`[Hook] Notification: ${event.message} (session=${event.session_id})`);

    // TODO: 实现通知处理
    // 例如：转发到 IM、记录日志等
  }

  /**
   * 从 stdin JSON 解析并分发 Hook 事件
   */
  handleStdinInput(raw: string): HookDecision | undefined {
    try {
      const event: HookEvent = JSON.parse(raw);

      switch (event.hook_type) {
        case 'PreToolUse':
          return this.onPreToolUse(event);
        case 'PostToolUse':
          this.onPostToolUse(event);
          return undefined;
        case 'Notification':
          this.onNotification(event);
          return undefined;
        default:
          console.warn(`[Hook] Unknown hook type: ${(event as any).hook_type}`);
          return undefined;
      }
    } catch (err) {
      console.error('[Hook] Failed to parse stdin input:', err);
      return undefined;
    }
  }
}
