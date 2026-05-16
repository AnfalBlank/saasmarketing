import { Inject, Injectable, Logger } from "@nestjs/common";
import { desc, eq } from "drizzle-orm";
import { DRIZZLE, DrizzleDB } from "@/db/db.module";
import { auditLogs } from "@/db/schema";
import { newId } from "@/common/id";

interface LogInput {
  organizationId: string;
  userId?: string | null;
  action: string;
  resource?: string | null;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
  userAgent?: string | null;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  async log(input: LogInput): Promise<void> {
    try {
      await this.db.insert(auditLogs).values({
        id: newId("aud"),
        organizationId: input.organizationId,
        userId: input.userId ?? null,
        action: input.action,
        resource: input.resource ?? null,
        metadata: input.metadata ? JSON.stringify(input.metadata) : null,
        ipAddress: input.ipAddress ?? null,
        userAgent: input.userAgent ?? null,
      });
    } catch (e) {
      // Audit logging must never break the main flow.
      this.logger.warn(
        `audit.log failed: ${e instanceof Error ? e.message : String(e)}`,
      );
    }
  }

  async list(organizationId: string, limit = 100) {
    const rows = await this.db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.organizationId, organizationId))
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit);
    return rows.map((r) => ({
      ...r,
      metadata: r.metadata ? safeJson(r.metadata) : null,
      createdAt:
        r.createdAt instanceof Date ? r.createdAt.getTime() : r.createdAt,
    }));
  }
}

function safeJson(s: string) {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}
