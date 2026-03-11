import { Controller, Get, Post, Put, Delete, Body, Query, Param, HttpException, HttpStatus } from '@nestjs/common';
import { MockAdminService } from './mock-admin.service.js';
import { TrafficGeneratorService } from './traffic-generator.service.js';

@Controller('mock')
export class MockAdminController {
  constructor(
    private readonly mockAdminService: MockAdminService,
    private readonly trafficGenerator: TrafficGeneratorService,
  ) {}

  /**
   * 获取当前 Mock 服务状态
   * GET /mock/status
   */
  @Get('status')
  getStatus() {
    return this.mockAdminService.getStatus();
  }

  /**
   * 切换场景
   * POST /mock/scenario  { "name": "incoming-call" }
   */
  @Post('scenario')
  switchScenario(@Body('name') name: string) {
    return this.mockAdminService.switchScenario(name);
  }

  /**
   * 查看请求日志
   * GET /mock/logs?limit=50
   */
  @Get('logs')
  getLogs(@Query('limit') limit?: string) {
    const n = limit ? parseInt(limit, 10) : 50;
    return this.mockAdminService.getLogs(n);
  }

  /**
   * 获取完整配置
   * GET /mock/config
   */
  @Get('config')
  getConfig() {
    return this.mockAdminService.getConfig();
  }

  /**
   * 获取指定场景配置
   * GET /mock/scenarios/:name
   */
  @Get('scenarios/:name')
  getScenario(@Param('name') name: string) {
    const scenario = this.mockAdminService.getScenario(name);
    if (!scenario) {
      throw new HttpException(`未找到场景: ${name}`, HttpStatus.NOT_FOUND);
    }
    return scenario;
  }

  /**
   * 更新指定场景配置
   * PUT /mock/scenarios/:name
   */
  @Put('scenarios/:name')
  updateScenario(@Param('name') name: string, @Body() config: Record<string, any>) {
    return this.mockAdminService.updateScenario(name, config as any);
  }

  /**
   * 新建场景
   * POST /mock/scenarios
   */
  @Post('scenarios')
  createScenario(@Body() config: Record<string, any>) {
    return this.mockAdminService.createScenario(config as any);
  }

  /**
   * 删除场景
   * DELETE /mock/scenarios/:name
   */
  @Delete('scenarios/:name')
  deleteScenario(@Param('name') name: string) {
    return this.mockAdminService.deleteScenario(name);
  }

  /**
   * 获取流量生成器状态
   * GET /mock/traffic
   */
  @Get('traffic')
  getTrafficStatus() {
    return this.trafficGenerator.getStatus();
  }

  /**
   * 启动流量生成器
   * POST /mock/traffic/start  { "intervalMs": 1000 }
   */
  @Post('traffic/start')
  startTraffic(@Body('intervalMs') intervalMs?: number) {
    this.trafficGenerator.start(intervalMs);
    return this.trafficGenerator.getStatus();
  }

  /**
   * 停止流量生成器
   * POST /mock/traffic/stop
   */
  @Post('traffic/stop')
  stopTraffic() {
    this.trafficGenerator.stop();
    return this.trafficGenerator.getStatus();
  }

  /**
   * 更新流量生成器配置
   * PUT /mock/traffic  { "intervalMs": 500, "endpoints": [...] }
   */
  @Put('traffic')
  updateTraffic(@Body() opts: Record<string, any>) {
    this.trafficGenerator.updateConfig(opts);
    return this.trafficGenerator.getStatus();
  }
}
