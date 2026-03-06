import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ScenarioService } from './scenario.service.js';
import { renderPeerStatus } from './templates/peer-status.template.js';
import { renderCurcall } from './templates/curcall.template.js';
import { renderControlerResult } from './templates/controler.template.js';

@Injectable()
export class PbxService {
  constructor(
    private readonly scenarioService: ScenarioService,
    private readonly configService: ConfigService,
  ) {}

  /** 获取配置的响应延迟 */
  private async applyDelay(): Promise<void> {
    const delay = this.configService.get<number>('responseDelay', 0);
    if (delay > 0) {
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  /** 生成坐席状态 HTML */
  async getPeerStatus(): Promise<string> {
    await this.applyDelay();
    const peers = this.scenarioService.getCurrentPeers();
    return renderPeerStatus(peers);
  }

  /** 生成当前来电 HTML */
  async getCurcallIn(): Promise<string> {
    await this.applyDelay();
    const call = this.scenarioService.getCurrentCallIn();
    return renderCurcall(call);
  }

  /** 生成当前去电 HTML */
  async getCurcallOut(): Promise<string> {
    await this.applyDelay();
    const call = this.scenarioService.getCurrentCallOut();
    return renderCurcall(call);
  }

  /** 处理通话控制操作 */
  async handleControler(action: string): Promise<string> {
    await this.applyDelay();
    return renderControlerResult(action || 'unknown', true);
  }
}
