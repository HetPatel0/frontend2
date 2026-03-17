"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { readSession, getErrorMessage } from "@/services/api";
import { getQueue, updateQueueStatus } from "@/services/cmsService";
import Navbar from "@/components/Navbar";
import { formatDate, formatLabel, getBadgeClass, getTodayString, getQueueTransitions } from "@/lib/utils";

export default function ReceptionistPage() {
    const router = useRouter();
    const [session, setSession] = useState(null);
    const [queueDate, setQueueDate] = useState(getTodayString());
    const [entries, setEntries] = useState([]);
    const [loading, setLoading] = useState(false);
    const [notice, setNotice] = useState(null);
    const [drafts, setDrafts] = useState({});
    const [updatingId, setUpdatingId] = useState(null);
    const [fetched, setFetched] = useState(false);

    useEffect(() => {
        const s = readSession();
        if (!s) { router.replace("/login"); return; }
        if (s.user?.role !== "receptionist") { router.replace("/"); return; }
        setSession(s);
        loadQueue(getTodayString());
    }, []);

    async function loadQueue(date) {
        setLoading(true);
        setNotice(null);
        try {
            const data = await getQueue(date);
            setEntries(data);
            const initDrafts = {};
            data.forEach((entry) => {
                const [first] = getQueueTransitions(entry.status);
                initDrafts[entry.id] = first || "";
            });
            setDrafts(initDrafts);
            setFetched(true);
        } catch (err) {
            setNotice({ type: "error", message: getErrorMessage(err) });
        } finally {
            setLoading(false);
        }
    }

    async function handleUpdate(entryId) {
        const nextStatus = drafts[entryId];
        if (!nextStatus) {
            setNotice({ type: "error", message: "Select a status to update to." });
            return;
        }
        setUpdatingId(entryId);
        try {
            await updateQueueStatus(entryId, { status: nextStatus });
            await loadQueue(queueDate);
            setNotice({ type: "success", message: `Queue #${entryId} updated to ${formatLabel(nextStatus)}.` });
        } catch (err) {
            setNotice({ type: "error", message: getErrorMessage(err) });
        } finally {
            setUpdatingId(null);
        }
    }

    const thCls = "border border-gray-200 px-3 py-2 text-left text-xs text-gray-500 uppercase tracking-wide bg-gray-50";
    const tdCls = "border border-gray-200 px-3 py-2";

    return (
        <>
            <Navbar session={session} />
            <div className="max-w-5xl mx-auto px-4 py-6">
                <h1 className="text-xl font-bold mb-5 pb-2 border-b border-gray-200">Receptionist — Daily Queue</h1>

                {notice && (
                    <div className={`mb-4 px-3 py-2 rounded text-sm border flex justify-between ${notice.type === "error" ? "bg-red-50 border-red-300 text-red-700" : "bg-green-50 border-green-300 text-green-700"}`}>
                        <span>{notice.message}</span>
                        <button onClick={() => setNotice(null)} className="ml-3 font-bold">×</button>
                    </div>
                )}

                {/* Date Picker */}
                <div className="bg-white border border-gray-200 rounded p-4 mb-5">
                    <h2 className="font-semibold text-sm text-gray-700 mb-3">Select Queue Date</h2>
                    <form onSubmit={(e) => { e.preventDefault(); loadQueue(queueDate); }} className="flex items-center gap-3">
                        <input
                            type="date"
                            value={queueDate}
                            onChange={(e) => setQueueDate(e.target.value)}
                            className="border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:border-blue-500"
                        />
                        <button type="submit" disabled={loading}
                            className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm rounded cursor-pointer">
                            {loading ? "Loading…" : "Fetch Queue"}
                        </button>
                    </form>
                </div>

                {/* Queue Table */}
                {fetched && (
                    <div className="bg-white border border-gray-200 rounded p-4">
                        <h2 className="font-semibold text-sm text-gray-700 mb-3">
                            Queue for {formatDate(queueDate)} — {entries.length} entries
                        </h2>
                        {loading ? (
                            <p className="text-gray-400 text-sm">Loading…</p>
                        ) : entries.length === 0 ? (
                            <p className="text-gray-400 text-sm">No queue entries for this date.</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm border-collapse">
                                    <thead>
                                        <tr>
                                            <th className={thCls}>Token #</th>
                                            <th className={thCls}>Patient</th>
                                            <th className={thCls}>Phone</th>
                                            <th className={thCls}>Time Slot</th>
                                            <th className={thCls}>Status</th>
                                            <th className={thCls}>Update To</th>
                                            <th className={thCls}>Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {entries.map((entry) => {
                                            const transitions = getQueueTransitions(entry.status);
                                            const isTerminal = transitions.length === 0;
                                            return (
                                                <tr key={entry.id} className="hover:bg-gray-50">
                                                    <td className={`${tdCls} font-bold`}>#{entry.tokenNumber}</td>
                                                    <td className={tdCls}>{entry.appointment?.patient?.name || "—"}</td>
                                                    <td className={tdCls}>{entry.appointment?.patient?.phone || "—"}</td>
                                                    <td className={tdCls}>{entry.appointment?.timeSlot || "—"}</td>
                                                    <td className={tdCls}>
                                                        <span className={getBadgeClass(entry.status)}>{formatLabel(entry.status)}</span>
                                                    </td>
                                                    <td className={tdCls}>
                                                        {isTerminal ? (
                                                            <span className="text-xs text-gray-400">Final</span>
                                                        ) : (
                                                            <select
                                                                value={drafts[entry.id] || ""}
                                                                onChange={(e) => setDrafts((p) => ({ ...p, [entry.id]: e.target.value }))}
                                                                className="border border-gray-300 rounded px-2 py-1 text-xs focus:outline-none"
                                                            >
                                                                {transitions.map((t) => (
                                                                    <option key={t} value={t}>{formatLabel(t)}</option>
                                                                ))}
                                                            </select>
                                                        )}
                                                    </td>
                                                    <td className={tdCls}>
                                                        {!isTerminal && (
                                                            <button
                                                                onClick={() => handleUpdate(entry.id)}
                                                                disabled={updatingId === entry.id}
                                                                className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs rounded cursor-pointer"
                                                            >
                                                                {updatingId === entry.id ? "…" : "Update"}
                                                            </button>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </>
    );
}
