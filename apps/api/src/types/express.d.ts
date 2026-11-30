import type { UserDoc } from "../models/User";
declare global {
  namespace Express {
    interface Request { auth?: { user: UserDoc; family: string }; clientId?: import("mongoose").Types.ObjectId }
  }
}
export {};
