import { api } from "@/services/api";

export async function getHealth() {
  const { data } = await api.get("/health");
  return data;
}

export async function loginUser(payload) {
  const { data } = await api.post("/auth/login", payload);
  return data;
}

export async function bookAppointment(payload) {
  const { data } = await api.post("/appointments", payload);
  return data;
}

export async function getMyAppointments() {
  const { data } = await api.get("/appointments/my");
  return data;
}

export async function getAppointmentDetails(id) {
  const { data } = await api.get(`/appointments/${id}`);
  return data;
}

export async function getQueue(date) {
  const { data } = await api.get("/queue", {
    params: { date },
  });
  return data;
}

export async function updateQueueStatus(id, payload) {
  const { data } = await api.patch(`/queue/${id}`, payload);
  return data;
}

export async function getDoctorQueue() {
  const { data } = await api.get("/doctor/queue");
  return data;
}

export async function getMyPrescriptions() {
  const { data } = await api.get("/prescriptions/my");
  return data;
}

export async function addPrescription(appointmentId, payload) {
  const { data } = await api.post(
    `/prescriptions/${appointmentId}`,
    payload,
  );
  return data;
}

export async function getMyReports() {
  const { data } = await api.get("/reports/my");
  return data;
}

export async function addReport(appointmentId, payload) {
  const { data } = await api.post(`/reports/${appointmentId}`, payload);
  return data;
}

export async function getClinicInfo() {
  const { data } = await api.get("/admin/clinic");
  return data;
}

export async function getUsers() {
  const { data } = await api.get("/admin/users");
  return data;
}

export async function createUser(payload) {
  const { data } = await api.post("/admin/users", payload);
  return data;
}
