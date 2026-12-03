"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Award, Copy, ExternalLink, Eye, FileText, Pencil, Plus,
  Printer, RefreshCw, Trash2, Upload, X,
} from "lucide-react";

import { API_URL } from "@/lib/config";
import { resolveMediaUrl } from "@/lib/media";
import { getAdminAccessToken } from "@/lib/auth-tokens";

type Certificate = Record<string, any>;
type Employee = Record<string, any>;
type FormValues = {
  employee: string;
  certificate_type: string;
  duration: string;
  issue_date: string;
  valid_until: string;
  internship_start_date: string;
  internship_end_date: string;
  status: string;
  remarks: string;
  signature: File | null;
  stamp: File | null;
};

const emptyForm = (): FormValues => ({
  employee: "", certificate_type: "", duration: "", issue_date: "", valid_until: "",
  internship_start_date: "", internship_end_date: "",
  status: "draft", remarks: "", signature: null, stamp: null,
});

// These values match EmployeeCertificate.CERTIFICATE_TYPES and STATUS_CHOICES
// in the Django backend. Labels are only for display; values are sent to the API.
const certificateTypes = [
  { value: "employment", label: "Employment Certificate" },
  { value: "experience", label: "Experience Certificate" },
  { value: "internship", label: "Internship Completion" },
  { value: "relieving", label: "Relieving Letter" },
  { value: "training", label: "Training Certificate" },
  { value: "appreciation", label: "Appreciation Certificate" },
  { value: "promotion", label: "Promotion Certificate" },
  { value: "custom", label: "Custom Certificate" },
];
const certificateStatuses = [
  { value: "draft", label: "Draft" },
  { value: "issued", label: "Issued" },
  { value: "revoked", label: "Revoked" },
];

const asList = (data: any) => Array.isArray(data) ? data : data?.results || data?.data || [];
const employeeLabel = (employee: Employee) =>
  employee?.name || employee?.full_name || [employee?.first_name, employee?.last_name].filter(Boolean).join(" ") || employee?.employee_id || `Employee #${employee?.id}`;
const certificateEmployee = (certificate: Certificate) => {
  if (!certificate) return "—";
  if (typeof certificate.employee_name === "string" && certificate.employee_name) return certificate.employee_name;
  if (typeof certificate.employee_details?.name === "string" && certificate.employee_details?.name) return certificate.employee_details.name;
  if (certificate.employee && typeof certificate.employee === "object") {
    const empObj = certificate.employee as any;
    if (typeof empObj.name === "string" && empObj.name) return empObj.name;
    if (typeof empObj.full_name === "string" && empObj.full_name) return empObj.full_name;
    const joined = [empObj.first_name, empObj.last_name].filter(Boolean).join(" ");
    if (joined) return joined;
    if (empObj.employee_id) return String(empObj.employee_id);
    if (empObj.id) return `Employee #${empObj.id}`;
  }
  if (typeof certificate.employee === "string" && certificate.employee) return certificate.employee;
  if (certificate.employee_id) return String(certificate.employee_id);
  return "—";
};
const mediaUrl = (value: unknown) =>
  resolveMediaUrl(typeof value === "string" ? value : null, "");
const dateText = (value: unknown) => value ? new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "—";
const tokenFor = (certificate: Certificate) => certificate.verification_token || certificate.verificationToken || certificate.token || "";
const readableType = (value: unknown) => String(value || "Employee Certificate")
  .replace(/[_-]+/g, " ")
  .replace(/\b\w/g, (letter) => letter.toUpperCase());
const certificateEmployeeId = (certificate: Certificate) => certificate?.employee_id || certificate?.employee_details?.employee_id || certificate?.employee?.employee_id || "—";
const certificateDesignation = (certificate: Certificate) => certificate?.position || certificate?.employee_designation || certificate?.employee_details?.designation || certificate?.employee?.designation || "—";
const getPeriodLabel = (type: string) => {
  switch (String(type || "").toLowerCase()) {
    case "internship": return "Internship Period";
    case "relieving":
    case "employment": return "Employment Period";
    case "experience": return "Experience Period";
    case "training": return "Training Period";
    case "appreciation": return "Appreciation Period";
    case "promotion": return "Promotion Period";
    default: return "Service Period";
  }
};

