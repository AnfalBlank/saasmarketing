import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { Strategy, Profile } from "passport-google-oauth20";

export interface GoogleProfileResult {
  email: string;
  fullName: string;
  avatarUrl?: string;
  googleId: string;
}

/**
 * Google OAuth strategy. Active only when GOOGLE_CLIENT_ID is configured.
 * The strategy is registered as 'google' so guards can opt-in selectively.
 */
@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, "google") {
  private static readonly logger = new Logger("GoogleStrategy");

  constructor(config: ConfigService) {
    super({
      clientID: config.get<string>("GOOGLE_CLIENT_ID") ?? "missing",
      clientSecret: config.get<string>("GOOGLE_CLIENT_SECRET") ?? "missing",
      callbackURL:
        config.get<string>("GOOGLE_CALLBACK_URL") ??
        "http://localhost:4000/api/auth/google/callback",
      scope: ["email", "profile"],
    });
  }

  async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
  ): Promise<GoogleProfileResult> {
    const email = profile.emails?.[0]?.value;
    if (!email) throw new Error("Google account did not return an email");
    return {
      email: email.toLowerCase(),
      fullName: profile.displayName || email,
      avatarUrl: profile.photos?.[0]?.value,
      googleId: profile.id,
    };
  }
}
