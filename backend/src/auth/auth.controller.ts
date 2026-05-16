import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { AuthGuard } from "@nestjs/passport";
import { ConfigService } from "@nestjs/config";
import { AuthService } from "./auth.service";
import { LoginDto, RegisterDto } from "./dto";
import { JwtAuthGuard } from "./jwt-auth.guard";
import { CurrentUser } from "@/common/decorators";
import { AuthUser } from "@/common/types";
import { GoogleProfileResult } from "./google.strategy";

@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Post("register")
  @HttpCode(HttpStatus.CREATED)
  register(@Body() dto: RegisterDto, @Req() req: Request) {
    return this.auth.register(dto, getRequestMeta(req));
  }

  @Post("login")
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto, @Req() req: Request) {
    return this.auth.login(dto, getRequestMeta(req));
  }

  @UseGuards(JwtAuthGuard)
  @Get("me")
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post("logout")
  @HttpCode(HttpStatus.OK)
  logout(@CurrentUser() user: AuthUser, @Req() req: Request) {
    return this.auth.logout(user, getRequestMeta(req));
  }

  /* ─────────── Google OAuth ─────────── */

  @Get("google")
  @UseGuards(AuthGuard("google"))
  googleStart() {
    /* passport handles redirect */
  }

  @Get("google/callback")
  @UseGuards(AuthGuard("google"))
  async googleCallback(@Req() req: Request, @Res() res: Response) {
    const profile = req.user as GoogleProfileResult;
    try {
      const result = await this.auth.handleGoogle(profile, getRequestMeta(req));
      const frontendUrl =
        this.config.get<string>("FRONTEND_URL") ?? "http://localhost:3000";
      // Redirect to frontend with token in fragment so it doesn't hit server logs.
      res.redirect(
        `${frontendUrl}/auth/callback#token=${encodeURIComponent(result.accessToken)}`,
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "google auth failed";
      const frontendUrl =
        this.config.get<string>("FRONTEND_URL") ?? "http://localhost:3000";
      res.redirect(
        `${frontendUrl}/login?error=${encodeURIComponent(message)}`,
      );
    }
  }

  @Get("google/status")
  googleStatus() {
    return {
      enabled: !!this.config.get<string>("GOOGLE_CLIENT_ID"),
    };
  }
}

function getRequestMeta(req: Request) {
  return {
    ipAddress:
      (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
      req.socket?.remoteAddress ||
      null,
    userAgent: (req.headers["user-agent"] as string) ?? null,
  };
}
