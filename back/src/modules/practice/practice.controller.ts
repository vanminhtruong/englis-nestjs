import {
  Controller,
  Post,
  Body,
  Param,
  ParseUUIDPipe,
  UseGuards,
  Request,
} from '@nestjs/common';
import { PracticeService } from './services/practice.service';
import { PracticeQuizService } from './services/practice-quiz.service';
import { AnswerPracticeQuizDto, StartPracticeQuizDto } from './dto/practice-quiz.dto';
import { SubmitPracticeDto } from './dto/submit-practice.dto';
import { SaveIncompletePracticeDto } from './dto/save-incomplete-practice.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('practice')
@UseGuards(JwtAuthGuard)
export class PracticeController {
  constructor(
    private readonly practiceService: PracticeService,
    private readonly quizService: PracticeQuizService,
  ) { }

  @Post('quiz/session')
  startQuiz(@Body() dto: StartPracticeQuizDto, @Request() req) {
    return this.quizService.start(req.user.id, dto);
  }

  @Post('quiz/session/:id/answer')
  answerQuiz(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: AnswerPracticeQuizDto,
    @Request() req,
  ) {
    return this.quizService.answer(req.user.id, id, dto);
  }

  @Post('submit')
  async submitPractice(@Body() submitDto: SubmitPracticeDto, @Request() req) {
    return this.practiceService.submitPractice(req.user.id, submitDto);
  }

  @Post('save-incomplete')
  async saveIncomplete(@Body() dto: SaveIncompletePracticeDto, @Request() req) {
    return this.practiceService.saveIncompletePractice(req.user.id, dto);
  }
}
