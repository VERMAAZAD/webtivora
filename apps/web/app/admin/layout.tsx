import { AuthBoundary } from "@/components/auth-boundary";
import { AdminFrame } from "@/features/admin/admin-frame";
export const metadata = { robots: { index: false, follow: false } };
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AuthBoundary><AdminFrame>{children}</AdminFrame></AuthBoundary>;
}
