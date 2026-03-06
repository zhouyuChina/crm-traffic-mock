import { Injectable } from '@nestjs/common';
import { RequestLogEntry } from '../../common/types.js';
import { ScenarioService } from '../pbx/scenario.service.js';

@Injectable()
export class MockAdminService {
  /** 请求日志（保留最近 200 条） */
  private requestLogs: RequestLogEntry[] = [];
  private readonly MAX_LOGS = 200;

  constructor(private readonly scenarioService: ScenarioService) {}

  /** 记录请求日志 */
  addLog(entry: RequestLogEntry) {
    this.requestLogs.push(entry);
    if (this.requestLogs.length > this.MAX_LOGS) {
      this.requestLogs.shift();
    }
  }

  /** 获取请求日志 */
  getLogs(limit = 50): RequestLogEntry[] {
    return this.requestLogs.slice(-limit).reverse();
  }

  /** 获取当前状态 */
  getStatus() {
    return {
      currentScenario: this.scenarioService.getCurrentScenarioName(),
      availableScenarios: this.scenarioService.getAvailableScenarios(),
      totalRequests: this.requestLogs.length,
    };
  }

  /** 切换场景 */
  switchScenario(name: string): { success: boolean; message: string } {
    const result = this.scenarioService.setScenario(name);
    if (result) {
      return { success: true, message: `已切换到场景: ${name}` };
    }
    const available = this.scenarioService.getAvailableScenarios();
    return {
      success: false,
      message: `未找到场景: ${name}，可用场景: ${available.join(', ')}`,
    };
  }
}
