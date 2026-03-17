"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { readSession, getErrorMessage } from "@/services/api";
import { getAppointmentDetails } from "@/services/cmsService";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import { formatDate, formatDateTime, formatLabel, getBadgeClass } from "@/lib/utils";
import { Button } from "@base-ui/react";
import { ArrowBigLeft, ArrowBigLeftDash } from "lucide-react";

export default function AppointmentDetailPage() {
    const router = useRouter();
    const params = useParams();
    const id = params.id;
    const [session, setSession] = useState(null);
    const [appt, setAppt] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const s = readSession();
        if (!s) { router.replace("/login"); return; }
        if (s.user?.role !== "patient") { router.replace("/"); return; }
        setSession(s);
        fetchDetails();
    }, [id]);

    async function fetchDetails() {
        setLoading(true);
        try {
            const data = await getAppointmentDetails(id);
            setAppt(data);
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }

    const thCls = "border border-gray-200 px-3 py-2 text-left text-xs text-gray-500 uppercase tracking-wide bg-gray-50";
    const tdCls = "border border-gray-200 px-3 py-1.5";

    return (
        <>
            <Navbar session={session} />
            <div className="max-w-4xl mx-auto px-4 py-6">
                <div className="mb-4">
                    <Button className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm rounded cursor-pointer">

                    <Link href="/patient">
                        <ArrowBigLeftDash/>
                      
                    </Link>
                    </Button>
                </div>
                <h1 className="text-xl font-bold mb-5 pb-2 border-b border-gray-200">
                    Appointment Details — #{id}
                </h1>

                {error && (
                    <div className="mb-4 px-3 py-2 bg-red-50 border border-red-300 text-red-700 text-sm rounded">{error}</div>
                )}

                {loading ? (
                    <p className="text-gray-400 text-sm">Loading…</p>
                ) : appt ? (
                    <div className="space-y-5">
                        {/* Appointment Info */}
                        <div className="bg-white border border-gray-200 rounded p-4">
                            <h2 className="font-semibold text-sm text-gray-700 mb-3">Appointment Info</h2>
                            <table className="w-full text-sm border-collapse">
                                <tbody>
                                    {[
                                        ["ID", `#${appt.id}`],
                                        ["Date", formatDate(appt.appointmentDate)],
                                        ["Time Slot", appt.timeSlot],
                                        ["Status", <span className={getBadgeClass(appt.status)}>{formatLabel(appt.status)}</span>],
                                        ["Booked On", formatDateTime(appt.createdAt)],
                                    ].map(([label, val]) => (
                                        <tr key={label} className="border-b border-gray-100 last:border-0">
                                            <th className="py-1.5 pr-4 text-left text-xs text-gray-500 font-medium w-36">{label}</th>
                                            <td className="py-1.5 font-medium">{val}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Queue Entry */}
                        {appt.queueEntry && (
                            <div className="bg-white border border-gray-200 rounded p-4">
                                <h2 className="font-semibold text-sm text-gray-700 mb-3">Queue Entry</h2>
                                <table className="w-full text-sm border-collapse">
                                    <tbody>
                                        {[
                                            ["Token #", appt.queueEntry.tokenNumber],
                                            ["Status", <span className={getBadgeClass(appt.queueEntry.status)}>{formatLabel(appt.queueEntry.status)}</span>],
                                            ["Queue Date", formatDate(appt.queueEntry.queueDate)],
                                        ].map(([label, val]) => (
                                            <tr key={label} className="border-b border-gray-100 last:border-0">
                                                <th className="py-1.5 pr-4 text-left text-xs text-gray-500 font-medium w-36">{label}</th>
                                                <td className="py-1.5 font-medium">{val}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* Prescription */}
                        <div className="bg-white border border-gray-200 rounded p-4">
                            <h2 className="font-semibold text-sm text-gray-700 mb-3">Prescription</h2>
                            {appt.prescription ? (
                                <>
                                    <table className="w-full text-sm border-collapse mb-3">
                                        <tbody>
                                            {[
                                                ["Notes", appt.prescription.notes || "—"],
                                                ["Added On", formatDateTime(appt.prescription.createdAt)],
                                            ].map(([label, val]) => (
                                                <tr key={label} className="border-b border-gray-100 last:border-0">
                                                    <th className="py-1.5 pr-4 text-left text-xs text-gray-500 font-medium w-36">{label}</th>
                                                    <td className="py-1.5">{val}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    {appt.prescription.medicines?.length > 0 && (
                                        <div className="overflow-x-auto">
                                            <p className="text-xs font-semibold text-gray-600 mb-2">Medicines</p>
                                            <table className="w-full text-sm border-collapse">
                                                <thead>
                                                    <tr>
                                                        <th className={thCls}>Medicine</th>
                                                        <th className={thCls}>Dosage</th>
                                                        <th className={thCls}>Duration</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {appt.prescription.medicines.map((m, i) => (
                                                        <tr key={i} className="hover:bg-gray-50">
                                                            <td className={tdCls}>{m.name}</td>
                                                            <td className={tdCls}>{m.dosage}</td>
                                                            <td className={tdCls}>{m.duration}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </>
                            ) : (
                                <p className="text-gray-400 text-sm">No prescription added yet.</p>
                            )}
                        </div>

                        {/* Report */}
                        <div className="bg-white border border-gray-200 rounded p-4">
                            <h2 className="font-semibold text-sm text-gray-700 mb-3">Medical Report</h2>
                            {appt.report ? (
                                <table className="w-full text-sm border-collapse">
                                    <tbody>
                                        {[
                                            ["Diagnosis", appt.report.diagnosis],
                                            ["Tests Recommended", appt.report.testRecommended || "—"],
                                            ["Remarks", appt.report.remarks || "—"],
                                            ["Added On", formatDateTime(appt.report.createdAt)],
                                        ].map(([label, val]) => (
                                            <tr key={label} className="border-b border-gray-100 last:border-0">
                                                <th className="py-1.5 pr-4 text-left text-xs text-gray-500 font-medium w-36">{label}</th>
                                                <td className="py-1.5">{val}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <p className="text-gray-400 text-sm">No report added yet.</p>
                            )}
                        </div>
                    </div>
                ) : null}
            </div>
        </>
    );
}
