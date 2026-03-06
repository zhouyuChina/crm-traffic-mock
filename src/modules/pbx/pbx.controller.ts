import { Controller, Get, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { PbxService } from './pbx.service.js';

@Controller('modules')
export class PbxController {
  constructor(private readonly pbxService: PbxService) {}

  /**
   * 坐席状态查询
   * GET /modules/get_peer_status.php
   */
  @Get('get_peer_status.php')
  async getPeerStatus(@Res() res: Response) {
    const html = await this.pbxService.getPeerStatus();
    res.set('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  }

  /**
   * 当前来电查询
   * GET /modules/cc_monitor/get_curcall_in.php
   */
  @Get('cc_monitor/get_curcall_in.php')
  async getCurcallIn(@Res() res: Response) {
    const html = await this.pbxService.getCurcallIn();
    res.set('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  }

  /**
   * 当前去电查询
   * GET /modules/cc_monitor/get_curcall_out.php
   */
  @Get('cc_monitor/get_curcall_out.php')
  async getCurcallOut(@Res() res: Response) {
    const html = await this.pbxService.getCurcallOut();
    res.set('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  }

  /**
   * 通话控制
   * GET /modules/cont_controler.php?action=dial&exten=1001&number=0912345678
   */
  @Get('cont_controler.php')
  async contControler(
    @Query('action') action: string,
    @Res() res: Response,
  ) {
    const html = await this.pbxService.handleControler(action);
    res.set('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  }
}
