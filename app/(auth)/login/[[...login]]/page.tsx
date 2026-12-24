import { SignIn } from "@clerk/nextjs";
import { authRoutes } from "@/lib/routes";
import { authAppearance } from "../../appearance";

export const metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <SignIn
      appearance={authAppearance}
      routing="path"
      path={authRoutes.signInUrl}
    />
  );
}
