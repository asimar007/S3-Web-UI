import { SignUp } from "@clerk/nextjs";
import { authRoutes } from "@/lib/routes";
import { authAppearance } from "../../appearance";

export const metadata = { title: "Sign up" };

export default function SignupPage() {
  return (
    <SignUp
      appearance={authAppearance}
      routing="path"
      path={authRoutes.signUpUrl}
    />
  );
}
