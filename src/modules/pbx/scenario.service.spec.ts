import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { ScenarioService } from './scenario.service.js';
import * as fs from 'fs';
import * as path from 'path';

// Mock fs 模块
jest.mock('fs');
const mockFs = fs as jest.Mocked<typeof fs>;

const idleScenario = JSON.stringify({
  name: 'idle',
  description: '空闲场景',
  duration: 9999,
  loop: false,
  peers: [
    { extension: '1001', name: '張三', status: 'idle' },
    { extension: '1002', name: '李四', status: 'offline' },
  ],
  timeline: [{ at: 0, curcall_in: null, curcall_out: null }],
});

const incomingCallScenario = JSON.stringify({
  name: 'incoming-call',
  description: '来电场景',
  duration: 30,
  loop: true,
  peers: [
    { extension: '1001', name: '張三', status: 'idle' },
    { extension: '1002', name: '李四', status: 'idle' },
  ],
  timeline: [
    { at: 0, peers: { '1001': 'idle' }, curcall_in: null },
    {
      at: 3,
      peers: { '1001': 'ringing' },
      curcall_in: {
        extension: '1001',
        calledNumber: '0912345678',
        duration: '00:00:00',
        status: '振鈴',
      },
    },
    {
      at: 6,
      peers: { '1001': 'in_call' },
      curcall_in: {
        extension: '1001',
        calledNumber: '0912345678',
        duration: '00:00:03',
        status: '通話中',
      },
    },
    { at: 25, peers: { '1001': 'idle' }, curcall_in: null },
  ],
});

describe('ScenarioService', () => {
  let service: ScenarioService;

  beforeEach(async () => {
    // Mock 文件系统
    mockFs.existsSync.mockReturnValue(true);
    mockFs.readdirSync.mockReturnValue([
      'idle.json' as any,
      'incoming-call.json' as any,
    ]);
    mockFs.readFileSync.mockImplementation((filePath: any) => {
      if (String(filePath).includes('idle.json')) return idleScenario;
      if (String(filePath).includes('incoming-call.json'))
        return incomingCallScenario;
      return '';
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScenarioService,
        {
          provide: ConfigService,
          useValue: { get: jest.fn().mockReturnValue('idle') },
        },
      ],
    }).compile();

    service = module.get<ScenarioService>(ScenarioService);
    service.onModuleInit();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('场景加载', () => {
    it('应加载所有 JSON 场景文件', () => {
      const scenarios = service.getAvailableScenarios();
      expect(scenarios).toContain('idle');
      expect(scenarios).toContain('incoming-call');
      expect(scenarios).toHaveLength(2);
    });

    it('场景目录不存在时不应报错', () => {
      mockFs.existsSync.mockReturnValue(false);

      const module2Service = new ScenarioService({
        get: jest.fn().mockReturnValue('idle'),
      } as any);
      expect(() => module2Service.onModuleInit()).not.toThrow();
    });
  });

  describe('场景切换', () => {
    it('应能切换到已有场景', () => {
      const result = service.setScenario('incoming-call');
      expect(result).toBe(true);
      expect(service.getCurrentScenarioName()).toBe('incoming-call');
    });

    it('切换到不存在的场景应返回 false', () => {
      const result = service.setScenario('not-exist');
      expect(result).toBe(false);
    });

    it('默认场景应为 idle', () => {
      expect(service.getCurrentScenarioName()).toBe('idle');
    });
  });

  describe('坐席状态', () => {
    it('idle 场景应返回默认坐席列表', () => {
      service.setScenario('idle');
      const peers = service.getCurrentPeers();

      expect(peers).toHaveLength(2);
      expect(peers[0]).toEqual({
        extension: '1001',
        name: '張三',
        status: 'idle',
      });
      expect(peers[1]).toEqual({
        extension: '1002',
        name: '李四',
        status: 'offline',
      });
    });

    it('incoming-call 场景初始时坐席应为 idle', () => {
      service.setScenario('incoming-call');
      const peers = service.getCurrentPeers();

      const peer1001 = peers.find((p) => p.extension === '1001');
      expect(peer1001?.status).toBe('idle');
    });
  });

  describe('通话状态', () => {
    it('idle 场景应无来电', () => {
      service.setScenario('idle');
      expect(service.getCurrentCallIn()).toBeNull();
    });

    it('idle 场景应无去电', () => {
      service.setScenario('idle');
      expect(service.getCurrentCallOut()).toBeNull();
    });

    it('incoming-call 场景初始时应无来电（at=0 节点）', () => {
      service.setScenario('incoming-call');
      expect(service.getCurrentCallIn()).toBeNull();
    });
  });

  describe('时间线推进', () => {
    it('时间线应随时间推进切换状态', () => {
      service.setScenario('incoming-call');

      // 手动设置场景开始时间为 5 秒前，此时应处于 at=3 的节点
      (service as any).scenarioStartTime = Date.now() - 5000;

      const callIn = service.getCurrentCallIn();
      expect(callIn).not.toBeNull();
      expect(callIn!.calledNumber).toBe('0912345678');
      expect(callIn!.status).toBe('振鈴');
    });

    it('时间线超过 at=6 时坐席应为 in_call', () => {
      service.setScenario('incoming-call');
      (service as any).scenarioStartTime = Date.now() - 10000;

      const peers = service.getCurrentPeers();
      const peer1001 = peers.find((p) => p.extension === '1001');
      expect(peer1001?.status).toBe('in_call');
    });

    it('loop 场景超过 duration 后应循环', () => {
      service.setScenario('incoming-call'); // duration=30, loop=true
      // 设置经过 33 秒（30+3），应等同于 at=3
      (service as any).scenarioStartTime = Date.now() - 33000;

      const callIn = service.getCurrentCallIn();
      expect(callIn).not.toBeNull();
      expect(callIn!.status).toBe('振鈴');
    });
  });
});
