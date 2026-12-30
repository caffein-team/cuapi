import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Query } from "@nestjs/common";
import { CurrentUser, RequirePermissions, type AuthUser } from "../common/decorators";
import { ChatDto, CreateThreadDto, RejectProposalDto, GeminiKeyDto, GeminiSettingsDto } from "./agent.dto";
import { GeminiService } from "./gemini.service";
import { AgentService } from "./agent.service";

@Controller("agent")
export class AgentController {
  constructor(private readonly agent: AgentService, private readonly gemini: GeminiService) {}

  @Get("settings")
  settings(@CurrentUser() user: AuthUser) {
    return this.gemini.settings(user);
  }

  @Post("models")
  @RequirePermissions("agent:use")
  models(@CurrentUser() user: AuthUser, @Body() dto: GeminiKeyDto) {
    return this.gemini.models(user, dto.apiKey);
  }

  @Put("settings")
  @RequirePermissions("agent:use")
  saveSettings(@CurrentUser() user: AuthUser, @Body() dto: GeminiSettingsDto) {
    return this.gemini.save(user, dto.model, dto.apiKey);
  }

  @Delete("settings")
  deleteSettings(@CurrentUser() user: AuthUser) {
    return this.gemini.clear(user);
  }

  @Get("tools")
  @RequirePermissions("agent:use")
  tools(@CurrentUser() user: AuthUser) {
    return this.agent.toolsCatalog(user);
  }

  @Get("threads")
  @RequirePermissions("agent:use")
  threads(@CurrentUser() user: AuthUser) {
    return this.agent.listThreads(user.tenantId);
  }

  @Post("threads")
  @RequirePermissions("agent:use")
  createThread(@CurrentUser() user: AuthUser, @Body() dto: CreateThreadDto) {
    return this.agent.createThread(user.tenantId, user.id, dto.title);
  }

  @Get("threads/:id")
  @RequirePermissions("agent:use")
  thread(@CurrentUser() user: AuthUser, @Param("id", ParseIntPipe) id: number) {
    return this.agent.getThread(user.tenantId, id);
  }

  @Delete("threads/:id")
  @RequirePermissions("agent:use")
  deleteThread(@CurrentUser() user: AuthUser, @Param("id", ParseIntPipe) id: number) {
    return this.agent.deleteThread(user.tenantId, id);
  }

  @Post("chat")
  @RequirePermissions("agent:use")
  chat(@CurrentUser() user: AuthUser, @Body() dto: ChatDto) {
    return this.agent.chat({ tenantId: user.tenantId, userId: user.id, userName: user.name, permissions: user.permissions, isTenantAdmin: user.isTenantAdmin }, dto);
  }

  @Get("proposals")
  @RequirePermissions("agent:use")
  proposals(@CurrentUser() user: AuthUser, @Query("status") status?: string) {
    return this.agent.listProposals(user.tenantId, status);
  }

  @Post("proposals/:id/approve")
  @RequirePermissions("agent:approve")
  approve(@CurrentUser() user: AuthUser, @Param("id", ParseIntPipe) id: number) {
    return this.agent.approveProposal({ tenantId: user.tenantId, userId: user.id, userName: user.name }, id);
  }

  @Post("proposals/:id/reject")
  @RequirePermissions("agent:approve")
  reject(@CurrentUser() user: AuthUser, @Param("id", ParseIntPipe) id: number, @Body() dto: RejectProposalDto) {
    return this.agent.rejectProposal({ tenantId: user.tenantId, userId: user.id, userName: user.name }, id, dto.reason);
  }

  @Get("audit")
  @RequirePermissions("agent:use")
  audit(@CurrentUser() user: AuthUser) {
    return { logs: this.agent.auditTrail(user.tenantId) };
  }
}
