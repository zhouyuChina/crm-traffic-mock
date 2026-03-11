import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ScenarioConfig,
  PeerInfo,
  CallInfo,
  TimelineNode,
} from '../../common/types.js';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class ScenarioService implements OnModuleInit {
  /** 所有已加载的场景 */
  private scenarios = new Map<string, ScenarioConfig>();

  /** 当前激活的场景名 */
  private currentScenarioName = 'idle';

  /** 场景开始时间 */
  private scenarioStartTime: number = Date.now();

  constructor(private configService: ConfigService) {}

  onModuleInit() {
    this.loadScenarios();
    const defaultScenario = this.configService.get<string>(
      'mockScenario',
      'idle',
    );
    this.setScenario(defaultScenario);
  }

  /** 加载 mock-data/scenarios 目录下的所有 JSON 场景文件 */
  private loadScenarios() {
    const scenariosDir = path.resolve(process.cwd(), 'mock-data', 'scenarios');

    if (!fs.existsSync(scenariosDir)) {
      console.warn(`⚠️  场景目录不存在: ${scenariosDir}`);
      return;
    }

    const files = fs.readdirSync(scenariosDir).filter((f) => f.endsWith('.json'));

    for (const file of files) {
      const filePath = path.join(scenariosDir, file);
      const content = fs.readFileSync(filePath, 'utf-8');
      const scenario: ScenarioConfig = JSON.parse(content);
      this.scenarios.set(scenario.name, scenario);
      console.log(`📋 已加载场景: ${scenario.name} (${scenario.description})`);
    }
  }

  /** 切换到指定场景 */
  setScenario(name: string): boolean {
    if (!this.scenarios.has(name)) {
      console.warn(`⚠️  未找到场景: ${name}`);
      return false;
    }
    this.currentScenarioName = name;
    this.scenarioStartTime = Date.now();
    console.log(`🔄 切换场景: ${name}`);
    return true;
  }

  /** 获取当前场景名 */
  getCurrentScenarioName(): string {
    return this.currentScenarioName;
  }

  /** 获取所有可用场景 */
  getAvailableScenarios(): string[] {
    return Array.from(this.scenarios.keys());
  }

  /** 获取指定场景的完整配置 */
  getScenarioConfig(name: string): ScenarioConfig | null {
    return this.scenarios.get(name) ?? null;
  }

  /** 更新指定场景配置 */
  updateScenario(name: string, config: ScenarioConfig): boolean {
    if (!this.scenarios.has(name)) return false;
    this.scenarios.set(name, config);
    // 如果更新的是当前场景，重置计时器
    if (this.currentScenarioName === name) {
      this.scenarioStartTime = Date.now();
    }
    return true;
  }

  /** 新建场景 */
  createScenario(config: ScenarioConfig): boolean {
    if (this.scenarios.has(config.name)) return false;
    this.scenarios.set(config.name, config);
    return true;
  }

  /** 删除场景 */
  deleteScenario(name: string): boolean {
    if (!this.scenarios.has(name)) return false;
    if (this.currentScenarioName === name) return false; // 不允许删除当前场景
    this.scenarios.delete(name);
    return true;
  }

  /** 获取全局配置 */
  getGlobalConfig() {
    return {
      responseDelay: this.configService.get<number>('responseDelay', 0),
      logRequests: this.configService.get<boolean>('logRequests', true),
    };
  }

  /** 获取场景运行的经过秒数 */
  private getElapsedSeconds(): number {
    return (Date.now() - this.scenarioStartTime) / 1000;
  }

  /** 获取当前时间线节点（基于场景经过时间） */
  private getCurrentTimelineNode(): TimelineNode | null {
    const scenario = this.scenarios.get(this.currentScenarioName);
    if (!scenario || scenario.timeline.length === 0) return null;

    let elapsed = this.getElapsedSeconds();

    // 如果超过场景时长
    if (elapsed >= scenario.duration) {
      if (scenario.loop) {
        elapsed = elapsed % scenario.duration;
      } else {
        // 返回最后一个节点
        return scenario.timeline[scenario.timeline.length - 1];
      }
    }

    // 找到当前时间对应的节点（最后一个 at <= elapsed 的节点）
    let current: TimelineNode | null = null;
    for (const node of scenario.timeline) {
      if (node.at <= elapsed) {
        current = node;
      } else {
        break;
      }
    }

    return current;
  }

  /** 获取当前坐席列表（根据时间线覆盖状态） */
  getCurrentPeers(): PeerInfo[] {
    const scenario = this.scenarios.get(this.currentScenarioName);
    if (!scenario) return [];

    const peers = scenario.peers.map((p) => ({ ...p }));
    const node = this.getCurrentTimelineNode();

    if (node?.peers) {
      for (const peer of peers) {
        const override = node.peers[peer.extension];
        if (override) {
          peer.status = override;
        }
      }
    }

    return peers;
  }

  /** 获取当前来电信息 */
  getCurrentCallIn(): CallInfo | null {
    const node = this.getCurrentTimelineNode();
    if (!node || node.curcall_in === undefined) return null;
    return node.curcall_in;
  }

  /** 获取当前去电信息 */
  getCurrentCallOut(): CallInfo | null {
    const node = this.getCurrentTimelineNode();
    if (!node || node.curcall_out === undefined) return null;
    return node.curcall_out;
  }
}
