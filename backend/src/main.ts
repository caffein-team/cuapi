import "reflect-metadata";
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { ApiExceptionFilter } from "./common/api-exception.filter";

export async function bootstrap() {
  if (process.env.NODE_ENV === "production" && (!process.env.JWT_SECRET || process.env.JWT_SECRET.startsWith("ganti-dengan-") || !process.env.TOKEN_ENCRYPTION_KEY || process.env.SEED_DEMO !== "false")) {
    throw new Error("Produksi memerlukan JWT_SECRET, TOKEN_ENCRYPTION_KEY dan SEED_DEMO=false.");
  }
  const app = await NestFactory.create(AppModule, { logger: ["log", "warn", "error"] });
  app.setGlobalPrefix("api");
  const origins = (process.env.CORS_ORIGIN || "http://localhost:3000,http://127.0.0.1:3000")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  app.enableCors({ origin: origins, credentials: true });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      stopAtFirstError: true,
      forbidNonWhitelisted: false,
    }),
  );
  app.useGlobalFilters(new ApiExceptionFilter());
  app.enableShutdownHooks();
  const port = Number(process.env.PORT || 4000);
  await app.listen(port, process.env.HOST || "127.0.0.1");
  console.log(`[cuapi] API siap di ${await app.getUrl()}/api (ADS_MODE=${process.env.ADS_MODE || "demo"})`);
  return app;
}

if (require.main === module) void bootstrap();
