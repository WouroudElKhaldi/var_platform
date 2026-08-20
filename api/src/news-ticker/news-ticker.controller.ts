import { Controller, Get, NotFoundException, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';
import { NewsTickerService } from './news-ticker.service';

@ApiTags('news-ticker')
@Controller('news-ticker')
export class NewsTickerController {
  constructor(private readonly newsTickerService: NewsTickerService) {}

  @Get()
  @AllowAnonymous()
  @ApiOperation({ summary: 'Recent real-news headlines for the public site ticker' })
  list(@Query('language') language?: string) {
    return this.newsTickerService.list(language);
  }

  @Get(':id')
  @AllowAnonymous()
  @ApiOperation({ summary: 'A single news-ticker item, with a link back to its original source' })
  async findOne(@Param('id') id: string) {
    const item = await this.newsTickerService.findOne(id);
    if (!item) throw new NotFoundException('News item not found');
    return item;
  }
}
