import {
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { eq } from "drizzle-orm";
import * as bcrypt from "bcryptjs";
import { DRIZZLE, DrizzleDB } from "@/db/db.module";
import { organizations, users, brands } from "@/db/schema";
import { LoginDto, RegisterDto } from "./dto";
import { newId } from "@/common/id";
import { AuditService } from "@/audit/audit.service";
import { AuthUser } from "@/common/types";
import { GoogleProfileResult } from "./google.strategy";

interface ReqMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface AuthResult {
  accessToken: string;
  user: {
    id: string;
    email: string;
    fullName: string;
    role: string;
    organizationId: string;
  };
  organization: { id: string; name: string; plan: string };
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly jwt: JwtService,
    private readonly audit: AuditService,
  ) {}

  async register(dto: RegisterDto, meta?: ReqMeta): Promise<AuthResult> {
    const existing = await this.db
      .select()
      .from(users)
      .where(eq(users.email, dto.email.toLowerCase()))
      .limit(1);
    if (existing.length > 0) {
      throw new ConflictException("Email sudah terdaftar");
    }

    const orgId = newId("org");
    const userId = newId("usr");
    const passwordHash = await bcrypt.hash(dto.password, 10);

    await this.db.insert(organizations).values({
      id: orgId,
      name: dto.organizationName,
      plan: "starter",
    });

    await this.db.insert(users).values({
      id: userId,
      organizationId: orgId,
      email: dto.email.toLowerCase(),
      passwordHash,
      fullName: dto.fullName,
      role: "owner",
    });

    // Seed default brand
    await this.db.insert(brands).values({
      id: newId("brd"),
      organizationId: orgId,
      name: dto.organizationName,
      description: "",
      industry: "",
      toneOfVoice: "Friendly Modern",
      ctaStyle: "Soft suggestive",
    });

    await this.audit.log({
      organizationId: orgId,
      userId,
      action: "auth.register",
      resource: `user:${userId}`,
      metadata: { email: dto.email.toLowerCase() },
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return this.buildAuthResult(
      userId,
      dto.email.toLowerCase(),
      orgId,
      "owner",
      dto.fullName,
      dto.organizationName,
      "starter",
    );
  }

  async login(dto: LoginDto, meta?: ReqMeta): Promise<AuthResult> {
    const found = await this.db
      .select()
      .from(users)
      .where(eq(users.email, dto.email.toLowerCase()))
      .limit(1);
    const user = found[0];
    if (!user) throw new UnauthorizedException("Email atau password salah");

    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) {
      await this.audit.log({
        organizationId: user.organizationId,
        userId: user.id,
        action: "auth.login.failed",
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });
      throw new UnauthorizedException("Email atau password salah");
    }

    const orgRows = await this.db
      .select()
      .from(organizations)
      .where(eq(organizations.id, user.organizationId))
      .limit(1);
    const org = orgRows[0];

    await this.audit.log({
      organizationId: user.organizationId,
      userId: user.id,
      action: "auth.login",
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return this.buildAuthResult(
      user.id,
      user.email,
      user.organizationId,
      user.role,
      user.fullName,
      org?.name ?? "",
      org?.plan ?? "starter",
    );
  }

  async logout(user: AuthUser, meta?: ReqMeta) {
    await this.audit.log({
      organizationId: user.organizationId,
      userId: user.userId,
      action: "auth.logout",
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });
    return { ok: true };
  }

  /**
   * Sign in (or sign up) a user via Google OAuth profile. New Google users get
   * a fresh organization + default brand, just like email/password registration.
   */
  async handleGoogle(
    profile: GoogleProfileResult,
    meta?: ReqMeta,
  ): Promise<AuthResult> {
    const found = await this.db
      .select()
      .from(users)
      .where(eq(users.email, profile.email))
      .limit(1);
    const existing = found[0];

    if (existing) {
      const orgRows = await this.db
        .select()
        .from(organizations)
        .where(eq(organizations.id, existing.organizationId))
        .limit(1);
      const org = orgRows[0];
      // Update avatar in case it's empty.
      if (!existing.avatarUrl && profile.avatarUrl) {
        await this.db
          .update(users)
          .set({ avatarUrl: profile.avatarUrl })
          .where(eq(users.id, existing.id));
      }
      await this.audit.log({
        organizationId: existing.organizationId,
        userId: existing.id,
        action: "auth.login.google",
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });
      return this.buildAuthResult(
        existing.id,
        existing.email,
        existing.organizationId,
        existing.role,
        existing.fullName,
        org?.name ?? "",
        org?.plan ?? "starter",
      );
    }

    // Brand new user via Google.
    const orgId = newId("org");
    const userId = newId("usr");
    const orgName = profile.fullName + "'s Workspace";
    const passwordHash = await bcrypt.hash(`google-${profile.googleId}-${Date.now()}`, 10);

    await this.db.insert(organizations).values({
      id: orgId,
      name: orgName,
      plan: "starter",
    });
    await this.db.insert(users).values({
      id: userId,
      organizationId: orgId,
      email: profile.email,
      passwordHash,
      fullName: profile.fullName,
      role: "owner",
      avatarUrl: profile.avatarUrl ?? null,
    });
    await this.db.insert(brands).values({
      id: newId("brd"),
      organizationId: orgId,
      name: orgName,
      description: "",
      industry: "",
      toneOfVoice: "Friendly Modern",
      ctaStyle: "Soft suggestive",
    });

    await this.audit.log({
      organizationId: orgId,
      userId,
      action: "auth.register.google",
      resource: `user:${userId}`,
      metadata: { email: profile.email },
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return this.buildAuthResult(
      userId,
      profile.email,
      orgId,
      "owner",
      profile.fullName,
      orgName,
      "starter",
    );
  }

  async me(userId: string) {
    const rows = await this.db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    const user = rows[0];
    if (!user) throw new UnauthorizedException();
    const orgRows = await this.db
      .select()
      .from(organizations)
      .where(eq(organizations.id, user.organizationId))
      .limit(1);
    const org = orgRows[0];
    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        avatarUrl: user.avatarUrl,
        organizationId: user.organizationId,
      },
      organization: org
        ? { id: org.id, name: org.name, plan: org.plan }
        : null,
    };
  }

  private async buildAuthResult(
    userId: string,
    email: string,
    organizationId: string,
    role: string,
    fullName: string,
    orgName: string,
    plan: string,
  ): Promise<AuthResult> {
    const accessToken = await this.jwt.signAsync({
      sub: userId,
      email,
      organizationId,
      role,
    });
    return {
      accessToken,
      user: { id: userId, email, fullName, role, organizationId },
      organization: { id: organizationId, name: orgName, plan },
    };
  }
}
