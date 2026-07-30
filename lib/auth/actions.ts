"use server";

import { redirect } from "next/navigation";

import {
  clearSessionCookie,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth/session";

export type LoginState = {
  error?: string;
};

export async function loginAction(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const password = String(formData.get("password") ?? "");
  if (!password) {
    return { error: "Enter your password." };
  }
  try {
    if (!verifyPassword(password)) {
      return { error: "Incorrect password." };
    }
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Auth configuration error.",
    };
  }
  try {
    await setSessionCookie();
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "AUTH_SECRET missing.",
    };
  }
  redirect("/");
}

export async function logoutAction(): Promise<void> {
  await clearSessionCookie();
  redirect("/login");
}