function StatusBadge({ status }: { status: string }) {
  const value = (status || "draft").toLowerCase();
  const styles: Record<string, string> = {
    valid: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    active: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    revoked: "bg-red-50 text-red-700 ring-red-200",
    draft: "bg-amber-50 text-amber-700 ring-amber-200",
    expired: "bg-slate-100 text-slate-700 ring-slate-200",
  };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ${styles[value] || "bg-slate-100 text-slate-700 ring-slate-200"}`}>{status || "draft"}</span>;
}

export default function EmployeeCertificates() {
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [editing, setEditing] = useState<Certificate | null>(null);
  const [previewing, setPreviewing] = useState<Certificate | null>(null);
  const [form, setForm] = useState<FormValues>(emptyForm());
  const [saving, setSaving] = useState(false);

  const token = () => getAdminAccessToken() || "";
  const headers = () => ({ Authorization: `Bearer ${token()}` });

  const load = async () => {
    setLoading(true); setError("");
    try {
      const [certificateResponse, employeeResponse] = await Promise.all([
        fetch(`${API_URL}/api/employee-certificates/`, { headers: headers() }),
        fetch(`${API_URL}/api/employees/list/`, { headers: headers() }),
      ]);
      if (!certificateResponse.ok) throw new Error("Could not load employee certificates. Please check your login and backend connection.");
      setCertificates(asList(await certificateResponse.json()));
      if (employeeResponse.ok) setEmployees(asList(await employeeResponse.json()));
    } catch (err: any) {
      setError(err?.message || "Unable to load certificates.");
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);
  const filtered = useMemo(() => certificates.filter((item) => JSON.stringify(item).toLowerCase().includes(search.toLowerCase())), [certificates, search]);
  const openCreate = () => { setEditing(null); setForm(emptyForm()); setModalOpen(true); };
  const openEdit = (certificate: Certificate) => {
    setEditing(certificate);
    const rawEmp = certificate.employee;
    const empId = typeof rawEmp === "object" && rawEmp !== null ? rawEmp.id : rawEmp;
    setForm({
      employee: empId !== undefined && empId !== null ? String(empId) : "",
      certificate_type: certificate.certificate_type || "",
      duration: certificate.duration || "",
      issue_date: certificate.issue_date || "",
      valid_until: certificate.valid_until || "",
      internship_start_date: certificate.internship_start_date || "",
      internship_end_date: certificate.internship_end_date || "",
      status: certificate.status || "draft",
      remarks: certificate.remarks || "",
      signature: null,
      stamp: null
    });
    setModalOpen(true);
  };
  const update = (field: keyof FormValues, value: any) => setForm((current) => ({ ...current, [field]: value }));

  const save = async (event: React.FormEvent) => {
    event.preventDefault(); setSaving(true); setError("");
    const body = new FormData();
    (["employee", "certificate_type", "duration", "issue_date", "valid_until", "internship_start_date", "internship_end_date", "status", "remarks"] as const).forEach((key) => body.append(key, form[key]));
    if (form.signature) body.append("signature", form.signature);
    if (form.stamp) body.append("stamp", form.stamp);
    try {
      const response = await fetch(`${API_URL}/api/employee-certificates/${editing ? `${editing.id}/` : ""}`, { method: editing ? "PUT" : "POST", headers: headers(), body });
      if (!response.ok) {
        const detail = await response.json().catch(() => null);
        throw new Error(typeof detail === "object" ? Object.values(detail || {}).flat().join(" ") : "Unable to save the certificate.");
      }
      setModalOpen(false); await load();
    } catch (err: any) { setError(err?.message || "Unable to save the certificate."); }
    finally { setSaving(false); }
  };
  const remove = async (certificate: Certificate) => {
    if (!window.confirm(`Delete ${certificate.certificate_number || "this certificate"}?`)) return;
    try {
      const response = await fetch(`${API_URL}/api/employee-certificates/${certificate.id}/`, { method: "DELETE", headers: headers() });
      if (!response.ok) throw new Error("Unable to delete the certificate.");
      await load();
    } catch (err: any) { setError(err?.message || "Unable to delete the certificate."); }
  };
  const verificationLink = (certificate: Certificate) => {
    const verificationToken = tokenFor(certificate);
    return verificationToken && typeof window !== "undefined" ? `${window.location.origin}/verify/${verificationToken}` : "";
  };
  const copy = async (certificate: Certificate) => {
    const link = verificationLink(certificate);
    if (!link) return setError("This certificate does not have a verification token yet.");
    await navigator.clipboard.writeText(link); window.alert("Verification link copied.");
  };

  return <div className="space-y-5">
    <section className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-900 p-6 text-white shadow-lg">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div><div className="mb-2 flex items-center gap-2 text-indigo-200"><Award className="h-5 w-5" /> Certificate registry</div><h1 className="text-2xl font-bold">Employee Certificates</h1><p className="mt-1 text-sm text-slate-300">Issue, verify, and print employee credentials.</p></div>
        <button onClick={openCreate} className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-indigo-950 transition hover:bg-indigo-50"><Plus className="h-4 w-4" /> Add certificate</button>
      </div>
    </section>
    {error && <div className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"><span>{error}</span><button onClick={() => setError("")}><X className="h-4 w-4" /></button></div>}
    <section className="rounded-xl border bg-white p-4 shadow-sm">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row"><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by employee, number, type or status…" className="h-10 flex-1 rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-indigo-500" /><button onClick={load} className="inline-flex items-center justify-center gap-2 rounded-lg border px-3 text-sm font-medium hover:bg-slate-50"><RefreshCw className="h-4 w-4" /> Refresh</button></div>
      {loading ? <div className="py-12 text-center text-sm text-slate-500">Loading certificates…</div> : filtered.length === 0 ? <div className="py-12 text-center"><FileText className="mx-auto mb-3 h-10 w-10 text-slate-300" /><p className="font-medium">No certificates found</p><p className="mt-1 text-sm text-slate-500">Create the first employee certificate to get started.</p></div> : <div className="overflow-x-auto"><table className="min-w-full text-sm"><thead className="border-b bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-3">Certificate</th><th className="px-3 py-3">Employee</th><th className="px-3 py-3">Issue date</th><th className="px-3 py-3">Status</th><th className="px-3 py-3 text-right">Actions</th></tr></thead><tbody>{filtered.map((certificate) => <tr key={certificate.id} className="border-b last:border-0"><td className="px-3 py-3"><div className="font-semibold text-slate-800">{certificate.certificate_number || `#${certificate.id}`}</div><div className="text-xs text-slate-500">{certificate.certificate_type}</div></td><td className="px-3 py-3 text-slate-700">{certificateEmployee(certificate)}</td><td className="px-3 py-3 text-slate-600">{dateText(certificate.issue_date)}</td><td className="px-3 py-3"><StatusBadge status={certificate.status} /></td><td className="px-3 py-3"><div className="flex justify-end gap-1"><button title="Copy verification link" onClick={() => copy(certificate)} className="rounded p-2 hover:bg-slate-100"><Copy className="h-4 w-4" /></button><button title="Preview and print" onClick={() => { setPreviewing(certificate); setPreviewOpen(true); }} className="rounded p-2 hover:bg-slate-100"><Eye className="h-4 w-4" /></button><button title="Edit" onClick={() => openEdit(certificate)} className="rounded p-2 hover:bg-slate-100"><Pencil className="h-4 w-4" /></button><button title="Delete" onClick={() => remove(certificate)} className="rounded p-2 text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button></div></td></tr>)}</tbody></table></div>}
    </section>
    {modalOpen && <CertificateModal editing={editing} form={form} employees={employees} saving={saving} onClose={() => setModalOpen(false)} onChange={update} onSave={save} />}
    {previewOpen && previewing && <LetterheadCertificatePreview certificate={previewing} link={verificationLink(previewing)} onClose={() => setPreviewOpen(false)} />}
  </div>;
}

