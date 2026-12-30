import { resolve } from "node:path";
import { DbService } from "./db.service";
import { existsSync } from "node:fs";

// Seed dijalankan lewat DbService.onModuleInit, namun CLI ini memungkinkan seed manual:
//   npm run seed
async function main() {
  if (existsSync(".env")) process.loadEnvFile(".env");
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  process.env.SEED_DEMO = process.env.SEED_DEMO || "true";
  const service = new DbService();
  service.onModuleInit();
  const file = resolve(process.cwd(), process.env.DATABASE_PATH || "data/cuapi.db");
  const count = service.raw.prepare("SELECT COUNT(*) AS n FROM metrics_daily").get() as { n: number };
  console.log(`[seed] Database: ${file}`);
  console.log(`[seed] Total baris metrik: ${count.n}`);
  service.raw.close();
}

void main();
