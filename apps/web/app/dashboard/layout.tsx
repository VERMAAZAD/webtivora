import { AuthBoundary } from "@/components/auth-boundary";
import { PortalFrame } from "@/features/portal/portal-frame";
export const metadata = { robots: { index: false, follow: false } };
export default function PortalLayout({ children }: { children: React.ReactNode }) { return <AuthBoundary><PortalFrame>{children}</PortalFrame></AuthBoundary>; }