function CertificateModal({ editing, form, employees, saving, onClose, onChange, onSave }: any) {
  return <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4"><form onSubmit={onSave} className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"><div className="sticky top-0 flex items-center justify-between border-b bg-white px-6 py-4"><div><h2 className="font-bold">{editing ? "Edit certificate" : "Add employee certificate"}</h2><p className="text-xs text-slate-500">All certificate details are sent as multipart form data.</p></div><button type="button" onClick={onClose}><X /></button></div><div className="grid gap-4 p-6 sm:grid-cols-2"><Field label="Employee *"><select required value={form.employee} onChange={(e) => onChange("employee", e.target.value)} className="form-control"><option value="">Select employee</option>{employees.map((employee: Employee) => <option key={employee.id} value={employee.id}>{employeeLabel(employee)}{employee.employee_id ? ` (${employee.employee_id})` : ""}</option>)}</select></Field><Field label="Certificate type *"><select required value={form.certificate_type} onChange={(e) => onChange("certificate_type", e.target.value)} className="form-control"><option value="">Select certificate type</option>{certificateTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}</select></Field><Field label="Duration">
  <input
    type="text"
    value={form.duration}
    onChange={(e) => onChange("duration", e.target.value)}
    placeholder="e.g. 6 Months"
    className="form-control"
  />
</Field><Field label="Issue date (Date of Certification) *"><input required type="date" value={form.issue_date} onChange={(e) => onChange("issue_date", e.target.value)} className="form-control" /></Field><Field label="Valid until"><input type="date" value={form.valid_until} onChange={(e) => onChange("valid_until", e.target.value)} className="form-control" /></Field><Field label={form.certificate_type ? `${getPeriodLabel(form.certificate_type)} start date` : "Start date"}><input type="date" value={form.internship_start_date} onChange={(e) => onChange("internship_start_date", e.target.value)} className="form-control" /></Field><Field label={form.certificate_type ? `${getPeriodLabel(form.certificate_type)} end date` : "End date"}><input type="date" value={form.internship_end_date} onChange={(e) => onChange("internship_end_date", e.target.value)} className="form-control" /></Field><Field label="Status *"><select value={form.status} onChange={(e) => onChange("status", e.target.value)} className="form-control">{certificateStatuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}</select></Field><Field label="Signature"><input type="file" accept="image/*" onChange={(e) => onChange("signature", e.target.files?.[0] || null)} className="form-control file:mr-3 file:border-0 file:bg-indigo-50 file:px-2 file:py-1 file:text-indigo-700" />{form.signature && <p className="mt-1 text-xs text-slate-500">{form.signature.name}</p>}</Field><Field label="Stamp"><input type="file" accept="image/*" onChange={(e) => onChange("stamp", e.target.files?.[0] || null)} className="form-control file:mr-3 file:border-0 file:bg-indigo-50 file:px-2 file:py-1 file:text-indigo-700" />{form.stamp && <p className="mt-1 text-xs text-slate-500">{form.stamp.name}</p>}</Field><Field label="Remarks" full><textarea value={form.remarks} onChange={(e) => onChange("remarks", e.target.value)} rows={4} placeholder="Optional note displayed with this certificate" className="form-control resize-none" /></Field></div><div className="flex justify-end gap-3 border-t bg-slate-50 px-6 py-4"><button type="button" onClick={onClose} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"><Upload className="h-4 w-4" />{saving ? "Saving…" : editing ? "Update certificate" : "Create certificate"}</button></div></form></div>;
}
function Field({ label, children, full = false }: { label: string; children: React.ReactNode; full?: boolean }) { return <label className={full ? "sm:col-span-2" : ""}><span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>{children}</label>; }

