import { BadRequestException, Injectable } from '@nestjs/common';
import { VoiceCrudService } from './voice-crud.service';
import { Voice } from '../../../entities/voice.entity';
import { VoiceRepository } from '../repositories/voice.repository';
import { UserRepository } from '../../auth/repositories/user.repository';
import { languageGroup } from './multilingual-voices';
import { resolveSharedVoice, SHARED_VOICES } from './shared-speech.service';

@Injectable()
export class VoiceService {
  constructor(
    private readonly voiceCrudService: VoiceCrudService,
    private readonly voiceRepository: VoiceRepository,
    private readonly userRepository: UserRepository,
  ) { }

  getAllActive(): Promise<Voice[]> {
    return this.voiceCrudService.getAllActive();
  }

  async setPreferredVoice(userId: string, voiceKey: string) {
    if (typeof voiceKey !== 'string' || !voiceKey.trim()) {
      throw new BadRequestException('Invalid voice');
    }
    if (!SHARED_VOICES.some(voice => voice.key === voiceKey)) {
      const legacyVoice = await this.voiceRepository.findByKey(voiceKey);
      if (!legacyVoice?.isActive) throw new BadRequestException('Invalid voice');
    }
    // Lưu preferredVoiceKey vào user record (per-user)
    const user=await this.userRepository.findById(userId);
    const previous=resolveSharedVoice(user?.preferredVoiceKey);
    const next=resolveSharedVoice(voiceKey);
    await this.userRepository.saveVoicePreferences(userId,voiceKey,languageGroup(next.languageCode),previous.key,languageGroup(previous.languageCode));
    return { success: true };
  }
}


