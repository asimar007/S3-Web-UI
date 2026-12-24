import VaultUnlocker from "@/components/vault-unlocker";
import NavBar from "@/components/nav";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      <VaultUnlocker>
        <NavBar />
        {children}
      </VaultUnlocker>
    </div>
  );
}