function FiligreeCorner({ className = "w-16 h-16 text-[#1e3a8a]" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" fill="none" stroke="currentColor" xmlns="http://www.w3.org/2000/svg">
      <path d="M 8,8 L 92,8 L 92,12 L 12,12 L 12,92 L 8,92 Z" fill="currentColor" opacity="0.85" />
      <path d="M 18,18 L 72,18 L 72,20 L 20,20 L 20,72 L 18,72 Z" fill="currentColor" opacity="0.5" />
      <path d="M 24,24 Q 42,24 48,36 Q 54,48 36,54 Q 24,48 24,24 Z" fill="currentColor" opacity="0.25" />
      <circle cx="28" cy="28" r="3.5" fill="currentColor" />
      <path d="M 8,38 C 24,38 28,24 28,8 C 34,24 48,24 48,8 C 42,28 28,42 8,38 Z" fill="currentColor" opacity="0.6" />
    </svg>
  );
}

function FiligreeMotif({ className = "w-10 h-3 text-[#1e3a8a]" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 30" fill="none" stroke="currentColor" xmlns="http://www.w3.org/2000/svg">
      <path d="M 0,15 Q 25,2 50,15 Q 75,2 100,15 Q 75,28 50,15 Q 25,28 0,15 Z" fill="currentColor" opacity="0.6" />
      <circle cx="50" cy="15" r="3.5" fill="currentColor" />
    </svg>
  );
}

function DiracAiLogoIcon({ className = "w-12 h-12" }: { className?: string }) {
  return (
    <img
      src="/diracai_logo.png"
      alt="DiracAI Logo"
      className={`${className} object-contain rounded-xl`}
    />
  );
}

function DiracAiWatermark({ className = "w-[24rem] h-[24rem]" }: { className?: string }) {
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <img
        src="/diracai_logo.png"
        alt="DiracAI Watermark"
        className="h-full w-full object-contain opacity-10 filter mix-blend-multiply select-none"
      />
    </div>
  );
}

const formatDateMonthYear = (value: unknown) => {
  if (!value) return "";
  try {
    const d = new Date(`${value}T00:00:00`);
    if (isNaN(d.getTime())) return String(value);
    return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
  } catch {
    return String(value);
  }
};

const formatDateDDMMYYYY = (value: unknown) => {
  if (!value) return "";
  try {
    const d = new Date(`${value}T00:00:00`);
    if (isNaN(d.getTime())) return String(value);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return String(value);
  }
};

function renderParagraphs(text: unknown, className = "mt-2") {
  if (!text || typeof text !== "string" || !text.trim()) return null;
  const paragraphs = text.split(/\r?\n+/).map((p: string) => p.trim()).filter(Boolean);
  return paragraphs.map((para: string, idx: number) => (
    <p key={idx} className={idx > 0 ? className : ""}>
      {para}
    </p>
  ));
}

const getEmployeePronouns = (certificate: Certificate) => {
  const emp = certificate?.employee_details || certificate?.employee || {};
  const rawGender = String(emp?.gender || certificate?.gender || "").toLowerCase();
  const name = String(certificateEmployee(certificate) || "").trim();
  const remarks = String(certificate?.remarks || "").toLowerCase();

  if (rawGender.includes("female") || rawGender === "f") {
    return { subject: "she", possessive: "her", object: "her", Subject: "She", Possessive: "Her" };
  }
  if (rawGender.includes("male") || rawGender === "m") {
    return { subject: "he", possessive: "his", object: "him", Subject: "He", Possessive: "His" };
  }
  if (/^(ms\.|mrs\.|miss|smt\.)/i.test(name) || /\b(she|her|hers)\b/.test(remarks)) {
    return { subject: "she", possessive: "her", object: "her", Subject: "She", Possessive: "Her" };
  }
  return { subject: "he", possessive: "his", object: "him", Subject: "He", Possessive: "His" };
};

