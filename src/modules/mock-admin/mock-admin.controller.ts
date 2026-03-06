import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { MockAdminService } from './mock-admin.service.js';

@Controller('mock')
export class MockAdminController {
  constructor(private readonly mockAdminService: MockAdminService) {}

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
}
