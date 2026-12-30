import { Module } from "@nestjs/common";
import { ReportsModule } from "../reports/reports.module";
import { AgentController } from "./agent.controller";
import { AgentService } from "./agent.service";
import { AgentToolsService } from "./agent.tools";
import { GeminiService } from "./gemini.service";

@Module({
  imports: [ReportsModule],
  controllers: [AgentController],
  providers: [AgentService, AgentToolsService, GeminiService],
})
export class AgentModule {}
