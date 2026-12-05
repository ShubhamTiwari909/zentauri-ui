import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getPreviewSiteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL;
  }
  // Next.js sets NODE_ENV for its build and dev commands.
  // eslint-disable-next-line turbo/no-undeclared-env-vars
  return process.env.NODE_ENV === "development"
    ? "http://localhost:3000"
    : "https://zentauri-ui.vercel.app";
}
