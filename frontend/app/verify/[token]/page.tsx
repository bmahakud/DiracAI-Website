"use client";

import { useEffect, useState } from "react";
import { Award, CheckCircle2, Clock, FileWarning, Printer, ShieldCheck, XCircle } from "lucide-react";
import { API_URL } from "@/lib/config";
import { resolveMediaUrl } from "@/lib/media";

type Certificate = Record<string, any>;

const mediaUrl = (value: unknown) =>
  resolveMediaUrl(typeof value === "string" ? value : null, "");

const employeeName = (certificate: Certificate) => {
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

const certificateDesignation = (certificate: Certificate) =>
  certificate?.position ||
  certificate?.employee_designation ||
  certificate?.employee_details?.designation ||
  certificate?.employee?.designation ||
  "Software Developer";

const dateText = (value: unknown) =>
  value
    ? new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "—";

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
  const name = String(employeeName(certificate) || "").trim();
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
  const rawName = employeeName(certificate);
  const employeeId = certificate?.employee_id || certificate?.employee_details?.employee_id || certificate?.employee?.employee_id || "—";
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

export default function VerifyCertificate({ params }: { params: { token: string } }) {
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [verified, setVerified] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    fetch(`${API_URL}/api/employee-certificates/verify/${encodeURIComponent(params.token)}/`)
      .then(async (response) => {
        if (!response.ok) throw new Error("invalid");
        const data = await response.json();
        setVerified(typeof data?.verified === "boolean" ? data.verified : typeof data?.is_valid === "boolean" ? data.is_valid : null);
        setCertificate(data?.certificate || data?.data || data);
      })
      .catch(() => setInvalid(true))
      .finally(() => setLoading(false));
  }, [params.token]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-900 text-white">
        <div className="text-center">
          <Award className="mx-auto mb-3 h-12 w-12 animate-pulse text-indigo-400" />
          <p className="text-sm font-medium text-slate-300">Verifying authentic certificate...</p>
        </div>
      </main>
    );
  }

  const status = (certificate?.status || (verified === false || certificate?.is_valid === false ? "invalid" : "valid")).toLowerCase();
  const isValid = !invalid && (verified === true || status === "valid" || status === "active" || status === "issued" || certificate?.is_valid === true);
  const isDraft = !invalid && status === "draft";
  const isRevoked = !invalid && (status === "revoked" || status === "invalid" || status === "expired");

  const certType = String(certificate?.certificate_type || "employment").toLowerCase().trim();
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

  const name = certificate ? employeeName(certificate) : "—";
  const designation = certificate ? certificateDesignation(certificate) : "—";
  const duration = certificate?.duration || "";
  const signature = mediaUrl(certificate?.signature);
  const stamp = mediaUrl(certificate?.stamp);
  const verificationLink = typeof window !== "undefined" ? `${window.location.origin}/verify/${params.token}` : "";
  const qrSrc = verificationLink ? `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(verificationLink)}` : "";

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 print:bg-white print:p-0 print:text-slate-900">
      {/* Top Banner Status */}
      <header className="mx-auto max-w-[11.2in] mb-6 print:hidden">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-xl backdrop-blur">
          <div className="flex items-center gap-3.5">
            <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${isValid ? "bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/40" : isDraft ? "bg-amber-500/20 text-amber-400 ring-1 ring-amber-500/40" : "bg-red-500/20 text-red-400 ring-1 ring-red-500/40"}`}>
              {isValid ? <ShieldCheck className="h-6 w-6" /> : isDraft ? <Clock className="h-6 w-6" /> : <XCircle className="h-6 w-6" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-widest text-indigo-400">DiracAI Certificate Verification</span>
                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${isValid ? "bg-emerald-500/20 text-emerald-400" : isDraft ? "bg-amber-500/20 text-amber-400" : "bg-red-500/20 text-red-400"}`}>
                  {isValid ? "Verified Authentic" : isDraft ? "Draft Document" : "Invalid / Revoked"}
                </span>
              </div>
              <h1 className="text-lg font-bold text-white mt-0.5">
                {isValid ? "Authentic Official Employee Credential" : isDraft ? "Unissued Draft Certificate" : "Certificate Verification Failed"}
              </h1>
              <p className="text-xs text-slate-400">Verification Token: <span className="font-mono text-slate-300">{params.token}</span></p>
            </div>
          </div>

          {isValid && (
            <button onClick={() => window.print()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:bg-indigo-500">
              <Printer className="h-4 w-4" /> Print / Download Official Copy
            </button>
          )}
        </div>
      </header>

      {/* Main Authentic Certificate View */}
      {isValid && certificate ? (
        <div className="mx-auto max-w-[11.2in] overflow-x-auto">
          {isRelieving ? (
            <RelievingLetterDocument certificate={certificate} link={verificationLink} />
          ) : (
            <article className="certificate-letterhead-sheet relative mx-auto overflow-hidden bg-white text-slate-800 shadow-2xl">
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

              {/* Sheet Content Container */}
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
                        For successfully completing {duration ? <strong>{duration}</strong> : "the designated"} internship as a <strong>{designation}</strong> at <strong>DiracAI Private Limited</strong>.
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
                        This is to certify that <strong>{name}</strong> (Employee ID: <strong>{certificate.employee_id || "—"}</strong>) served as <strong>{designation}</strong> at <strong>DiracAI Private Limited</strong>{duration ? ` for a duration of ${duration}` : ""}.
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
      ) : (
        <section className="mx-auto max-w-xl overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
          <div className="bg-slate-950 px-7 py-8 text-center text-white">
            <FileWarning className="mx-auto mb-3 h-12 w-12 text-red-400" />
            <h2 className="text-xl font-bold">Verification Failed</h2>
            <p className="mt-1 text-xs text-slate-400">
              {isDraft
                ? "This certificate is currently in Draft status and has not been issued."
                : isRevoked
                ? "This certificate has been revoked by DiracAI Private Limited."
                : "The verification token is invalid or the certificate could not be found."}
            </p>
          </div>
          <div className="p-6 text-center text-xs text-slate-500">
            <p>Verification Token: <span className="font-mono text-slate-400">{params.token}</span></p>
          </div>
        </section>
      )}

      <p className="mt-8 text-center text-xs text-slate-500 print:hidden">
        Official Verification Portal — DiracAI Private Limited
      </p>
    </main>
  );
}
