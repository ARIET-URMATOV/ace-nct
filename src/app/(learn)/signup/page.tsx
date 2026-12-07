import { Suspense } from "react";
import { AuthForm } from "@/features/account/AuthForm";

export default function SignupPage() {
    return <Suspense><AuthForm mode="signup" /></Suspense>;
}