function RelievingLetterDocument({ certificate, link }: { certificate: Certificate; link: string }) {
  const qrSrc = link ? `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(link)}` : "";
  const signature = mediaUrl(certificate.signature);
  const stamp = mediaUrl(certificate.stamp);
  const rawName = certificateEmployee(certificate);
  const employeeId = certificateEmployeeId(certificate);
  const designation = certificateDesignation(certificate);
  const pronouns = getEmployeePronouns(certificate);
  const name = rawName;

  const startDateFormatted = formatDateMonthYear(certificate.internship_start_date);
  const endDateFormatted = formatDateMonthYear(certificate.internship_end_date);
  const issueDateFormatted = formatDateDDMMYYYY(certificate.issue_date);

  const rawRemarks = (certificate.remarks || "").trim();

  // Dynamic highlighted default paragraph 1
  const defaultParagraph1 = (
    <span>
      This is to certify that <strong className="font-bold text-[#1e3a8a] text-[11pt]">{name}</strong>
      {employeeId !== "—" ? <> (<strong className="font-bold text-[#1e3a8a]">{employeeId}</strong>)</> : ""} was employed with <strong className="font-bold text-[#1e3a8a]">DiracAI Private Limited</strong>, Bhubaneswar, Odisha, as a <strong className="font-bold text-[#1e3a8a] text-[11pt]">{designation}</strong>{" "}
      {startDateFormatted && endDateFormatted ? (
        <>from <strong className="font-bold text-[#1e3a8a]">{startDateFormatted}</strong> to <strong className="font-bold text-[#1e3a8a]">LWD - {endDateFormatted}</strong>.</>
      ) : certificate.duration ? (
        <>for a duration of <strong className="font-bold text-[#1e3a8a]">{certificate.duration}</strong>.</>
      ) : (
        <>for the designated service tenure.</>
      )}
    </span>
  );

  const defaultParagraph2 = (
    <span>
      {pronouns.Subject} has resigned from {pronouns.possessive} position and, after completing all required handover formalities and clearance procedures, has been <strong className="font-bold text-slate-950">relieved from {pronouns.possessive} duties effective from Last Working Date</strong>.
    </span>
  );

  const defaultParagraph3 = (
    <span>
      During {pronouns.possessive} association with the organization, {pronouns.possessive} conduct and performance were found to be satisfactory. We appreciate {pronouns.possessive} contributions and wish {pronouns.object} success in {pronouns.possessive} future professional endeavors.
    </span>
  );

  let renderedBodyContent: React.ReactNode[];

  if (!rawRemarks) {
    renderedBodyContent = [defaultParagraph1, defaultParagraph2, defaultParagraph3];
  } else {
    const userParagraphs = rawRemarks.split(/\r?\n+/).map((p: string) => p.trim()).filter(Boolean);
    const firstParaLower = userParagraphs[0]?.toLowerCase() || "";

    if (firstParaLower.includes("this is to certify")) {
      renderedBodyContent = userParagraphs.map((para: string, idx: number) => <span key={idx}>{para}</span>);
    } else {
      renderedBodyContent = [
        defaultParagraph1,
        ...userParagraphs.map((para: string, idx: number) => <span key={idx}>{para}</span>)
      ];
    }
  }

  return (
    <article className="relieving-letter-sheet relative mx-auto overflow-hidden bg-white text-slate-900 shadow-2xl p-8 sm:p-12 max-w-[8.5in] min-h-[10.8in] flex flex-col justify-between border border-slate-200">
      {/* DiracAI Soft Blue Watermark */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none">
        <DiracAiWatermark className="w-[28rem] h-[28rem] opacity-[0.08]" />
      </div>

      <div className="relative z-10 flex flex-col justify-between h-full flex-1">
        <div>
          {/* Company Header */}
          <div className="flex items-start justify-between border-b border-slate-300 pb-3">
            <div className="flex items-center gap-3">
              <DiracAiLogoIcon className="h-12 w-12 shrink-0 shadow-sm" />
              <div>
                <h2 className="text-xl font-bold text-slate-900 leading-none">DiracAI Private Limited</h2>
                <p className="mt-1 text-[8pt] font-medium text-slate-600">
                  CIN: U72900OR2022PTC039682,{" "}
                  <a href="https://diracai.com" target="_blank" rel="noreferrer" className="text-blue-600 underline font-medium">
                    https://diracai.com
                  </a>
                </p>
                <p className="text-[8pt] text-slate-600">
                  Regd. Office: HIG-306, Kalinga Vihar, K5, Bhubaneswar, 751019, Odisha Phone: +91-7008639757
                </p>
                <p className="text-[8pt] text-slate-600">
                  Email: contact@diracai.com | GSTIN: 21AAJCD2715R1ZH
                </p>
              </div>
            </div>
          </div>

          {/* Letter Title */}
          <div className="my-8 text-center">
            <h1 className="text-2xl font-bold tracking-wider text-slate-900 uppercase underline decoration-2 underline-offset-4 font-serif">
              RELIEVING LETTER
            </h1>
          </div>

          {/* Salutation & Body Paragraphs */}
          <div className="mt-6 text-[10.5pt] leading-relaxed text-slate-800">
            <p className="font-bold text-slate-900 mb-4">To Whomsoever It May Concern</p>
            <div className="space-y-4 text-justify">
              {renderedBodyContent.map((paraContent, idx) => (
                <p key={idx} className="leading-relaxed">
                  {paraContent}
                </p>
              ))}
            </div>
          </div>
        </div>

        {/* Signatory Section & Verification QR */}
        <div className="mt-12 pt-4">
          <div className="flex items-end justify-between border-t border-slate-200 pt-4">
            <div className="text-[10pt] text-slate-900 leading-snug">
              <p className="font-bold">For DiracAI Private Limited</p>

              {/* Signature & Stamp image overlapping relative container */}
              <div className="relative my-3 min-h-[65px] flex items-center">
                {signature ? (
                  <img src={signature} alt="Authorized Signature" className="h-16 max-w-[160px] object-contain relative z-10" />
                ) : (
                  <div className="h-12 w-32 flex items-end justify-center text-[7.5pt] italic text-slate-400 relative z-10">
                    [Signature]
                  </div>
                )}
                {stamp && (
                  <img
                    src={stamp}
                    alt="Official Stamp"
                    className="absolute left-6 -top-3 h-28 w-28 sm:h-32 sm:w-32 max-w-[130px] max-h-[130px] object-contain z-20 opacity-90 pointer-events-none mix-blend-multiply"
                  />
                )}
              </div>

              <p className="font-bold text-base text-slate-900">Bibhuprasad Mahakud</p>
              <p className="font-semibold text-slate-700">Director & CEO</p>

              <div className="mt-3 text-[9.5pt] text-slate-800 space-y-0.5">
                <p><strong>Date:</strong> <strong className="font-bold text-[#1e3a8a]">{issueDateFormatted || dateText(certificate.issue_date)}</strong></p>
                <p><strong>Place:</strong> <strong className="font-bold text-slate-900">Bhubaneswar</strong></p>
              </div>
            </div>

            {/* QR Verification Right */}
            {qrSrc && (
              <div className="flex flex-col items-end text-right">
                <div className="rounded border bg-white p-1 shadow-sm">
                  <img src={qrSrc} alt="Verification QR Code" className="h-16 w-16" />
                </div>
                <p className="mt-1 text-[7.5pt] font-mono text-[#1e3a8a] font-bold">
                  Ref: {certificate.certificate_number || certificate.id}
                </p>
                <p className="text-[6.5pt] text-slate-500">Scan to verify authenticity</p>
              </div>
            )}
          </div>

          {/* Letterhead Footer */}
          <div className="mt-8 border-t border-slate-300 pt-3 text-center text-[7.5pt] text-slate-600 leading-tight space-y-1">
            <p className="font-medium text-slate-700">
              ISO 9001:2015 Certified | UDYAM-OD-19-0100961 | MSME Registered | Recognized by Startup India (DIPP116981) & Startup Odisha (OSP/SP/01569)
            </p>
            <p className="text-slate-600">
              Specializing in IT Services: Educational Technology, Web & Mobile App Development, AI/ML Solutions, Algorithmic Trading Platforms, Game Development & More.
            </p>
            <p className="font-semibold text-red-600">
              This document is confidential and intended solely for the recipient. Unauthorized use, duplication, or distribution is strictly prohibited.
            </p>
            <div className="flex items-center justify-between pt-2 px-6">
              <img src="/certifications/iso.png" alt="ISO 9001:2015 Certified" className="h-8 object-contain" />
              <img src="/certifications/MSME.png" alt="Ministry of MSME" className="h-8 object-contain" />
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

function LetterheadCertificatePreview({ certificate, link, onClose }: { certificate: Certificate; link: string; onClose: () => void }) {
  const qrSrc = link ? `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(link)}` : "";
  const signature = mediaUrl(certificate.signature);
  const stamp = mediaUrl(certificate.stamp);
  const certType = String(certificate.certificate_type || "employment").toLowerCase().trim();
  const isRelieving = certType === "relieving" || certType.includes("relieving");

  const getCertificateTitle = (type: string) => {
    if (type === "relieving" || type.includes("relieving")) return "RELIEVING LETTER";
    switch (type) {
      case "internship": return "INTERNSHIP COMPLETION CERTIFICATE";
      case "experience": return "EXPERIENCE CERTIFICATE";
      case "employment": return "EMPLOYMENT CERTIFICATE";
      case "training": return "TRAINING COMPLETION CERTIFICATE";
      case "appreciation": return "CERTIFICATE OF APPRECIATION";
      case "promotion": return "PROMOTION CERTIFICATE";
      default: return "CERTIFICATE OF RECOGNITION";
    }
  };

  const name = certificateEmployee(certificate);
  const designation = certificateDesignation(certificate);
  const duration = certificate.duration || "";

  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto bg-slate-950/70 p-4 print:bg-white print:p-0">
      <div className="mx-auto max-w-[11.2in]">
        <div className="mb-3 flex items-center justify-end gap-2 print:hidden">
          <button onClick={onClose} className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">Close</button>
          <button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
            <Printer className="h-4 w-4" /> Print / Download {isRelieving ? "Letter" : "Certificate"}
          </button>
        </div>

        {isRelieving ? (
          <RelievingLetterDocument certificate={certificate} link={link} />
        ) : (
          <article className="certificate-letterhead-sheet relative overflow-hidden bg-white text-slate-800 shadow-2xl">
            {/* Authentic DiracAI Soft Blue Card Watermark */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none">
              <DiracAiWatermark className="w-[28rem] h-[28rem]" />
            </div>

            {/* Double Ornate Border Frame */}
            <div className="absolute inset-3 border-2 border-[#1e3a8a]/40 pointer-events-none" />
            <div className="absolute inset-4 border border-[#1e3a8a]/20 pointer-events-none" />

            {/* Ornate Filigree Corner Accents */}
            <FiligreeCorner className="absolute top-3 left-3 w-16 h-16 text-[#1e3a8a]" />
            <FiligreeCorner className="absolute top-3 right-3 w-16 h-16 text-[#1e3a8a] transform rotate-90" />
            <FiligreeCorner className="absolute bottom-3 right-3 w-16 h-16 text-[#1e3a8a] transform rotate-180" />
            <FiligreeCorner className="absolute bottom-3 left-3 w-16 h-16 text-[#1e3a8a] transform -rotate-90" />

            {/* Sheet Body Container */}
            <div className="relative z-10 flex h-full flex-col justify-between p-5 text-slate-800">
              {/* Company Header */}
              <div>
                <div className="flex items-start justify-between gap-4 border-b border-slate-200/80 pb-1.5">
                  <div className="flex items-center gap-2.5">
                    <DiracAiLogoIcon className="h-10 w-10 shrink-0 shadow-sm" />
                    <div>
                      <h2 className="text-base font-bold text-[#1e3a8a] leading-none">DiracAI Private Limited</h2>
                      <p className="mt-0.5 text-[7pt] font-medium text-slate-600">CIN: U72900OR2022PTC039682 | GSTIN: 21AAJCD2715R1ZH</p>
                      <p className="text-[7pt] text-slate-600">HIG-306, Kalinga Vihar, K5, Bhubaneswar, 751019, Odisha</p>
                    </div>
                  </div>
                  <div className="text-right text-[7pt] text-slate-600 leading-tight">
                    <p>Phone: <strong className="text-slate-800">+91-7008639757</strong></p>
                    <p>Email: <strong className="text-slate-800">contact@diracai.com</strong></p>
                    <p>Website: <a href="https://diracai.com" target="_blank" rel="noreferrer" className="text-[#2563eb] underline font-medium">DiracAI</a></p>
                  </div>
                </div>

                {/* Decorative Blue Line & Divider Motif */}
                <div className="relative my-1.5">
                  <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-[#1e3a8a]/50 to-transparent" />
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-2">
                    <FiligreeMotif className="w-8 h-2 text-[#1e3a8a]" />
                  </div>
                </div>
              </div>

              {/* Main Content */}
              <div className="my-auto py-0.5 text-center">
                <h1 className="font-serif text-[19pt] font-extrabold tracking-wider text-[#1e3a8a] uppercase leading-tight">
                  {getCertificateTitle(certType)}
                </h1>

                <p className="mt-0.5 font-serif text-[9.5pt] text-slate-500">Proudly presented to</p>

                <h2 className="mt-1 font-serif text-[23pt] font-bold text-[#0f172a] leading-tight tracking-wide">
                  {name}
                </h2>

                <div className="mx-auto my-1.5 w-32 border-b border-[#1e3a8a]/30" />

                {certType === "internship" ? (
                  <div className="mx-auto max-w-2xl text-[9.5pt] leading-normal text-slate-700">
                    <p>
                      For successfully completing {duration ? <strong>{duration}</strong> : "the designated"} internship as a <strong>{designation || "Intern"}</strong> at <strong>DiracAI Private Limited</strong>.
                    </p>
                    <div className="mt-1">
                      {certificate.remarks ? (
                        renderParagraphs(
                          typeof certificate.remarks === "string" && certificate.remarks.startsWith("During")
                            ? certificate.remarks
                            : `During the internship, ${name} showcased ${String(certificate.remarks || "")}.`,
                          "mt-1.5"
                        )
                      ) : (
                        <p className="mt-1">
                          During the internship, {name} showcased strong research, problem-solving, and execution skills that added significant value to the team.
                        </p>
                      )}
                    </div>
                    <p className="mt-2 font-semibold text-slate-900">
                      {getPeriodLabel(certType)}: {certificate.internship_start_date || certificate.internship_end_date ? (
                        `${dateText(certificate.internship_start_date)}${certificate.internship_end_date ? ` to ${dateText(certificate.internship_end_date)}` : ""}`
                      ) : (
                        duration || "—"
                      )}
                    </p>
                  </div>
                ) : (
                  <div className="mx-auto max-w-2xl text-[9.5pt] leading-normal text-slate-700">
                    <p>
                      This is to certify that <strong>{name}</strong> (Employee ID: <strong>{certificateEmployeeId(certificate)}</strong>) served as <strong>{designation}</strong> at <strong>DiracAI Private Limited</strong>{duration ? ` for a duration of ${duration}` : ""}.
                    </p>
                    <div className="mt-1">
                      {certificate.remarks ? (
                        renderParagraphs(certificate.remarks, "mt-1.5")
                      ) : (
                        <p className="mt-1">
                          This certificate is issued in recognition of the employee's professional association, dedication, and valuable contributions.
                        </p>
                      )}
                    </div>
                    {(certificate.internship_start_date || certificate.internship_end_date) && (
                      <p className="mt-2 font-semibold text-slate-900">
                        {getPeriodLabel(certType)}: {dateText(certificate.internship_start_date)}{certificate.internship_end_date ? ` to ${dateText(certificate.internship_end_date)}` : ""}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Footer / Signatures Section */}
              <div className="mt-auto border-t border-slate-200/80 pt-2">
                <div className="grid grid-cols-4 items-end gap-3 text-center">
                  {/* Authorized Signature */}
                  <div className="flex flex-col items-center">
                    {signature ? (
                      <img src={signature} alt="Authorized Signature" className="h-10 max-w-[130px] object-contain mb-0.5" />
                    ) : (
                      <div className="h-10 w-28 mb-0.5 flex items-end justify-center text-[6.5pt] italic text-slate-400">
                        [Signature]
                      </div>
                    )}
                    <div className="w-32 border-t border-slate-400 pt-0.5 text-[7.5pt] font-semibold text-slate-800">
                      Authorized Signature
                    </div>
                  </div>

                  {/* Official Stamp */}
                  <div className="flex flex-col items-center">
                    {stamp ? (
                      <img src={stamp} alt="Official Stamp" className="h-10 max-w-[100px] object-contain mb-0.5" />
                    ) : (
                      <div className="h-10 w-24 mb-0.5 flex items-end justify-center text-[6.5pt] italic text-slate-400">
                        [Official Stamp]
                      </div>
                    )}
                    <div className="w-24 border-t border-slate-400 pt-0.5 text-[7.5pt] font-semibold text-slate-800">
                      Official Stamp
                    </div>
                  </div>

                  {/* QR Code Center */}
                  <div className="flex flex-col items-center">
                    {qrSrc && (
                      <div className="rounded border bg-white p-0.5 shadow-sm">
                        <img src={qrSrc} alt="Verification QR Code" className="h-11 w-11" />
                      </div>
                    )}
                    <p className="mt-0.5 text-[6pt] font-medium text-slate-500">Scan to verify</p>
                  </div>

                  {/* Serial & Certification Date Right */}
                  <div className="flex flex-col items-end text-right text-[7pt]">
                    <p className="text-slate-600">
                      Serial Number: <strong className="font-mono text-slate-800">{certificate.certificate_number || certificate.id}</strong>
                    </p>
                    <p className="text-slate-600 mt-0.5">
                      Date of Certification: <strong className="text-slate-800">{dateText(certificate.issue_date)}</strong>
                    </p>
                    {certificate.valid_until && (
                      <p className="text-slate-600 mt-0.5">
                        Valid Until: <strong className="text-slate-800">{dateText(certificate.valid_until)}</strong>
                      </p>
                    )}
                  </div>
                </div>

                {/* Red-Blue Gradient Arrow Line */}
                <div className="relative my-1.5 h-0.5 w-full overflow-hidden rounded-full bg-gradient-to-r from-blue-600 via-indigo-600 to-red-500" />

                {/* Accreditation Partner Logos */}
                <div className="flex items-center justify-between gap-4 px-2">
                  <img src="/certifications/startup-odisha.png" alt="Startup Odisha" className="h-5 max-w-[85px] object-contain" />
                  <img src="/certifications/startup-india.png" alt="DPIIT Startup India" className="h-5 max-w-[85px] object-contain" />
                  <img src="/certifications/iso.png" alt="ISO 9001:2015" className="h-5 max-w-[75px] object-contain" />
                  <img src="/certifications/MSME.png" alt="Ministry of MSME" className="h-5 max-w-[85px] object-contain" />
                </div>

                {/* Services & Confidentiality Notice */}
                <div className="mt-1 text-center text-[6pt] text-slate-500 leading-tight">
                  <p className="font-medium text-slate-600">
                    AI/ML Solutions | Blockchain Solutions | Cloud Services | Software Development | Web & Mobile Applications
                  </p>
                  <p className="mt-0.5 text-red-700 font-semibold">
                    Confidential: This document contains proprietary information of DiracAI Private Limited. Unauthorized use, reproduction, or distribution is strictly prohibited.
                  </p>
                </div>
              </div>
            </div>
          </article>
        )}
      </div>
    </div>
  );
}

function CertificatePreview({ certificate, link, onClose }: { certificate: Certificate; link: string; onClose: () => void }) {
  const qrSrc = link ? `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(link)}` : "";
  return <div className="fixed inset-0 z-[70] overflow-y-auto bg-slate-950/60 p-4"><div className="mx-auto max-w-4xl"><div className="mb-4 flex justify-end gap-2 print:hidden"><button onClick={onClose} className="rounded-lg bg-white px-4 py-2 text-sm font-medium">Close</button><button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"><Printer className="h-4 w-4" /> Print certificate</button></div><article className="certificate-print-sheet relative overflow-hidden rounded-lg bg-white p-8 shadow-2xl sm:p-12"><div className="absolute inset-3 border-2 border-indigo-100" /><div className="relative text-center"><Award className="mx-auto h-12 w-12 text-indigo-600" /><p className="mt-5 text-xs font-bold uppercase tracking-[0.35em] text-indigo-600">Certificate of recognition</p><h1 className="mt-4 font-serif text-4xl font-bold text-slate-900">{certificate.certificate_type || "Employee Certificate"}</h1><p className="mx-auto mt-8 max-w-xl text-slate-600">This is to certify that</p><h2 className="mt-3 font-serif text-3xl font-bold text-indigo-950">{certificateEmployee(certificate)}</h2><p className="mx-auto mt-6 max-w-2xl text-sm leading-7 text-slate-600">has been issued this certificate on {dateText(certificate.issue_date)}.{certificate.remarks ? ` ${certificate.remarks}` : ""}</p><div className="mt-8 flex items-end justify-between gap-4 text-left"><div className="text-sm"><p className="font-semibold">Certificate no.</p><p className="text-slate-600">{certificate.certificate_number || certificate.id}</p><p className="mt-3"><StatusBadge status={certificate.status} /></p></div>{qrSrc && <div className="text-center"><img src={qrSrc} alt="Certificate verification QR code" className="mx-auto h-28 w-28" /><p className="mt-1 text-[10px] text-slate-500">Scan to verify</p></div>}</div><div className="mt-12 grid grid-cols-2 gap-10 text-center">{mediaUrl(certificate.signature) && <div><img src={mediaUrl(certificate.signature)} alt="Signature" className="mx-auto h-14 max-w-[160px] object-contain" /><div className="mt-2 border-t pt-2 text-xs text-slate-500">Authorized signature</div></div>} {mediaUrl(certificate.stamp) && <div><img src={mediaUrl(certificate.stamp)} alt="Official stamp" className="mx-auto h-14 max-w-[160px] object-contain" /><div className="mt-2 border-t pt-2 text-xs text-slate-500">Official stamp</div></div>}</div>{link && <a href={link} target="_blank" rel="noreferrer" className="mt-8 inline-flex items-center gap-1 text-xs text-indigo-700 print:hidden"><ExternalLink className="h-3 w-3" /> {link}</a>}</div></article></div></div>;
}
