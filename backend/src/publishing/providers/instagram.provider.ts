import { PublishInput, PublishProvider, PublishResult } from "./types";

/**
 * Instagram Graph API publisher (Business/Creator accounts).
 *
 * IMPORTANT: This provider is an integration scaffold, NOT a turnkey solution.
 * To use it in production you need:
 *   1. A Meta App registered at developers.facebook.com
 *   2. Instagram Graph API + instagram_basic + instagram_content_publish scopes
 *   3. The IG account connected to a Facebook Page (Business)
 *   4. App Review approval for content publishing
 *
 * Once you have a long-lived access token + IG Business User ID, the flow is:
 *   POST /{ig-user-id}/media          → returns container ID
 *   POST /{ig-user-id}/media_publish  → returns post ID
 *
 * Without an imageUrl the API only supports captions on a post, which IG
 * doesn't allow standalone — text-only posts aren't supported by the API.
 * That's why the implementation requires an imageUrl.
 */
export class InstagramPublishProvider implements PublishProvider {
  name = "instagram";

  async publish(input: PublishInput): Promise<PublishResult> {
    if (!input.accessToken) {
      return {
        ok: false,
        error: "Missing access token. Connect an Instagram account first.",
        retryable: false,
      };
    }
    if (!input.imageUrl) {
      return {
        ok: false,
        error:
          "Instagram Graph API requires an image URL. Generate or upload an image, then publish.",
        retryable: false,
      };
    }

    const captionParts = [input.body];
    if (input.hashtags?.length) captionParts.push(input.hashtags.join(" "));
    const caption = captionParts.filter(Boolean).join("\n\n");

    try {
      // Step 1 — create media container
      const containerRes = await fetch(
        `https://graph.facebook.com/v19.0/${input.accountId}/media?` +
          new URLSearchParams({
            image_url: input.imageUrl,
            caption,
            access_token: input.accessToken,
          }),
        { method: "POST" },
      );
      if (!containerRes.ok) {
        return {
          ok: false,
          error: `IG /media failed: ${containerRes.status} ${await containerRes.text()}`,
          retryable: containerRes.status >= 500,
        };
      }
      const containerJson = (await containerRes.json()) as { id?: string };
      if (!containerJson.id) {
        return {
          ok: false,
          error: "IG /media did not return container id",
          retryable: false,
        };
      }

      // Step 2 — publish container
      const publishRes = await fetch(
        `https://graph.facebook.com/v19.0/${input.accountId}/media_publish?` +
          new URLSearchParams({
            creation_id: containerJson.id,
            access_token: input.accessToken,
          }),
        { method: "POST" },
      );
      if (!publishRes.ok) {
        return {
          ok: false,
          error: `IG /media_publish failed: ${publishRes.status} ${await publishRes.text()}`,
          retryable: publishRes.status >= 500,
        };
      }
      const publishJson = (await publishRes.json()) as { id?: string };
      if (!publishJson.id) {
        return {
          ok: false,
          error: "IG /media_publish did not return post id",
          retryable: false,
        };
      }

      return {
        ok: true,
        externalId: publishJson.id,
        externalUrl: `https://instagram.com/p/${publishJson.id}`,
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
        retryable: true,
      };
    }
  }
}
