import { Request } from "express";

export interface AuthUser {
  userId: string;
  email: string;
  organizationId: string;
  role: string;
}

export interface AuthRequest extends Request {
  user: AuthUser;
}
