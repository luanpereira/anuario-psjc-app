"use server";

import { redirect } from "next/navigation";
import { signIn, signOut } from "@/auth";
import { demoAuthEnabled } from "@/lib/auth-config";

export async function signInWithGoogle() {
  await signIn("google", { redirectTo: "/admin" });
}

export async function signInDemo() {
  if (!demoAuthEnabled()) {
    redirect("/admin/login?error=AccessDenied");
  }
  await signIn("demo", { redirectTo: "/admin" });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/admin/login" });
}
