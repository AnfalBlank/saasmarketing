import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "@/auth/jwt-auth.guard";
import { CurrentUser } from "@/common/decorators";
import { AuthUser } from "@/common/types";
import { ImagesService } from "./images.service";
import { GenerateImageDto } from "./dto";

@UseGuards(JwtAuthGuard)
@Controller("images")
export class ImagesController {
  constructor(private readonly s: ImagesService) {}

  @Get() list(
    @CurrentUser() user: AuthUser,
    @Query("limit") limit?: string,
  ) {
    return this.s.list(user.organizationId, limit ? Number(limit) : 30);
  }

  @Post("generate") generate(
    @CurrentUser() user: AuthUser,
    @Body() dto: GenerateImageDto,
  ) {
    return this.s.generate(user, dto);
  }

  @Delete(":id") remove(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
  ) {
    return this.s.remove(user.organizationId, id);
  }
}
