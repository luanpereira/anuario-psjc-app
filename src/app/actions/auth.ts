"use server";

import { redirect } from "next/navigation";
import { signIn, signOut } from "@/auth";
import {
  adminAllowlistConfigured,
  googleAuthConfigured,
} from "@/lib/auth-config";

export async function signInWithGoogle() {
  if (!googleAuthConfigured() || !adminAllowlistConfigured()) {
    redirect("/admin/login?error=AccessDenied");
  }
  await signIn("google", { redirectTo: "/admin" });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/admin/login" });
}
