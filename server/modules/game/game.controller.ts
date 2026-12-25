import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { IsIn, IsString, MaxLength } from 'class-validator';
import type { Request, Response } from 'express';
import {
  GAME_ENDING_CHOICES,
  type GameEndingChoiceRequest,
  type GameRetrievalRequest,
} from '@shared/api.interface';
import { GameService, type WithCookie } from './game.service';

class GameRetrievalRequestDto implements GameRetrievalRequest {
  @IsString()
  @MaxLength(100)
  query!: string;
}

class GameEndingChoiceDto implements GameEndingChoiceRequest {
  @IsIn(GAME_ENDING_CHOICES)
  choice!: 'loop' | 'escape';
}

@Controller('api/game')
export class GameController {
  constructor(private readonly gameService: GameService) {}

  @Get('cases')
  async cases(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<unknown> {
    return this.finish(res, await this.gameService.listCases(req));
  }

  @Get('thread')
  async thread(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<unknown> {
    return this.finish(res, await this.gameService.getThread(req));
  }

  @Get('achievements')
  async achievements(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<unknown> {
    return this.finish(res, await this.gameService.getAchievements(req));
  }

  @Get('case/:caseId')
  async getCase(
    @Req() req: Request,
    @Param('caseId') caseId: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<unknown> {
    return this.finish(res, await this.gameService.getCase(req, caseId));
  }

  @Post('case/:caseId/inspect')
  @HttpCode(HttpStatus.OK)
  async inspect(
    @Req() req: Request,
    @Param('caseId') caseId: string,
    @Body() body: Record<string, unknown>,
    @Res({ passthrough: true }) res: Response,
  ): Promise<unknown> {
    return this.finish(
      res,
      await this.gameService.inspect(req, caseId, body),
    );
  }

  @Post('case/:caseId/deduce')
  @HttpCode(HttpStatus.OK)
  async deduce(
    @Req() req: Request,
    @Param('caseId') caseId: string,
    @Body() body: Record<string, unknown>,
    @Res({ passthrough: true }) res: Response,
  ): Promise<unknown> {
    return this.finish(
      res,
      await this.gameService.deduce(req, caseId, body),
    );
  }

  @Post('case/:caseId/hint')
  @HttpCode(HttpStatus.OK)
  async hint(
    @Req() req: Request,
    @Param('caseId') caseId: string,
    @Body() body: Record<string, unknown>,
    @Res({ passthrough: true }) res: Response,
  ): Promise<unknown> {
    return this.finish(
      res,
      await this.gameService.hint(req, caseId, body),
    );
  }

  @Post('case/:caseId/reset')
  @HttpCode(HttpStatus.OK)
  async reset(
    @Req() req: Request,
    @Param('caseId') caseId: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<unknown> {
    return this.finish(res, await this.gameService.reset(req, caseId));
  }

  @Post('ending-choice')
  @HttpCode(HttpStatus.OK)
  async endingChoice(
    @Req() req: Request,
    @Body() body: GameEndingChoiceDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<unknown> {
    return this.finish(
      res,
      await this.gameService.chooseEnding(req, body.choice),
    );
  }

  @Post('retrieval')
  @HttpCode(HttpStatus.OK)
  async retrieval(
    @Req() req: Request,
    @Body() body: GameRetrievalRequestDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<unknown> {
    return this.finish(res, await this.gameService.retrieval(req, body.query));
  }

  private finish<T>(res: Response, result: WithCookie<T>): T {
    if (result.cookie) res.setHeader('Set-Cookie', result.cookie);
    res.setHeader('Cache-Control', 'no-store');
    return result.data;
  }
}
