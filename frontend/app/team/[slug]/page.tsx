// app/team/[slug]/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import { motion } from "framer-motion";

import {
  ArrowLeft,
  MapPin,
  Calendar,
  GraduationCap,
  Briefcase,
  Award,
  Linkedin,
  Twitter,
  Github,
  Mail,
  Copy,
  Share2,
  IdCard,
  Star,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { API_URL } from "@/lib/config";
import { resolveMediaUrl } from "@/lib/media";
import { generateSlug, getMemberBySlug, resolveSlug } from "@/lib/team";

export default function TeamMemberPage() {
  const params = useParams();
  const router = useRouter();

  const slug =
    typeof params.slug === "string"
      ? params.slug
      : Array.isArray(params.slug)
      ? params.slug[0]
      : "";

  const [member, setMember] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [copySuccess, setCopySuccess] = useState(false);

  useEffect(() => {
    async function fetchMember() {
      try {
        const response = await fetch(`${API_URL}/api/team/`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const data = await response.json();

        // 🔑 Resolve short or partial slug to canonical form
        const canonicalSlug = resolveSlug(slug, data);

        if (!canonicalSlug) {
          setMember(null);
          setLoading(false);
          return;
        }

        // 🔁 Normalize URL to canonical format if needed
        if (canonicalSlug !== slug) {
          router.replace(`/team/${canonicalSlug}`);
          return;
        }

        // ✅ Now safe to fetch member with canonical slug
        const foundMember = getMemberBySlug(canonicalSlug, data);

        if (!foundMember) {
          setMember(null);
          setLoading(false);
          return;
        }

        const safeMemberID =
          typeof foundMember.memberID === "string" && foundMember.memberID.trim()
          ? foundMember.memberID.trim()
          : typeof foundMember.memberId === "string" && foundMember.memberId.trim()
          ? foundMember.memberId.trim()
          : ""; // ✅ do not accept numeric member_id

        const processedMember = {
          ...foundMember,
          image: resolveMediaUrl(foundMember?.image),
          bio: foundMember.bio || "Team member at DiracAI",
          skills: foundMember.skills || [],
          department: foundMember.department || "General",
          location: foundMember.location || "Bhubaneswar, India",
          joinDate: foundMember.joinDate || "2024",
          memberID: safeMemberID,
          achievements: foundMember.achievements || [],
          experience: foundMember.experience || "",
          education: foundMember.education || "",
          social: foundMember.social || {
            linkedin: "#",
            twitter: "#",
            github: "#",
            email: "#",
          },
        };

        setMember(processedMember);
      } catch (error) {
        console.error("Error fetching team member:", error);
      } finally {
        setLoading(false);
      }
    }

    if (slug) fetchMember();
  }, [slug, router]);

  const copyToClipboard = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    });
  };

  const shareOnSocialMedia = (platform: string) => {
    const url = encodeURIComponent(window.location.href);
    const title = encodeURIComponent(`Meet ${member?.name} from DiracAI Team`);

    let shareUrl = "";
    if (platform === "twitter") {
      shareUrl = `https://twitter.com/intent/tweet?text=${title}&url=${url}`;
    } else if (platform === "linkedin") {
      shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${url}`;
    }

    if (shareUrl) window.open(shareUrl, "_blank");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        Loading profile...
      </div>
    );
  }

  if (!member) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Profile not found
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white selection:bg-[#245091]/20 selection:text-[#245091] pb-24">
      <div className="max-w-6xl mx-auto px-4 md:px-8 pt-32">
        {/* Back Button */}
        <button
          onClick={() => {
            router.push("/team");
            setTimeout(() => {
              window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
            }, 50);
          }}
          className="group flex items-center gap-2 text-xs font-bold tracking-[0.2em] uppercase text-slate-400 hover:text-[#245091] transition-colors mb-12"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Back to Team
        </button>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="flex flex-col lg:flex-row gap-12 lg:gap-20"
        >
          {/* Left Column */}
          <div className="w-full lg:w-[380px] flex-shrink-0">
            <div className="sticky top-32">
              {/* Floating Photo Design */}
              <div className="relative mb-10">
                {/* Background offset block */}
                <div className="absolute top-4 -left-4 w-full h-full bg-slate-50 border border-slate-100 -z-10" />
                {/* Photo container */}
                <div className="relative w-full aspect-[4/5] bg-white border border-slate-100 shadow-xl overflow-hidden p-2">
                  <div className="relative w-full h-full bg-slate-100 overflow-hidden">
                    <Image
                      src={member.image}
                      alt={member.name}
                      fill
                      className="object-cover object-top"
                      priority
                    />
                  </div>
                </div>
              </div>

              {/* Professional Overview Box */}
              <div className="border border-slate-100 p-8 bg-white shadow-sm">
                <h3 className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#245091] mb-6">
                  Professional Overview
                </h3>
                
                <div className="space-y-6">
                  {member.department && (
                    <div className="flex gap-4">
                      <Briefcase className="w-5 h-5 text-slate-400 flex-shrink-0 mt-0.5" strokeWidth={1.5} />
                      <div>
                        <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase mb-1">Department</p>
                        <p className="text-sm font-medium text-slate-700">{member.department}</p>
                      </div>
                    </div>
                  )}
                  {member.location && (
                    <div className="flex gap-4">
                      <MapPin className="w-5 h-5 text-slate-400 flex-shrink-0 mt-0.5" strokeWidth={1.5} />
                      <div>
                        <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase mb-1">Location</p>
                        <p className="text-sm font-medium text-slate-700">{member.location}</p>
                      </div>
                    </div>
                  )}
                  {member.memberID && member.member_type !== "founder" && !member.role?.toLowerCase().includes("founder") && !member.department?.toLowerCase().includes("founder") && (
                    <div className="flex gap-4">
                      <IdCard className="w-5 h-5 text-slate-400 flex-shrink-0 mt-0.5" strokeWidth={1.5} />
                      <div>
                        <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase mb-1">Employee ID</p>
                        <p className="text-sm font-medium text-slate-700">{member.memberID}</p>
                      </div>
                    </div>
                  )}
                </div>
                
                {/* Social Links under photo */}
                <div className="flex items-center gap-4 mt-8 pt-6 border-t border-slate-100">
                  {member.linkedin_url && member.linkedin_url !== "#" && (
                    <button
                      className="text-slate-400 hover:text-[#0077b5] transition-colors"
                      onClick={() => window.open(member.linkedin_url, "_blank")}
                    >
                      <Linkedin className="w-5 h-5" />
                    </button>
                  )}
                  {member.social?.twitter && member.social.twitter !== "#" && (
                    <button
                      className="text-slate-400 hover:text-[#1DA1F2] transition-colors"
                      onClick={() => window.open(member.social.twitter, "_blank")}
                    >
                      <Twitter className="w-5 h-5" />
                    </button>
                  )}
                  {member.social?.github && member.social.github !== "#" && (
                    <button
                      className="text-slate-400 hover:text-slate-900 transition-colors"
                      onClick={() => window.open(member.social.github, "_blank")}
                    >
                      <Github className="w-5 h-5" />
                    </button>
                  )}
                  {member.social?.email && member.social.email !== "#" && (
                    <button
                      className="text-slate-400 hover:text-red-500 transition-colors"
                      onClick={() => window.open(`mailto:${member.social.email}`)}
                    >
                      <Mail className="w-5 h-5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Detailed Info */}
          <div className="w-full lg:flex-1 pb-16 pt-2">
            {/* Role Pill */}
            <div className="inline-flex items-center px-4 py-1.5 rounded-full border border-[#245091] text-[#245091] text-[10px] font-bold tracking-[0.2em] uppercase mb-8">
              {member.role || "Team Member"}
            </div>

            {/* Name */}
            <h1 className="text-4xl md:text-5xl lg:text-[64px] font-light text-[#245091] leading-[1.1] mb-8">
              {member.name}
            </h1>

            {/* Divider Line */}
            <div className="w-16 h-0.5 bg-[#245091] mb-10" />

            {/* Bio (Italicized Serif) */}
            {member.bio && (
              <div className="mb-14">
                <p className="text-xl md:text-2xl font-light italic text-slate-600 leading-relaxed">
                  {member.bio}
                </p>
              </div>
            )}

            {/* Experience & Education Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mb-16">
              {member.experience && (
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-6 h-6 rounded-full bg-[#f8faff] flex items-center justify-center border border-[#245091]/20">
                      <Briefcase className="w-3 h-3 text-[#245091]" />
                    </div>
                    <h3 className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400">Experience</h3>
                  </div>
                  <p className="text-sm text-slate-500 leading-relaxed font-sans">
                    {member.experience}
                  </p>
                </div>
              )}

              {member.education && (
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-6 h-6 rounded-full bg-[#f8faff] flex items-center justify-center border border-[#245091]/20">
                      <GraduationCap className="w-3 h-3 text-[#245091]" />
                    </div>
                    <h3 className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-400">Education</h3>
                  </div>
                  <p className="text-sm text-slate-500 leading-relaxed font-sans">
                    {member.education}
                  </p>
                </div>
              )}
            </div>

            {/* Divider */}
            {(member.skills?.length > 0 || member.achievements?.length > 0) && (
              <hr className="border-slate-100 mb-12" />
            )}

            {/* Core Expertise */}
            {member.skills && member.skills.length > 0 && (
              <div className="mb-12">
                <h3 className="text-xl font-medium text-slate-700 mb-6">Core Expertise</h3>
                <div className="flex flex-wrap gap-3">
                  {member.skills.map((skill: string, idx: number) => (
                    <span 
                      key={idx} 
                      className="px-5 py-2 border border-slate-200 text-slate-600 font-medium rounded-full text-sm hover:border-[#245091] hover:text-[#245091] transition-colors shadow-sm"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Key Achievements */}
            {member.achievements && member.achievements.length > 0 && (
              <div className="mb-12">
                <h3 className="text-xl font-medium text-slate-700 mb-6">Key Achievements</h3>
                <ul className="space-y-4">
                  {member.achievements.map((achievement: string, idx: number) => (
                    <li key={idx} className="flex items-start gap-4">
                      <div className="mt-1 flex-shrink-0">
                        <Award className="w-5 h-5 text-[#245091]" strokeWidth={1.5} />
                      </div>
                      <span className="text-slate-500 text-sm leading-relaxed">{achievement}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            
          </div>
        </motion.div>
      </div>
    </div>
  );
}