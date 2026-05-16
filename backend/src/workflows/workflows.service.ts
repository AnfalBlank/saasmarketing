import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, desc, eq } from "drizzle-orm";
import { DRIZZLE, DrizzleDB } from "@/db/db.module";
import { workflows, workflowRuns, type Workflow } from "@/db/schema";
import { newId } from "@/common/id";
import {
  CreateWorkflowDto,
  RunWorkflowDto,
  UpdateWorkflowDto,
  WorkflowStep,
} from "./dto";
import { AuthUser } from "@/common/types";
import { AiService } from "@/ai/ai.service";
import { Tool } from "@/ai/dto";

function deserialize(w: Workflow) {
  return {
    ...w,
    steps: safeJson(w.steps) ?? [],
    createdAt: w.createdAt instanceof Date ? w.createdAt.getTime() : w.createdAt,
    updatedAt: w.updatedAt instanceof Date ? w.updatedAt.getTime() : w.updatedAt,
  };
}

function safeJson(s: string | null | undefined) {
  if (!s) return null;
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

interface StepResult {
  type: string;
  status: "success" | "failed";
  durationMs: number;
  generationId?: string;
  output: unknown;
  summary: string;
  error?: string;
}

export type WorkflowStepResult = StepResult;

@Injectable()
export class WorkflowsService {
  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly ai: AiService,
  ) {}

  async list(organizationId: string) {
    const rows = await this.db
      .select()
      .from(workflows)
      .where(eq(workflows.organizationId, organizationId))
      .orderBy(desc(workflows.createdAt));
    return rows.map(deserialize);
  }

  async findOne(organizationId: string, id: string) {
    const rows = await this.db
      .select()
      .from(workflows)
      .where(
        and(eq(workflows.id, id), eq(workflows.organizationId, organizationId)),
      )
      .limit(1);
    if (!rows[0]) throw new NotFoundException("Workflow tidak ditemukan");
    return deserialize(rows[0]);
  }

  async create(organizationId: string, dto: CreateWorkflowDto) {
    const id = newId("wf");
    await this.db.insert(workflows).values({
      id,
      organizationId,
      name: dto.name,
      description: dto.description ?? null,
      steps: JSON.stringify(dto.steps),
    });
    return this.findOne(organizationId, id);
  }

  async update(organizationId: string, id: string, dto: UpdateWorkflowDto) {
    await this.findOne(organizationId, id);
    const update: Record<string, unknown> = { updatedAt: new Date() };
    if (dto.name !== undefined) update.name = dto.name;
    if (dto.description !== undefined) update.description = dto.description;
    if (dto.steps !== undefined) update.steps = JSON.stringify(dto.steps);
    if (dto.isActive !== undefined) update.isActive = dto.isActive;
    await this.db.update(workflows).set(update).where(eq(workflows.id, id));
    return this.findOne(organizationId, id);
  }

  async remove(organizationId: string, id: string) {
    await this.findOne(organizationId, id);
    await this.db.delete(workflows).where(eq(workflows.id, id));
    return { ok: true };
  }

  /**
   * Execute a workflow with real AI chaining. Each step calls the AI service
   * and feeds its output into the next step's input.
   */
  async run(user: AuthUser, id: string, payload: RunWorkflowDto) {
    const wf = await this.findOne(user.organizationId, id);
    const runId = newId("run");
    const startedAt = Date.now();
    const stepsConfig = wf.steps as WorkflowStep[];

    const topic = payload.topic ?? "produk";
    const platform = payload.platform ?? "instagram";
    const goal = payload.goal ?? "engagement";

    const stepResults: StepResult[] = [];
    let strategy: string | undefined;
    let caption: string | undefined;
    let seoNotes: string | undefined;
    let runStatus: "success" | "failed" = "success";
    let runError: string | undefined;

    try {
      for (const step of stepsConfig) {
        const stepStart = Date.now();
        try {
          const result = await this.executeStep(user, step.type, {
            topic,
            platform,
            goal,
            strategy,
            caption,
            seoNotes,
          });

          // Capture chained context.
          if (step.type === "strategist") strategy = result.summary;
          if (step.type === "copywriter") caption = result.summary;
          if (step.type === "seo") seoNotes = result.summary;

          stepResults.push({
            ...result,
            durationMs: Date.now() - stepStart,
          });
        } catch (e) {
          const message = e instanceof Error ? e.message : String(e);
          stepResults.push({
            type: step.type,
            status: "failed",
            durationMs: Date.now() - stepStart,
            output: null,
            summary: "",
            error: message,
          });
          runStatus = "failed";
          runError = `${step.type}: ${message}`;
          break;
        }
      }
    } catch (e) {
      runStatus = "failed";
      runError = e instanceof Error ? e.message : String(e);
    }

    const durationMs = Date.now() - startedAt;
    await this.db.insert(workflowRuns).values({
      id: runId,
      organizationId: user.organizationId,
      workflowId: wf.id,
      workflowName: wf.name,
      triggeredBy: user.userId,
      status: runStatus,
      durationMs,
      steps: JSON.stringify(stepResults),
      error: runError ?? null,
    });

    return {
      id: runId,
      workflowId: wf.id,
      workflowName: wf.name,
      status: runStatus,
      durationMs,
      steps: stepResults,
      error: runError,
    };
  }

  private async executeStep(
    user: AuthUser,
    type: string,
    ctx: {
      topic: string;
      platform: string;
      goal: string;
      strategy?: string;
      caption?: string;
      seoNotes?: string;
    },
  ): Promise<StepResult> {
    const baseTopic = ctx.strategy
      ? `${ctx.topic}\n\nKonteks dari step sebelumnya:\n${ctx.strategy}`
      : ctx.topic;

    if (type === "strategist") {
      const res = await this.ai.generate(user, {
        tool: "ideas" as Tool,
        topic: ctx.topic,
        platform: ctx.platform as never,
        goal: ctx.goal,
        count: "5",
        format: "Mixed",
      });
      const ideas = ((res.data as Record<string, unknown>).ideas as Array<
        Record<string, unknown>
      >) ?? [];
      const summary = ideas
        .slice(0, 5)
        .map((it) => {
          const d = it.day ?? "-";
          const t = it.title ?? "";
          return `Day ${d}: ${t}`;
        })
        .join("\n");
      return {
        type,
        status: "success",
        durationMs: 0,
        generationId: res.id,
        output: res.data,
        summary,
      };
    }

    if (type === "copywriter") {
      const res = await this.ai.generate(user, {
        tool: "caption" as Tool,
        topic: baseTopic,
        platform: ctx.platform as never,
        goal: ctx.goal,
      });
      const variants =
        ((res.data as Record<string, unknown>).variants as Array<
          Record<string, unknown>
        >) ?? [];
      const text = (variants[0]?.text as string) ?? "";
      return {
        type,
        status: "success",
        durationMs: 0,
        generationId: res.id,
        output: res.data,
        summary: text.slice(0, 400),
      };
    }

    if (type === "seo") {
      const res = await this.ai.generate(user, {
        tool: "seo" as Tool,
        topic: ctx.topic,
        format: "Keyword Cluster",
        duration: "Short",
      });
      const data = res.data as Record<string, unknown>;
      const summary = [
        data.metaTitle ? `Title: ${data.metaTitle}` : "",
        Array.isArray(data.keywords)
          ? `Keywords: ${(data.keywords as string[]).slice(0, 6).join(", ")}`
          : "",
      ]
        .filter(Boolean)
        .join("\n");
      return {
        type,
        status: "success",
        durationMs: 0,
        generationId: res.id,
        output: res.data,
        summary,
      };
    }

    if (type === "reviewer") {
      // Review step: re-run caption with explicit "improve" framing.
      const reviewTopic = ctx.caption
        ? `Periksa caption berikut. Apakah konsisten dengan brand tone, tidak repetitif, tidak hard sell, ada CTA?\n\n"""${ctx.caption}"""\n\nKalau ada masalah, sebutkan secara spesifik. Kalau lulus, balas "Approved".`
        : `Review topik: ${ctx.topic}`;
      const res = await this.ai.generate(user, {
        tool: "ideas" as Tool, // reuse JSON-ideas schema for structured QA
        topic: reviewTopic,
        platform: ctx.platform as never,
        count: "3",
        format: "Mixed",
        goal: "QA review",
      });
      const ideas = ((res.data as Record<string, unknown>).ideas as Array<
        Record<string, unknown>
      >) ?? [];
      const issues = ideas
        .slice(0, 3)
        .map((it) => `• ${(it.title as string) ?? "Issue"}`)
        .join("\n");
      const summary =
        issues || "Approved — tidak ada masalah signifikan.";
      return {
        type,
        status: "success",
        durationMs: 0,
        generationId: res.id,
        output: res.data,
        summary,
      };
    }

    if (type === "publish") {
      // Final step: just record decision; actual content insertion can be
      // a separate explicit action by user.
      return {
        type,
        status: "success",
        durationMs: 0,
        output: { note: "Pipeline complete. Content siap dikirim ke approval queue." },
        summary: "Pipeline complete. Ready for approval.",
      };
    }

    return {
      type,
      status: "failed",
      durationMs: 0,
      output: null,
      summary: "",
      error: `Unknown step type: ${type}`,
    };
  }

  async runs(organizationId: string, limit = 10) {
    const rows = await this.db
      .select()
      .from(workflowRuns)
      .where(eq(workflowRuns.organizationId, organizationId))
      .orderBy(desc(workflowRuns.createdAt))
      .limit(limit);
    return rows.map((r) => ({
      ...r,
      steps: safeJson(r.steps) ?? [],
      createdAt: r.createdAt instanceof Date ? r.createdAt.getTime() : r.createdAt,
    }));
  }
}
