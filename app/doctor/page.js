"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { readSession, getErrorMessage } from "@/services/api";
import { getDoctorQueue, addPrescription, addReport } from "@/services/cmsService";
import Navbar from "@/components/Navbar";
import { formatLabel, getBadgeClass } from "@/lib/utils";
import { RefreshCw } from "lucide-react";
import { Button } from "@base-ui/react";

function makeMedicine() { return { name: "", dosage: "", duration: "" }; }
function makePrescriptionDraft() { return { medicines: [makeMedicine()], notes: "" }; }
function makeReportDraft() { return { diagnosis: "", testRecommended: "", remarks: "" }; }

export default function DoctorPage() {
    const router = useRouter();
    const [session, setSession] = useState(null);
    const [queue, setQueue] = useState([]);
    const [loading, setLoading] = useState(true);
    const [notice, setNotice] = useState(null);
    const [prescForms, setPrescForms] = useState({});
    const [reportForms, setReportForms] = useState({});
    const [prescSubmitting, setPrescSubmitting] = useState(null);
    const [reportSubmitting, setReportSubmitting] = useState(null);
    const [expanded, setExpanded] = useState({});

    useEffect(() => {
        const s = readSession();
        if (!s) { router.replace("/login"); return; }
        if (s.user?.role !== "doctor") { router.replace("/"); return; }
        setSession(s);
        loadQueue();
    }, []);

    async function loadQueue() {
        setLoading(true);
        try {
            const data = await getDoctorQueue();
            setQueue(data);
        } catch (err) {
            setNotice({ type: "error", message: getErrorMessage(err) });
        } finally {
            setLoading(false);
        }
    }

    const getPrescForm = (id) => prescForms[id] || makePrescriptionDraft();
    const getReportForm = (id) => reportForms[id] || makeReportDraft();

    function setPrescField(id, field, value) {
        setPrescForms((prev) => {
            const base = prev[id] || makePrescriptionDraft();
            return { ...prev, [id]: { ...base, [field]: value } };
        });
    }

    function setPrescMedicine(id, idx, field, value) {
        setPrescForms((prev) => {
            const base = prev[id] || makePrescriptionDraft();
            return { ...prev, [id]: { ...base, medicines: base.medicines.map((m, i) => i === idx ? { ...m, [field]: value } : m) } };
        });
    }

    function addMedicineRow(id) {
        setPrescForms((prev) => {
            const base = prev[id] || makePrescriptionDraft();
            return { ...prev, [id]: { ...base, medicines: [...base.medicines, makeMedicine()] } };
        });
    }

    function removeMedicineRow(id, idx) {
        setPrescForms((prev) => {
            const base = prev[id] || makePrescriptionDraft();
            const medicines = base.medicines.filter((_, i) => i !== idx);
            return { ...prev, [id]: { ...base, medicines: medicines.length ? medicines : [makeMedicine()] } };
        });
    }

    async function handlePrescriptionSubmit(e, aptId) {
        e.preventDefault();
        const form = getPrescForm(aptId);
        const medicines = form.medicines
            .map((m) => ({ name: m.name.trim(), dosage: m.dosage.trim(), duration: m.duration.trim() }))
            .filter((m) => m.name && m.dosage && m.duration);
        if (!medicines.length) {
            setNotice({ type: "error", message: "Add at least one complete medicine (name, dosage, duration)." });
            return;
        }
        setPrescSubmitting(aptId);
        setNotice(null);
        try {
            await addPrescription(aptId, { medicines, notes: form.notes.trim() });
            setPrescForms((prev) => ({ ...prev, [aptId]: makePrescriptionDraft() }));
            await loadQueue();
            setNotice({ type: "success", message: `Prescription saved for appointment #${aptId}.` });
        } catch (err) {
            setNotice({ type: "error", message: getErrorMessage(err) });
        } finally {
            setPrescSubmitting(null);
        }
    }

    function setReportField(id, field, value) {
        setReportForms((prev) => {
            const base = prev[id] || makeReportDraft();
            return { ...prev, [id]: { ...base, [field]: value } };
        });
    }

    async function handleReportSubmit(e, aptId) {
        e.preventDefault();
        const form = getReportForm(aptId);
        if (!form.diagnosis.trim()) {
            setNotice({ type: "error", message: "Diagnosis is required." });
            return;
        }
        setReportSubmitting(aptId);
        setNotice(null);
        try {
            await addReport(aptId, {
                diagnosis: form.diagnosis.trim(),
                testRecommended: form.testRecommended.trim(),
                remarks: form.remarks.trim(),
            });
            setReportForms((prev) => ({ ...prev, [aptId]: makeReportDraft() }));
            await loadQueue();
            setNotice({ type: "success", message: `Report saved for appointment #${aptId}.` });
        } catch (err) {
            setNotice({ type: "error", message: getErrorMessage(err) });
        } finally {
            setReportSubmitting(null);
        }
    }

    const inputCls = "w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500";
    const labelCls = "block text-xs font-semibold text-gray-600 mb-1";

    return (
        <>
            <Navbar session={session} />
            <div className="max-w-5xl mx-auto px-4 py-6">
                <div className="flex items-center gap-3 mb-5 pb-2 border-b border-gray-200">
                    <h1 className="text-xl font-bold">Doctor — Today&apos;s Queue</h1>
                    <Button onClick={loadQueue} disabled={loading}
                        className="px-2.5 py-1 text-xs border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 cursor-pointer">
                        <RefreshCw/>
                    </Button>
                </div>

                {notice && (
                    <div className={`mb-4 px-3 py-2 rounded text-sm border flex justify-between ${notice.type === "error" ? "bg-red-50 border-red-300 text-red-700" : "bg-green-50 border-green-300 text-green-700"}`}>
                        <span>{notice.message}</span>
                        <button onClick={() => setNotice(null)} className="ml-3 font-bold">×</button>
                    </div>
                )}

                {loading ? (
                    <p className="text-gray-400 text-sm">Loading queue…</p>
                ) : queue.length === 0 ? (
                    <div className="bg-white border border-gray-200 rounded p-4">
                        <p className="text-gray-400 text-sm">No patients in today&apos;s queue.</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {queue.map((item) => {
                            const aptId = item.appointmentId;
                            const isOpen = expanded[aptId];
                            const prescForm = getPrescForm(aptId);
                            const reportForm = getReportForm(aptId);

                            return (
                                <div key={item.id} className="bg-white border border-gray-200 rounded p-4">
                                    {/* Header */}
                                    <div className="flex items-center justify-between gap-3 flex-wrap">
                                        <div className="flex items-center gap-3 flex-wrap">
                                            <span className="font-bold">Token #{item.tokenNumber}</span>
                                            <span className="text-gray-700">{item.patientName}</span>
                                            <span className={getBadgeClass(item.status)}>{formatLabel(item.status)}</span>
                                            <span className="text-xs text-gray-400">Appt #{aptId}</span>
                                        </div>
                                        <Button
                                            onClick={() => setExpanded((p) => ({ ...p, [aptId]: !p[aptId] }))}
                                            className="px-3 py-1 text-md font-medium border border-zinc-300 rounded hover:bg-zinc-50 cursor-pointer"
                                        >
                                            {isOpen ? "Collapse" : "Add Prescription / Report"}
                                        </Button>
                                    </div>

                                    {isOpen && (
                                        <div className="mt-4 space-y-5">
                                            {/* Prescription Form */}
                                            <div className="border-t border-gray-100 pt-4">
                                                <h3 className="text-xs font-semibold text-gray-600 mb-3 uppercase tracking-wide">Add Prescription</h3>
                                                <form onSubmit={(e) => handlePrescriptionSubmit(e, aptId)}>
                                                    {prescForm.medicines.map((med, idx) => (
                                                        <div key={idx} className="grid grid-cols-3 gap-2 mb-2 items-end">
                                                            <div>
                                                                {idx === 0 && <label className={labelCls}>Medicine</label>}
                                                                <input value={med.name} onChange={(e) => setPrescMedicine(aptId, idx, "name", e.target.value)}
                                                                    placeholder="e.g. Paracetamol" className={inputCls} />
                                                            </div>
                                                            <div>
                                                                {idx === 0 && <label className={labelCls}>Dosage</label>}
                                                                <input value={med.dosage} onChange={(e) => setPrescMedicine(aptId, idx, "dosage", e.target.value)}
                                                                    placeholder="e.g. 500mg" className={inputCls} />
                                                            </div>
                                                            <div className="flex gap-2 items-end">
                                                                <div className="flex-1">
                                                                    {idx === 0 && <label className={labelCls}>Duration</label>}
                                                                    <input value={med.duration} onChange={(e) => setPrescMedicine(aptId, idx, "duration", e.target.value)}
                                                                        placeholder="e.g. 5 days" className={inputCls} />
                                                                </div>
                                                                <button type="button" onClick={() => removeMedicineRow(aptId, idx)}
                                                                    className="mb-0 px-2 py-1.5 text-xs bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 rounded cursor-pointer">
                                                                    ×
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ))}
                                                    <button type="button" onClick={() => addMedicineRow(aptId)}
                                                        className="mb-3 px-3 py-1 text-xs border border-gray-300 rounded hover:bg-gray-50 cursor-pointer">
                                                        + Add Medicine
                                                    </button>
                                                    <div className="mb-3">
                                                        <label className={labelCls}>Notes</label>
                                                        <textarea value={prescForm.notes} onChange={(e) => setPrescField(aptId, "notes", e.target.value)}
                                                            placeholder="e.g. Take after meals" rows={2}
                                                            className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:border-blue-500 resize-y" />
                                                    </div>
                                                    <button type="submit" disabled={prescSubmitting === aptId}
                                                        className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs rounded cursor-pointer">
                                                        {prescSubmitting === aptId ? "Saving…" : "Save Prescription"}
                                                    </button>
                                                </form>
                                            </div>

                                            {/* Report Form */}
                                            <div className="border-t border-gray-100 pt-4">
                                                <h3 className="text-xs font-semibold text-gray-600 mb-3 uppercase tracking-wide">Add Report</h3>
                                                <form onSubmit={(e) => handleReportSubmit(e, aptId)}>
                                                    <div className="space-y-3 mb-3">
                                                        <div>
                                                            <label className={labelCls}>Diagnosis *</label>
                                                            <input value={reportForm.diagnosis} onChange={(e) => setReportField(aptId, "diagnosis", e.target.value)}
                                                                required placeholder="e.g. Viral Fever" className={inputCls} />
                                                        </div>
                                                        <div>
                                                            <label className={labelCls}>Tests Recommended</label>
                                                            <input value={reportForm.testRecommended} onChange={(e) => setReportField(aptId, "testRecommended", e.target.value)}
                                                                placeholder="e.g. Blood Test" className={inputCls} />
                                                        </div>
                                                        <div>
                                                            <label className={labelCls}>Remarks</label>
                                                            <textarea value={reportForm.remarks} onChange={(e) => setReportField(aptId, "remarks", e.target.value)}
                                                                placeholder="e.g. Rest for 3 days" rows={2}
                                                                className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:border-blue-500 resize-y" />
                                                        </div>
                                                    </div>
                                                    <button type="submit" disabled={reportSubmitting === aptId}
                                                        className="px-4 py-1.5 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white text-xs rounded cursor-pointer">
                                                        {reportSubmitting === aptId ? "Saving…" : "Save Report"}
                                                    </button>
                                                </form>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </>
    );
}
