import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, isEmail } from "class-validator";
import { and, between, desc, eq, sql } from "drizzle-orm";
import { isValidDate, nowIso, resolvePeriod, todayJakarta } from "../common/dates";
import { CurrentUser, RequirePermissions, type AuthUser } from "../common/decorators";
import { DbService } from "../db/db.service";
import { adAccounts, auditLogs, campaigns, leadEvents, leads, metricsDaily, users } from "../db/schema";

class LeadDto {
  @IsString() @MaxLength(120) name!: string;
  @IsString() @MaxLength(254) email!: string;
  @IsString() @MaxLength(30) phone!: string;
  @IsOptional() @IsInt() @Min(1) campaignId?: number | null;
  @IsOptional() @IsInt() @Min(1) ownerId?: number | null;
  @IsIn(["new", "contacted", "qualified", "won", "lost"]) stage!: string;
  @IsInt() @Min(0) @Max(9999999999999) amount!: number;
  @IsString() acquired!: string;
  @IsOptional() @IsString() followUp?: string | null;
  @IsOptional() @IsString() @MaxLength(1500) note?: string;
}

const validDate = (date: string) => isValidDate(date) && new Date(date).toISOString().slice(0, 10) === date;
const bad = (pesan: string) => new BadRequestException({ pesan });
const own = (tenantId: number, id: number) => and(eq(leads.tenantId, tenantId), eq(leads.id, id));

@Controller("crm")
@RequirePermissions("crm:view")
export class CrmController {
  constructor(private readonly store: DbService) {}
  private get db() {
    return this.store.db;
  }

  private sources(tenantId: number) {
    return this.db
      .select({ id: campaigns.id, name: campaigns.name, platform: adAccounts.platform, account: adAccounts.name })
      .from(campaigns)
      .innerJoin(adAccounts, and(eq(campaigns.adAccountId, adAccounts.id), eq(adAccounts.tenantId, tenantId)))
      .where(eq(campaigns.tenantId, tenantId))
      .orderBy(campaigns.name)
      .all();
  }

  @Get("leads")
  list(@CurrentUser() { tenantId }: AuthUser) {
    return {
      leads: this.db.select().from(leads).where(eq(leads.tenantId, tenantId)).orderBy(desc(leads.updatedAt)).all(),
      campaigns: this.sources(tenantId),
      members: this.db
        .select({ id: users.id, name: users.name, status: users.status })
        .from(users)
        .where(eq(users.tenantId, tenantId))
        .all(),
    };
  }

  @Get("leads/:id/events")
  events(@CurrentUser() { tenantId }: AuthUser, @Param("id", ParseIntPipe) id: number) {
    if (!this.db.select().from(leads).where(own(tenantId, id)).get())
      throw new NotFoundException({ pesan: "Prospek tidak ditemukan." });
    return this.db.select().from(leadEvents).where(eq(leadEvents.leadId, id)).orderBy(desc(leadEvents.id)).all();
  }

  @Get("campaigns")
  @RequirePermissions("crm:view", "campaigns:view")
  results(@CurrentUser() { tenantId }: AuthUser, @Query("from") from?: string, @Query("to") to?: string) {
    const period = resolvePeriod(from, to);
    const costs = this.db
      .select({ id: metricsDaily.campaignId, spend: sql<number>`sum(${metricsDaily.spend})` })
      .from(metricsDaily)
      .where(and(eq(metricsDaily.tenantId, tenantId), between(metricsDaily.date, period.from, period.to)))
      .groupBy(metricsDaily.campaignId)
      .all();
    const totals = this.db
      .select({
        id: leads.campaignId,
        count: sql<number>`count(*)`,
        won: sql<number>`sum(case when ${leads.stage}='won' then 1 else 0 end)`,
        revenue: sql<number>`sum(case when ${leads.stage}='won' then ${leads.amount} else 0 end)`,
      })
      .from(leads)
      .where(and(eq(leads.tenantId, tenantId), between(leads.acquired, period.from, period.to)))
      .groupBy(leads.campaignId)
      .all();
    const byId = new Map(totals.map((row) => [row.id, row]));
    const spend = new Map(costs.map((row) => [row.id, row.spend]));
    return this.sources(tenantId).map((source) => {
      const row = byId.get(source.id);
      return {
        ...source,
        spend: spend.get(source.id) ?? null,
        count: row?.count ?? 0,
        won: row?.won ?? 0,
        revenue: row?.revenue ?? 0,
      };
    });
  }

