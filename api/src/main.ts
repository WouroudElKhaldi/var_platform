// Must run before any other import — auth.config.ts reads DATABASE_URL/
// BETTER_AUTH_SECRET/BETTER_AUTH_URL from process.env at module-load time,
// which happens as part of importing AppModule below. No-ops safely in Docker,
// where these are already injected by the environment (see .dockerignore).
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

async function bootstrap() {
  // Better Auth handles its own body parsing — Nest's default must be disabled
  // or it consumes the request stream before Better Auth's routes can read it.
  const app = await NestFactory.create(AppModule, { bodyParser: false });

  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  // One error shape for the whole API, and the thing that stops raw Prisma
  // errors (which quote table and constraint names) reaching clients.
  app.useGlobalFilters(new AllExceptionsFilter());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('VAR Platform API')
    .setDescription('Public site, editorial dashboard, and future mobile app all consume this API.')
    .setVersion('1.0')
    .build();
  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, swaggerDocument);

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
