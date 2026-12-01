import { Body, Controller, Get, Post, Request, UseGuards, StreamableFile, Header, Res } from '@nestjs/common';
import type { Response } from 'express';
import { SharedSpeechService } from './services/shared-speech.service';
import { VoiceService } from './services/voice.service';
import { VocabularySpeechWarmService } from './services/vocabulary-speech-warm.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('voice')
export class VoiceController {
  constructor(private readonly voiceService: VoiceService, private readonly sharedSpeech: SharedSpeechService, private readonly speechWarm: VocabularySpeechWarmService) {}

  @Get('shared')
  @UseGuards(JwtAuthGuard)
  sharedSettings(@Request() req) { return this.sharedSpeech.settings(req.user.preferredVoiceKey,req.user.preferredVoicesByLanguage); }

  @Post('speak')
  @UseGuards(JwtAuthGuard)
  @Header('Cache-Control', 'private, no-store')
  async speak(@Request() req, @Body() body: { text: string; voiceKey?: string; rate?: number; prefetch?: boolean; cachedKey?: string; lang?: string }, @Res({ passthrough: true }) response: Response) {
    const identity = this.sharedSpeech.requestIdentity(body?.text, req.user.preferredVoiceKey, body?.voiceKey, body?.rate, req.user.preferredVoicesByLanguage, body?.lang);
    response.setHeader("X-Speech-Cache-Key", identity.key);
    if (body?.cachedKey === identity.key) { response.status(204); return; }
    const audio = await this.sharedSpeech.speak(body?.text, req.user.preferredVoiceKey, body?.voiceKey, body?.rate, body?.prefetch === true, req.user.preferredVoicesByLanguage, body?.lang);
    return new StreamableFile(audio, { type: identity.voice.provider==='edge' ? 'audio/mpeg' : 'audio/wav' });
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  async getVoices() {
    return this.voiceService.getAllActive();
  }

  @Post('preferred')
  @UseGuards(JwtAuthGuard)
  async setPreferred(@Request() req, @Body() body: { voiceKey: string }) {
    const result=await this.voiceService.setPreferredVoice(req.user.id, body?.voiceKey);
    this.speechWarm.refresh();
    return result;
  }
}


