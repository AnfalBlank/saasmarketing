import { PublishInput, PublishProvider, PublishResult } from "./types";
import { newId } from "@/common/id";

/**
 * Deterministic mock provider for development & demo.
 * Simulates a successful post with a fake URL — used when no real OAuth app
 * is configured.
 */
export class MockPublishProvider implements PublishProvider {
  name = "mock";

  async publish(input: PublishInput): Promise<PublishResult> {
    // Simulate network latency
    await new Promise((r) => setTimeout(r, 300 + Math.random() * 500));

    // 5% simulated failure to exercise retry path during testing
    if (Math.random() < 0.05) {
      return {
        ok: false,
        error: "Simulated transient network error",
        retryable: true,
      };
    }

    const id = newId("post");
    return {
      ok: true,
      externalId: id,
      externalUrl: `https://mock.local/${input.accountId}/${id}`,
    };
  }
}
