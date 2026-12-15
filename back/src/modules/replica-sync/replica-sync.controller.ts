import { Body, Controller, Get, Post, UnauthorizedException, UseGuards, Header, HttpCode } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ReplicaSyncService } from './replica-sync.service';
@Controller('replica-sync')
export class ReplicaSyncController {
  constructor(private readonly sync:ReplicaSyncService){}
  // Public capability probe for the fixed, independently published PC route.
  // No data, pairing identity, key, or user information is returned.
  @Get('ready')
  @Header('Cache-Control','no-store')
  ready(){return {ready:this.sync.isPaired(),role:this.sync.getStatus().role};}
  @Get('status')
  @UseGuards(JwtAuthGuard)
  @Header('Cache-Control','no-store')
  status(){return this.sync.getStatus();}
  @Post('exchange')
  @HttpCode(200)
  @Header('Cache-Control','no-store')
  exchange(@Body() body:unknown){
    try{return this.sync.exchange(body);}
    catch{throw new UnauthorizedException('Replication unavailable');}
  }
}
