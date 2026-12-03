"use client";

import { API_URL } from "@/lib/config";
import { resolveMediaUrl } from "@/lib/media";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import Link from "next/link";
import {
  Code,
  ArrowRight,
  ArrowLeft,
  ExternalLink,
  Github,
  PlayCircle,
  Activity,
  CheckCircle2,
  Users,
  Zap,
  Target,
  Shield,
  BarChart3,
  GitMerge,
  Layers,
  FileText,
  Quote,
  Maximize2,
  ChevronRight,
  ChevronLeft,
  Wind,
  Leaf,
  Box,
  ZoomIn,
  ZoomOut,
  X,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface Project {
  id: string | number;
  title: string;
  shortDescription: string;
  description: string;
  image: string;
  banner_image?: string;
  gallery: string[];
  icon: string;
  category: string;
  technologies: string[];
  color: string;
  stats: Record<string, string>;
  details: string;
  challenges: string[];
  outcomes: string[];
  timeline: string;
  team: string;
  client: string;
  created_at?: string;
  liveUrl?: string;
  videoUrl?: string;
  pdf_booklet_url?: string;
  status: "completed" | "ongoing" | "planned";
  featured?: boolean;
  testimonial_name?: string;
  testimonial_role?: string;
  testimonial_image?: string;
  testimonial_quote?: string;
  testimonial_rating?: number;
  sortOrder?: number;
}

export default function ProjectDetailsPage() {
  const { id } = useParams();
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeGalleryImage, setActiveGalleryImage] = useState<string | null>(null);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const getGalleryUrls = () =>
    (project?.gallery ?? []).map((g: string) => getImageUrl(g));

  const currentImageIndex = () =>
    getGalleryUrls().indexOf(activeGalleryImage || "");

  const handlePrevImage = (e?: React.MouseEvent | React.TouchEvent) => {
    if (e) e.stopPropagation();
    if (!project?.gallery?.length) return;
    const imgs = getGalleryUrls();
    const idx = (currentImageIndex() - 1 + imgs.length) % imgs.length;
    setActiveGalleryImage(imgs[idx]);
  };

  const handleNextImage = (e?: React.MouseEvent | React.TouchEvent) => {
    if (e) e.stopPropagation();
    if (!project?.gallery?.length) return;
    const imgs = getGalleryUrls();
    const idx = (currentImageIndex() + 1) % imgs.length;
    setActiveGalleryImage(imgs[idx]);
  };

  const handleLightboxTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleLightboxTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = Math.abs(e.changedTouches[0].clientY - touchStartY.current);
    if (Math.abs(dx) > 50 && dy < 80) {
      dx < 0 ? handleNextImage() : handlePrevImage();
    }
    touchStartX.current = null;
    touchStartY.current = null;
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!activeGalleryImage) return;
      if (e.key === "ArrowLeft") handlePrevImage();
      else if (e.key === "ArrowRight") handleNextImage();
      else if (e.key === "Escape") { setActiveGalleryImage(null); }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeGalleryImage, project]);

  useEffect(() => {
    const fetchProjectDetails = async () => {
      try {
        setLoading(true);
        const response = await fetch(`${API_URL}/api/projects/`);
        if (!response.ok) {
          throw new Error("Failed to load projects database");
        }
        const data = (await response.json()) as Project[];
        const foundProject = data.find((p) => String(p.id) === String(id));
        if (foundProject) {
          setProject(foundProject);
        } else {
          setError("Project not found");
        }
      } catch (err: any) {
        console.error("Error fetching project details:", err);
        setError(err.message || "Failed to load project details");
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchProjectDetails();
    } else {
      setLoading(false);
    }
  }, [id]);

  const getImageUrl = (imagePath: string) =>
    resolveMediaUrl(imagePath, "/placeholder.svg");

  if (loading) {
    return (
      <div className="min-h-screen bg-[#061412] flex flex-col items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#245091]"></div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="min-h-screen bg-[#05110E] flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#0B151A] border border-white/5 p-8 rounded-2xl shadow-xl text-center">
          <h2 className="text-2xl font-bold text-red-500 mb-2">Error Occurred</h2>
          <p className="text-gray-400 mb-6">{error || "Could not find the requested project."}</p>
          <Link href="/projects">
            <Button className="w-full bg-[#245091] hover:bg-[#245091]/90 text-white transition-all">
              <ArrowLeft className="mr-2 size-4" />
              Back to Projects
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen font-sans bg-[#F8FAFC] selection:bg-[#245091]/30">

      {/* ---------------- DARK HERO SECTION ---------------- */}
      <section className="relative w-full min-h-[60vh] flex items-center justify-center pt-24 pb-16 overflow-hidden">
        {/* Background Image */}
        <div className="absolute inset-0 z-0">
          <img
            src={getImageUrl(project.banner_image || project.image)}
            alt={project.title}
            className="w-full h-full object-cover"
          />
          {/* Dark Overlay */}
          <div className="absolute inset-0 bg-black/70" />
        </div>

        {/* Content */}
        <div className="container px-4 md:px-6 relative z-10 pt-16">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-4xl"
          >
            <Link
              href="/projects"
              className="inline-flex items-center text-sm font-semibold tracking-wider text-gray-300 hover:text-white mb-8 transition-colors uppercase"
            >
              <ArrowLeft className="mr-2 size-4" />
              Back to Projects
            </Link>

            <h1 className="text-5xl md:text-6xl lg:text-7xl font-light tracking-tight text-white mb-6 leading-tight">
              {project.title}
            </h1>

            {project.shortDescription && (
              <p className="text-xl md:text-2xl text-gray-200 mb-10 leading-relaxed max-w-3xl">
                {project.shortDescription}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-4">
              {project?.liveUrl && (
                <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                  <Button className="bg-[#245091] hover:bg-[#245091]/90 text-white rounded-lg h-12 px-6 font-medium">
                    Live Demo <ArrowRight className="ml-2 size-4" />
                  </Button>
                </a>
              )}
              {project?.videoUrl && (
                <a href={project.videoUrl} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" className="bg-transparent border-white/20 text-white hover:bg-white/5 rounded-lg h-12 px-6 font-medium">
                    Watch Video <PlayCircle className="ml-2 size-4" />
                  </Button>
                </a>
              )}
            </div>

            {project?.technologies && project.technologies.length > 0 && (
              <div className="flex flex-wrap gap-3 mt-8">
                {project.technologies.slice(0, 6).map((tech, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center px-4 py-2 rounded-full text-sm font-medium bg-white/10 text-white border border-white/20 backdrop-blur-md"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </section>

      {/* ---------------- LIGHT CONTENT SECTION ---------------- */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* LEFT COLUMN (Wider) */}
          <div className="lg:col-span-2 space-y-6">

            {/* Project Overview Card */}
            <div id="overview" className="bg-white rounded-2xl border border-gray-100 p-8 shadow-sm">
                {project.details && (
                  <div className="mb-8">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-1.5 bg-[#245091]/10 rounded-lg text-[#245091] border border-[#245091]/20">
                        <Target className="size-5" />
                      </div>
                      <h3 className="text-xl font-bold text-gray-900">Project Details</h3>
                    </div>
                    <p className="text-gray-600 leading-relaxed whitespace-pre-line text-sm md:text-base">
                      {project.details}
                    </p>
                  </div>
                )}

                {project.description && (
                  <div className="mb-8">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-1.5 bg-[#245091]/10 rounded-lg text-[#245091] border border-[#245091]/20">
                        <FileText className="size-5" />
                      </div>
                      <h3 className="text-xl font-bold text-gray-900">Description</h3>
                    </div>
                    <p className="text-gray-600 leading-relaxed whitespace-pre-line text-sm md:text-base">
                      {project.description}
                    </p>
                  </div>
                )}

              {/* Stats Grid */}
              {project?.stats && Object.keys(project.stats).length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
                  {Object.entries(project.stats).filter(([key]) => !key.includes('_label')).map(([key, value], i) => (
                    <div key={i} className="bg-gray-50/80 rounded-xl p-4 border border-gray-100 flex flex-col items-center justify-center text-center hover:bg-[#245091]/5 transition-colors">
                      <div className="flex items-center justify-center text-[#245091] mb-2">
                        {i === 0 ? <Activity className="size-5" /> : i === 1 ? <CheckCircle2 className="size-5" /> : i === 2 ? <Users className="size-5" /> : <Zap className="size-5" />}
                      </div>
                      <div className="text-xl font-bold text-gray-900 mb-1">{String(value)}</div>
                      <div className="text-xs text-gray-500 font-medium">{project.stats[`${key}_label`] || "Metric"}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Key Features / Challenges Card */}
            {project?.challenges && project.challenges.length > 0 && (
              <div id="features" className="bg-white rounded-2xl border border-gray-100 p-8 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-1.5 bg-[#245091]/10 rounded-lg text-[#245091] border border-[#245091]/20">
                    <Shield className="size-5" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">Key Challenges</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {project.challenges.map((challenge, i) => (
                    <div key={i} className="flex items-start gap-4 p-4 rounded-xl bg-gray-50 border border-gray-100">
                      <div className="p-2 bg-white rounded-md text-[#245091] shadow-sm shrink-0 border border-gray-100">
                        <GitMerge className="size-4" />
                      </div>
                      <p className="text-sm font-medium text-gray-700 pt-1 leading-snug">{challenge}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Impact & Outcome Card */}
            {project?.outcomes && project.outcomes.length > 0 && (
              <div id="impact" className="bg-white rounded-2xl border border-gray-100 p-8 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-1.5 bg-[#245091]/10 rounded-lg text-[#245091] border border-[#245091]/20">
                    <Target className="size-5" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">Impact & Outcome</h3>
                </div>
                <ul className="space-y-4">
                  {project.outcomes.map((item, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <CheckCircle2 className="size-5 text-[#245091] shrink-0 mt-0.5" />
                      <span className="text-gray-700 text-sm font-medium leading-snug">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

          </div>

          {/* RIGHT COLUMN (Narrower) */}
          <div className="lg:col-span-1 space-y-6">

            {/* Project Summary Card */}
            <div className="bg-white rounded-2xl border border-gray-100 p-8 shadow-sm">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-1.5 bg-[#245091]/10 rounded-lg text-[#245091] border border-[#245091]/20">
                  <FileText className="size-5" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">Project Summary</h3>
              </div>

              <div className="space-y-4 text-sm">
                {project.client && (
                  <div className="flex justify-between items-start border-b border-gray-50 pb-4 gap-4">
                    <span className="text-gray-500 shrink-0">Client</span>
                    <span className="font-semibold text-gray-900 text-right">{project.client}</span>
                  </div>
                )}
                {project.category && (
                  <div className="flex justify-between items-start border-b border-gray-50 pb-4 gap-4">
                    <span className="text-gray-500 shrink-0">Industry</span>
                    <div className="flex flex-wrap gap-1 justify-end">
                      {(project.category || "").split(",").map((c: string) => c.trim()).filter(Boolean).map((cat: string) => (
                        <span key={cat} className="font-semibold text-gray-900 capitalize">{cat}</span>
                      ))}
                    </div>
                  </div>
                )}
                {project.timeline && (
                  <div className="flex justify-between items-start border-b border-gray-50 pb-4 gap-4">
                    <span className="text-gray-500 shrink-0">Duration</span>
                    <span className="font-semibold text-gray-900 text-right">{project.timeline}</span>
                  </div>
                )}
                {project.team && (
                  <div className="flex justify-between items-start border-b border-gray-50 pb-4 gap-4">
                    <span className="text-gray-500 shrink-0">Team</span>
                    <span className="font-semibold text-gray-900 text-right">{project.team}</span>
                  </div>
                )}
                {project.status && (
                  <div className="flex justify-between items-start pt-2 gap-4">
                    <span className="text-gray-500 shrink-0">Status</span>
                    <span className="font-semibold uppercase text-[10px] tracking-wide px-2 py-1 bg-[#245091]/10 text-[#245091] rounded">{project.status}</span>
                  </div>
                )}
                {project.pdf_booklet_url && (
                  <div className="pt-4 border-t border-gray-50">
                    <a
                      href={project.pdf_booklet_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                      className="flex items-center justify-center gap-2 w-full py-3 px-4 bg-[#245091] hover:bg-[#245091]/90 text-white text-sm font-semibold rounded-lg transition-colors shadow-sm"
                    >
                      <Download className="size-4" />
                      Download PDF Booklet
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* Tech Stack Card */}
            {project?.technologies && project.technologies.length > 0 && (
              <div id="tech-stack" className="bg-white rounded-2xl border border-gray-100 p-8 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-1.5 bg-[#245091]/10 rounded-lg text-[#245091] border border-[#245091]/20">
                    <Layers className="size-5" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">Tech Stack</h3>
                </div>

                <div className="grid grid-cols-2 gap-y-6 gap-x-4">
                  {project.technologies.map((tech, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="shrink-0 size-8 rounded bg-gray-50 border border-gray-100 text-gray-600 flex items-center justify-center font-bold text-xs uppercase shadow-sm">
                        {tech.substring(0, 2)}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-gray-900 truncate max-w-[80px]" title={tech}>{tech}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Testimonial Quote Card */}
            {project?.testimonial_quote && (
              <div className="bg-[#245091] rounded-2xl p-8 shadow-md relative overflow-hidden">
                {/* Decorative Quote Icon Background */}
                <Quote className="absolute -top-4 -left-2 size-32 text-white/10 rotate-12 pointer-events-none" />

                <Quote className="size-6 text-[#245091]/40 mb-4" />
                <p className="text-white font-medium text-lg leading-relaxed mb-6 relative z-10">
                  "{project.testimonial_quote}"
                </p>

                <div className="flex items-center gap-3 relative z-10 border-t border-white/20 pt-4 mt-2">
                  {resolveMediaUrl(project?.testimonial_image, "") && (
                    <img src={resolveMediaUrl(project.testimonial_image)} alt={project.testimonial_name} className="size-10 rounded-full bg-white/20 object-cover" />
                  )}
                  <div>
                    <div className="text-white font-semibold text-sm">{project.testimonial_name || "Client"}</div>
                    <div className="text-[#245091]/20 text-xs">{project.testimonial_role || "Spokesperson"}</div>
                  </div>
                </div>
              </div>
            )}

            {/* ---------------- GALLERY SECTION ---------------- */}
            {project?.gallery && project.gallery.length > 0 && (
              <div id="gallery" className="bg-white rounded-2xl border border-gray-100 p-8 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-1.5 bg-[#245091]/10 rounded-lg text-[#245091] border border-[#245091]/20">
                    <Maximize2 className="size-5" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">Media Gallery</h3>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {project.gallery.map((img, i) => {
                    const imgUrl = getImageUrl(img);
                    return (
                      <div
                        key={i}
                        className="bg-gray-900 aspect-[4/3] rounded-xl border border-gray-200 overflow-hidden relative group cursor-pointer shadow-sm hover:shadow-md transition-all"
                        onClick={() => setActiveGalleryImage(imgUrl)}
                      >
                        <img
                          src={imgUrl}
                          alt={`Gallery item ${i + 1}`}
                          className="absolute inset-0 w-full h-full object-cover transition-opacity duration-300"
                          onError={(e) => (e.currentTarget.style.display = 'none')}
                        />
                        <div className="absolute inset-0 bg-[#245091]/0 group-hover:bg-[#245091]/40 transition-colors flex items-center justify-center backdrop-blur-[1px] opacity-0 group-hover:opacity-100">
                          <ZoomIn className="text-white size-6" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          </div>
        </div>
      </section>

      {/* ---------------- FULLSCREEN LIGHTBOX ---------------- */}
      <AnimatePresence>
        {activeGalleryImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/95 z-[60] flex flex-col items-center justify-center backdrop-blur-md"
          >
            <TransformWrapper
              key={activeGalleryImage}
              initialScale={1}
              minScale={1}
              maxScale={4}
              centerZoomedOut={true}
              doubleClick={{ mode: "toggle" }}
              wheel={{ step: 0.1 }}
            >
              {({ zoomIn, zoomOut, state }) => (
                <div
                  className="w-full h-full flex flex-col relative"
                  onTouchStart={(e) => {
                    if (state.scale === 1) handleLightboxTouchStart(e);
                  }}
                  onTouchEnd={(e) => {
                    if (state.scale === 1) handleLightboxTouchEnd(e);
                  }}
                >
                  {/* Close */}
                  <button
                    onClick={() => setActiveGalleryImage(null)}
                    className="absolute top-4 right-4 z-[70] bg-black/50 hover:bg-black/80 border border-white/20 text-white rounded-full p-3 transition-all shadow-xl"
                  >
                    <X className="size-5" />
                  </button>

                  {/* Zoom Controls */}
                  <div className="absolute top-4 left-4 z-[70] flex items-center gap-2">
                    <button
                      onClick={(e) => { e.stopPropagation(); zoomIn(); }}
                      className="bg-black/50 hover:bg-black/80 border border-white/20 text-white rounded-full p-2 transition-all shadow-md"
                    >
                      <ZoomIn className="size-4" />
                    </button>
                    <span className="text-white/70 text-xs font-medium">{Math.round(state.scale * 100)}%</span>
                    <button
                      onClick={(e) => { e.stopPropagation(); zoomOut(); }}
                      disabled={state.scale <= 1}
                      className="bg-black/50 hover:bg-black/80 border border-white/20 text-white rounded-full p-2 transition-all shadow-md disabled:opacity-30"
                    >
                      <ZoomOut className="size-4" />
                    </button>
                  </div>

                  {/* Image counter */}
                  <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50">
                    <span className="text-white/60 text-xs bg-black/40 px-3 py-1 rounded-full">
                      {currentImageIndex() + 1} / {getGalleryUrls().length}
                    </span>
                  </div>

                  {/* Image area */}
                  <div
                    className="relative flex items-center justify-center w-full px-4"
                    style={{ height: "calc(100vh - 130px)" }}
                    onClick={() => state.scale === 1 && setActiveGalleryImage(null)}
                  >
                    <TransformComponent wrapperStyle={{ width: "100%", height: "100%" }} contentStyle={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <img
                        src={activeGalleryImage}
                        alt="Gallery"
                        className="max-w-full max-h-full object-contain rounded-lg shadow-2xl select-none"
                        style={{ touchAction: "none" }}
                        onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = "/placeholder.svg"; }}
                      />
                    </TransformComponent>
                  </div>

                  {/* Bottom controls */}
                  <div className="w-full flex flex-col items-center gap-3 pb-4 px-6">
                    {/* Dot indicators */}
                    {getGalleryUrls().length > 1 && (
                      <div className="flex items-center gap-1.5">
                        {getGalleryUrls().map((_, i) => (
                          <button
                            key={i}
                            onClick={(e) => { e.stopPropagation(); setActiveGalleryImage(getGalleryUrls()[i]); }}
                            className={`rounded-full transition-all ${
                              i === currentImageIndex()
                                ? "w-5 h-2 bg-white"
                                : "w-2 h-2 bg-white/30 hover:bg-white/60"
                            }`}
                          />
                        ))}
                      </div>
                    )}

                    {/* Arrow row */}
                    {getGalleryUrls().length > 1 && (
                      <div className="flex items-center gap-6">
                        <button
                          onClick={(e) => { e.stopPropagation(); handlePrevImage(); }}
                          className="bg-black/50 hover:bg-black/80 active:scale-95 border border-white/20 text-white rounded-full px-6 py-3 backdrop-blur-md transition-all shadow-xl flex items-center gap-2 text-sm font-medium z-[70]"
                        >
                          <ChevronLeft className="size-5" />
                          <span className="hidden sm:inline">Prev</span>
                        </button>
                        <span className="text-white/40 text-xs">Swipe or tap arrows</span>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleNextImage(); }}
                          className="bg-black/50 hover:bg-black/80 active:scale-95 border border-white/20 text-white rounded-full px-6 py-3 backdrop-blur-md transition-all shadow-xl flex items-center gap-2 text-sm font-medium z-[70]"
                        >
                          <span className="hidden sm:inline">Next</span>
                          <ChevronRight className="size-5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </TransformWrapper>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}