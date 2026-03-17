"use client";

import { useRouter } from "next/navigation";
import { clearSession } from "@/services/api";
import { getBadgeClass, formatLabel } from "@/lib/utils";
import { Button } from "@base-ui/react";

export default function Navbar({ session }) {
    const router = useRouter();

    function handleLogout() {
        clearSession();
        router.push("/login");
    }

    return (
        <nav className="bg-zinc-800    text-white px-4 py-2.5 flex items-center justify-around gap-3">
            <span className="font-extrabold  text-base">Clinic Management</span>
            {session && (
                <div className="flex items-center gap-3 text-sm">
                    <span className="text-zinc-300 font-semibold gap-3 mr-3 flex items-center justify-center ">
                        {session.user?.name} 
                        <span className={(session.user?.role)}>
                            {formatLabel(session.user?.role)}
                        </span>
                    </span>
                    {session.user?.clinicName && (
                        <span>
                            {session.user.clinicName}
                        </span>
                    )}
                    <Button
                        onClick={handleLogout}
                        className="px-3 py-1 font-semibold bg-zinc-600 hover:bg-zinc-500 rounded border zinc-gray-500 cursor-pointer"
                    >
                        Logout
                    </Button>
                </div>
            )}
        </nav>
    );
}
