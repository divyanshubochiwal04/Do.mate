import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger } from '@nestjs/common';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import { AppModule } from './app.module';
import { GlobalHttpExceptionFilter } from './common/filters/http-exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { loadAndValidateEnv } from '@domate/config';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const env = loadAndValidateEnv();

  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ logger: false })
  );

  // Security Headers
  await (app as any).register(helmet, {
    contentSecurityPolicy: false,
  });

  // Rate Limiting (100 req per minute default)
  await (app as any).register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
  });

  // CORS - allow web and mobile app on LAN
  app.enableCors({
    origin: true,
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
  });

  // Global Interceptors and Filters
  app.useGlobalFilters(new GlobalHttpExceptionFilter());
  app.useGlobalInterceptors(new LoggingInterceptor(), new TransformInterceptor());

  // Enable Graceful Shutdown Hooks
  app.enableShutdownHooks();

  // Global Route Prefix
  app.setGlobalPrefix('api/v1');

  // Swagger / OpenAPI Documentation
  const config = new DocumentBuilder()
    .setTitle('Do.mate API')
    .setDescription('Authoritative REST and Realtime API for Conversational Task Operating System')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = env.PORT || 4000;
  const host = env.HOST || '0.0.0.0';

  await app.listen(port, host);
  logger.log(`Do.mate API server listening on http://${host}:${port}/api/v1`);
  logger.log(`Swagger OpenAPI Documentation available at http://${host}:${port}/api/docs`);
}

bootstrap().catch((err) => {
  console.error('Fatal error during NestJS bootstrap:', err);
  process.exit(1);
});
