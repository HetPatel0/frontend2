"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { readSession, getErrorMessage } from "@/services/api";
import { getClinicInfo, getUsers, createUser } from "@/services/cmsService";
import Navbar from "@/components/Navbar";
import { formatDateTime, formatLabel, getBadgeClass } from "@/lib/utils";

export default function AdminPage() {
    const router = useRouter();
    const [session, setSession] = useState(null);
    const [clinic, setClinic] = useState(null);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [notice, setNotice] = useState(null);
    const [createForm, setCreateForm] = useState({
        name: "", email: "", password: "", role: "patient", phone: "",
    });
    const [creating, setCreating] = useState(false);

    useEffect(() => {
        const s = readSession();
        if (!s) { router.replace("/login"); return; }
        if (s.user?.role !== "admin") { router.replace("/"); return; }
        setSession(s);
        loadData();
    }, []);

    async function loadData() {
        setLoading(true);
        try {
            const [clinicData, usersData] = await Promise.all([getClinicInfo(), getUsers()]);
            setClinic(clinicData);
            setUsers(usersData);
        } catch (err) {
            setNotice({ type: "error", message: getErrorMessage(err) });
        } finally {
            setLoading(false);
        }
    }

    function handleFormChange(e) {
        setCreateForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    }

    async function handleCreateUser(e) {
        e.preventDefault();
        setCreating(true);
        setNotice(null);
        try {
            await createUser(createForm);
            setCreateForm({ name: "", email: "", password: "", role: "patient", phone: "" });
            await loadData();
            setNotice({ type: "success", message: "User created successfully." });
        } catch (err) {
            setNotice({ type: "error", message: getErrorMessage(err) });
        } finally {
            setCreating(false);
        }
    }

    const inputCls = "w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500";
    const labelCls = "block text-xs font-semibold text-gray-600 mb-1";

    return (
        <>
            <Navbar session={session} />
            <div className="max-w-5xl mx-auto px-4 py-6">
                <h1 className="text-xl font-bold mb-5 pb-2 border rounded-2xl border-gray-500 shadow-lg p-3 ">Admin Dashboard</h1>

                {notice && (
                    <div className={`mb-4 px-3 py-2 rounded text-sm border ${notice.type === "error" ? "bg-red-50 border-red-300 text-red-700" : "bg-green-50 border-green-300 text-green-700"}`}>
                        {notice.message}
                        <button onClick={() => setNotice(null)} className="float-right font-bold leading-none">×</button>
                    </div>
                )}

                {/* Clinic Info */}
                <div className="bg-white border border-gray-200 shadow-lg rounded p-4 mb-5">
                    <h2 className="font-semibold text-sm text-gray-700 mb-3">Clinic Information</h2>
                    {loading ? (
                        <p className="text-gray-400 text-sm">Loading…</p>
                    ) : clinic ? (
                        <table className="w-full text-sm border-collapse">
                            <tbody>
                                {[
                                    ["ID", clinic.id],
                                    ["Name", clinic.name],
                                    ["Code", clinic.code],
                                    ["Total Doctors", clinic.doctorCount ?? "—"],
                                    ["Total Receptionists", clinic.receptionistCount ?? "—"],
                                    ["Total Patients", clinic.patientCount ?? "—"],
                                ].map(([label, val]) => (
                                    <tr key={label} className="border-b border-gray-100 last:border-0">
                                        <th className="py-1.5 pr-4 text-left text-xs text-gray-500 font-medium w-40">{label}</th>
                                        <td className="py-1.5 font-medium">{val}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <p className="text-gray-400 text-sm">No data.</p>
                    )}
                </div>

                {/* Create User */}
                <div className="bg-white border border-gray-200 shadow-lg shadow-lg rounded p-4 mb-5">
                    <h2 className="font-semibold text-sm text-gray-700 mb-3">Create New User</h2>
                    <form onSubmit={handleCreateUser}>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-3">
                            <div>
                                <label className={labelCls}>Full Name *</label>
                                <input name="name" value={createForm.name} onChange={handleFormChange} required minLength={3} placeholder="John Doe" className={inputCls} />
                            </div>
                            <div>
                                <label className={labelCls}>Email *</label>
                                <input name="email" type="email" value={createForm.email} onChange={handleFormChange} required placeholder="user@clinic.local" className={inputCls} />
                            </div>
                            <div>
                                <label className={labelCls}>Password *</label>
                                <input name="password" type="password" value={createForm.password} onChange={handleFormChange} required minLength={6} placeholder="Min 6 characters" className={inputCls} />
                            </div>
                            <div>
                                <label className={labelCls}>Role *</label>
                                <select name="role" value={createForm.role} onChange={handleFormChange} className={inputCls}>
                                    <option value="patient">Patient</option>
                                    <option value="doctor">Doctor</option>
                                    <option value="receptionist">Receptionist</option>
                                </select>
                            </div>
                            <div>
                                <label className={labelCls}>Phone</label>
                                <input name="phone" value={createForm.phone} onChange={handleFormChange} placeholder="Optional" className={inputCls} />
                            </div>
                        </div>
                        <button type="submit" disabled={creating} className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm rounded cursor-pointer">
                            {creating ? "Creating…" : "Create User"}
                        </button>
                    </form>
                </div>

                {/* Users Table */}
                <div className="bg-white border border-gray-200 shadow-lg rounded p-4">
                    <h2 className="font-semibold text-sm text-gray-700 mb-3">All Users ({users.length})</h2>
                    {loading ? (
                        <p className="text-gray-400 text-sm">Loading…</p>
                    ) : users.length === 0 ? (
                        <p className="text-gray-400 text-sm">No users found.</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm border-collapse">
                                <thead>
                                    <tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase tracking-wide">
                                        <th className="border border-gray-200  px-3 py-2">ID</th>
                                        <th className="border border-gray-200  px-3 py-2">Name</th>
                                        <th className="border border-gray-200  px-3 py-2">Email</th>
                                        <th className="border border-gray-200  px-3 py-2">Role</th>
                                        <th className="border border-gray-200  px-3 py-2">Phone</th>
                                        <th className="border border-gray-200  px-3 py-2">Created</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {users.map((u) => (
                                        <tr key={u.id} className="hover:bg-gray-50">
                                            <td className="border border-gray-200  px-3 py-1.5">{u.id}</td>
                                            <td className="border border-gray-200  px-3 py-1.5">{u.name}</td>
                                            <td className="border border-gray-200  px-3 py-1.5">{u.email}</td>
                                            <td className="border border-gray-200  px-3 py-1.5">
                                                <span className={getBadgeClass(u.role)}>{formatLabel(u.role)}</span>
                                            </td>
                                            <td className="border border-gray-200  px-3 py-1.5 text-gray-500">{u.phone || "—"}</td>
                                            <td className="border border-gray-200  px-3 py-1.5 text-gray-500">{formatDateTime(u.createdAt)}</td>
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
