import { Body, Controller, Header, Post, Request, UseGuards, ValidationPipe } from '@nestjs/common';
import { ArrayMaxSize, IsArray, IsUUID } from 'class-validator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { VocabularyLearningStatusService } from './services/vocabulary-learning-status.service';

export class VocabularyLearningStatusDto {
  @IsArray()
  @ArrayMaxSize(100)
  @IsUUID('all', { each: true })
  vocabularyIds: string[];
}

@Controller('vocabulary-progress')
@UseGuards(JwtAuthGuard)
export class VocabularyLearningStatusController {
  constructor(private readonly service: VocabularyLearningStatusService) {}

  @Post('batch')
  @Header('Cache-Control', 'private, no-store')
  async batch(
    @Request() req: { user: { id: string } },
    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })) dto: VocabularyLearningStatusDto,
  ) {
    return { data: await this.service.getBatch(req.user.id, dto.vocabularyIds) };
  }
}
