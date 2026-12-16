import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import { getCurrentUser } from "@/lib/auth";

/** Everything past the front door gets the nav and the footer. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <>
      <Nav user={user ? { name: user.profile?.display_name ?? null, username: user.profile?.username ?? null } : null} />
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
