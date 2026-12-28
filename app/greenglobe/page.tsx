"use client";

import { useEffect } from "react";
import Cookies from "js-cookie";
import jwt from "jsonwebtoken";
import { useRouter } from "next/navigation";
import { GREEN_GLOBE_TRAVEL_SUMMARY_ROUTE, isGreenGlobeUser } from "@/lib/authUsers";

export default function GreenGlobeIndexPage() {
  const router = useRouter();

  useEffect(() => {
    const token = Cookies.get("isAuthenticated");
    if (!token) {
      router.replace("/");
      return;
    }
    try {
      const decoded = jwt.verify(token, "SUPERSECRET") as { email?: string };
      router.replace(isGreenGlobeUser(decoded.email) ? GREEN_GLOBE_TRAVEL_SUMMARY_ROUTE : "/");
    } catch {
      router.replace("/");
    }
  }, [router]);

  return null;
}
