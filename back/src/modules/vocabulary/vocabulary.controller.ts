import {
  Controller,
  BadRequestException,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
  Query,
  Header,
  UploadedFile,
  UseInterceptors,
  Patch,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { VocabularyService } from './services/vocabulary.service';
import { normalizePresetUrl } from '../background/preset-backgrounds';
import { VocabularyDateBackgroundService } from './services/vocabulary-date-background.service';
import { CreateVocabularyDto } from './dto/create-vocabulary.dto';
import { UpdateVocabularyDto } from './dto/update-vocabulary.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UploadService } from '../../common/services/upload.service';
import { MoveVocabularyByDateDto } from './dto/move-vocabulary-by-date.dto';
import { VocabularyWebSocketGateway } from '../websocket/websocket.gateway';
import { UpdateCategoryTopicDto } from './dto/update-category-topic.dto';
import { VocabularyTabService } from '../vocabulary-tab/vocabulary-tab.service';

import { PartOfSpeech } from '../../entities/vocabulary.entity';
import { SelectSynonymDto } from './dto/select-synonym.dto';
import { CheckDuplicateDto } from './dto/check-duplicate.dto';
import { PracticeType } from '../../entities/practice-history.entity';

@Controller('vocabulary')
@UseGuards(JwtAuthGuard)
export class VocabularyController {
  constructor(
    private readonly vocabularyService: VocabularyService,
    private readonly uploadService: UploadService,
    private readonly websocketGateway: VocabularyWebSocketGateway,
    private readonly vocabularyTabService: VocabularyTabService,
    private readonly dateBackgrounds: VocabularyDateBackgroundService,
  ) {}

  @Get()
  async findAll(
    @Request() req,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('difficulty') difficulty?: 'easy' | 'medium' | 'hard',
    @Query('tabId') tabId?: string,
    @Query('categoryIds') categoryIds?: string,
    @Query('tags') tags?: string,
    @Query('partOfSpeech') partOfSpeech?: PartOfSpeech,
  ) {
    const p = page ? parseInt(page.toString(), 10) : 1;
    const l = limit ? parseInt(limit.toString(), 10) : 6;
    const categoryIdArray = categoryIds
      ? categoryIds.split(',').filter(Boolean)
      : undefined;
    const tagArray = tags ? tags.split(',').filter(Boolean) : undefined;
    const result = await this.vocabularyService.findAllPaginated(
      req.user.id,
      p,
      l,
      search,
      difficulty,
      tabId,
      categoryIdArray,
      tagArray,
      partOfSpeech,
    );
    return {
      data: result.items,
      meta: {
        page: p,
        limit: l,
        total: result.total,
        pageCount: Math.ceil(result.total / l) || 1,
      },
    };
  }

  @Get('practice/count')
  @Header('Cache-Control', 'private, no-store')
  async countForPractice(@Request() req, @Query('tabId') tabId?: string, @Query('practiceType') practiceType?: PracticeType, @Query('date') date?: string) {
    if (practiceType !== undefined && !Object.values(PracticeType).includes(practiceType)) throw new BadRequestException('Invalid practice type');
    return { count: await this.vocabularyService.countForPractice(req.user.id, tabId, practiceType, date) };
  }

  @Get('practice')
  @Header('Cache-Control', 'private, no-store')
  async findForPractice(
    @Request() req,
    @Query('limit') limit?: string,
    @Query('tabId') tabId?: string,
    @Query('practiceType') practiceType?: PracticeType,
    @Query('date') date?: string,
    @Query('previousFirstId') previousFirstId?: string,
  ) {
    if (practiceType !== undefined && !Object.values(PracticeType).includes(practiceType)) throw new BadRequestException('Invalid practice type');
    if (limit !== undefined && limit !== 'all' && (!/^\d+$/.test(limit) || !Number.isSafeInteger(Number(limit)) || Number(limit) < 1)) {
      throw new BadRequestException('Practice limit must be a positive integer or all');
    }
    return this.vocabularyService.findForPractice(
      req.user.id,
      limit === 'all' ? 'all' : limit === undefined ? 10 : Number(limit),
      tabId,
      practiceType,
      date,
      previousFirstId,
    );
  }

  @Get('tags')
  async findByTags(@Request() req, @Query('tags') tags: string) {
    const tagArray = tags ? tags.split(',') : [];
    return this.vocabularyService.findByTags(req.user.id, tagArray);
  }

  @Get('favorites/list')
  async getFavorites(
    @Request() req,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const p = page ? parseInt(page.toString(), 10) : 1;
    const l = limit ? parseInt(limit.toString(), 10) : 6;
    const result = await this.vocabularyService.getFavoritesPaginated(
      req.user.id,
      p,
      l,
    );
    return {
      data: result.items,
      meta: {
        page: p,
        limit: l,
        total: result.total,
        pageCount: Math.ceil(result.total / l) || 1,
      },
    };
  }

  @Get('by-learning-date')
  async findByLearningDate(
    @Request() req,
    @Query('tabId') tabId?: string,
    @Query('practiceType') practiceType?: PracticeType,
  ) {
    const groups = await this.vocabularyService.findByLearningDate(req.user.id, tabId, practiceType);
    return this.dateBackgrounds.attachToGroups(req.user.id, groups);
  }

  @Put('date-group-background/:date')
  async setDateGroupBackground(
    @Request() req,
    @Param('date') date: string,
    @Body('backgroundUrl') backgroundUrl: unknown,
    @Body('onlyIfMissing') onlyIfMissing?: unknown,
  ) {
    return this.dateBackgrounds.save(req.user.id, date, backgroundUrl, onlyIfMissing);
  }

  @Patch('settings/filter-state')
  async updateFilterState(
    @Body('isExpanded') isExpanded: boolean,
    @Request() req,
  ) {
    await this.vocabularyService.updateFilterState(req.user.id, isExpanded);
    return { success: true };
  }

  @Patch('settings/all-tab-hidden')
  async updateAllTabHiddenState(
    @Body('isHidden') isHidden: boolean,
    @Request() req,
  ) {
    await this.vocabularyService.updateAllTabHiddenState(req.user.id, isHidden);
    return { success: true };
  }

  @Patch('settings/active-tab')
  async updateActiveTabState(
    @Body('tabId') tabId: string | null,
    @Body('fromOverflow') fromOverflow: boolean | undefined,
    @Body('previousTabId') previousTabId: string | null | undefined,
    @Request() req,
  ) {
    if (fromOverflow && tabId) {
      // Persist the selection and tab order in one transaction.
      await this.vocabularyTabService.promoteFromOverflow(
        req.user.id,
        tabId,
        previousTabId ?? null,
        true,
      );
    } else {
      await this.vocabularyService.updateActiveTabState(req.user.id, tabId);
    }
    return { success: true };
  }

  @Get('settings')
  async getSettings(@Request() req) {
    return this.vocabularyService.getSettings(req.user.id);
  }

  @Get('check-duplicate')
  async checkDuplicate(@Request() req, @Query() query: CheckDuplicateDto) {
    return this.vocabularyService.checkDuplicate(req.user.id, query);
  }

  @Get(':id')
  async findById(@Param('id') id: string, @Request() req) {
    return this.vocabularyService.findById(id, req.user.id);
  }

  @Post()
  async create(@Body() createDto: CreateVocabularyDto, @Request() req) {
    let uploadedImage: string | undefined;
    // Handle base64 image if provided
    if (createDto.image && createDto.image.startsWith('data:image')) {
      const imagePath = await this.uploadService.saveBase64Image(
        createDto.image,
      );
      createDto.image = imagePath;
      uploadedImage = imagePath;
    }
    try {
      return await this.vocabularyService.create(req.user.id, createDto);
    } catch (error) {
      if (uploadedImage) await this.uploadService.discardIfUnused(uploadedImage);
      throw error;
    }
  }

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadImage(@UploadedFile() file: any) {
    const imagePath = await this.uploadService.saveFile(file);
    return { url: imagePath };
  }

  @Put(':id/favorite')
  async toggleFavorite(@Param('id') id: string, @Request() req) {
    return this.vocabularyService.toggleFavorite(id, req.user.id);
  }

  @Patch(':id/pin')
  async togglePin(@Param('id') id: string, @Request() req) {
    const vocabulary = await this.vocabularyService.togglePin(id, req.user.id);
    if (vocabulary) {
      this.websocketGateway.server.emit('vocabulary:pinned', vocabulary);
      this.websocketGateway.emitVocabularyUpdated(vocabulary);
    }
    return vocabulary;
  }

  @Patch(':id/selected-synonym')
  async selectSynonym(@Param('id') id: string, @Body() dto: SelectSynonymDto, @Request() req) {
    const result = await this.vocabularyService.selectSynonym(id, req.user.id, dto.selectedSynonym);
    this.websocketGateway.emitToUser(req.user.id, 'vocabulary:synonym-selected', result);
    return result;
  }

  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateVocabularyDto,
    @Request() req,
  ) {
    let uploadedImage: string | undefined;
    // Handle base64 image if provided
    if (updateDto.image && updateDto.image.startsWith('data:image')) {
      const imagePath = await this.uploadService.saveBase64Image(
        updateDto.image,
      );
      updateDto.image = imagePath;
      uploadedImage = imagePath;
    }
    try {
      const result = await this.vocabularyService.update(
        id,
        req.user.id,
        updateDto,
      );
      if (!result && uploadedImage)
        await this.uploadService.discardIfUnused(uploadedImage);
      return result;
    } catch (error) {
      if (uploadedImage) await this.uploadService.discardIfUnused(uploadedImage);
      throw error;
    }
  }

  @Delete(':id')
  async delete(@Param('id') id: string, @Request() req) {
    await this.vocabularyService.delete(id, req.user.id);
    return { message: 'Vocabulary deleted successfully' };
  }

  @Post('move-by-date')
  async moveByDate(@Body() dto: MoveVocabularyByDateDto, @Request() req) {
    await this.vocabularyService.moveByLearningDate(req.user.id, dto);
    this.websocketGateway.emitVocabularyByDateRefresh(req.user.id);
    return { message: 'Vocabularies moved successfully' };
  }
  @Put('category-topic/update')
  async updateCategoryTopic(
    @Body() dto: UpdateCategoryTopicDto,
    @Request() req,
  ) {
    return this.vocabularyService.updateTopic(
      req.user.id,
      dto.date,
      dto.topic,
      dto.icon,
      dto.color,
    );
  }

  @Patch(':id/background')
  async updateBackground(
    @Param('id') id: string,
    @Body()
    body: { backgroundUrl?: string | null; animatedBackground?: string | null },
    @Request() req,
  ) {
    return this.vocabularyService.update(id, req.user.id, {
      backgroundUrl: normalizePresetUrl(body.backgroundUrl ?? null),
      animatedBackground: body.animatedBackground ?? null,
    } as any);
  }
}
