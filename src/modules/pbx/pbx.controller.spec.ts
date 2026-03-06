import { Test, TestingModule } from '@nestjs/testing';
import { PbxController } from './pbx.controller.js';
import { PbxService } from './pbx.service.js';

describe('PbxController', () => {
  let controller: PbxController;

  const mockPbxService = {
    getPeerStatus: jest.fn(),
    getCurcallIn: jest.fn(),
    getCurcallOut: jest.fn(),
    handleControler: jest.fn(),
  };

  const mockResponse = () => {
    const res: any = {};
    res.set = jest.fn().mockReturnValue(res);
    res.send = jest.fn().mockReturnValue(res);
    return res;
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PbxController],
      providers: [{ provide: PbxService, useValue: mockPbxService }],
    }).compile();

    controller = module.get<PbxController>(PbxController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /modules/get_peer_status.php', () => {
    it('应设置 Content-Type 为 text/html', async () => {
      const res = mockResponse();
      mockPbxService.getPeerStatus.mockResolvedValue('<table>...</table>');

      await controller.getPeerStatus(res);

      expect(res.set).toHaveBeenCalledWith(
        'Content-Type',
        'text/html; charset=utf-8',
      );
    });

    it('应返回 service 生成的 HTML', async () => {
      const res = mockResponse();
      const expectedHtml = '<table><tr><td>1001</td></tr></table>';
      mockPbxService.getPeerStatus.mockResolvedValue(expectedHtml);

      await controller.getPeerStatus(res);

      expect(res.send).toHaveBeenCalledWith(expectedHtml);
    });
  });

  describe('GET /modules/cc_monitor/get_curcall_in.php', () => {
    it('应设置 Content-Type 为 text/html', async () => {
      const res = mockResponse();
      mockPbxService.getCurcallIn.mockResolvedValue('無任何通話記錄');

      await controller.getCurcallIn(res);

      expect(res.set).toHaveBeenCalledWith(
        'Content-Type',
        'text/html; charset=utf-8',
      );
    });

    it('应返回 service 生成的 HTML', async () => {
      const res = mockResponse();
      mockPbxService.getCurcallIn.mockResolvedValue('無任何通話記錄');

      await controller.getCurcallIn(res);

      expect(res.send).toHaveBeenCalledWith('無任何通話記錄');
    });
  });

  describe('GET /modules/cc_monitor/get_curcall_out.php', () => {
    it('应返回 service 生成的 HTML', async () => {
      const res = mockResponse();
      mockPbxService.getCurcallOut.mockResolvedValue('無任何通話記錄');

      await controller.getCurcallOut(res);

      expect(res.set).toHaveBeenCalledWith(
        'Content-Type',
        'text/html; charset=utf-8',
      );
      expect(res.send).toHaveBeenCalledWith('無任何通話記錄');
    });
  });

  describe('GET /modules/cont_controler.php', () => {
    it('应将 action 参数传给 service', async () => {
      const res = mockResponse();
      mockPbxService.handleControler.mockResolvedValue('OK');

      await controller.contControler('dial', res);

      expect(mockPbxService.handleControler).toHaveBeenCalledWith('dial');
    });

    it('应设置 Content-Type 为 text/html', async () => {
      const res = mockResponse();
      mockPbxService.handleControler.mockResolvedValue('OK');

      await controller.contControler('dial', res);

      expect(res.set).toHaveBeenCalledWith(
        'Content-Type',
        'text/html; charset=utf-8',
      );
      expect(res.send).toHaveBeenCalledWith('OK');
    });
  });
});
