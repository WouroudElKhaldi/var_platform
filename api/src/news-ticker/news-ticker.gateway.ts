import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';
import { NewsTickerItem } from '@prisma/client';

// Same-origin only (see vite.config.ts / nginx.conf — both proxy /socket.io/
// to this service), so no cross-origin CORS config is needed here.
@WebSocketGateway({ namespace: '/news-ticker' })
export class NewsTickerGateway {
  @WebSocketServer()
  server?: Server;

  broadcastNewItems(items: NewsTickerItem[]) {
    this.server?.emit('news:new', items);
  }
}
