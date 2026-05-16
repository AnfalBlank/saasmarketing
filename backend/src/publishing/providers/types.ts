/**
 * Common interface for any publishing provider (Instagram, TikTok, FB, mock).
 * Implementations live next to this file and are dispatched via factory.
 */

export interface PublishInput {
  body: string;
  hashtags?: string[];
  imageUrl?: string;
  /** Optional CTA / first comment / link */
  link?: string;
  /** Resolved access token, ready to use */
  accessToken: string;
  /** Platform-side account id */
  accountId: string;
}

export interface PublishOk {
  ok: true;
  externalId: string;
  externalUrl?: string;
}

export interface PublishFail {
  ok: false;
  error: string;
  retryable: boolean;
}

export type PublishResult = PublishOk | PublishFail;

export interface PublishProvider {
  name: string;
  publish(input: PublishInput): Promise<PublishResult>;
}
