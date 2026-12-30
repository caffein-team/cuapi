import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { TeamController } from "./team.controller";
import { TeamService } from "./team.service";
import { InviteController } from "./invite.controller";
import { AvatarController } from "./avatar.controller";

@Module({
  imports: [AuthModule],
  controllers: [TeamController, InviteController, AvatarController],
  providers: [TeamService],
})
export class TeamModule {}
