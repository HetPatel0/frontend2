"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { readSession, getErrorMessage } from "@/services/api";
import {
    bookAppointment, getMyAppointments, getMyPrescriptions, getMyReports,
} from "@/services/cmsService";
import Navbar from "@/components/Navbar";
import { formatDate, formatDateTime, formatLabel, getBadgeClass, getTodayString } from "@/lib/utils";
import Link from "next/link";
import { Button } from "@base-ui/react";

export default function PatientPage() {
    const router = useRouter();
    const [session, setSession] = useState(null);
    const [loading, setLoading] = useState(true);
    const [notice, setNotice] = useState(null);
    const [appointments, setAppointments] = useState([]);
    const [prescriptions, setPrescriptions] = useState([]);
    const [reports, setReports] = useState([]);
    const [bookForm, setBookForm] = useState({ appointmentDate: getTodayString(), timeSlot: "10:00-10:15" });
    const [booking, setBooking] = useState(false);

    useEffect(() => {
        const s = readSession();
        if (!s) { router.replace("/login"); return; }
        if (s.user?.role !== "patient") { router.replace("/"); return; }
        setSession(s);
        loadData();
    }, []);

    async function loadData() {
        setLoading(true);
        try {
            const [appts, rxs, rpts] = await Promise.all([
                getMyAppointments(), getMyPrescriptions(), getMyReports(),
            ]);
            setAppointments(appts);
            setPrescriptions(rxs);
            setReports(rpts);
        } catch (err) {
            setNotice({ type: "error", message: getErrorMessage(err) });
        } finally {
            setLoading(false);
        }
    }

    async function handleBook(e) {
        e.preventDefault();
        setBooking(true);
        setNotice(null);
        try {
            await bookAppointment(bookForm);
            await loadData();
            setNotice({ type: "success", message: "Appointment booked successfully." });
        } catch (err) {
            setNotice({ type: "error", message: getErrorMessage(err) });
        } finally {
            setBooking(false);
        }
    }

    const inputCls = "w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500";
    const labelCls = "block text-xs font-semibold text-gray-600 mb-1";
    const thCls = "border border-gray-200 px-3 py-2 text-left text-xs text-gray-500 uppercase tracking-wide bg-gray-50";
    const tdCls = "border border-gray-200 px-3 py-1.5";

    function Notice() {
        if (!notice) return null;
        return (
            <div className={`mb-4 px-3 py-2 rounded text-sm border flex justify-between items-start ${notice.type === "error" ? "bg-red-50 border-red-300 text-red-700" : "bg-green-50 border-green-300 text-green-700"}`}>
                <span>{notice.message}</span>
                <button onClick={() => setNotice(null)} className="ml-3 font-bold">×</button>
            </div>
        );
    }

    return (
        <>
            <Navbar session={session} />
            <div className="max-w-5xl mx-auto px-4 py-6">
                <h1 className="text-xl font-bold mb-5 pb-2 border-b border-gray-200">Patient Portal</h1>
                <Notice />

                {/* Book Appointment */}
                <div className="bg-white border border-gray-200 rounded p-4 mb-5">
                    <h2 className="font-semibold text-sm text-gray-700 mb-3">Book Appointment</h2>
                    <form onSubmit={handleBook}>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                            <div>
                                <label className={labelCls}>Date *</label>
                                <input type="date" value={bookForm.appointmentDate} min={getTodayString()} required
                                    onChange={(e) => setBookForm((p) => ({ ...p, appointmentDate: e.target.value }))}
                                    className={inputCls} />
                            </div>
                            <div>
                                <label className={labelCls}>Time Slot *</label>
                                <input value={bookForm.timeSlot} required placeholder="e.g. 10:00-10:15"
                                    onChange={(e) => setBookForm((p) => ({ ...p, timeSlot: e.target.value }))}
                                    className={inputCls} />
                                <p className="text-xs text-gray-400 mt-1">Format: HH:MM-HH:MM</p>
                            </div>
                        </div>
                        <button type="submit" disabled={booking}
                            className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm rounded cursor-pointer">
                            {booking ? "Booking…" : "Book Appointment"}
                        </button>
                    </form>
                </div>

                {/* My Appointments */}
                <div className="bg-white border border-gray-200 rounded p-4 mb-5">
                    <div className="flex items-center gap-3 mb-3">
                        <h2 className="font-semibold text-sm text-gray-700">My Appointments ({appointments.length})</h2>
                        <button onClick={loadData} disabled={loading}
                            className="px-2 py-0.5 text-xs border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 cursor-pointer">
                            Refresh
                        </button>
                    </div>
                    {loading ? (
                        <p className="text-gray-400 text-sm">Loading…</p>
                    ) : appointments.length === 0 ? (
                        <p className="text-gray-400 text-sm">No appointments yet.</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm border-collapse">
                                <thead>
                                    <tr>
                                        <th className={thCls}>ID</th>
                                        <th className={thCls}>Date</th>
                                        <th className={thCls}>Time Slot</th>
                                        <th className={thCls}>Status</th>
                                        <th className={thCls}>Token</th>
                                        <th className={thCls}>Queue Status</th>
                                        <th className={thCls}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {appointments.map((appt) => (
                                        <tr key={appt.id} className="hover:bg-gray-50">
                                            <td className={tdCls}>#{appt.id}</td>
                                            <td className={tdCls}>{formatDate(appt.appointmentDate)}</td>
                                            <td className={tdCls}>{appt.timeSlot}</td>
                                            <td className={tdCls}><span className={getBadgeClass(appt.status)}>{formatLabel(appt.status)}</span></td>
                                            <td className={tdCls}>{appt.queueEntry?.tokenNumber ?? "—"}</td>
                                            <td className={tdCls}>
                                                {appt.queueEntry?.status
                                                    ? <span className={getBadgeClass(appt.queueEntry.status)}>{formatLabel(appt.queueEntry.status)}</span>
                                                    : "—"}
                                            </td>
                                            <td className={tdCls}>
                                                <Button className="px-2 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm rounded cursor-pointer">
                                                <Link href={`/patient/appointments/${appt.id}`}
                                                    className="">
                                                    View Details
                                                </Link>
                                            </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {/* My Prescriptions */}
                <div className="bg-white border border-gray-200 rounded p-4 mb-5">
                    <h2 className="font-semibold text-sm text-gray-700 mb-3">My Prescriptions ({prescriptions.length})</h2>
                    {loading ? <p className="text-gray-400 text-sm">Loading…</p>
                        : prescriptions.length === 0 ? <p className="text-gray-400 text-sm">No prescriptions yet.</p>
                            : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm border-collapse">
                                        <thead>
                                            <tr>
                                                <th className={thCls}>ID</th>
                                                <th className={thCls}>Appt ID</th>
                                                <th className={thCls}>Medicines</th>
                                                <th className={thCls}>Notes</th>
                                                <th className={thCls}>Date</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {prescriptions.map((rx) => (
                                                <tr key={rx.id} className="hover:bg-gray-50">
                                                    <td className={tdCls}>#{rx.id}</td>
                                                    <td className={tdCls}>#{rx.appointmentId}</td>
                                                    <td className={tdCls}>
                                                        {rx.medicines?.map((m, i) => (
                                                            <div key={i} className="text-xs">{m.name} — {m.dosage}, {m.duration}</div>
                                                        ))}
                                                    </td>
                                                    <td className={tdCls}>{rx.notes || "—"}</td>
                                                    <td className={tdCls}>{formatDateTime(rx.createdAt)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                </div>

                {/* My Reports */}
                <div className="bg-white border border-gray-200 rounded p-4">
                    <h2 className="font-semibold text-sm text-gray-700 mb-3">My Reports ({reports.length})</h2>
                    {loading ? <p className="text-gray-400 text-sm">Loading…</p>
                        : reports.length === 0 ? <p className="text-gray-400 text-sm">No reports yet.</p>
                            : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm border-collapse">
                                        <thead>
                                            <tr>
                                                <th className={thCls}>ID</th>
                                                <th className={thCls}>Appt ID</th>
                                                <th className={thCls}>Diagnosis</th>
                                                <th className={thCls}>Tests</th>
                                                <th className={thCls}>Remarks</th>
                                                <th className={thCls}>Date</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {reports.map((rpt) => (
                                                <tr key={rpt.id} className="hover:bg-gray-50">
                                                    <td className={tdCls}>#{rpt.id}</td>
                                                    <td className={tdCls}>#{rpt.appointmentId}</td>
                                                    <td className={tdCls}>{rpt.diagnosis}</td>
                                                    <td className={tdCls}>{rpt.testRecommended || "—"}</td>
                                                    <td className={tdCls}>{rpt.remarks || "—"}</td>
                                                    <td className={tdCls}>{formatDateTime(rpt.createdAt)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                </div>
            </div>
        </>
    );
}
