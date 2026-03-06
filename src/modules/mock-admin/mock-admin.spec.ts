import { Test, TestingModule } from '@nestjs/testing';
import { MockAdminService } from './mock-admin.service.js';
import { MockAdminController } from './mock-admin.controller.js';
import { ScenarioService } from '../pbx/scenario.service.js';

describe('MockAdminService', () => {
  let service: MockAdminService;

  const mockScenarioService = {
    getCurrentScenarioName: jest.fn().mockReturnValue('idle'),
    getAvailableScenarios: jest.fn().mockReturnValue(['idle', 'incoming-call']),
    setScenario: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MockAdminService,
        { provide: ScenarioService, useValue: mockScenarioService },
      ],
    }).compile();

    service = module.get<MockAdminService>(MockAdminService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getStatus', () => {
    it('应返回当前场景和可用场景列表', () => {
      const status = service.getStatus();

      expect(status.currentScenario).toBe('idle');
      expect(status.availableScenarios).toEqual(['idle', 'incoming-call']);
      expect(status.totalRequests).toBe(0);
    });
  });

  describe('switchScenario', () => {
    it('切换成功应返回 success: true', () => {
      mockScenarioService.setScenario.mockReturnValue(true);

      const result = service.switchScenario('incoming-call');

      expect(result.success).toBe(true);
      expect(result.message).toContain('incoming-call');
    });

    it('切换失败应返回 success: false 和可用场景', () => {
      mockScenarioService.setScenario.mockReturnValue(false);

      const result = service.switchScenario('not-exist');

      expect(result.success).toBe(false);
      expect(result.message).toContain('not-exist');
      expect(result.message).toContain('idle');
    });
  });

  describe('请求日志', () => {
    it('应记录并返回请求日志', () => {
      service.addLog({
        timestamp: new Date().toISOString(),
        method: 'GET',
        url: '/modules/get_peer_status.php',
        statusCode: 200,
        duration: 3,
        scenario: 'idle',
      });

      const logs = service.getLogs();

      expect(logs).toHaveLength(1);
      expect(logs[0].url).toBe('/modules/get_peer_status.php');
    });

    it('日志应按倒序返回（最新在前）', () => {
      service.addLog({
        timestamp: '2026-01-01T00:00:00Z',
        method: 'GET',
        url: '/first',
        statusCode: 200,
        duration: 1,
        scenario: 'idle',
      });
      service.addLog({
        timestamp: '2026-01-01T00:00:01Z',
        method: 'GET',
        url: '/second',
        statusCode: 200,
        duration: 1,
        scenario: 'idle',
      });

      const logs = service.getLogs();

      expect(logs[0].url).toBe('/second');
      expect(logs[1].url).toBe('/first');
    });

    it('日志应限制最大条数（200 条）', () => {
      for (let i = 0; i < 210; i++) {
        service.addLog({
          timestamp: new Date().toISOString(),
          method: 'GET',
          url: `/request-${i}`,
          statusCode: 200,
          duration: 1,
          scenario: 'idle',
        });
      }

      // 内部最多 200 条，getLogs 默认返回 50 条
      const logs = service.getLogs(300);
      expect(logs.length).toBeLessThanOrEqual(200);
    });

    it('getLogs 应支持 limit 参数', () => {
      for (let i = 0; i < 10; i++) {
        service.addLog({
          timestamp: new Date().toISOString(),
          method: 'GET',
          url: `/request-${i}`,
          statusCode: 200,
          duration: 1,
          scenario: 'idle',
        });
      }

      const logs = service.getLogs(3);
      expect(logs).toHaveLength(3);
    });
  });
});

describe('MockAdminController', () => {
  let controller: MockAdminController;

  const mockService = {
    getStatus: jest.fn().mockReturnValue({
      currentScenario: 'idle',
      availableScenarios: ['idle', 'incoming-call'],
      totalRequests: 0,
    }),
    switchScenario: jest.fn().mockReturnValue({
      success: true,
      message: '已切换到场景: incoming-call',
    }),
    getLogs: jest.fn().mockReturnValue([]),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MockAdminController],
      providers: [{ provide: MockAdminService, useValue: mockService }],
    }).compile();

    controller = module.get<MockAdminController>(MockAdminController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /mock/status', () => {
    it('应返回 service 的状态', () => {
      const result = controller.getStatus();
      expect(result.currentScenario).toBe('idle');
      expect(mockService.getStatus).toHaveBeenCalled();
    });
  });

  describe('POST /mock/scenario', () => {
    it('应调用 service 切换场景', () => {
      controller.switchScenario('incoming-call');
      expect(mockService.switchScenario).toHaveBeenCalledWith('incoming-call');
    });
  });

  describe('GET /mock/logs', () => {
    it('应调用 service 获取日志', () => {
      controller.getLogs('20');
      expect(mockService.getLogs).toHaveBeenCalledWith(20);
    });

    it('不传 limit 时应默认 50', () => {
      controller.getLogs(undefined);
      expect(mockService.getLogs).toHaveBeenCalledWith(50);
    });
  });
});
