import { Injectable } from '@nestjs/common';
import { RequestLogEntry, ScenarioConfig } from '../../common/types.js';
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

  /** 获取完整配置（全局 + 场景列表） */
  getConfig() {
    const scenarios: Record<string, ScenarioConfig> = {};
    for (const name of this.scenarioService.getAvailableScenarios()) {
      const cfg = this.scenarioService.getScenarioConfig(name);
      if (cfg) scenarios[name] = cfg;
    }
    return {
      global: this.scenarioService.getGlobalConfig(),
      currentScenario: this.scenarioService.getCurrentScenarioName(),
      scenarios,
    };
  }

  /** 获取指定场景配置 */
  getScenario(name: string): ScenarioConfig | null {
    return this.scenarioService.getScenarioConfig(name);
  }

  /** 更新指定场景配置 */
  updateScenario(name: string, config: ScenarioConfig) {
    const ok = this.scenarioService.updateScenario(name, config);
    if (ok) return { success: true, message: `场景 ${name} 已更新` };
    return { success: false, message: `未找到场景: ${name}` };
  }

  /** 新建场景 */
  createScenario(config: ScenarioConfig) {
    const ok = this.scenarioService.createScenario(config);
    if (ok) return { success: true, message: `场景 ${config.name} 已创建` };
    return { success: false, message: `场景 ${config.name} 已存在` };
  }

  /** 删除场景 */
  deleteScenario(name: string) {
    const ok = this.scenarioService.deleteScenario(name);
    if (ok) return { success: true, message: `场景 ${name} 已删除` };
    return { success: false, message: `无法删除场景 ${name}（不存在或为当前场景）` };
  }
}
