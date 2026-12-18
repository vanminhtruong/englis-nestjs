import {
  Controller,
  BadRequestException,
  NotFoundException,
  ParseUUIDPipe,
  StreamableFile,
  Get,
  Header,
  HttpCode,
  Delete,
  Post,
  Param,
  Body,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { HistoryAction } from '../../entities/history.entity';
import { HistoryService } from './services/history.service';
import { parseVocabularyAuditQuery } from './vocabulary-audit';
import { DeleteVocabularyAuditDto } from './dto/delete-vocabulary-audit.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('history')
@UseGuards(JwtAuthGuard)
export class HistoryController {
  constructor(private readonly historyService: HistoryService) { }

  @Get()
  async getHistory(
    @Request() req,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('action') action?: string,
    @Query('from') from?: string,
  ) {
    const p = Math.max(1, parseInt(String(page ?? 1), 10) || 1);
    const l = Math.min(100, Math.max(1, parseInt(String(limit ?? 6), 10) || 6));
    if (action && action !== 'all' && !Object.values(HistoryAction).includes(action as HistoryAction)) throw new BadRequestException('Invalid history action');
    const fromDate = from ? new Date(from) : undefined;
    if (fromDate && !Number.isFinite(fromDate.getTime())) throw new BadRequestException('Invalid history date');
    const result = await this.historyService.findByUserPaginated(req.user.id, p, l, { action: action && action !== 'all' ? action as HistoryAction : undefined, from: fromDate });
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

  @Get('vocabulary-audit')
  @Header('Cache-Control', 'private, no-store')
  getVocabularyAudit(@Request() req, @Query() query: Record<string, unknown>) {
    return this.historyService.findVocabularyAudit(req.user.id, parseVocabularyAuditQuery(query));
  }

  @Get('vocabulary-audit/:id/image/:side')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  @Header('Content-Security-Policy', "default-src 'none'; sandbox")
  async getVocabularyAuditImage(
    @Request() req,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Param('side') side: string,
  ) {
    if (side !== 'before' && side !== 'after') throw new NotFoundException('Audit image unavailable');
    const image = await this.historyService.findVocabularyAuditImage(req.user.id, id, side);
    if (!image) throw new NotFoundException('Audit image unavailable');
    return new StreamableFile(image.bytes, { type: image.type, disposition: 'inline' });
  }

  @Post('vocabulary-audit/delete-many')
  @HttpCode(200)
  async deleteVocabularyAuditSelection(@Request() req, @Body() dto: DeleteVocabularyAuditDto) {
    const count = await this.historyService.deleteVocabularyAuditSelection(req.user.id, dto.ids);
    return { count };
  }

  @Delete('vocabulary-audit/all')
  async deleteAllVocabularyAudit(@Request() req) {
    const count = await this.historyService.deleteAllVocabularyAudit(req.user.id);
    return { count };
  }

  @Get('selection-ids')
  async getSelectionIds(@Request() req, @Query('action') action?: string, @Query('from') from?: string) {
    if (action && action !== 'all' && !Object.values(HistoryAction).includes(action as HistoryAction)) throw new BadRequestException('Invalid history action');
    const fromDate = from ? new Date(from) : undefined;
    if (fromDate && !Number.isFinite(fromDate.getTime())) throw new BadRequestException('Invalid history date');
    const ids = await this.historyService.findSelectionIds(req.user.id, { action: action && action !== 'all' ? action as HistoryAction : undefined, from: fromDate });
    return { ids };
  }

  @Get('statistics')
  async getStatistics(@Request() req) {
    return this.historyService.getStatistics(req.user.id);
  }

  @Post('delete-many')
  async deleteMany(@Body('ids') ids: string[], @Request() req) {
    if (!Array.isArray(ids) || ids.some(id => typeof id !== 'string' || !id.trim())) throw new BadRequestException('Invalid history ids');
    const count = await this.historyService.deleteMany(ids, req.user.id);
    return { count, message: `${count} histories deleted successfully` };
  }

  @Delete('all')
  async deleteAll(@Request() req) {
    const count = await this.historyService.deleteAll(req.user.id);
    return { count, message: `All ${count} histories deleted successfully` };
  }

  @Delete(':id')
  async deleteHistory(@Param('id') id: string, @Request() req) {
    await this.historyService.delete(id, req.user.id);
    return { message: 'History deleted successfully' };
  }
}
