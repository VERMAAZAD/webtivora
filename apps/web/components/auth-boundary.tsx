"use client";
import { AuthProvider } from "@/lib/auth";
// Only the (auth), /admin and /dashboard areas mount this, so public pages make no auth calls and ship no auth code.
export const AuthBoundary = ({ children }: { children: React.ReactNode }) => <AuthProvider>{children}</AuthProvider>;
