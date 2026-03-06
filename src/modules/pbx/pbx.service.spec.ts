import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { PbxService } from './pbx.service.js';
import { ScenarioService } from './scenario.service.js';

describe('PbxService', () => {
  let service: PbxService;

  const mockScenarioService = {
    getCurrentPeers: jest.fn(),
    getCurrentCallIn: jest.fn(),
    getCurrentCallOut: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn().mockReturnValue(0), // responseDelay = 0
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PbxService,
        { provide: ScenarioService, useValue: mockScenarioService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<PbxService>(PbxService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getPeerStatus', () => {
    it('应返回包含坐席状态的 HTML', async () => {
      mockScenarioService.getCurrentPeers.mockReturnValue([
        { extension: '1001', name: '張三', status: 'idle' },
        { extension: '1002', name: '李四', status: 'in_call' },
      ]);

      const html = await service.getPeerStatus();

      expect(html).toContain('<table');
      expect(html).toContain('1001');
      expect(html).toContain('張三');
      expect(html).toContain('待機');
      expect(html).toContain('通話中');
    });
  });

  describe('getCurcallIn', () => {
    it('有来电时应返回通话表格', async () => {
      mockScenarioService.getCurrentCallIn.mockReturnValue({
        extension: '1001',
        calledNumber: '0912345678',
        duration: '00:01:00',
        status: '通話中',
      });

      const html = await service.getCurcallIn();

      expect(html).toContain('<table');
      expect(html).toContain('0912345678');
      expect(html).toContain('通話中');
    });

    it('无来电时应返回 "無任何通話記錄"', async () => {
      mockScenarioService.getCurrentCallIn.mockReturnValue(null);

      const html = await service.getCurcallIn();

      expect(html).toBe('無任何通話記錄');
    });
  });

  describe('getCurcallOut', () => {
    it('有去电时应返回通话表格', async () => {
      mockScenarioService.getCurrentCallOut.mockReturnValue({
        extension: '1002',
        calledNumber: '0987654321',
        duration: '00:02:30',
        status: '通話中',
      });

      const html = await service.getCurcallOut();

      expect(html).toContain('0987654321');
    });

    it('无去电时应返回 "無任何通話記錄"', async () => {
      mockScenarioService.getCurrentCallOut.mockReturnValue(null);

      const html = await service.getCurcallOut();

      expect(html).toBe('無任何通話記錄');
    });
  });

  describe('handleControler', () => {
    it('应返回 "OK"', async () => {
      const result = await service.handleControler('dial');
      expect(result).toBe('OK');
    });
  });

  describe('响应延迟', () => {
    it('配置延迟为 0 时应立即返回', async () => {
      mockConfigService.get.mockReturnValue(0);
      mockScenarioService.getCurrentPeers.mockReturnValue([]);

      const start = Date.now();
      await service.getPeerStatus();
      const elapsed = Date.now() - start;

      expect(elapsed).toBeLessThan(50);
    });
  });
});
