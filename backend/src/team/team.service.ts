import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { and, desc, eq } from "drizzle-orm";
import * as bcrypt from "bcryptjs";
import { DRIZZLE, DrizzleDB } from "@/db/db.module";
import { users, type User } from "@/db/schema";
import { newId } from "@/common/id";
import { InviteMemberDto, UpdateMemberDto } from "./dto";

function publicUser(u: User) {
  return {
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    role: u.role,
    avatarUrl: u.avatarUrl,
    createdAt: u.createdAt instanceof Date ? u.createdAt.getTime() : u.createdAt,
  };
}

@Injectable()
export class TeamService {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  async list(organizationId: string) {
    const rows = await this.db
      .select()
      .from(users)
      .where(eq(users.organizationId, organizationId))
      .orderBy(desc(users.createdAt));
    return rows.map(publicUser);
  }

  async invite(
    organizationId: string,
    actorRole: string,
    dto: InviteMemberDto,
  ) {
    if (!["owner", "admin"].includes(actorRole)) {
      throw new ForbiddenException("Hanya owner/admin yang dapat mengundang");
    }
    const exists = await this.db
      .select()
      .from(users)
      .where(eq(users.email, dto.email.toLowerCase()))
      .limit(1);
    if (exists.length) throw new ConflictException("Email sudah terdaftar");

    const id = newId("usr");
    const passwordHash = await bcrypt.hash(dto.password, 10);
    await this.db.insert(users).values({
      id,
      organizationId,
      email: dto.email.toLowerCase(),
      passwordHash,
      fullName: dto.fullName,
      role: dto.role,
    });
    const rows = await this.db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    return publicUser(rows[0]);
  }

  async update(
    organizationId: string,
    actorRole: string,
    targetId: string,
    dto: UpdateMemberDto,
  ) {
    if (!["owner", "admin"].includes(actorRole)) {
      throw new ForbiddenException();
    }
    const found = await this.db
      .select()
      .from(users)
      .where(
        and(eq(users.id, targetId), eq(users.organizationId, organizationId)),
      )
      .limit(1);
    if (!found[0]) throw new NotFoundException();

    const update: Record<string, unknown> = { updatedAt: new Date() };
    if (dto.fullName !== undefined) update.fullName = dto.fullName;
    if (dto.role !== undefined) update.role = dto.role;
    await this.db.update(users).set(update).where(eq(users.id, targetId));
    const rows = await this.db
      .select()
      .from(users)
      .where(eq(users.id, targetId))
      .limit(1);
    return publicUser(rows[0]);
  }

  async remove(
    organizationId: string,
    actorRole: string,
    actorId: string,
    targetId: string,
  ) {
    if (!["owner", "admin"].includes(actorRole)) {
      throw new ForbiddenException();
    }
    if (actorId === targetId) {
      throw new ForbiddenException("Tidak dapat menghapus akun sendiri");
    }
    const found = await this.db
      .select()
      .from(users)
      .where(
        and(eq(users.id, targetId), eq(users.organizationId, organizationId)),
      )
      .limit(1);
    if (!found[0]) throw new NotFoundException();
    await this.db.delete(users).where(eq(users.id, targetId));
    return { ok: true };
  }
}
