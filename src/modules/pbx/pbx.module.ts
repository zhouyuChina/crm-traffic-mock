import { Module } from '@nestjs/common';
import { PbxController } from './pbx.controller.js';
import { PbxService } from './pbx.service.js';
import { ScenarioService } from './scenario.service.js';

@Module({
  controllers: [PbxController],
  providers: [PbxService, ScenarioService],
  exports: [ScenarioService],
})
export class PbxModule {}
