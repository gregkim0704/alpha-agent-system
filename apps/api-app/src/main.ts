/**
 * Alpha-Risk Strategy Simulator - API Application
 * NestJS with Fastify adapter for high performance
 */

import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ logger: true }),
  );

  // Global validation pipe with Zod integration
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // CORS configuration
  app.enableCors({
    origin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
    credentials: true,
  });

  // Swagger/OpenAPI documentation
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Alpha-Risk Strategy Simulator API')
    .setDescription(
      'CEO Decision Support System using Game Theory-based Risk Simulation. ' +
      'Implements Nash Equilibrium Solver for strategic analysis.',
    )
    .setVersion('1.0.0')
    .addTag('ceo-context', 'CEO Context management endpoints')
    .addTag('market-scenario', 'Market Scenario management endpoints')
    .addTag('strategy', 'Strategy Option management endpoints')
    .addTag('simulation', 'Game Theory Simulation endpoints')
    .addTag('health', 'System health and self-healing endpoints')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  // Global prefix
  app.setGlobalPrefix('api');

  const port = process.env.PORT ?? 4000;
  await app.listen(port, '0.0.0.0');

  console.log(`
╔═══════════════════════════════════════════════════════════╗
║  Alpha-Risk Strategy Simulator API                        ║
║  Running on: http://localhost:${port}                        ║
║  Swagger UI: http://localhost:${port}/api/docs               ║
║  Health:     http://localhost:${port}/api/health             ║
╚═══════════════════════════════════════════════════════════╝
  `);
}

bootstrap();
