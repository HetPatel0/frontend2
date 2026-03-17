"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  addPrescription,
  addReport,
  bookAppointment,
  createUser,
  getAppointmentDetails,
  getClinicInfo,
  getDoctorQueue,
  getHealth,
  getMyAppointments,
  getMyPrescriptions,
  getMyReports,
  getQueue,
  getUsers,
  loginUser,
  updateQueueStatus,
} from "@/services/cmsService";
import {
  clearSession,
  getErrorMessage,
  readSession,
  saveSession,
} from "@/services/api";

const controlClassName =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition focus:border-ring focus:ring-3 focus:ring-ring/20";

const textAreaClassName = `${controlClassName} min-h-24 resize-y`;

function getTodayString() {
  return new Date().toISOString().slice(0, 10);
}

function makeMedicineRow() {
  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    name: "",
    dosage: "",
    duration: "",
  };
}

function makePrescriptionDraft() {
  return {
    notes: "",
    medicines: [makeMedicineRow()],
  };
}

function makeReportDraft() {
  return {
    diagnosis: "",
    testRecommended: "",
    remarks: "",
  };
}

function formatLabel(value) {
  if (!value) {
    return "Unknown";
  }

  return value
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value) {
  if (!value) {
    return "—";
  }

  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

function formatDateTime(value) {
  if (!value) {
    return "—";
  }

  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

function getQueueTransitions(status) {
  if (status === "waiting") {
    return ["in-progress", "skipped"];
  }

  if (status === "in_progress") {
    return ["done"];
  }

  return [];
}

function buildQueueDrafts(entries) {
  return entries.reduce((accumulator, entry) => {
    const [firstChoice] = getQueueTransitions(entry.status);
    accumulator[entry.id] = firstChoice || "";
    return accumulator;
  }, {});
}

function getStatusTone(value) {
  const normalized = value?.toLowerCase();

  if (
    normalized === "done" ||
    normalized === "ok" ||
    normalized === "admin"
  ) {
    return "bg-emerald-50 text-emerald-700 ring-emerald-200";
  }

  if (
    normalized === "queued" ||
    normalized === "waiting" ||
    normalized === "in_progress" ||
    normalized === "in-progress"
  ) {
    return "bg-amber-50 text-amber-700 ring-amber-200";
  }

  if (normalized === "doctor" || normalized === "receptionist") {
    return "bg-sky-50 text-sky-700 ring-sky-200";
  }

  if (normalized === "patient") {
    return "bg-violet-50 text-violet-700 ring-violet-200";
  }

  if (normalized === "cancelled" || normalized === "skipped") {
    return "bg-rose-50 text-rose-700 ring-rose-200";
  }

  return "bg-slate-100 text-slate-700 ring-slate-200";
}

function getRoleDescription(role) {
  if (role === "admin") {
    return "Manage clinic users and view clinic-level data.";
  }

  if (role === "patient") {
    return "Book appointments and review personal medical records.";
  }

  if (role === "receptionist") {
    return "Track the daily queue and update patient progress.";
  }

  if (role === "doctor") {
    return "Handle the current queue and add prescriptions or reports.";
  }

  return "Sign in to load role-specific actions.";
}

function SectionCard({ title, description, action, children, className = "" }) {
  return (
    <Card className={className}>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <CardTitle>{title}</CardTitle>
          {description ? <CardDescription>{description}</CardDescription> : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function OverviewTile({ label, value, hint }) {
  return (
    <div className="rounded-lg border border-border bg-background px-4 py-3">
      <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 break-words text-lg font-semibold text-foreground">
        {value}
      </p>
      {hint ? <p className="mt-1 text-sm text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function StatusPill({ value }) {
  return (
    <span
      className={`inline-flex rounded-md px-2.5 py-1 text-xs font-medium ring-1 ${getStatusTone(
        value,
      )}`}
    >
      {formatLabel(value)}
    </span>
  );
}

function EmptyState({ title, description }) {
  return (
    <div className="rounded-lg border border-dashed border-border px-4 py-6 text-sm text-muted-foreground">
      <p className="font-medium text-foreground">{title}</p>
      <p className="mt-1">{description}</p>
    </div>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-border bg-background px-3 py-2">
      <span className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
        {label}
      </span>
      <span className="break-words text-sm font-medium text-foreground">
        {value || "—"}
      </span>
    </div>
  );
}

function JsonPreview({ value }) {
  if (!value) {
    return null;
  }

  return (
    <pre className="max-h-80 overflow-auto rounded-xl bg-slate-950 px-4 py-3 text-xs text-slate-100">
      {JSON.stringify(value, null, 2)}
    </pre>
  );
}

function AppointmentSidePanel({ title, items, emptyText }) {
  if (!items.length) {
    return (
      <div className="rounded-lg border border-dashed border-border px-4 py-4 text-sm text-muted-foreground">
        <p className="font-medium text-foreground">{title}</p>
        <p className="mt-1">{emptyText}</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-background p-4">
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <div className="mt-3 space-y-2">
        {items.map((item) => (
          <div
            key={item.label}
            className="rounded-lg border border-border bg-muted/40 px-3 py-2"
          >
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
              {item.label}
            </p>
            <p className="mt-1 break-words text-sm text-foreground">
              {item.value || "—"}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CmsDashboard() {
  const [booting, setBooting] = useState(true);
  const [notice, setNotice] = useState(null);
  const [session, setSession] = useState(null);

  const [health, setHealth] = useState(null);
  const [healthError, setHealthError] = useState("");
  const [healthLoading, setHealthLoading] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);

  const [loginForm, setLoginForm] = useState({
    email: "",
    password: "",
  });

  const [clinic, setClinic] = useState(null);
  const [users, setUsers] = useState([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [createUserLoading, setCreateUserLoading] = useState(false);
  const [createUserForm, setCreateUserForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "patient",
    phone: "",
  });

  const [appointments, setAppointments] = useState([]);
  const [appointmentDetails, setAppointmentDetails] = useState(null);
  const [selectedAppointmentId, setSelectedAppointmentId] = useState(null);
  const [patientLoading, setPatientLoading] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingForm, setBookingForm] = useState({
    appointmentDate: getTodayString(),
    timeSlot: "10:00-10:15",
  });
  const [prescriptions, setPrescriptions] = useState([]);
  const [reports, setReports] = useState([]);

  const [queueDate, setQueueDate] = useState(getTodayString());
  const [queueEntries, setQueueEntries] = useState([]);
  const [queueDrafts, setQueueDrafts] = useState({});
  const [queueLoading, setQueueLoading] = useState(false);
  const [queueUpdatingId, setQueueUpdatingId] = useState(null);

  const [doctorQueue, setDoctorQueue] = useState([]);
  const [doctorLoading, setDoctorLoading] = useState(false);
  const [prescriptionForms, setPrescriptionForms] = useState({});
  const [reportForms, setReportForms] = useState({});
  const [prescriptionSubmittingId, setPrescriptionSubmittingId] = useState(null);
  const [reportSubmittingId, setReportSubmittingId] = useState(null);

  const role = session?.user?.role;

  useEffect(() => {
    let ignore = false;

    async function hydrate() {
      setHealthLoading(true);

      try {
        const healthResponse = await getHealth();

        if (!ignore) {
          setHealth(healthResponse);
          setHealthError("");
        }
      } catch (error) {
        if (!ignore) {
          setHealth(null);
          setHealthError(getErrorMessage(error));
        }
      } finally {
        if (!ignore) {
          setHealthLoading(false);
        }
      }

      const storedSession = readSession();

      if (!storedSession || ignore) {
        if (!ignore) {
          setBooting(false);
        }
        return;
      }

      setSession(storedSession);

      try {
        if (storedSession.user.role === "admin") {
          setAdminLoading(true);
          const [clinicResponse, usersResponse] = await Promise.all([
            getClinicInfo(),
            getUsers(),
          ]);

          if (!ignore) {
            setClinic(clinicResponse);
            setUsers(usersResponse);
          }
        }

        if (storedSession.user.role === "patient") {
          setPatientLoading(true);
          const [appointmentsResponse, prescriptionsResponse, reportsResponse] =
            await Promise.all([
              getMyAppointments(),
              getMyPrescriptions(),
              getMyReports(),
            ]);

          if (!ignore) {
            setAppointments(appointmentsResponse);
            setPrescriptions(prescriptionsResponse);
            setReports(reportsResponse);
          }
        }

        if (storedSession.user.role === "receptionist") {
          setQueueLoading(true);
          const queueResponse = await getQueue(getTodayString());

          if (!ignore) {
            setQueueEntries(queueResponse);
            setQueueDrafts(buildQueueDrafts(queueResponse));
          }
        }

        if (storedSession.user.role === "doctor") {
          setDoctorLoading(true);
          const doctorQueueResponse = await getDoctorQueue();

          if (!ignore) {
            setDoctorQueue(doctorQueueResponse);
          }
        }
      } catch (error) {
        if (!ignore) {
          setNotice({
            type: "error",
            message: getErrorMessage(error),
          });
        }
      } finally {
        if (!ignore) {
          setAdminLoading(false);
          setPatientLoading(false);
          setQueueLoading(false);
          setDoctorLoading(false);
          setBooting(false);
        }
      }
    }

    hydrate();

    return () => {
      ignore = true;
    };
  }, []);

  function resetRoleData() {
    setClinic(null);
    setUsers([]);
    setAppointments([]);
    setAppointmentDetails(null);
    setSelectedAppointmentId(null);
    setPrescriptions([]);
    setReports([]);
    setQueueEntries([]);
    setQueueDrafts({});
    setDoctorQueue([]);
    setPrescriptionForms({});
    setReportForms({});
  }

  function showError(error) {
    setNotice({
      type: "error",
      message: getErrorMessage(error),
    });
  }

  function showSuccess(message) {
    setNotice({
      type: "success",
      message,
    });
  }

  async function refreshHealth() {
    setHealthLoading(true);

    try {
      const response = await getHealth();
      setHealth(response);
      setHealthError("");
    } catch (error) {
      setHealth(null);
      setHealthError(getErrorMessage(error));
      showError(error);
    } finally {
      setHealthLoading(false);
    }
  }

  async function loadAdminData() {
    setAdminLoading(true);

    try {
      const [clinicResponse, usersResponse] = await Promise.all([
        getClinicInfo(),
        getUsers(),
      ]);

      setClinic(clinicResponse);
      setUsers(usersResponse);
    } catch (error) {
      showError(error);
    } finally {
      setAdminLoading(false);
    }
  }

  async function loadPatientData() {
    setPatientLoading(true);

    try {
      const [appointmentsResponse, prescriptionsResponse, reportsResponse] =
        await Promise.all([
          getMyAppointments(),
          getMyPrescriptions(),
          getMyReports(),
        ]);

      setAppointments(appointmentsResponse);
      setPrescriptions(prescriptionsResponse);
      setReports(reportsResponse);
    } catch (error) {
      showError(error);
    } finally {
      setPatientLoading(false);
    }
  }

  async function loadQueueData(dateValue = queueDate) {
    setQueueLoading(true);

    try {
      const response = await getQueue(dateValue);
      setQueueEntries(response);
      setQueueDrafts(buildQueueDrafts(response));
    } catch (error) {
      showError(error);
    } finally {
      setQueueLoading(false);
    }
  }

  async function loadDoctorData() {
    setDoctorLoading(true);

    try {
      const response = await getDoctorQueue();
      setDoctorQueue(response);
    } catch (error) {
      showError(error);
    } finally {
      setDoctorLoading(false);
    }
  }

  async function refreshCurrentRole() {
    if (role === "admin") {
      await loadAdminData();
    }

    if (role === "patient") {
      await loadPatientData();
    }

    if (role === "receptionist") {
      await loadQueueData();
    }

    if (role === "doctor") {
      await loadDoctorData();
    }
  }

  function handleLogout(message) {
    clearSession();
    setSession(null);
    resetRoleData();
    setNotice(message ? { type: "success", message } : null);
  }

  async function handleLoginSubmit(event) {
    event.preventDefault();
    setLoginLoading(true);

    try {
      const nextSession = await loginUser(loginForm);
      saveSession(nextSession);
      setSession(nextSession);
      resetRoleData();

      showSuccess(`Signed in as ${formatLabel(nextSession.user.role)}.`);

      if (nextSession.user.role === "admin") {
        await loadAdminData();
      }

      if (nextSession.user.role === "patient") {
        await loadPatientData();
      }

      if (nextSession.user.role === "receptionist") {
        await loadQueueData(queueDate);
      }

      if (nextSession.user.role === "doctor") {
        await loadDoctorData();
      }

      setLoginForm({
        email: "",
        password: "",
      });
    } catch (error) {
      showError(error);
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleCreateUserSubmit(event) {
    event.preventDefault();
    setCreateUserLoading(true);

    try {
      const response = await createUser(createUserForm);

      setCreateUserForm({
        name: "",
        email: "",
        password: "",
        role: "patient",
        phone: "",
      });

      await loadAdminData();

      showSuccess(
        `Created ${response?.role || createUserForm.role} account ${
          response?.email || createUserForm.email
        }.`,
      );
    } catch (error) {
      showError(error);
    } finally {
      setCreateUserLoading(false);
    }
  }

  async function handleBookAppointmentSubmit(event) {
    event.preventDefault();
    setBookingLoading(true);

    try {
      await bookAppointment(bookingForm);
      await loadPatientData();
      setAppointmentDetails(null);
      showSuccess("Appointment booked successfully.");
    } catch (error) {
      showError(error);
    } finally {
      setBookingLoading(false);
    }
  }

  async function handleAppointmentDetails(id) {
    setDetailsLoading(true);
    setSelectedAppointmentId(id);

    try {
      const response = await getAppointmentDetails(id);
      setAppointmentDetails(response);
    } catch (error) {
      showError(error);
    } finally {
      setDetailsLoading(false);
    }
  }

  async function handleQueueSubmit(event) {
    event.preventDefault();
    await loadQueueData(queueDate);
  }

  async function handleQueueUpdate(id) {
    const nextStatus = queueDrafts[id];

    if (!nextStatus) {
      setNotice({
        type: "error",
        message: "Choose a valid next queue status before updating.",
      });
      return;
    }

    setQueueUpdatingId(id);

    try {
      await updateQueueStatus(id, {
        status: nextStatus,
      });

      await loadQueueData(queueDate);
      showSuccess(`Queue entry #${id} updated to ${formatLabel(nextStatus)}.`);
    } catch (error) {
      showError(error);
    } finally {
      setQueueUpdatingId(null);
    }
  }

  function updatePrescriptionDraft(appointmentId, updater) {
    setPrescriptionForms((current) => {
      const baseDraft = current[appointmentId] || makePrescriptionDraft();

      return {
        ...current,
        [appointmentId]: updater(baseDraft),
      };
    });
  }

  function updateReportDraft(appointmentId, updater) {
    setReportForms((current) => {
      const baseDraft = current[appointmentId] || makeReportDraft();

      return {
        ...current,
        [appointmentId]: updater(baseDraft),
      };
    });
  }

  async function handlePrescriptionSubmit(event, appointmentId) {
    event.preventDefault();

    const draft = prescriptionForms[appointmentId] || makePrescriptionDraft();
    const medicines = draft.medicines
      .map((medicine) => ({
        name: medicine.name.trim(),
        dosage: medicine.dosage.trim(),
        duration: medicine.duration.trim(),
      }))
      .filter(
        (medicine) => medicine.name && medicine.dosage && medicine.duration,
      );

    if (!medicines.length) {
      setNotice({
        type: "error",
        message:
          "At least one medicine row must include name, dosage, and duration.",
      });
      return;
    }

    setPrescriptionSubmittingId(appointmentId);

    try {
      await addPrescription(appointmentId, {
        medicines,
        notes: draft.notes.trim(),
      });

      setPrescriptionForms((current) => ({
        ...current,
        [appointmentId]: makePrescriptionDraft(),
      }));

      await loadDoctorData();
      showSuccess(`Prescription saved for appointment #${appointmentId}.`);
    } catch (error) {
      showError(error);
    } finally {
      setPrescriptionSubmittingId(null);
    }
  }

  async function handleReportSubmit(event, appointmentId) {
    event.preventDefault();

    const draft = reportForms[appointmentId] || makeReportDraft();

    if (!draft.diagnosis.trim()) {
      setNotice({
        type: "error",
        message: "Diagnosis is required before submitting a report.",
      });
      return;
    }

    setReportSubmittingId(appointmentId);

    try {
      await addReport(appointmentId, {
        diagnosis: draft.diagnosis.trim(),
        testRecommended: draft.testRecommended.trim(),
        remarks: draft.remarks.trim(),
      });

      setReportForms((current) => ({
        ...current,
        [appointmentId]: makeReportDraft(),
      }));

      await loadDoctorData();
      showSuccess(`Report saved for appointment #${appointmentId}.`);
    } catch (error) {
      showError(error);
    } finally {
      setReportSubmittingId(null);
    }
  }

  if (booting) {
    return (
      <main className="min-h-screen px-4 py-10">
        <div className="mx-auto max-w-6xl">
          <SectionCard
            title="Preparing dashboard"
            description="Loading saved session data and checking the backend."
          >
            <p className="text-sm text-muted-foreground">Please wait…</p>
          </SectionCard>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 py-8 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-col gap-4">
        <SectionCard
          title="Clinic Queue Management"
          description="Basic frontend for the Sampaarsh clinic API. Every documented API action is available here."
          action={
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={refreshHealth}
                disabled={healthLoading}
              >
                {healthLoading ? "Checking..." : "Check health"}
              </Button>
              {session ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={refreshCurrentRole}
                  >
                    Refresh data
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => handleLogout("Signed out successfully.")}
                  >
                    Logout
                  </Button>
                </>
              ) : null}
            </div>
          }
        >
          <div className="grid gap-3 md:grid-cols-3">
            <OverviewTile
              label="API health"
              value={health?.ok ? "Online" : "Unavailable"}
              hint={health?.ok ? "The `/health` endpoint responded." : healthError}
            />
            <OverviewTile
              label="Current role"
              value={role ? formatLabel(role) : "Guest"}
              hint={getRoleDescription(role)}
            />
            <OverviewTile
              label="Clinic"
              value={session?.user?.clinicName || "Not loaded"}
              hint={
                session?.user?.clinicCode
                  ? `Code: ${session.user.clinicCode}`
                  : "Sign in to load clinic-specific data."
              }
            />
          </div>

          {notice ? (
            <div
              className={`mt-4 rounded-xl border px-4 py-3 text-sm ${
                notice.type === "error"
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
              }`}
            >
              {notice.message}
            </div>
          ) : null}
        </SectionCard>

        {!session ? (
          <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
            <SectionCard
              title="Sign in"
              description="Use the clinic account credentials assigned to you."
            >
              <form className="space-y-4" onSubmit={handleLoginSubmit}>
                <label className="block space-y-2">
                  <span className="text-sm font-medium">Email</span>
                  <Input
                    type="email"
                    placeholder="23010101034@darshan.ac.in"
                    value={loginForm.email}
                    onChange={(event) =>
                      setLoginForm((current) => ({
                        ...current,
                        email: event.target.value,
                      }))
                    }
                    required
                  />
                </label>

                <label className="block space-y-2">
                  <span className="text-sm font-medium">Password</span>
                  <Input
                    type="password"
                    placeholder="password123"
                    value={loginForm.password}
                    onChange={(event) =>
                      setLoginForm((current) => ({
                        ...current,
                        password: event.target.value,
                      }))
                    }
                    required
                  />
                </label>

                <Button type="submit" size="lg" disabled={loginLoading}>
                  {loginLoading ? "Signing in..." : "Login"}
                </Button>
              </form>
            </SectionCard>

            <SectionCard
              title="Quick notes"
              description="The API is multi-tenant and role-based."
            >
              <div className="space-y-3 text-sm text-muted-foreground">
                <p>
                  Username format is your enrollment number as an email, for
                  example <strong>23010101034@darshan.ac.in</strong>.
                </p>
                <p>
                  The demo password from the docs is <strong>password123</strong>.
                </p>
                <p>
                  After login, the page only shows the actions allowed for that
                  account role.
                </p>
                <p>
                  Admin accounts can create doctor, receptionist, and patient
                  users before the other role flows are tested.
                </p>
              </div>
            </SectionCard>
          </div>
        ) : (
          <>
            <SectionCard
              title="Session"
              description="Current account details from the login response."
            >
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                <OverviewTile
                  label="Name"
                  value={session.user.name}
                  hint={session.user.email}
                />
                <OverviewTile
                  label="Role"
                  value={formatLabel(session.user.role)}
                  hint={getRoleDescription(session.user.role)}
                />
                <OverviewTile
                  label="Clinic code"
                  value={session.user.clinicCode}
                  hint={session.user.clinicName}
                />
                <OverviewTile
                  label="Clinic ID"
                  value={String(session.user.clinicId)}
                  hint={`User ID: ${session.user.id}`}
                />
              </div>
            </SectionCard>

            {role === "admin" ? (
              <div className="grid gap-4">
                <SectionCard
                  title="Clinic info"
                  description="Reads `GET /admin/clinic`."
                  action={
                    <Button
                      type="button"
                      variant="outline"
                      onClick={loadAdminData}
                      disabled={adminLoading}
                    >
                      {adminLoading ? "Refreshing..." : "Refresh"}
                    </Button>
                  }
                >
                  {clinic ? (
                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
                      <DetailRow label="Name" value={clinic.name} />
                      <DetailRow label="Code" value={clinic.code} />
                      <DetailRow label="Users" value={String(clinic.userCount)} />
                      <DetailRow
                        label="Appointments"
                        value={String(clinic.appointmentCount)}
                      />
                      <DetailRow
                        label="Queue entries"
                        value={String(clinic.queueCount)}
                      />
                    </div>
                  ) : (
                    <EmptyState
                      title="Clinic data not loaded"
                      description="Use the refresh button to fetch clinic information."
                    />
                  )}
                </SectionCard>

                <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
                  <SectionCard
                    title="Users"
                    description="Reads `GET /admin/users`."
                    action={
                      <Button
                        type="button"
                        variant="outline"
                        onClick={loadAdminData}
                        disabled={adminLoading}
                      >
                        {adminLoading ? "Refreshing..." : "Reload users"}
                      </Button>
                    }
                  >
                    {users.length ? (
                      <div className="space-y-3">
                        {users.map((user) => (
                          <div
                            key={user.id}
                            className="rounded-xl border border-border/80 bg-background px-4 py-3"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <p className="font-medium text-foreground">
                                  {user.name}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  {user.email}
                                </p>
                              </div>
                              <StatusPill value={user.role} />
                            </div>
                            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                              <span>Phone: {user.phone || "—"}</span>
                              <span>Created: {formatDateTime(user.createdAt)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <EmptyState
                        title="No users found"
                        description="Create a user from the form beside this table."
                      />
                    )}
                  </SectionCard>

                  <SectionCard
                    title="Create user"
                    description="Sends `POST /admin/users` for doctor, patient, and receptionist accounts."
                  >
                    <form className="space-y-3" onSubmit={handleCreateUserSubmit}>
                      <label className="block space-y-2">
                        <span className="text-sm font-medium">Name</span>
                        <Input
                          value={createUserForm.name}
                          onChange={(event) =>
                            setCreateUserForm((current) => ({
                              ...current,
                              name: event.target.value,
                            }))
                          }
                          minLength={3}
                          required
                        />
                      </label>

                      <label className="block space-y-2">
                        <span className="text-sm font-medium">Email</span>
                        <Input
                          type="email"
                          value={createUserForm.email}
                          onChange={(event) =>
                            setCreateUserForm((current) => ({
                              ...current,
                              email: event.target.value,
                            }))
                          }
                          required
                        />
                      </label>

                      <label className="block space-y-2">
                        <span className="text-sm font-medium">Password</span>
                        <Input
                          type="password"
                          value={createUserForm.password}
                          onChange={(event) =>
                            setCreateUserForm((current) => ({
                              ...current,
                              password: event.target.value,
                            }))
                          }
                          minLength={6}
                          required
                        />
                      </label>

                      <label className="block space-y-2">
                        <span className="text-sm font-medium">Role</span>
                        <select
                          className={controlClassName}
                          value={createUserForm.role}
                          onChange={(event) =>
                            setCreateUserForm((current) => ({
                              ...current,
                              role: event.target.value,
                            }))
                          }
                        >
                          <option value="patient">Patient</option>
                          <option value="doctor">Doctor</option>
                          <option value="receptionist">Receptionist</option>
                        </select>
                      </label>

                      <label className="block space-y-2">
                        <span className="text-sm font-medium">
                          Phone (optional)
                        </span>
                        <Input
                          value={createUserForm.phone}
                          onChange={(event) =>
                            setCreateUserForm((current) => ({
                              ...current,
                              phone: event.target.value,
                            }))
                          }
                        />
                      </label>

                      <Button type="submit" size="lg" disabled={createUserLoading}>
                        {createUserLoading ? "Creating..." : "Create user"}
                      </Button>
                    </form>
                  </SectionCard>
                </div>
              </div>
            ) : null}

            {role === "patient" ? (
              <div className="grid gap-4">
                <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
                  <SectionCard
                    title="Book appointment"
                    description="Sends `POST /appointments` with date and time slot."
                    action={
                      <Button
                        type="button"
                        variant="outline"
                        onClick={loadPatientData}
                        disabled={patientLoading}
                      >
                        {patientLoading ? "Refreshing..." : "Refresh patient data"}
                      </Button>
                    }
                  >
                    <form className="space-y-3" onSubmit={handleBookAppointmentSubmit}>
                      <label className="block space-y-2">
                        <span className="text-sm font-medium">
                          Appointment date
                        </span>
                        <Input
                          type="date"
                          min={getTodayString()}
                          value={bookingForm.appointmentDate}
                          onChange={(event) =>
                            setBookingForm((current) => ({
                              ...current,
                              appointmentDate: event.target.value,
                            }))
                          }
                          required
                        />
                      </label>

                      <label className="block space-y-2">
                        <span className="text-sm font-medium">Time slot</span>
                        <Input
                          value={bookingForm.timeSlot}
                          onChange={(event) =>
                            setBookingForm((current) => ({
                              ...current,
                              timeSlot: event.target.value,
                            }))
                          }
                          placeholder="10:00-10:15"
                          required
                        />
                      </label>

                      <Button type="submit" size="lg" disabled={bookingLoading}>
                        {bookingLoading ? "Booking..." : "Book appointment"}
                      </Button>
                    </form>
                  </SectionCard>

                  <SectionCard
                    title="Appointment details"
                    description="Reads `GET /appointments/{id}` for the selected appointment."
                  >
                    {appointmentDetails ? (
                      <div className="space-y-4">
                        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                          <DetailRow
                            label="Appointment ID"
                            value={String(
                              appointmentDetails.id || selectedAppointmentId,
                            )}
                          />
                          <DetailRow
                            label="Date"
                            value={formatDate(appointmentDetails.appointmentDate)}
                          />
                          <DetailRow
                            label="Time slot"
                            value={appointmentDetails.timeSlot}
                          />
                          <DetailRow
                            label="Status"
                            value={formatLabel(appointmentDetails.status)}
                          />
                          <DetailRow
                            label="Queue token"
                            value={String(
                              appointmentDetails.queueEntry?.tokenNumber || "—",
                            )}
                          />
                          <DetailRow
                            label="Queue status"
                            value={formatLabel(
                              appointmentDetails.queueEntry?.status,
                            )}
                          />
                        </div>

                        <div className="grid gap-4 lg:grid-cols-2">
                          <div className="rounded-lg border border-border bg-background p-4">
                            <p className="text-sm font-semibold text-foreground">
                              Prescription
                            </p>
                            {appointmentDetails.prescription ? (
                              <div className="mt-3 space-y-3">
                                {Array.isArray(
                                  appointmentDetails.prescription.medicines,
                                ) &&
                                appointmentDetails.prescription.medicines.length ? (
                                  <div className="space-y-2">
                                    {appointmentDetails.prescription.medicines.map(
                                      (medicine, index) => (
                                        <div
                                          key={`${medicine.name}-${index}`}
                                          className="rounded-lg border border-border px-3 py-2 text-sm"
                                        >
                                          <p className="font-medium text-foreground">
                                            {medicine.name}
                                          </p>
                                          <p className="text-muted-foreground">
                                            {medicine.dosage} for{" "}
                                            {medicine.duration}
                                          </p>
                                        </div>
                                      ),
                                    )}
                                  </div>
                                ) : (
                                  <p className="text-sm text-muted-foreground">
                                    No medicines listed.
                                  </p>
                                )}

                                {appointmentDetails.prescription.notes ? (
                                  <p className="text-sm text-muted-foreground">
                                    Notes: {appointmentDetails.prescription.notes}
                                  </p>
                                ) : null}
                              </div>
                            ) : (
                              <p className="mt-3 text-sm text-muted-foreground">
                                No prescription has been added yet.
                              </p>
                            )}
                          </div>

                          <AppointmentSidePanel
                            title="Report"
                            emptyText="No report has been added yet."
                            items={
                              appointmentDetails.report
                                ? [
                                    {
                                      label: "Diagnosis",
                                      value: appointmentDetails.report.diagnosis,
                                    },
                                    {
                                      label: "Test Recommended",
                                      value:
                                        appointmentDetails.report.testRecommended,
                                    },
                                    {
                                      label: "Remarks",
                                      value: appointmentDetails.report.remarks,
                                    },
                                  ]
                                : []
                            }
                          />
                        </div>

                        <JsonPreview value={appointmentDetails} />
                      </div>
                    ) : (
                      <EmptyState
                        title="No appointment selected"
                        description="Use the list below to fetch one appointment in detail."
                      />
                    )}
                  </SectionCard>
                </div>

                <SectionCard
                  title="My appointments"
                  description="Reads `GET /appointments/my`."
                >
                  {appointments.length ? (
                    <div className="space-y-3">
                      {appointments.map((appointment) => (
                        <div
                          key={appointment.id}
                          className="rounded-xl border border-border/80 bg-background px-4 py-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="font-medium text-foreground">
                                Appointment #{appointment.id}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                {formatDate(appointment.appointmentDate)} at{" "}
                                {appointment.timeSlot}
                              </p>
                            </div>
                            <StatusPill value={appointment.status} />
                          </div>

                          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                            <span>
                              Queue token: {appointment.queueEntry?.tokenNumber || "—"}
                            </span>
                            <span>
                              Queue status:{" "}
                              {formatLabel(appointment.queueEntry?.status)}
                            </span>
                            <span>
                              Created: {formatDateTime(appointment.createdAt)}
                            </span>
                          </div>

                          <div className="mt-4">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => handleAppointmentDetails(appointment.id)}
                              disabled={
                                detailsLoading &&
                                selectedAppointmentId === appointment.id
                              }
                            >
                              {detailsLoading &&
                              selectedAppointmentId === appointment.id
                                ? "Loading details..."
                                : "View details"}
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      title="No appointments yet"
                      description="Book your first appointment with the form above."
                    />
                  )}
                </SectionCard>

                <div className="grid gap-4 lg:grid-cols-2">
                  <SectionCard
                    title="My prescriptions"
                    description="Reads `GET /prescriptions/my`."
                  >
                    {prescriptions.length ? (
                      <div className="space-y-3">
                        {prescriptions.map((prescription, index) => (
                          <div
                            key={prescription.id || `${prescription.appointmentId}-${index}`}
                            className="rounded-xl border border-border/80 bg-background px-4 py-3"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <p className="font-medium text-foreground">
                                Appointment #{prescription.appointmentId || "—"}
                              </p>
                              <span className="text-xs text-muted-foreground">
                                {formatDateTime(prescription.createdAt)}
                              </span>
                            </div>

                            {Array.isArray(prescription.medicines) &&
                            prescription.medicines.length ? (
                              <div className="mt-3 space-y-2">
                                {prescription.medicines.map((medicine, medicineIndex) => (
                                  <div
                                    key={`${prescription.id || index}-${medicineIndex}`}
                                    className="rounded-lg border border-border/70 px-3 py-2 text-sm"
                                  >
                                    <p className="font-medium text-foreground">
                                      {medicine.name}
                                    </p>
                                    <p className="text-muted-foreground">
                                      {medicine.dosage} for {medicine.duration}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            ) : null}

                            {prescription.notes ? (
                              <p className="mt-3 text-sm text-muted-foreground">
                                Notes: {prescription.notes}
                              </p>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <EmptyState
                        title="No prescriptions"
                        description="Prescriptions will appear here after a doctor adds them."
                      />
                    )}
                  </SectionCard>

                  <SectionCard
                    title="My reports"
                    description="Reads `GET /reports/my`."
                  >
                    {reports.length ? (
                      <div className="space-y-3">
                        {reports.map((report, index) => (
                          <div
                            key={report.id || `${report.appointmentId}-${index}`}
                            className="rounded-xl border border-border/80 bg-background px-4 py-3"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <p className="font-medium text-foreground">
                                Appointment #{report.appointmentId || "—"}
                              </p>
                              <span className="text-xs text-muted-foreground">
                                {formatDateTime(report.createdAt)}
                              </span>
                            </div>

                            <div className="mt-3 space-y-2 text-sm text-foreground">
                              <p>
                                <strong>Diagnosis:</strong>{" "}
                                {report.diagnosis || "—"}
                              </p>
                              <p>
                                <strong>Test recommended:</strong>{" "}
                                {report.testRecommended || "—"}
                              </p>
                              <p>
                                <strong>Remarks:</strong> {report.remarks || "—"}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <EmptyState
                        title="No reports"
                        description="Reports will appear here after a doctor adds them."
                      />
                    )}
                  </SectionCard>
                </div>
              </div>
            ) : null}

            {role === "receptionist" ? (
              <SectionCard
                title="Daily queue"
                description="Reads `GET /queue` and updates entries with `PATCH /queue/{id}`."
                action={
                  <form className="flex flex-wrap items-end gap-2" onSubmit={handleQueueSubmit}>
                    <label className="space-y-2">
                      <span className="block text-sm font-medium">Queue date</span>
                      <Input
                        type="date"
                        value={queueDate}
                        onChange={(event) => setQueueDate(event.target.value)}
                        required
                      />
                    </label>
                    <Button type="submit" variant="outline" disabled={queueLoading}>
                      {queueLoading ? "Loading..." : "Load queue"}
                    </Button>
                  </form>
                }
              >
                {queueEntries.length ? (
                  <div className="space-y-3">
                    {queueEntries.map((entry) => {
                      const options = getQueueTransitions(entry.status);

                      return (
                        <div
                          key={entry.id}
                          className="rounded-xl border border-border/80 bg-background px-4 py-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="font-medium text-foreground">
                                Token #{entry.tokenNumber}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                Patient:{" "}
                                {entry.appointment?.patient?.name || "Not available"}
                              </p>
                            </div>
                            <StatusPill value={entry.status} />
                          </div>

                          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                            <span>Appointment ID: {entry.appointmentId}</span>
                            <span>Date: {formatDate(entry.queueDate)}</span>
                            <span>
                              Phone: {entry.appointment?.patient?.phone || "—"}
                            </span>
                          </div>

                          <div className="mt-4 flex flex-wrap items-end gap-2">
                            <label className="space-y-2">
                              <span className="block text-sm font-medium">
                                Next status
                              </span>
                              <select
                                className={`${controlClassName} min-w-44`}
                                value={queueDrafts[entry.id] || ""}
                                onChange={(event) =>
                                  setQueueDrafts((current) => ({
                                    ...current,
                                    [entry.id]: event.target.value,
                                  }))
                                }
                                disabled={!options.length}
                              >
                                {options.length ? (
                                  options.map((option) => (
                                    <option key={option} value={option}>
                                      {formatLabel(option)}
                                    </option>
                                  ))
                                ) : (
                                  <option value="">No further updates</option>
                                )}
                              </select>
                            </label>

                            <Button
                              type="button"
                              onClick={() => handleQueueUpdate(entry.id)}
                              disabled={!options.length || queueUpdatingId === entry.id}
                            >
                              {queueUpdatingId === entry.id
                                ? "Updating..."
                                : "Update status"}
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <EmptyState
                    title="No queue entries"
                    description="Pick a date and load the queue for that day."
                  />
                )}
              </SectionCard>
            ) : null}

            {role === "doctor" ? (
              <SectionCard
                title="Today's queue"
                description="Reads `GET /doctor/queue` and posts prescriptions or reports for each appointment."
                action={
                  <Button
                    type="button"
                    variant="outline"
                    onClick={loadDoctorData}
                    disabled={doctorLoading}
                  >
                    {doctorLoading ? "Refreshing..." : "Refresh queue"}
                  </Button>
                }
              >
                {doctorQueue.length ? (
                  <div className="space-y-4">
                    {doctorQueue.map((item) => {
                      const prescriptionDraft =
                        prescriptionForms[item.appointmentId] ||
                        makePrescriptionDraft();
                      const reportDraft =
                        reportForms[item.appointmentId] || makeReportDraft();

                      return (
                        <div
                          key={item.appointmentId}
                          className="rounded-xl border border-border/80 bg-background px-4 py-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="font-medium text-foreground">
                                Token #{item.tokenNumber} • {item.patientName}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                Appointment ID: {item.appointmentId} • Patient ID:{" "}
                                {item.patientId}
                              </p>
                            </div>
                            <StatusPill value={item.status} />
                          </div>

                          <div className="mt-4 grid gap-4 lg:grid-cols-2">
                            <form
                              className="space-y-3 rounded-xl border border-border/70 p-4"
                              onSubmit={(event) =>
                                handlePrescriptionSubmit(
                                  event,
                                  item.appointmentId,
                                )
                              }
                            >
                              <div>
                                <p className="font-medium text-foreground">
                                  Add prescription
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  Endpoint: `POST /prescriptions/{item.appointmentId}`
                                </p>
                              </div>

                              {prescriptionDraft.medicines.map((medicine) => (
                                <div
                                  key={medicine.id}
                                  className="grid gap-2 rounded-lg border border-border/70 p-3"
                                >
                                  <Input
                                    placeholder="Medicine name"
                                    value={medicine.name}
                                    onChange={(event) =>
                                      updatePrescriptionDraft(
                                        item.appointmentId,
                                        (current) => ({
                                          ...current,
                                          medicines: current.medicines.map((row) =>
                                            row.id === medicine.id
                                              ? {
                                                  ...row,
                                                  name: event.target.value,
                                                }
                                              : row,
                                          ),
                                        }),
                                      )
                                    }
                                  />
                                  <Input
                                    placeholder="Dosage"
                                    value={medicine.dosage}
                                    onChange={(event) =>
                                      updatePrescriptionDraft(
                                        item.appointmentId,
                                        (current) => ({
                                          ...current,
                                          medicines: current.medicines.map((row) =>
                                            row.id === medicine.id
                                              ? {
                                                  ...row,
                                                  dosage: event.target.value,
                                                }
                                              : row,
                                          ),
                                        }),
                                      )
                                    }
                                  />
                                  <Input
                                    placeholder="Duration"
                                    value={medicine.duration}
                                    onChange={(event) =>
                                      updatePrescriptionDraft(
                                        item.appointmentId,
                                        (current) => ({
                                          ...current,
                                          medicines: current.medicines.map((row) =>
                                            row.id === medicine.id
                                              ? {
                                                  ...row,
                                                  duration: event.target.value,
                                                }
                                              : row,
                                          ),
                                        }),
                                      )
                                    }
                                  />
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() =>
                                      updatePrescriptionDraft(
                                        item.appointmentId,
                                        (current) => ({
                                          ...current,
                                          medicines:
                                            current.medicines.length === 1
                                              ? current.medicines
                                              : current.medicines.filter(
                                                  (row) => row.id !== medicine.id,
                                                ),
                                        }),
                                      )
                                    }
                                    disabled={
                                      prescriptionDraft.medicines.length === 1
                                    }
                                  >
                                    Remove medicine
                                  </Button>
                                </div>
                              ))}

                              <Button
                                type="button"
                                variant="outline"
                                onClick={() =>
                                  updatePrescriptionDraft(
                                    item.appointmentId,
                                    (current) => ({
                                      ...current,
                                      medicines: [
                                        ...current.medicines,
                                        makeMedicineRow(),
                                      ],
                                    }),
                                  )
                                }
                              >
                                Add medicine row
                              </Button>

                              <label className="block space-y-2">
                                <span className="text-sm font-medium">Notes</span>
                                <textarea
                                  className={textAreaClassName}
                                  value={prescriptionDraft.notes}
                                  onChange={(event) =>
                                    updatePrescriptionDraft(
                                      item.appointmentId,
                                      (current) => ({
                                        ...current,
                                        notes: event.target.value,
                                      }),
                                    )
                                  }
                                  placeholder="After food, before sleep, and so on."
                                />
                              </label>

                              <Button
                                type="submit"
                                disabled={
                                  prescriptionSubmittingId === item.appointmentId
                                }
                              >
                                {prescriptionSubmittingId === item.appointmentId
                                  ? "Saving..."
                                  : "Save prescription"}
                              </Button>
                            </form>

                            <form
                              className="space-y-3 rounded-xl border border-border/70 p-4"
                              onSubmit={(event) =>
                                handleReportSubmit(event, item.appointmentId)
                              }
                            >
                              <div>
                                <p className="font-medium text-foreground">
                                  Add report
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  Endpoint: `POST /reports/{item.appointmentId}`
                                </p>
                              </div>

                              <label className="block space-y-2">
                                <span className="text-sm font-medium">Diagnosis</span>
                                <Input
                                  value={reportDraft.diagnosis}
                                  onChange={(event) =>
                                    updateReportDraft(
                                      item.appointmentId,
                                      (current) => ({
                                        ...current,
                                        diagnosis: event.target.value,
                                      }),
                                    )
                                  }
                                  required
                                />
                              </label>

                              <label className="block space-y-2">
                                <span className="text-sm font-medium">
                                  Test recommended
                                </span>
                                <Input
                                  value={reportDraft.testRecommended}
                                  onChange={(event) =>
                                    updateReportDraft(
                                      item.appointmentId,
                                      (current) => ({
                                        ...current,
                                        testRecommended: event.target.value,
                                      }),
                                    )
                                  }
                                />
                              </label>

                              <label className="block space-y-2">
                                <span className="text-sm font-medium">Remarks</span>
                                <textarea
                                  className={textAreaClassName}
                                  value={reportDraft.remarks}
                                  onChange={(event) =>
                                    updateReportDraft(
                                      item.appointmentId,
                                      (current) => ({
                                        ...current,
                                        remarks: event.target.value,
                                      }),
                                    )
                                  }
                                />
                              </label>

                              <Button
                                type="submit"
                                disabled={reportSubmittingId === item.appointmentId}
                              >
                                {reportSubmittingId === item.appointmentId
                                  ? "Saving..."
                                  : "Save report"}
                              </Button>
                            </form>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <EmptyState
                    title="No patients in today's queue"
                    description="Refresh the queue to load the latest appointments for the doctor."
                  />
                )}
              </SectionCard>
            ) : null}
          </>
        )}
      </div>
    </main>
  );
}
