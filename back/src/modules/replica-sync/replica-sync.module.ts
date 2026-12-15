import { Module } from '@nestjs/common';
import { WebsocketModule } from '../websocket/websocket.module';
import { ReplicaSyncController } from './replica-sync.controller';
import { ReplicaSyncService } from './replica-sync.service';
@Module({imports:[WebsocketModule],controllers:[ReplicaSyncController],providers:[ReplicaSyncService]})
export class ReplicaSyncModule {}
