import { Global, Injectable, Module, OnModuleInit } from "@nestjs/common";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import * as schema from "./schema";
import { MIGRATION_SQL } from "./migrate";
import { seedDatabase } from "./seed";

export type Db = BetterSQLite3Database<typeof schema>;

@Injectable()
export class DbService implements OnModuleInit {
  readonly raw: Database.Database;
  readonly db: Db;

  constructor() {
    const file = process.env.DATABASE_PATH === ":memory:" ? ":memory:" : resolve(process.cwd(), process.env.DATABASE_PATH || "data/cuapi.db");
    mkdirSync(dirname(file), { recursive: true });
    this.raw = new Database(file);
    this.raw.pragma("journal_mode = WAL");
    this.raw.pragma("foreign_keys = ON");
    this.db = drizzle(this.raw, { schema });
  }

  onModuleInit() {
    this.raw.exec(MIGRATION_SQL);
    if (process.env.SEED_DEMO !== "false") {
      seedDatabase(this);
    }
  }
}

@Global()
@Module({ providers: [DbService], exports: [DbService] })
export class DbModule {}
