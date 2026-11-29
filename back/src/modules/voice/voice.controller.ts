import { Body, Controller, Get, Post, Request, UseGuards, StreamableFile, Header, Res } from '@nestjs/common';
import type { Response } from 'express';
import { SharedSpeechService } from './services/shared-speech.service';
import { VoiceService } from './services/voice.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('voice')
export class VoiceController {
  constructor(private readonly voiceService: VoiceService, private readonly sharedSpeech: SharedSpeechService) {}

  @Get('shared')
  @UseGuards(JwtAuthGuard)
  sharedSettings(@Request() req) { return this.sharedSpeech.settings(req.user.preferredVoiceKey); }

  @Post('speak')
  @UseGuards(JwtAuthGuard)
  @Header('Cache-Control', 'private, no-store')
  async speak(@Request() req, @Body() body: { text: string; voiceKey?: string; rate?: number; prefetch?: boolean; cachedKey?: string }, @Res({ passthrough: true }) response: Response) {
    const identity = this.sharedSpeech.requestIdentity(body?.text, req.user.preferredVoiceKey, body?.voiceKey, body?.rate);
    response.setHeader("X-Speech-Cache-Key", identity.key);
    if (body?.cachedKey === identity.key) { response.status(204); return; }
    const audio = await this.sharedSpeech.speak(body?.text, req.user.preferredVoiceKey, body?.voiceKey, body?.rate, body?.prefetch === true);
    return new StreamableFile(audio, { type: 'audio/wav' });
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  async getVoices() {
    return this.voiceService.getAllActive();
  }

  @Post('preferred')
  @UseGuards(JwtAuthGuard)
  async setPreferred(@Request() req, @Body() body: { voiceKey: string }) {
    return this.voiceService.setPreferredVoice(req.user.id, body?.voiceKey);
  }
}


