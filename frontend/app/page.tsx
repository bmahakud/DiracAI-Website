"use client";

import { API_URL } from "@/lib/config";
import { resolveMediaUrl } from "@/lib/media";
import { fetchSiteConfig, getCachedConfig, fetchHeroVideos, type SiteConfig, type HeroVideoItem } from "@/lib/site-config";
import { certifications } from "@/lib/data/certifications";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useState, useEffect, useRef, Suspense } from "react";
import {
  motion,
  useScroll,
  useTransform,
  useInView,
  AnimatePresence,
} from "framer-motion";
import {
  Check,
  ArrowRight,
  DollarSign,
  Calendar,
  Mail,
  Phone,
  MapPin,
  Play,
  TrendingUp,
  Target,
  Zap,
  Shield,
  Users,
  Clock,
  ChevronRight,
  ChevronLeft,
  Star,
  Award,
  Cpu,
  Database,
  Globe,
  ExternalLink,
  Watch,
  MessageCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import VisionariesCarousel from "@/components/visionaries-carousel";
import WatchDemoModal from "@/components/WatchDemoModal";

interface Testimonial {
  id: number;
  name: string;
  company: string;
  role: string;
  text: string;
  image: string;
  linkedin: string;
  status: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export default function LandingPage() {
  const [mounted, setMounted] = useState(false);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const [activeCert, setActiveCert] = useState<number | null>(null);
  const [siteConfig, setSiteConfig] = useState<SiteConfig | null>(null);
  const [homeServices, setHomeServices] = useState<any[]>([]);
  const [homeProducts, setHomeProducts] = useState<any[]>([]);
  const [homeCertificates, setHomeCertificates] = useState<any[]>([]);

  // ── Hero video slideshow ──────────────────────────────────────────
  const [heroVideos, setHeroVideos] = useState<HeroVideoItem[]>([]);
  const [trackIndex, setTrackIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(true);
  const currentVideoIdx = heroVideos.length > 0 ? trackIndex % heroVideos.length : 0;
  const [slideProgress, setSlideProgress] = useState(0); // 0-100
  const slideTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const videoRefs = useRef<Map<number, HTMLVideoElement>>(new Map());

  const benefitsScrollerRef = useRef<HTMLDivElement>(null);

  const scrollBenefitsBy = (direction: 1 | -1) => {
    const el = benefitsScrollerRef.current;
    if (!el) return;
    const amount = el.clientWidth;
    el.scrollBy({ left: direction * amount, behavior: "smooth" });
  };

  const videoRef = useRef<HTMLVideoElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const benefitsRef = useRef<HTMLDivElement>(null);
  const servicesRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);

  const isBenefitsInView = useInView(benefitsRef, { once: true, amount: 0.3 });
  const isServicesInView = useInView(servicesRef, { once: true, amount: 0.3 });
  const isCtaInView = useInView(ctaRef, { once: true, amount: 0.3 });

  const { scrollYProgress } = useScroll({
    target: typeof window !== "undefined" ? heroRef : undefined,
    offset: ["start start", "end start"],
  });

  const yRange = useTransform(scrollYProgress, [0, 1], [0, -50]);

  useEffect(() => {
    setMounted(true);
    // Load from API, seed immediately from cache
    setSiteConfig(getCachedConfig());
    fetchSiteConfig().then(setSiteConfig).catch(() => { });
    fetchHeroVideos(true).then(vids => { if (vids.length > 0) setHeroVideos(vids); }).catch(() => { });
    if (videoRef.current) {
      videoRef.current.addEventListener("loadeddata", () => {
        setVideoLoaded(true);
      });
      videoRef.current.load();
    }
    // Fetch home services
    fetch(`${API_URL}/api/services/`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          const visibleServices = data
            .filter(s => s.show_on_homepage)
            .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
          setHomeServices(visibleServices);
        }
      })
      .catch(err => console.error("Failed to fetch home services", err));

    // Fetch home products
    fetch(`${API_URL}/api/products/`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          const visibleProducts = data
            .filter(p => p.show_on_homepage)
            .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
          setHomeProducts(visibleProducts);
        }
      })
      .catch(err => console.error("Failed to fetch home products", err));

    // Fetch certificates
    fetch(`${API_URL}/api/certificates/`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setHomeCertificates(data);
        }
      })
      .catch(err => console.error("Failed to fetch certificates", err));

    // Listen for admin live-edit updates
    const onConfigUpdate = () => {
      fetchSiteConfig().then(setSiteConfig).catch(() => { });
      fetchHeroVideos(true).then(vids => { if (vids.length > 0) setHeroVideos(vids); }).catch(() => { });
    };
    window.addEventListener("site-config-updated", onConfigUpdate);
    return () => window.removeEventListener("site-config-updated", onConfigUpdate);
  }, []);
  // ── Slideshow auto-advance timer ──────────────────────────────────────────────
  useEffect(() => {
    if (heroVideos.length < 2) return;
    const duration = (heroVideos[currentVideoIdx]?.duration ?? 8) * 1000;
    const tickMs = 50;
    let elapsed = 0;

    if (slideTimerRef.current) clearInterval(slideTimerRef.current);
    if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    setSlideProgress(0);

    progressTimerRef.current = setInterval(() => {
      elapsed += tickMs;
      setSlideProgress(Math.min((elapsed / duration) * 100, 100));
    }, tickMs);

    slideTimerRef.current = setInterval(() => {
      setIsTransitioning(true);
      setTrackIndex(prev => prev + 1);
    }, duration);

    return () => {
      if (slideTimerRef.current) clearInterval(slideTimerRef.current);
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    };
  }, [heroVideos, currentVideoIdx]);

  // ── Snap back effect for infinite loop ─────────────────────────────────
  useEffect(() => {
    if (heroVideos.length > 1 && trackIndex === heroVideos.length) {
      const timer = setTimeout(() => {
        setIsTransitioning(false);
        setTrackIndex(0);
      }, 1000); // Wait for the 1000ms transition to finish
      return () => clearTimeout(timer);
    }
  }, [trackIndex, heroVideos.length]);

  // ── Explicitly play/pause video on index change ─────────────────
  useEffect(() => {
    if (heroVideos.length === 0) return;
    const currentVideo = heroVideos[currentVideoIdx];

    videoRefs.current.forEach((videoEl, id) => {
      if (id === currentVideo?.id && currentVideo?.media_type !== "image") {
        videoEl.currentTime = 0;
        videoEl.play().catch(() => { });
      } else {
        videoEl.pause();
      }
    });
  }, [currentVideoIdx, heroVideos]);



  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: {
      opacity: 1,
      y: 0,
    },
  };

  const keyBenefits = [
    {
      title: "Cost-effectiveness",
      description:
        "We offer affordable IT solutions that help you reduce costs, streamline operations, and improve your bottom line.",
      icon: <DollarSign className="size-6" />,
      image: "/home page assets/cost-effectiveness.png",
    },
    {
      title: "Industry Expertise",
      description:
        "We specialize in serving specific industries, such as healthcare, finance, or manufacturing, and offer tailored solutions that meet your unique needs.",
      icon: <Target className="size-6" />,
      image: "/home page assets/expertise.png",
    },
    {
      title: "Scalability",
      description:
        "Our solutions are scalable and can grow with your business, ensuring that you get the most value out of your investment.",
      icon: <TrendingUp className="size-6" />,
      image: "/home page assets/scalability.png",
    },
  ];

  const [projects, setProjects] = useState<Array<{ client?: string | null }>>([]);
  const [loading, setLoading] = useState(true);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [testimonialsLoading, setTestimonialsLoading] = useState(true);
  const [expandedCards, setExpandedCards] = useState<number[]>([]);
  const [startIndex, setStartIndex] = useState(0);

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const response = await fetch(`${API_URL}/api/projects/`);
        if (response.ok) {
          const data = await response.json();
          setProjects(data);
        }
      } catch (error) {
        console.error("Error fetching projects:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, []);

  useEffect(() => {
    const fetchTestimonials = async () => {
      try {
        setTestimonialsLoading(true);
        const response = await fetch(`${API_URL}/api/testimonials/`);
        if (response.ok) {
          const data = await response.json();
          setTestimonials(data);
        }
      } catch (error) {
        console.error("Error fetching testimonials:", error);
      } finally {
        setTestimonialsLoading(false);
      }
    };

    fetchTestimonials();
  }, []);



  const showcaseSections = [
    {
      image: "/office_images/office-image1.jpg",
      title: "Team Spirit",
      description:
        "We enjoy working together. Quick catchups, open conversations, and a friendly vibe keep things moving.",
    },
    {
      image: "/office_images/officeimage6.jpeg",
      title: "Comfortable Workspace",
      description:
        "A calm, welcoming setup that helps us focus and do our best work every day.",
    },
    {
      image: "/office_images/officeImage3.jpg",
      title: "From Ideas to Impact",
      description:
        "We plan together, build together, and celebrate the wins together.",
    },
  ];

  // Helper functions for testimonials
  const getImageUrl = (imagePath: string) =>
    resolveMediaUrl(imagePath, "/default-avatar.png");

  const toggleReadMore = (index: number) => {
    setExpandedCards((prev) =>
      prev.includes(index)
        ? prev.filter((i) => i !== index)
        : [...prev, index]
    );
  };

  const handleNextTestimonial = () => {
    const cardsPerView = 3;
    setStartIndex((prev) =>
      prev + cardsPerView >= testimonials.length
        ? 0
        : prev + cardsPerView
    );
  };

  const handlePrevTestimonial = () => {
    const cardsPerView = 3;
    setStartIndex((prev) =>
      prev - cardsPerView < 0
        ? testimonials.length - cardsPerView
        : prev - cardsPerView
    );
  };

  return (
    <div className="flex min-h-[100dvh] flex-col">
      {/* Hero Section */}
      <div ref={heroRef} className="relative w-full h-screen overflow-hidden">
        <div className="absolute inset-0 z-0 overflow-hidden">
          {heroVideos.length > 0 ? (
            // ── Multi-video/image slideshow ──────────────────────────────
            <div
              className={`flex w-full h-full ${isTransitioning ? "transition-transform duration-1000 ease-in-out" : ""}`}
              style={{ transform: `translateX(-${trackIndex * 100}%)` }}
            >
              {[...heroVideos, ...(heroVideos.length > 1 ? [heroVideos[0]] : [])].map((v, i) => {
                const heroImageSrc = resolveMediaUrl(v.image_url, "");
                const heroVideoSrc = resolveMediaUrl(v.video_url, "");

                return (
                  <div
                    key={`${v.id}-${i}`}
                    className="w-full h-full shrink-0 relative"
                  >
                    {v.media_type === "image" ? (
                      heroImageSrc ? (
                        <img
                          src={heroImageSrc}
                          className="w-full h-full object-cover"
                          alt={v.title || "Hero Media"}
                          onLoad={() => { if (i === 0) setVideoLoaded(true); }}
                        />
                      ) : (
                        <div
                          role="img"
                          aria-label={v.title || "Hero Media"}
                          className="w-full h-full bg-gradient-to-br from-primary/20 via-blue-600/30 to-purple-600/20"
                        />
                      )
                    ) : heroVideoSrc ? (
                      <video
                        ref={el => { if (el && i < heroVideos.length) videoRefs.current.set(v.id, el); }}
                        muted
                        autoPlay={i === heroVideos.length}
                        loop={heroVideos.length === 1}
                        playsInline
                        preload={i === 0 ? "auto" : "metadata"}
                        onLoadedData={() => { if (i === 0) setVideoLoaded(true); }}
                        className="w-full h-full object-cover"
                      >
                        <source src={heroVideoSrc} type="video/mp4" />
                      </video>
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-primary/20 via-blue-600/30 to-purple-600/20" />
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            // ── Fallback single video ──────────────────────────────
            (() => {
              const singleHeroVideoSrc =
                resolveMediaUrl(siteConfig?.hero_video_url, "") ||
                "/Hero Section Video/AI_Robot_Video_Generation.mp4";
              return (
                <video
                  ref={videoRef}
                  autoPlay muted loop playsInline preload="metadata"
                  className={`w-full h-full object-cover transition-opacity duration-1000 ${videoLoaded ? "opacity-100" : "opacity-0"}`}
                  onLoadedData={() => setVideoLoaded(true)}
                >
                  {singleHeroVideoSrc ? (
                    <source src={singleHeroVideoSrc} type="video/mp4" />
                  ) : null}
                </video>
              );
            })()
          )}

          {!videoLoaded && heroVideos.length === 0 && (
            <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-blue-600/30 to-purple-600/20" />
          )}
          <div className="absolute inset-0 bg-black/50 transition-colors duration-1000"></div>
        </div>

        <div className="absolute inset-0 z-5 pointer-events-none overflow-hidden opacity-20">
          <div className="absolute top-20 left-10 w-20 h-20 bg-primary/20 rounded-full blur-xl"></div>
          <div className="absolute top-40 right-20 w-32 h-32 bg-blue-500/20 rounded-full blur-xl"></div>
          <div className="absolute bottom-40 left-20 w-24 h-24 bg-purple-500/20 rounded-full blur-xl"></div>
        </div>

        <div className="relative z-10 h-full flex items-center">
          {mounted ? (
            <motion.div
              style={{ y: yRange }}
              className="container mx-auto px-6 md:px-12 lg:px-24 w-full"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentVideoIdx}
                  initial={{ opacity: 0, y: 40, filter: "blur(8px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -30, filter: "blur(12px)" }}
                  transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                  className="text-left max-w-4xl"
                >
                  <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.1, ease: "easeOut" }}
                    className="text-blue-500 font-bold text-xs tracking-[0.2em] uppercase mb-4"
                  >
                    Core Capabilities
                  </motion.p>
                  <motion.h1
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.3, ease: "easeOut" }}
                    className="text-4xl md:text-5xl lg:text-7xl font-normal tracking-tight mb-6 text-white drop-shadow-2xl whitespace-pre-line leading-tight"
                  >
                    {heroVideos[currentVideoIdx]?.heading || (
                      ""
                    )}
                  </motion.h1>

                  <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.5, ease: "easeOut" }}
                    className="text-lg md:text-xl lg:text-2xl text-white/80 mb-8 max-w-2xl drop-shadow-lg whitespace-pre-line font-light"
                  >
                    {heroVideos[currentVideoIdx]?.subheading || (siteConfig?.hero_subheading ?? "From Vision to Reality With AI-Driven IT Services")}
                  </motion.p>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.6, ease: "easeOut" }}
                    className="flex flex-col sm:flex-row gap-4 items-start mt-6"
                  >
                    {heroVideos[currentVideoIdx]?.button_text && heroVideos[currentVideoIdx]?.button_link && (
                      <Link href={heroVideos[currentVideoIdx].button_link || "#"}>
                        <Button
                          size="lg"
                          className="bg-blue-600 hover:bg-blue-700 text-white border-0 shadow-lg px-8 py-6 rounded-none text-base font-semibold"
                        >
                          {heroVideos[currentVideoIdx].button_text}
                          <ChevronRight className="ml-2 w-4 h-4" />
                        </Button>
                      </Link>
                    )}
                  </motion.div>

                </motion.div>
              </AnimatePresence>
            </motion.div>

          ) : (
            <div className="container mx-auto px-6 md:px-12 lg:px-24 w-full">
              <div className="text-left max-w-4xl">
                <p className="text-blue-500 font-bold text-xs tracking-[0.2em] uppercase mb-4">Core Capabilities</p>
                <div className="flex flex-col sm:flex-row gap-4 items-start mt-6">
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── Slideshow controls (progress + dots) ─────────────────── */}
        {heroVideos.length > 1 && (
          <>
            {/* Progress bar */}
            <div className="absolute bottom-0 left-0 right-0 z-20 h-1 bg-white/20">
              <div
                className="h-full bg-gradient-to-r from-blue-400 to-purple-400 transition-none"
                style={{ width: `${slideProgress}%` }}
              />
            </div>

            {/* Dot indicators */}
            <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
              {heroVideos.map((v, i) => (
                <button
                  key={v.id}
                  onClick={() => {
                    setIsTransitioning(true);
                    setTrackIndex(i);
                  }}
                  className={`rounded-full transition-all duration-300
                    ${i === currentVideoIdx
                      ? "bg-white w-6 h-2.5 shadow-lg"
                      : "bg-white/40 hover:bg-white/70 w-2.5 h-2.5"
                    }`}
                />
              ))}
            </div>
          </>
        )}

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="absolute bottom-8 left-1/2 transform -translate-x-1/2 z-10"
        >
          <div className="w-6 h-10 border-2 border-white/50 rounded-full flex justify-center animate-bounce">
            <div className="w-1 h-3 bg-white/70 rounded-full mt-2"></div>
          </div>
        </motion.div>
      </div>

      {/* What We Do Section */}
      <section ref={servicesRef} className="w-full py-24 relative overflow-hidden bg-gradient-to-b from-[#0f172a] to-[#121c33] border-t border-white/10">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full bg-[radial-gradient(ellipse_at_top,rgba(59,130,246,0.12),transparent_70%)]" />

        <div className="container px-4 md:px-6 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={isServicesInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
            transition={{ duration: 0.6 }}
            className="text-center md:text-left mb-16"
          >
            <p className="text-xs font-bold tracking-[0.2em] text-blue-400 uppercase mb-6">
              Core Capabilities
            </p>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-light mb-6 text-white max-w-4xl leading-tight">
              Engineering the Future of Business
            </h2>
            <p className="text-lg md:text-xl text-gray-400 max-w-3xl font-light leading-relaxed">
              We deliver enterprise-grade artificial intelligence, seamless automation, and scalable digital infrastructure designed to accelerate your strategic growth.
            </p>
          </motion.div>

          <div className="flex flex-wrap justify-center gap-0 relative z-10">
            {(homeServices.length > 0 ? homeServices : [
              {
                icon: "🧠",
                title: "AI Solutions",
                description: "Build custom AI applications and intelligent assistants."
              },
              {
                icon: "⚙",
                title: "Intelligent Automation",
                description: "Automate business workflows using AI."
              },
              {
                icon: "💻",
                title: "Enterprise Software",
                description: "ERP, CRM, LMS, HRMS and custom business platforms."
              },
              {
                icon: "🌐",
                title: "Digital Experience",
                description: "Modern websites, portals and customer platforms."
              },
              {
                icon: "☁",
                title: "Cloud & Infrastructure",
                description: "Deploy scalable applications across AWS, Azure and GCP."
              },
              {
                icon: "📊",
                title: "Data Intelligence",
                description: "Transform business data into actionable insights."
              }
            ]).map((service, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={isServicesInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="group flex flex-col w-full md:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)]"
              >
                <Link href={`/it-services`} className="flex flex-col flex-grow group">
                  <div className="flex flex-col h-full cursor-pointer w-full bg-transparent hover:bg-white transition-colors duration-300 p-5 md:p-6">
                    <div className="relative h-48 md:h-52 overflow-hidden flex-shrink-0 mb-5 bg-slate-800">
                      {resolveMediaUrl(service.image, "") ? (
                        <img src={resolveMediaUrl(service.image)} alt={service.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-6xl bg-blue-900/40 transition-transform duration-700 group-hover:scale-105">
                          {service.icon || "⚡"}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col flex-grow">
                      <h3 className="text-xl font-bold mb-3 text-white group-hover:text-black transition-colors duration-300 flex items-center">
                        {service.title}
                        <ChevronRight className="ml-2 size-5 transition-all duration-300 group-hover:translate-x-1 text-white group-hover:text-blue-600" />
                      </h3>
                      <p className="text-sm text-gray-400 group-hover:text-gray-700 leading-relaxed transition-colors duration-300">
                        {service.description}
                      </p>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>

          <div className="mt-16 flex justify-center relative z-10">
            <Link
              href="/it-services"
              className="inline-flex items-center text-2xl font-bold text-white hover:text-[#245091] transition-colors duration-300 group/link tracking-tight"
            >
              Explore All Services
              <ChevronRight className="ml-1 w-7 h-7 transition-transform duration-300 group-hover/link:translate-x-2 stroke-[3]" />
            </Link>
          </div>
        </div>
      </section>

      {/* AI Capabilities Section */}
      <section className="w-full py-24 relative overflow-hidden bg-[#fafafb] border-t border-gray-200">
        <div className="container px-4 md:px-6 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center md:text-left mb-16"
          >
            <p className="text-xs font-bold tracking-[0.2em] text-blue-600 uppercase mb-6">
              ARTIFICIAL INTELLIGENCE
            </p>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-light mb-6 text-gray-900 max-w-4xl leading-tight">
              Intelligent AI Solutions
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl">
              From autonomous AI agents to computer vision and enterprise intelligence, we build AI solutions that solve real business challenges.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="max-w-6xl mx-auto"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto">
              {/* AI Agents - Large Hero Card */}
              <div className="md:col-span-2 md:row-span-2 bg-gray-900 p-8 md:p-12 relative overflow-hidden group hover:shadow-2xl hover:shadow-blue-500/20 transition-all duration-500 flex flex-col justify-end min-h-[400px]">
                <img src="/home page assets/AIAgents&Autonomous.png" alt="AI Agents" className="absolute inset-0 w-full h-full object-cover z-0 transition-transform duration-1000 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/10 z-10 transition-opacity duration-500 group-hover:opacity-80" />

                <div className="relative z-20 mt-auto transform transition-transform duration-500 group-hover:-translate-y-2">
                  <h3 className="text-3xl md:text-4xl font-bold text-white mb-4">AI Agents & Autonomous Systems</h3>
                  <p className="text-gray-300 text-lg max-w-md leading-relaxed">Deploy intelligent, autonomous AI agents capable of handling customer support, workflow automation, and complex enterprise task execution with minimal human oversight.</p>
                </div>
              </div>

              {/* Document AI */}
              <div className="md:col-span-1 md:row-span-1 bg-gray-900 p-8 relative overflow-hidden group hover:shadow-2xl hover:shadow-blue-500/20 transition-all duration-500 flex flex-col justify-end min-h-[250px]">
                <img src="/home page assets/Document-AI.png" alt="Document AI" className="absolute inset-0 w-full h-full object-cover z-0 transition-transform duration-1000 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-black/20 z-10 transition-opacity duration-500 group-hover:opacity-80" />

                <div className="relative z-20 mt-auto transform transition-transform duration-500 group-hover:-translate-y-2">
                  <h3 className="text-xl font-bold text-white mb-2">Document AI</h3>
                  <p className="text-gray-300 text-sm leading-relaxed">Intelligent OCR and data extraction from complex, unstructured documents.</p>
                </div>
              </div>

              {/* Speech AI */}
              <div className="md:col-span-1 md:row-span-1 bg-gray-900 p-8 relative overflow-hidden group hover:shadow-2xl hover:shadow-blue-500/20 transition-all duration-500 flex flex-col justify-end min-h-[250px]">
                <img src="/home page assets/Speech-AI.png" alt="Speech AI" className="absolute inset-0 w-full h-full object-cover z-0 transition-transform duration-1000 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-black/20 z-10 transition-opacity duration-500 group-hover:opacity-80" />

                <div className="relative z-20 mt-auto transform transition-transform duration-500 group-hover:-translate-y-2">
                  <h3 className="text-xl font-bold text-white mb-2">Speech AI</h3>
                  <p className="text-gray-300 text-sm leading-relaxed">Advanced voice recognition and highly responsive conversational interfaces.</p>
                </div>
              </div>

              {/* Predictive AI */}
              <div className="md:col-span-1 bg-gray-900 p-8 relative overflow-hidden group hover:shadow-2xl hover:shadow-blue-500/20 transition-all duration-500 flex flex-col justify-end min-h-[250px]">
                <img src="/home page assets/Predictive-AI.png" alt="Predictive AI" className="absolute inset-0 w-full h-full object-cover z-0 transition-transform duration-1000 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-black/20 z-10 transition-opacity duration-500 group-hover:opacity-80" />

                <div className="relative z-20 mt-auto transform transition-transform duration-500 group-hover:-translate-y-2">
                  <h3 className="text-xl font-bold text-white mb-2">Predictive AI</h3>
                  <p className="text-gray-300 text-sm leading-relaxed">Deep data analytics and accurate forecasting to drive strategic decisions.</p>
                </div>
              </div>

              {/* Vision AI */}
              <div className="md:col-span-1 bg-gray-900 p-8 relative overflow-hidden group hover:shadow-2xl hover:shadow-blue-500/20 transition-all duration-500 flex flex-col justify-end min-h-[250px]">
                <img src="/home page assets/Vision-AI.png" alt="Vision AI" className="absolute inset-0 w-full h-full object-cover z-0 transition-transform duration-1000 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-black/20 z-10 transition-opacity duration-500 group-hover:opacity-80" />

                <div className="relative z-20 mt-auto transform transition-transform duration-500 group-hover:-translate-y-2">
                  <h3 className="text-xl font-bold text-white mb-2">Vision AI</h3>
                  <p className="text-gray-300 text-sm leading-relaxed">Real-time computer vision for quality inspection and image analysis.</p>
                </div>
              </div>

              {/* Generative AI */}
              <div className="md:col-span-1 bg-gray-900 p-8 relative overflow-hidden group hover:shadow-2xl hover:shadow-blue-500/20 transition-all duration-500 flex flex-col justify-end min-h-[250px]">
                <img src="/home page assets/Generative-AI.png" alt="Generative AI" className="absolute inset-0 w-full h-full object-cover z-0 transition-transform duration-1000 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-black/20 z-10 transition-opacity duration-500 group-hover:opacity-80" />

                <div className="relative z-20 mt-auto transform transition-transform duration-500 group-hover:-translate-y-2">
                  <h3 className="text-xl font-bold text-white mb-2">Generative AI</h3>
                  <p className="text-gray-300 text-sm leading-relaxed">Dynamic content creation, automated coding, and enterprise RAG systems.</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>
      {/* ===================== FEATURED PROJECTS ===================== */}
      <section className="w-full py-24 bg-[#edf4ff]">
        <div className="container px-4 md:px-6">

          {/* Heading */}
          <div className="text-center md:text-left mb-14">
            <p className="text-xs font-bold tracking-[0.2em] text-blue-600 uppercase mb-6">
              Featured Projects
            </p>

            <h2 className="text-4xl md:text-5xl lg:text-6xl font-light text-slate-900 mb-6 max-w-4xl leading-tight">
              Engineering AI Solutions
              <span className="text-[#245091]"> That Deliver Results</span>
            </h2>

            <p className="text-xl text-slate-600 max-w-3xl">
              From manufacturing optimization and enterprise automation to
              intelligent judiciary systems and AI-powered education platforms,
              our team delivers enterprise-grade solutions that create measurable
              business impact.
            </p>
          </div>

          {/* Cards */}
          <div className="flex flex-wrap justify-center gap-0 max-w-7xl mx-auto items-stretch">

            {/* ================= Danieli ================= */}
            <div className="group relative w-full md:w-[calc(50%-1rem)] lg:w-[calc(33.333%-1.5rem)] max-w-md h-auto flex flex-col">

              <div className="flex flex-col h-full cursor-pointer w-full bg-transparent hover:bg-white transition-all duration-300 p-5 border border-transparent">

                <div className="relative w-full overflow-hidden mb-4">
                  <img
                    src="/homepage-projects/dancorus-team.png"
                    alt="Danieli Corus"
                    className="w-full h-auto object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>

                <div className="flex flex-col flex-grow">

                  <p className="text-xs font-bold tracking-[0.2em] uppercase text-blue-600 mb-2">
                    Manufacturing AI
                  </p>

                  <h3 className="text-2xl font-bold text-slate-900 mb-3">
                    Danieli Corus Refractory Solution
                  </h3>

                  <p className="text-slate-600 leading-relaxed flex-grow">
                    AI-powered optimization software that minimizes material
                    wastage while maximizing cutting efficiency for industrial
                    steel manufacturing.
                  </p>

                </div>

              </div>

            </div>

            {/* ================= Daasho ================= */}
            <div className="group relative w-full md:w-[calc(50%-1rem)] lg:w-[calc(33.333%-1.5rem)] max-w-md h-auto flex flex-col">

              <div className="flex flex-col h-full cursor-pointer w-full bg-transparent hover:bg-white transition-all duration-300 p-5 border border-transparent">

                <div className="relative w-full overflow-hidden mb-4">
                  <img
                    src="/homepage-projects/DahoExam-team.png"
                    alt="DashoExams"
                    className="w-full h-auto object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>

                <div className="flex flex-col flex-grow">

                  <p className="text-xs font-bold tracking-[0.2em] uppercase text-blue-600 mb-2">
                    Education AI
                  </p>

                  <h3 className="text-2xl font-bold text-slate-900 mb-3">
                    DashoExams
                  </h3>

                  <p className="text-slate-600 leading-relaxed flex-grow">
                    AI-powered examination platform featuring intelligent
                    proctoring, automated evaluation and real-time analytics.
                  </p>

                </div>

              </div>

            </div>

            {/* ================= Court ================= */}
            <div className="group relative w-full md:w-[calc(50%-1rem)] lg:w-[calc(33.333%-1.5rem)] max-w-md h-auto flex flex-col">

              <div className="flex flex-col h-full cursor-pointer w-full bg-transparent hover:bg-white transition-all duration-300 p-5 border border-transparent">

                <div className="relative w-full overflow-hidden mb-4">
                  <img
                    src="/homepage-projects/court.png"
                    alt="Digital Judicial Repository"
                    className="w-full h-auto object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>

                <div className="flex flex-col flex-grow">

                  <p className="text-xs font-bold tracking-[0.2em] uppercase text-blue-600 mb-2">
                    Legal AI
                  </p>

                  <h3 className="text-2xl font-bold text-slate-900 mb-3">
                    Digital Judicial Repository
                  </h3>

                  <p className="text-slate-600 leading-relaxed flex-grow">
                    AI-powered document management platform enabling intelligent
                    legal search, document retrieval and workflow automation.
                  </p>

                </div>

              </div>

            </div>

          </div>

        </div>
      </section>

      {/* Our Products Section */}
      <section className="w-full py-24 relative overflow-hidden bg-[#245091] border-t border-white/5">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(37,99,235,0.15),transparent_70%)]" />

        <div className="container px-4 md:px-6 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center md:text-left mb-12"
          >
            <p className="text-xs font-bold tracking-[0.2em] text-black uppercase mb-6">
              Our Products
            </p>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-light mb-6 text-white max-w-4xl leading-tight">
              Innovative Products
            </h2>
            <p className="text-xl text-blue-100/90 max-w-2xl">
              Transformative digital products designed to empower businesses and institutions with cutting-edge technology.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="max-w-7xl mx-auto relative z-10 -mt-12"
          >
            <div className="flex flex-wrap justify-center gap-0 max-w-7xl mx-auto items-stretch">
              {homeProducts.length > 0 ? (
                homeProducts.map((product, idx) => {
                  const coverUrl = resolveMediaUrl(product.cover);

                  return (
                    <motion.div
                      key={product.id}
                      initial={{ opacity: 0, y: 30 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.6, delay: idx * 0.1 }}
                      className="group relative w-full md:w-[calc(50%-1rem)] lg:w-[calc(33.333%-1.5rem)] max-w-md h-auto flex flex-col"
                    >
                      <div className="flex flex-col h-full cursor-pointer w-full bg-transparent hover:bg-white transition-all duration-300 p-6 md:p-7 group">
                        {/* Image Above */}
                        <div className="relative h-40 md:h-44 w-[90%] mx-auto bg-white p-4 overflow-hidden flex-shrink-0 mb-6">
                          <img
                            src={coverUrl}
                            alt={product.name}
                            className="w-full h-full object-contain transition-transform duration-700 group-hover:scale-105"
                          />

                          {product.category && (
                            <div className="absolute top-4 left-4 inline-block px-3 py-1 bg-white/90 text-blue-700 text-xs font-bold tracking-wider uppercase shadow-sm backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                              {product.category}
                            </div>
                          )}
                        </div>

                        {/* Text Underneath */}
                        <div className="flex flex-col flex-grow">
                          <h3 className="text-xl md:text-2xl font-bold text-white group-hover:text-gray-900 transition-colors duration-300 mb-4 line-clamp-1">
                            {product.name}
                          </h3>
                          <p className="text-sm md:text-base text-blue-100 group-hover:text-gray-600 transition-colors duration-300 mb-6 flex-grow leading-relaxed line-clamp-3">
                            {product.tagline || product.description}
                          </p>

                          <div className="flex flex-col sm:flex-row gap-3 mt-8">
                            <Link href={`/products/${product.id}`} className="flex-1">
                              <Button className="w-full bg-white/10 hover:bg-white/20 group-hover:bg-[#245091] group-hover:hover:bg-blue-700 text-white transition-colors shadow-none group-hover:shadow-md border-0 group-hover:border rounded-full">
                                Explore
                                <ArrowRight className="ml-2 size-4" />
                              </Button>
                            </Link>
                            {product.demoUrl && (
                              <Link href={product.demoUrl} target="_blank" rel="noopener noreferrer" className="flex-1">
                                <Button variant="outline" className="w-full bg-transparent border-white/30 text-white group-hover:border-gray-200 group-hover:text-gray-900 group-hover:hover:bg-gray-50 transition-colors rounded-full">
                                  Demo
                                </Button>
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              ) : (
                <div className="col-span-full py-16 text-center text-blue-100 border border-white/20 bg-white/10 rounded-xl backdrop-blur-sm">
                  No products are currently configured to show on the home page.
                </div>
              )}
            </div>

            <div className="mt-16 flex justify-center relative z-10">
              <Link
                href="/products"
                className="inline-flex items-center text-2xl font-bold text-white hover:text-[#020617] transition-colors duration-300 group/link tracking-tight"
              >
                Explore All Products
                <ChevronRight className="ml-1 w-7 h-7 transition-transform duration-300 group-hover/link:translate-x-2 stroke-[3]" />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Certifications Section */}
      <section className="w-full py-24 relative overflow-visible bg-gray-50 border-t border-gray-100">
        <div className="container px-4 md:px-6 relative">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6 }}
            className="mb-16 text-center md:text-left"
          >
            <p className="text-xs font-bold tracking-[0.2em] text-blue-600 uppercase mb-6">
              Certifications
            </p>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-light mb-6 text-gray-900 max-w-4xl leading-tight">
              Recognized Excellence
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl">
              Our commitment to quality is validated through prestigious certifications
            </p>
          </motion.div>

          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 md:gap-6 relative z-30">
            {homeCertificates.map((cert, i) => {
              const certPhotoSrc = resolveMediaUrl(
                typeof cert?.photo === "string" ? cert.photo : null,
                ""
              );

              return (
                <motion.div
                  key={cert.id || i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.05 }}
                  className="bg-white border border-gray-100 overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300 p-4 h-32 flex items-center justify-center"
                >
                  <div className="relative w-full h-full flex items-center justify-center">
                    {certPhotoSrc ? (
                      <Image
                        src={certPhotoSrc}
                        alt={`${cert.name} Logo`}
                        fill
                        className="object-contain"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-center px-2 text-gray-500">
                        <Award className="size-5 text-blue-600 mb-1 shrink-0" />
                        <span className="text-xs font-medium line-clamp-2">
                          {cert.name}
                        </span>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>

          <div className="mt-16 flex justify-center relative z-10">
            <Link
              href="/certificates"
              className="inline-flex items-center text-2xl font-bold text-black hover:text-[#245091] transition-colors duration-300 group/link tracking-tight"
            >
              Explore All Certificates
              <ChevronRight className="ml-1 w-7 h-7 transition-transform duration-300 group-hover/link:translate-x-2 stroke-[3]" />
            </Link>
          </div>
        </div>
      </section>

      {/* Key Benefits Section */}
      <section
        ref={benefitsRef}
        className="w-full py-24 relative overflow-hidden bg-slate-900"
      >
        <div className="container px-4 md:px-6 relative">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={isBenefitsInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
            transition={{ duration: 0.6 }}
            className="text-center md:text-left mb-16"
          >
            <p className="text-xs font-bold tracking-[0.2em] text-blue-400 uppercase mb-6">
              Core Strengths
            </p>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-light mb-6 text-white max-w-4xl leading-tight">
              Why Choose DiracAI?
            </h2>
            <p className="text-xl text-gray-400 max-w-2xl">
              We deliver exceptional value through our core strengths
            </p>
          </motion.div>

          <div className="relative overflow-hidden">
            <div className="grid md:grid-cols-3 md:gap-0 overflow-hidden md:overflow-visible">
              <div
                ref={benefitsScrollerRef}
                className="flex md:contents gap-4 md:gap-8 overflow-x-auto md:overflow-visible snap-x snap-mandatory w-full scrollbar-hide"
                style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
              >
                {keyBenefits.map((benefit, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 50, rotateX: 10 }}
                    animate={isBenefitsInView ? { opacity: 1, y: 0, rotateX: 0 } : { opacity: 0, y: 50, rotateX: 10 }}
                    transition={{ duration: 0.6, delay: i * 0.2 }}
                    className="group snap-start w-full min-w-full md:w-auto md:min-w-0"
                  >
                    <div className="flex flex-col h-full cursor-pointer w-full bg-transparent hover:bg-white transition-colors duration-300 p-5 md:p-6">
                      <div className="relative h-48 md:h-52 overflow-hidden flex-shrink-0 mb-5">
                        <div
                          className="absolute inset-0 bg-cover bg-center transition-transform duration-700"
                          style={{ backgroundImage: `url('${benefit.image}')` }}
                        />
                      </div>

                      <div className="flex flex-col flex-grow">
                        <h3 className="text-xl font-bold mb-3 text-white group-hover:text-black transition-colors duration-300 flex items-center">
                          {benefit.title}
                          <ChevronRight className="ml-2 size-5 transition-all duration-300 group-hover:translate-x-1 text-white group-hover:text-blue-600" />
                        </h3>
                        <p className="text-sm text-gray-400 group-hover:text-gray-700 leading-relaxed transition-colors duration-300">
                          {benefit.description}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            <div className="md:hidden pointer-events-none">
              <button
                onClick={() => scrollBenefitsBy(-1)}
                className="pointer-events-auto absolute left-2 top-1/2 -translate-y-1/2 size-10 rounded-full bg-white/90 shadow-md flex items-center justify-center text-primary"
                aria-label="Previous"
              >
                <ChevronLeft className="size-5" />
              </button>
              <button
                onClick={() => scrollBenefitsBy(1)}
                className="pointer-events-auto absolute right-2 top-1/2 -translate-y-1/2 size-10 rounded-full bg-white/90 shadow-md flex items-center justify-center text-primary"
                aria-label="Next"
              >
                <ChevronRight className="size-5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="w-full py-24 md:py-20 relative overflow-hidden bg-white text-gray-900 border-t border-gray-100">
        <div className="container px-4 md:px-6 relative z-10 max-w-[1400px] mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6 }}
            className="mb-16 text-center md:text-left"
          >
            <p className="text-xs font-bold tracking-[0.2em] text-blue-600 uppercase mb-6">
              Testimonials
            </p>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-light mb-6 text-gray-900 max-w-4xl leading-tight">
              Client Stories
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl">
              See how we've delivered impact through our clients trust and satisfaction
            </p>
          </motion.div>

          {testimonialsLoading && (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          )}

          {!testimonialsLoading && testimonials.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-600">No testimonials available at the moment.</p>
            </div>
          )}

          {!testimonialsLoading && testimonials.length > 0 && (
            <div className="relative max-w-6xl mx-auto">
              {/* Calculate testimonial display variables */}
              {(() => {
                const cardsPerView = 3;
                const totalGroups = Math.ceil(testimonials.length / cardsPerView);
                const visibleTestimonials = testimonials.slice(startIndex, startIndex + cardsPerView);
                const showLeftArrow = startIndex > 0;
                const showRightArrow = startIndex + cardsPerView < testimonials.length;

                return (
                  <>
                    {/* Cards Container */}
                    <div className="flex flex-wrap justify-center gap-6">
                      {visibleTestimonials.map((t, i) => {
                        const isExpanded = expandedCards.includes(i);
                        const shouldTruncate = t.text.length > 180;
                        const displayText = shouldTruncate && !isExpanded
                          ? t.text.substring(0, 180) + "..."
                          : t.text;

                        return (
                          <div
                            key={t.id}
                            className="w-full md:w-[calc(33.333%-1rem)] max-w-md group bg-white border border-gray-100 hover:shadow-2xl hover:border-[#245091]/20 transition-all duration-500 overflow-hidden flex flex-col hover:-translate-y-2 relative shadow-xl"
                          >
                            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#245091] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                            <div className="p-8 flex-1 flex flex-col relative z-10">
                              <div className="mb-8 flex justify-center">
                                <div className="size-14 rounded-full bg-[#245091]/5 flex items-center justify-center border border-[#245091]/20 text-[#245091]">
                                  <svg className="size-6" fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" />
                                  </svg>
                                </div>
                              </div>

                              <div className="flex-1">
                                <p className="text-gray-700 font-light text-center mb-6 leading-relaxed min-h-[120px] italic relative">
                                  "{displayText}"
                                </p>

                                {shouldTruncate && (
                                  <div className="text-center mt-2 mb-6">
                                    <button
                                      onClick={() => toggleReadMore(i)}
                                      className="text-[#245091] hover:text-[#245091]/80 text-sm font-medium inline-flex items-center gap-1 transition-colors"
                                    >
                                      {isExpanded ? "Show Less" : "Read More"}
                                      <ChevronRight className={`size-4 transition-transform ${isExpanded ? "rotate-90" : ""}`} />
                                    </button>
                                  </div>
                                )}
                              </div>

                              <div className="flex flex-col items-center mt-auto border-t border-gray-100 pt-8">
                                <div className="mb-4">
                                  <div className="size-20 rounded-full border-2 border-gray-200 overflow-hidden p-1 transition-all duration-500 group-hover:border-[#245091]">
                                    <div className="w-full h-full rounded-full overflow-hidden bg-gray-100">
                                      <img
                                        src={getImageUrl(t.image)}
                                        alt={t.name}
                                        className="w-full h-full object-cover filter grayscale group-hover:grayscale-0 transition-all duration-500"
                                        onError={(e) => {
                                          const target = e.target as HTMLImageElement;
                                          target.src = "/default-avatar.png";
                                        }}
                                      />
                                    </div>
                                  </div>
                                </div>

                                <div className="text-center mb-4">
                                  <h4 className="font-sans font-bold text-lg text-gray-900 uppercase tracking-wider">{t.name}</h4>
                                  <p className="text-[#245091] font-medium text-sm mt-1">{t.role}</p>
                                  <p className="text-gray-500 text-sm mt-1">{t.company}</p>
                                </div>

                                {t.linkedin === "/#" ? (
                                  <button
                                    className="size-10 rounded-full bg-gray-50 text-gray-400 cursor-not-allowed flex items-center justify-center border border-gray-100"
                                    aria-label={`LinkedIn profile not available for ${t.name}`}
                                    title="LinkedIn profile not available"
                                    disabled
                                  >
                                    <svg className="size-5" fill="currentColor" viewBox="0 0 24 24">
                                      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                                    </svg>
                                  </button>
                                ) : (
                                  <a
                                    href={t.linkedin}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="size-10 rounded-full bg-gray-50 text-gray-400 hover:text-[#245091] hover:bg-[#245091]/10 transition-all duration-300 flex items-center justify-center hover:scale-110 border border-gray-100 hover:border-[#245091]/30 shadow-sm"
                                    aria-label={`Connect with ${t.name} on LinkedIn`}
                                  >
                                    <svg className="size-5" fill="currentColor" viewBox="0 0 24 24">
                                      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                                    </svg>
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Navigation arrows */}
                    {showLeftArrow && (
                      <button
                        onClick={handlePrevTestimonial}
                        className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 md:-translate-x-8 size-10 rounded-full bg-white shadow-lg text-blue-600 border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-all duration-300 hover:shadow-xl"
                        aria-label="Previous testimonials"
                      >
                        <ChevronLeft className="size-6" />
                      </button>
                    )}

                    {showRightArrow && (
                      <button
                        onClick={handleNextTestimonial}
                        className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 md:translate-x-8 size-10 rounded-full bg-white shadow-lg text-blue-600 border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-all duration-300 hover:shadow-xl"
                        aria-label="Next testimonials"
                      >
                        <ChevronRight className="size-6" />
                      </button>
                    )}

                    {/* Dots indicator */}
                    {totalGroups > 1 && (
                      <div className="flex justify-center gap-3 mt-12">
                        {Array.from({ length: totalGroups }).map((_, i) => (
                          <button
                            key={i}
                            onClick={() => setStartIndex(i * cardsPerView)}
                            className={`size-3 rounded-full transition-all duration-300 ${startIndex === i * cardsPerView
                              ? "bg-blue-600 w-8"
                              : "bg-gray-300 hover:bg-gray-400"
                              }`}
                            aria-label={`Go to slide group ${i + 1}`}
                          />
                        ))}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          )}
        </div>
      </section>

      {/* Inside DiracAI Section */}
      <section className="w-full py-24 md:py-32 relative overflow-hidden bg-black">
        {/* Subtle background glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-1/2 bg-blue-900/20 blur-[120px] pointer-events-none" />

        <div className="container px-4 md:px-6 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.8 }}
            className="text-center max-w-3xl mx-auto mb-20 md:mb-32"
          >
            <p className="text-blue-500 font-bold text-xs tracking-[0.2em] uppercase mb-4">
              Our Culture
            </p>
            <h2 className="text-4xl md:text-5xl lg:text-7xl font-light text-white mb-6 tracking-tight">
              Inside DiracAI
            </h2>
            <p className="text-lg md:text-xl text-gray-400 font-light leading-relaxed">
              Moments from our team and workplace. A glimpse into where innovation happens.
            </p>
          </motion.div>

          <div className="space-y-24 md:space-y-32">
            {showcaseSections.map((s, idx) => (
              <motion.div
                key={s.title}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.8 }}
                className={`flex flex-col ${idx % 2 === 1 ? "md:flex-row-reverse" : "md:flex-row"} gap-10 md:gap-20 items-center`}
              >
                {/* Text Content */}
                <div className="w-full md:w-1/2 space-y-6">
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs md:text-sm text-blue-200 backdrop-blur-md">
                    <span className="size-2 rounded-full bg-blue-500 animate-pulse" />
                    <span className="font-medium tracking-wide">{idx === 0 ? "Our Culture" : idx === 1 ? "Workspace" : "How We Work"}</span>
                  </div>
                  <h4 className="text-3xl md:text-5xl font-normal text-white tracking-tight">
                    {s.title}
                  </h4>
                  <p className="text-gray-400 md:text-lg font-light leading-relaxed">
                    {s.description}
                  </p>

                  <div className="pt-4 flex flex-wrap gap-3">
                    {(idx === 0 ? ["Welcoming team", "Open communication", "Positive energy"] :
                      idx === 1 ? ["Calm space", "Neat setup", "Focus friendly"] :
                        ["Idea to outcome", "Supportive team", "Celebrating wins"]).map((chip, cIdx) => (
                          <span
                            key={cIdx}
                            className="text-xs md:text-sm px-4 py-2 bg-white/[0.03] text-gray-300 border border-white/10 rounded-full font-light tracking-wide transition-colors hover:bg-white/10 hover:text-white cursor-default"
                          >
                            {chip}
                          </span>
                        ))}
                  </div>
                </div>

                {/* Image Showcase */}
                <div className="w-full md:w-1/2">
                  <div className="relative group-3xl overflow-hidden shadow-[0_0_40px_rgba(0,0,0,0.5)] border border-white/1 aspect-[4/3] md:aspect-[16/10]">
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent z-10 pointer-events-none" />
                    <Image
                      src={s.image}
                      alt={s.title}
                      fill
                      className="object-cover transition-transform duration-1000 group-hover:scale-105"
                      sizes="(max-width: 768px) 100vw, 50vw"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 border border-white/5-3xl z-20 pointer-events-none" />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Meet Our Visionaries Section */}
      <section aria-labelledby="visionaries-heading" className="relative overflow-hidden border-b border-gray-200 bg-[#fafafa] py-6 text-[#0A1F44] lg:py-8">
        <div className="mx-auto mb-6 max-w-3xl px-4 text-center lg:mb-12">
          <div className="mx-auto mb-4 h-1 w-16 bg-[#D4AF37]" />
          <h2 id="visionaries-heading" className="font-sans text-3xl font-black uppercase leading-tight tracking-tight sm:text-4xl lg:text-[40px]">
            Meet Our Visionaries
          </h2>
          <p className="mx-auto mt-3 max-w-[640px] text-sm leading-relaxed text-[#0A1F44]/70 sm:text-base">
            Our team is comprised of seasoned professionals with deep domain expertise in international trade, corporate governance, and strategic consulting, backed by decades of experience in diverse operational roles.
          </p>
        </div>

        <VisionariesCarousel />

        <div className="mt-3 flex justify-center lg:mt-10">
          <Link
            href="/leadership"
            className="group/link inline-flex items-center text-base font-bold text-black transition-colors hover:text-[#245091] sm:text-lg"
          >
            View Leadership Profile
            <ChevronRight className="ml-1 size-5 stroke-[3] motion-safe:transition-transform motion-safe:group-hover/link:translate-x-1" />
          </Link>
        </div>
      </section>

      {/* CTA Section */}
      <section ref={ctaRef} className="w-full py-24 md:py-32 relative overflow-hidden bg-[#245091] text-white border-t border-[#245091]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.1),transparent_60%)] pointer-events-none" />
        <div className="container px-4 md:px-6 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={isCtaInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
            transition={{ duration: 0.8 }}
            className="max-w-4xl mx-auto text-center"
          >
            <p className="text-s font-bold tracking-[0.2em] text-black/80 uppercase mb-6">
              Let's Connect
            </p>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              animate={isCtaInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-4xl md:text-5xl lg:text-6xl font-light mb-6 text-white max-w-4xl leading-tight"
            >
              Ready to take your business to the{" "}
              <span className="font-bold">
                next level
              </span>
              ?
            </motion.h2>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={isCtaInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="text-lg md:text-xl text-blue-50 mb-12 max-w-2xl leading-relaxed mx-auto"
            >
              Get in touch today to unlock your business's full potential! Let's collaborate to turn your boldest ideas into groundbreaking digital realities.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={isCtaInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
              transition={{ duration: 0.6, delay: 0.6 }}
              className="mt-8 flex justify-center relative z-10"
            >
              <Link
                href="/contact"
                className="inline-flex items-center text-2xl font-bold text-white hover:text-blue-200 transition-colors duration-300 group/link tracking-tight"
              >
                Contact Us
                <ChevronRight className="ml-1 w-7 h-7 transition-transform duration-300 group-hover/link:translate-x-2 stroke-[3]" />
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full border-t bg-background/95 backdrop-blur-sm relative z-20">
        <div className="container px-4 py-10 md:px-6 lg:py-16">
          <div className="grid gap-8 lg:grid-cols-4">
            <div className="lg:col-span-1">
              <div className="flex items-center gap-2 font-bold mb-4">
                <div className="relative size-8">
                  <Image
                    src="/logo.png"
                    alt="DiracAI Logo"
                    width={32}
                    height={32}
                    className="rounded-lg object-cover"
                    loading="lazy"
                  />
                </div>
                <span>DiracAI</span>
              </div>
              <p className="text-sm text-muted-foreground mb-6">Our insights to your inbox</p>
              <div className="flex gap-2">
                <input
                  type="email"
                  placeholder="Your Email..."
                  className="flex-1 px-3 py-2 text-sm border border-border rounded-md bg-background"
                />
                <Button size="sm">Send</Button>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-bold mb-4">Our Company</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="/about" className="text-muted-foreground hover:text-foreground transition-colors">About DiracAI</Link></li>
                <li><Link href="/blog" className="text-muted-foreground hover:text-foreground transition-colors">Blog</Link></li>
                <li><Link href="/team" className="text-muted-foreground hover:text-foreground transition-colors">Career</Link></li>
                <li><Link href="/holidays" className="text-muted-foreground hover:text-foreground transition-colors">Holidays</Link></li>
                <li><Link href="/contact" className="text-muted-foreground hover:text-foreground transition-colors">Contact Us</Link></li>
                <li><Link href="/privacy-policy" className="text-muted-foreground hover:text-foreground transition-colors">Privacy Policy</Link></li>
                <li><Link href="/terms-and-conditions" className="text-muted-foreground hover:text-foreground transition-colors">Terms & Conditions</Link></li>
                <li><Link href="/refund-policy" className="text-muted-foreground hover:text-foreground transition-colors">Refund & Returns Policy</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-bold mb-4">Our Products</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="#" className="text-muted-foreground hover:text-foreground transition-colors">DashoApp</Link></li>
                <li><Link href="#" className="text-muted-foreground hover:text-foreground transition-colors">Learning Management System</Link></li>
                <li><Link href="#" className="text-muted-foreground hover:text-foreground transition-colors">Institute Management System</Link></li>
                <li><Link href="#" className="text-muted-foreground hover:text-foreground transition-colors">Exam Management System</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-bold mb-4">Our Services</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="/it-services" className="text-muted-foreground hover:text-foreground transition-colors">Custom Web Development</Link></li>
                <li><Link href="/it-services" className="text-muted-foreground hover:text-foreground transition-colors">Mobile Development</Link></li>
                <li><Link href="/digital-marketing" className="text-muted-foreground hover:text-foreground transition-colors">Digital Marketing Services</Link></li>
                <li><Link href="/it-services" className="text-muted-foreground hover:text-foreground transition-colors">Database Management</Link></li>
                <li><Link href="/it-services" className="text-muted-foreground hover:text-foreground transition-colors">EdTech Platform Development</Link></li>
                <li><Link href="/it-services" className="text-muted-foreground hover:text-foreground transition-colors">Data Analytics Solutions</Link></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-border/40 pt-8 mt-8">
            <h4 className="text-sm font-bold mb-4">Contact Us</h4>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="flex items-start gap-3">
                <MapPin className="size-5 text-primary mt-0.5 flex-shrink-0" />
                <div className="text-sm">
                  <p className="font-medium">INDIA (Bhubaneswar)</p>
                  <p className="text-muted-foreground">
                    HIG-306, K-5, Kalinga Vihar,
                    <br />
                    Bhubaneswar, Odisha, India
                    <br />
                    Pin: 751007
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="size-5 text-primary flex-shrink-0" />
                <div className="text-sm">
                  <p className="font-medium">Phone</p>
                  <p className="text-muted-foreground">+91 7008639757</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="size-5 text-primary flex-shrink-0" />
                <div className="text-sm">
                  <p className="font-medium">Email</p>
                  <p className="text-muted-foreground">contact@diracai.com</p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row justify-between items-center border-t border-border/40 pt-8 mt-8">
            <p className="text-xs text-muted-foreground">© 2024 DiracAI. All Rights Reserved.</p>
            <div className="flex gap-4">
              <Link href="#" className="text-xs text-muted-foreground hover:text-foreground transition-colors">
                Refund Policy
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
