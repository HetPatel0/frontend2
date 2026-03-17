"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { readSession } from "@/services/api";

export default function RootPage() {
  const router = useRouter();

  useEffect(() => {
    const session = readSession();
    if (!session) {
      router.replace("/login");
      return;
    }
    const role = session.user?.role;
    if (role === "admin") router.replace("/admin");
    else if (role === "patient") router.replace("/patient");
    else if (role === "receptionist") router.replace("/receptionist");
    else if (role === "doctor") router.replace("/doctor");
    else router.replace("/login");
  }, [router]);

  return (
    <div>
      Loading...
    </div>
  );
}
