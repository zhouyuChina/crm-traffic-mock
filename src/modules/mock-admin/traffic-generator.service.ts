import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class TrafficGeneratorService implements OnModuleDestroy {
  private timer: ReturnType<typeof setInterval> | null = null;
  private _running = false;
  private _intervalMs = 1000;
  private _requestCount = 0;

  /** 请求的接口列表 */
  private _endpoints = [
    '/modules/get_peer_status.php',
    '/modules/cc_monitor/get_curcall_in.php',
    '/modules/cc_monitor/get_curcall_out.php',
  ];

  constructor(private readonly configService: ConfigService) {}

  onModuleDestroy() {
    this.stop();
  }

  /** 启动流量生成 */
  start(intervalMs?: number) {
    if (this._running) return;
    if (intervalMs !== undefined) this._intervalMs = intervalMs;
    this._running = true;
    this._requestCount = 0;

    const port = this.configService.get<number>('port', 3001);
    const baseUrl = `http://localhost:${port}`;

    this.timer = setInterval(async () => {
      for (const endpoint of this._endpoints) {
        try {
          const url = `${baseUrl}${endpoint}`;
          const res = await fetch(url);
          this._requestCount++;
          console.log(`🚦 [${res.status}] ${endpoint}`);
        } catch (err) {
          console.error(`🚦 请求失败: ${endpoint}`, (err as Error).message);
        }
      }
    }, this._intervalMs);

    console.log(`🚦 流量生成器已启动: 每 ${this._intervalMs}ms 请求 ${this._endpoints.length} 个接口`);
  }

  /** 停止流量生成 */
  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this._running = false;
    console.log(`🛑 流量生成器已停止，共发送 ${this._requestCount} 个请求`);
  }

  /** 获取当前状态 */
  getStatus() {
    return {
      running: this._running,
      intervalMs: this._intervalMs,
      requestCount: this._requestCount,
      endpoints: this._endpoints,
    };
  }

  /** 更新配置 */
  updateConfig(opts: { intervalMs?: number; endpoints?: string[] }) {
    const wasRunning = this._running;
    if (wasRunning) this.stop();

    if (opts.intervalMs !== undefined) this._intervalMs = opts.intervalMs;
    if (opts.endpoints !== undefined) this._endpoints = opts.endpoints;

    if (wasRunning) this.start();
  }

  get running() {
    return this._running;
  }
}