  @Post("leads")
  @RequirePermissions("crm:view", "crm:manage")
  create(@CurrentUser() user: AuthUser, @Body() dto: LeadDto) {
    return this.save(user, dto);
  }

  @Put("leads/:id")
  @RequirePermissions("crm:view", "crm:manage")
  edit(@CurrentUser() user: AuthUser, @Param("id", ParseIntPipe) id: number, @Body() dto: LeadDto) {
    return this.save(user, dto, id);
  }

  private save(user: AuthUser, dto: LeadDto, id?: number) {
    const tenantId = user.tenantId;
    const before = id === undefined ? null : this.db.select().from(leads).where(own(tenantId, id)).get();
    if (id !== undefined && !before) throw new NotFoundException({ pesan: "Prospek tidak ditemukan." });
    const name = dto.name.trim(),
      email = dto.email.trim().toLowerCase(),
      phone = dto.phone.trim();
    if (!name || (!email && !phone)) throw bad("Isi nama dan minimal satu kontak: email atau telepon.");
    if (email && !isEmail(email)) throw bad("Format email tidak valid.");
    if (phone && (!/^\+?[\d ()-]+$/.test(phone) || !/^\d{7,15}$/.test(phone.replace(/\D/g, ""))))
      throw bad("Periksa nomor telepon (7–15 digit).");
    const { stage, amount, acquired, campaignId = null, ownerId = null } = dto;
    const followUp = stage === "won" || stage === "lost" ? null : dto.followUp || null;
    if (!validDate(acquired) || acquired > todayJakarta())
      throw bad("Tanggal masuk prospek harus valid dan paling lambat hari ini.");
    if (followUp && (!validDate(followUp) || followUp < acquired)) throw bad("Periksa tanggal tindak lanjut.");
    if (stage === "won" && !amount) throw bad("Isi nilai penjualan untuk prospek yang berhasil.");
    if (
      campaignId &&
      !this.db
        .select()
        .from(campaigns)
        .where(and(eq(campaigns.id, campaignId), eq(campaigns.tenantId, tenantId)))
        .get()
    )
      throw bad("Kampanye tidak tersedia.");
    if (
      ownerId &&
      ownerId !== before?.ownerId &&
      !this.db
        .select()
        .from(users)
        .where(and(eq(users.tenantId, tenantId), eq(users.id, ownerId), eq(users.status, "active")))
        .get()
    )
      throw bad("Pilih anggota aktif perusahaan Anda.");
    const updatedAt = nowIso();
    const values = { tenantId, name, email, phone, campaignId, ownerId, stage, amount, followUp, acquired, updatedAt };
    return this.db.transaction((tx) => {
      const row =
        id === undefined
          ? tx.insert(leads).values(values).returning().get()
          : tx.update(leads).set(values).where(own(tenantId, id)).returning().get();
      tx.insert(leadEvents)
        .values({
          leadId: row.id,
          stage,
          author: user.name,
          note: dto.note?.trim() || (before ? "Prospek diperbarui." : "Prospek ditambahkan."),
          createdAt: updatedAt,
        })
        .run();
      return row;
    });
  }

  @Delete("leads/:id")
  @RequirePermissions("crm:view", "crm:manage")
  delete(@CurrentUser() user: AuthUser, @Param("id", ParseIntPipe) id: number) {
    if (!this.db.delete(leads).where(own(user.tenantId, id)).run().changes)
      throw new NotFoundException({ pesan: "Prospek tidak ditemukan." });
    this.db
      .insert(auditLogs)
      .values({
        tenantId: user.tenantId,
        userId: user.id,
        action: "crm.lead_deleted",
        detail: `Prospek #${id}`,
        createdAt: nowIso(),
      })
      .run();
    return { message: "Prospek dihapus." };
  }
}
