import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { HeroSection } from "@/components/blocks/hero-section-1";
import FooterSection from "@/components/ui/footer";
import { dashboardPath } from "@/lib/routes";

export default async function HomePage() {
  const { userId } = await auth();

  if (userId) {
    redirect(dashboardPath);
  }

  return (
    <>
      <HeroSection />
      <FooterSection />
    </>
  );
}
