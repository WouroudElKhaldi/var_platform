import { Module } from '@nestjs/common';
import { NewsTickerController } from './news-ticker.controller';
import { NewsTickerService } from './news-ticker.service';
import { NewsTickerGateway } from './news-ticker.gateway';

@Module({
  controllers: [NewsTickerController],
  providers: [NewsTickerService, NewsTickerGateway],
})
export class NewsTickerModule {}
