import { MockPublishProvider } from "./mock.provider";
import { InstagramPublishProvider } from "./instagram.provider";
import { PublishProvider } from "./types";

const providers: Record<string, PublishProvider> = {
  mock: new MockPublishProvider(),
  instagram: new InstagramPublishProvider(),
  // Add tiktok, facebook, linkedin, twitter when their providers are implemented.
};

export function getPublishProvider(platform: string): PublishProvider {
  return providers[platform] ?? providers.mock;
}
