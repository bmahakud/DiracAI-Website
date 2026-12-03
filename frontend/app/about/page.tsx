"use client"
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation"
import { useRef, useEffect, useState } from "react"
import { motion, useScroll, useTransform, useSpring, useInView, AnimatePresence } from "framer-motion"
import Link from "next/link"
import Image from "next/image"
import {
  ArrowRight,
  Code,
  Smartphone,
  BarChart,
  Brain,
  Users,
  Target,
  Lightbulb,
  Shield,
  Zap,
  CheckCircle,
  Award,
  ChevronDown,
  ChevronRight,
  Star,
  Sparkles,
  Globe,
  Rocket,
  Heart,
  TrendingUp,
  Clock,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { MapPin, Phone, Mail } from "lucide-react";
import { API_URL } from "@/lib/config";
import { resolveMediaUrl } from "@/lib/media";


// Animated counter component
const AnimatedCounter = ({ value, label, suffix = "+" }: { value: number; label: string; suffix?: string }) => {
  const [count, setCount] = useState(0)
  const counterRef = useRef<HTMLDivElement>(null)
  const counterInView = useInView(counterRef, { once: true, amount: 0.5 })

  useEffect(() => {
    if (counterInView) {
      const duration = 2000
      const steps = 60
      const increment = value / steps
      let current = 0

      const timer = setInterval(() => {
        current += increment
        if (current >= value) {
          setCount(value)
          clearInterval(timer)
        } else {
          setCount(Math.floor(current))
        }
      }, duration / steps)

      return () => clearInterval(timer)
    }
  }, [counterInView, value])

  return (
    <div ref={counterRef} className="group text-left">
      <motion.div
        className="text-5xl md:text-6xl font-bold text-gray-900 mb-4"
        animate={{ scale: counterInView ? [1, 1.1, 1] : 1 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        {count}
        {suffix}
      </motion.div>
      <div className="text-gray-600 text-lg leading-relaxed">{label}</div>
    </div>
  )
}

// Floating particles component
const FloatingParticles = () => {
  const particles = Array.from({ length: 20 }, (_, i) => i)
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 })

  useEffect(() => {
    setDimensions({
      width: window.innerWidth,
      height: window.innerHeight,
    })
  }, [])

  if (dimensions.width === 0 || dimensions.height === 0) {
    return null
  }

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((particle) => (
        <motion.div
          key={particle}
          className="absolute w-2 h-2 bg-primary/20 rounded-full"
          initial={{
            x: Math.random() * dimensions.width,
            y: dimensions.height + 100,
          }}
          animate={{
            y: -100,
            x: Math.random() * dimensions.width,
          }}
          transition={{
            duration: Math.random() * 10 + 10,
            repeat: Number.POSITIVE_INFINITY,
            ease: "linear",
            delay: Math.random() * 5,
          }}
        />
      ))}
    </div>
  )
}

export default function AboutPage() {
  const containerRef = useRef<HTMLDivElement>(null)
  const heroRef = useRef<HTMLDivElement>(null)
  const statsRef = useRef<HTMLDivElement>(null)
  const journeyRef = useRef<HTMLDivElement>(null)
  const valuesRef = useRef<HTMLDivElement>(null)
  const teamRef = useRef<HTMLDivElement>(null)
  const expertiseRef = useRef<HTMLDivElement>(null)

  // Scroll progress and parallax effects
  const { scrollYProgress } = useScroll({ target: containerRef })
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 100, damping: 30 })

  // Parallax transforms
  const heroY = useTransform(smoothProgress, [0, 0.3], [0, -200])
  const heroOpacity = useTransform(smoothProgress, [0, 0.3], [1, 0])
  const heroScale = useTransform(smoothProgress, [0, 0.3], [1, 0.8])

  const backgroundY1 = useTransform(smoothProgress, [0, 1], [0, -300])
  const backgroundY2 = useTransform(smoothProgress, [0, 1], [0, -150])
  const backgroundY3 = useTransform(smoothProgress, [0, 1], [0, -75])

  // Section visibility
  const heroInView = useInView(heroRef, { once: false, amount: 0.3 })
  const statsInView = useInView(statsRef, { once: false, amount: 0.3 })
  const journeyInView = useInView(journeyRef, { once: false, amount: 0.3 })
  const valuesInView = useInView(valuesRef, { once: false, amount: 0.3 })
  const teamInView = useInView(teamRef, { once: false, amount: 0.3 })
  const expertiseInView = useInView(expertiseRef, { once: false, amount: 0.3 })

  // Mouse position for 3D effects
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({
        x: (e.clientX / (typeof window !== 'undefined' ? window.innerWidth : 1)) * 2 - 1,
        y: (e.clientY / (typeof window !== 'undefined' ? window.innerHeight : 1)) * 2 - 1,
      })
    }

    if (typeof window !== 'undefined') {
      window.addEventListener("mousemove", handleMouseMove)
      return () => window.removeEventListener("mousemove", handleMouseMove)
    }
  }, [])


  const [projects, setProjects] = useState<Array<{ client?: string | null }>>([]);
  const [homeCertificates, setHomeCertificates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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

    const fetchCertificates = async () => {
      try {
        const response = await fetch(`${API_URL}/api/certificates/`);
        if (response.ok) {
          const data = await response.json();
          if (Array.isArray(data)) {
            setHomeCertificates(data);
          }
        }
      } catch (error) {
        console.error("Error fetching certificates:", error);
      }
    };

    fetchProjects();
    fetchCertificates();
  }, []);

  const uniqueClients = new Set(
    projects
      .map((project) => project.client?.trim())
      .filter((client) => client && client !== "")
  ).size;

  // const stats = [
  //   {
  //     number: `${projects.length}+`,
  //     label: "Projects Completed",
  //     icon: <Zap className="size-6" />,
  //   },
  //   {
  //     number: `${uniqueClients}+`,
  //     label: "Happy Clients",
  //     icon: <Users className="size-6" />,
  //   },
  //   {
  //     number: "99%",
  //     label: "Success Rate",
  //     icon: <Shield className="size-6" />,
  //   },
  //   { number: "24/7", label: "Support", icon: <Clock className="size-6" /> },
  // ];

  // In about/page.tsx, add these lines near your other state declarations:

  // const [teamMembers, setTeamMembers] = useState<any[]>([]);
  // const [executives, setExecutives] = useState<any[]>([]);
  // const [founders, setFounders] = useState<any[]>([]);
  // const [teamLoading, setTeamLoading] = useState(true);

  // // Copy the exact same useEffect from team page
  // useEffect(() => {
  //   const fetchTeamData = async () => {
  //     try {
  //       const [teamRes, execRes, founderRes] = await Promise.all([
  //         fetch(`${API_URL}/api/team-members/`),
  //         fetch(`${API_URL}/api/executives/`),
  //         fetch(`${API_URL}/api/founders/`)
  //       ]);

  //       const [teamData, execData, founderData] = await Promise.all([
  //         teamRes.json(),
  //         execRes.json(),
  //         founderRes.json()
  //       ]);

  //       setTeamMembers(teamData);
  //       setExecutives(execData);
  //       setFounders(founderData);
  //     } catch (error) {
  //       console.error('Error fetching team data:', error);
  //     } finally {
  //       setTeamLoading(false);
  //     }
  //   };

  //   fetchTeamData();
  // }, []);

  // // Calculate total team count
  // const totalTeamCount = teamMembers.length + executives.length + founders.length;
  // console.log("Total team members in about page:", totalTeamCount);

  // // Now use it in your stats
  // const stats = [
  //   { value: 3, label: "Years of Excellence" },
  //   { value: projects.length || 0, label: "Projects Delivered" },
  //   { value: totalTeamCount, label: "Team Members" }, // ✅ Use it here
  //   { value: 5, label: "Industry Awards" },
  // ];

  // const stats = [
  //   { value: 3, label: "Years of Excellence" },
  //   { value: projects.length, label: "Projects Delivered" },
  //   { value: 15, label: "Team Members" },
  //   { value: 5, label: "Industry Awards" },
  // ]
  // Remove all these:
  // const [teamMembers, setTeamMembers] = useState<any[]>([]);
  // const [executives, setExecutives] = useState<any[]>([]);
  // const [founders, setFounders] = useState<any[]>([]);
  // const [teamLoading, setTeamLoading] = useState(true);

  // Replace with this simpler version:

  const [teamData, setTeamData] = useState<any[]>([]);
  const [teamLoading, setTeamLoading] = useState(true);
  const [currentFounderIndex, setCurrentFounderIndex] = useState(0);

  // Copy the exact same useEffect from team page (simplified version)
  useEffect(() => {
    const fetchTeamData = async () => {
      try {
        console.log("Fetching team data from:", `${API_URL}/api/team/`);
        const response = await fetch(`${API_URL}/api/team/`);

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        console.log("Team data response:", data);

        // Make sure data is an array
        if (!Array.isArray(data)) {
          console.error("Team data is not an array:", data);
          setTeamData([]);
          return;
        }

        setTeamData(data);
      } catch (error) {
        console.error('Error fetching team data:', error);
        setTeamData([]);
      } finally {
        setTeamLoading(false);
      }
    };

    fetchTeamData();
  }, []);

  const foundersList = teamData.filter((member: any) => member.member_type === 'founder' || member.member_type === 'Founder');

  const [aboutServices, setAboutServices] = useState<any[]>([]);

  useEffect(() => {
    fetch(`${API_URL}/api/services/`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          const visibleServices = data
            .filter(s => s.show_on_homepage)
            .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
            .slice(0, 4); // Only show first 4
          setAboutServices(visibleServices);
        }
      })
      .catch(err => console.error("Failed to fetch services", err));
  }, []);

  useEffect(() => {
    if (foundersList.length > 1) {
      const interval = setInterval(() => {
        setCurrentFounderIndex((prev) => (prev + 1) % foundersList.length);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [foundersList.length]);

  // Calculate total team count (same logic as team page)
  const teammember = teamData.filter((member: any) => member.status === 'Active').length;
  console.log("Total active team members in about page:", teammember);

  // Now use it in your stats
  const stats = [
    { value: 4, label: "Years of Excellence" },
    { value: projects.length || 0, label: "Projects Delivered" },
    { value: teamLoading ? 15 : teammember, label: "Team Members" }, // ✅ Use it here
    { value: 6, label: "Industry Awards" },
  ];




  const journey = [
    {
      year: "2022",
      title: "Company Foundation",
      description: "DiracAI was founded with a vision to revolutionize software development and AI solutions",
      icon: <Rocket className="size-6" />,
      color: "from-blue-500 to-cyan-500",
    },
    {
      year: "2023",
      title: "DashoApp LMS Achievement",
      description: "Successfully launched DashoApp Learning Management System, marking our first major milestone",
      icon: <Sparkles className="size-6" />,
      color: "from-purple-500 to-pink-500",
    },
    {
      year: "2024",
      title: "First Investment Received",
      description: "Secured our first significant investment to fuel growth and expand our technological capabilities",
      icon: <TrendingUp className="size-6" />,
      color: "from-green-500 to-emerald-500",
    },
    {
      year: "2025",
      title: "Reduced Loss to Zero",
      description: "Achieved financial stability by reducing operational losses to zero, marking a major business milestone",
      icon: <Target className="size-6" />,
      color: "from-orange-500 to-red-500",
    },
  ]

  const values = [
    {
      title: "Innovation First",
      description:
        "We push boundaries and embrace cutting-edge technologies to deliver solutions that set new industry standards.",
      image: "/Innovation-First.png",
      delay: 0,
    },
    {
      title: "Collaborative Spirit",
      description:
        "Our success is built on transparent partnerships and shared commitment to achieving extraordinary results.",
      image: "/Collaborative-Spirit.png",
      delay: 0.2,
    },
    {
      title: "Agile Excellence",
      description:
        "We adapt quickly to changing needs with flexible methodologies that ensure perfect alignment with your goals.",
      image: "/Agile-Excellence.png",
      delay: 0.4,
    },
  ]

  const team = [
    {
      name: "Bibhuprasad Mahakud",
      role: "Founder & CEO",
      image: "/image/Bibhu.png",
      quote: "Transforming visions into digital realities",
      social: { linkedin: "#", twitter: "#" },
    },
    {
      name: "Ipsit Panda",
      role: "Chief Technology Officer",
      image: "/image/Ipsit.png",
      quote: "Building the future, one line of code at a time",
      social: { linkedin: "#", twitter: "#" },
    },
    {
      name: "Varghese Babu",
      role: "Business Partner",
      image: "/image/Varghese.png",
      quote: "Physics meets business innovation",
      social: { linkedin: "#", twitter: "#" },
    },
  ]

  const expertise = [
    {
      title: "AI & Machine Learning",
      description: "Advanced algorithms that learn, adapt, and evolve with your business needs.",
      icon: <Brain className="size-8" />,
      image: "/image/ai-ml.png",
      technologies: ["TensorFlow", "PyTorch", "OpenAI", "Hugging Face"],
    },
    {
      title: "Custom Software Development",
      description: "Bespoke solutions crafted to solve your unique business challenges.",
      icon: <Code className="size-8" />,
      image: "/image/Custom-software-development.jpg",
      technologies: ["React", "Node.js", "Python", "Cloud Native"],
    },
    {
      title: "Mobile & Web Applications",
      description: "Cross-platform applications that deliver exceptional user experiences.",
      icon: <Smartphone className="size-8" />,
      image: "/image/mobile-and-web.jpg",
      technologies: ["React Native", "Flutter", "Progressive Web Apps"],
    },
    {
      title: "Data Analytics & Insights",
      description: "Transform raw data into actionable insights that drive business growth.",
      icon: <BarChart className="size-8" />,
      image: "/image/data-analytics.jpg",
      technologies: ["Power BI", "Tableau", "Apache Spark", "BigQuery"],
    },
  ]

  const certifications = [
    { name: "StartUp India", icon: <Award className="size-6" />, color: "text-orange-500" },
    { name: "Start-Up Odisha", icon: <CheckCircle className="size-6" />, color: "text-green-500" },
    { name: "MSME", icon: <Shield className="size-6" />, color: "text-blue-500" },
    { name: "ISO 9001:2015", icon: <Target className="size-6" />, color: "text-purple-500" },
  ]

  const currentFounder = foundersList.length > 0 ? foundersList[currentFounderIndex] : null;
  const founderImageUrl = resolveMediaUrl(
    typeof currentFounder?.image === "string" ? currentFounder.image : null,
    "/hero background photos/leadership.png"
  );

  return (
    <div ref={containerRef} className="flex min-h-screen flex-col overflow-hidden">
      {/* Scroll Progress Indicator */}
      <motion.div
        className="fixed top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-blue-500 to-purple-600 z-50 origin-left"
        style={{ scaleX: smoothProgress }}
      />

      {/* Hero Section */}
      <section ref={heroRef} className="relative min-h-screen flex items-center justify-center overflow-hidden bg-black">
        {/* Background Image */}
        <div className="absolute inset-0">
          <motion.div
            className="absolute inset-0 bg-[url('/hero%20background%20photos/about.png')] bg-cover bg-center bg-no-repeat"
            style={{ y: backgroundY1 }}
          />
          {/* Overlay to ensure text readability */}
          <div className="absolute inset-0 bg-black/50" />

          <FloatingParticles />
        </div>

        <motion.div
          className="container px-4 md:px-6 relative z-10"
          style={{ y: heroY, opacity: heroOpacity, scale: heroScale }}
        >
          <div className="text-center max-w-5xl mx-auto">
            {/* Animated title */}
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, ease: "easeOut" }}
              className="mb-8"
            >
              <p className="text-xs font-bold tracking-[0.2em] text-blue-400 uppercase mb-6">
                Who We Are
              </p>
              <h1 className="text-5xl md:text-6xl lg:text-7xl font-light mb-8 text-white leading-tight">
                About Us
              </h1>
            </motion.div>

            {/* Subtitle */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.5 }}
              className="text-lg md:text-xl text-gray-200 mb-8 max-w-5xl mx-auto leading-relaxed text-center md:text-justify space-y-6 px-2"
            >
              <p>
                At DiracAI, we build intelligent digital solutions powered by Artificial Intelligence, innovation, and modern technology. Our mission is to help businesses transform, automate, and scale through smart software, AI-driven systems, and next-generation digital experiences.
              </p>
              <p>
                From custom software development to AI automation, cloud platforms and enterprise applications, we combine technical excellence with creative problem-solving to deliver impactful results for startups, enterprises, and organizations worldwide.
              </p>
              <p>
                We don&apos;t just develop software — we create intelligent solutions that drive growth, efficiency, and future-ready innovation.
              </p>
            </motion.div>


            {/* Animated logo */}


            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 1.5 }}
              className="flex flex-col sm:flex-row gap-6 sm:gap-10 justify-center items-center mt-12"
            >
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="w-full sm:w-auto">
                <Button
                  size="lg"
                  className="w-full sm:w-auto rounded-full px-8 py-6 text-base font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-xl border border-blue-600"
                >
                  Explore Our Journey
                  <ArrowRight className="ml-2 size-4" />
                </Button>
              </motion.div>

              <div className="flex justify-center items-center relative z-10">
                <Link
                  href="/team"
                  className="inline-flex items-center text-2xl font-bold text-white hover:text-[#245091] transition-colors duration-300 group/link tracking-tight"
                >
                  Meet Our Team
                  <ChevronRight className="ml-1 w-7 h-7 transition-transform duration-300 group-hover/link:translate-x-2 stroke-[3]" />
                </Link>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: heroInView ? 1 : 0 }}
          transition={{ delay: 2 }}
          className="absolute bottom-8 left-1/2 transform -translate-x-1/2"
        >
          <motion.div
            animate={{ y: [0, 10, 0] }}
            transition={{ duration: 2, repeat: Number.POSITIVE_INFINITY }}
            className="flex flex-col items-center cursor-pointer"
            onClick={() => statsRef.current?.scrollIntoView({ behavior: "smooth" })}
          >
            <span className="text-sm text-muted-foreground mb-2">Discover More</span>
            <ChevronDown className="size-6 text-primary" />
          </motion.div>
        </motion.div>
      </section>

      {/* Stats Section */}
      <section
        ref={statsRef}
        className="py-20 md:py-32 bg-white relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(59,130,246,0.05),transparent_70%)]" />

        <div className="container px-4 md:px-6 relative">
          <div className="max-w-5xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: statsInView ? 1 : 0, y: statsInView ? 0 : 50 }}
              transition={{ duration: 0.8 }}
              className="text-left mb-12"
            >
              <p className="text-xs font-bold tracking-[0.2em] text-blue-600 uppercase mb-6">
                Our Impact
              </p>
              <h2 className="text-4xl md:text-5xl lg:text-6xl font-light mb-6 text-gray-900 leading-tight">
                Every number tells a story of <br className="hidden md:block" />innovation, dedication, and <br className="hidden md:block" />transformative success.
              </h2>
            </motion.div>

            <div className="flex flex-wrap md:justify-end gap-4 md:gap-6">
              {stats.map((stat, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: statsInView ? 1 : 0, y: statsInView ? 0 : 50 }}
                  transition={{ duration: 0.8, delay: index * 0.1 }}
                  className="w-[calc(50%-0.5rem)] md:w-[200px] group"
                >
                  <Card className="h-full border border-gray-100 bg-white shadow-xl hover:shadow-2xl transition-all duration-500 overflow-hidden rounded-none hover:-translate-y-2 p-6 md:p-8">
                    <CardContent className="p-0 w-full">
                      <AnimatedCounter value={stat.value} label={stat.label} />
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Journey Timeline */}
      <section
        ref={journeyRef}
        className="py-20 md:py-32 bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,rgba(147,51,234,0.3),transparent_50%)]" />

        <div className="container px-4 md:px-6 relative">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: journeyInView ? 1 : 0, y: journeyInView ? 0 : 50 }}
            transition={{ duration: 0.8 }}
            className="text-center mb-20"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-6 bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
              Our Journey Through Time
            </h2>
            <p className="text-xl text-gray-300 max-w-2xl mx-auto">
              From humble beginnings to industry leadership - every milestone shaped our vision
            </p>
          </motion.div>

          <div className="relative max-w-6xl mx-auto">
            {/* Timeline line */}
            <motion.div
              className="absolute left-4 md:left-1/2 top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary via-purple-500 to-pink-500 transform md:-translate-x-1/2"
              initial={{ height: 0 }}
              animate={{ height: journeyInView ? "100%" : 0 }}
              transition={{ duration: 2, ease: "easeInOut" }}
            />

            {journey.map((item, index) => (
              <motion.div
                key={index}
                className={cn(
                  "relative flex flex-col md:flex-row items-start md:items-center mb-12 last:mb-0 pl-10 md:pl-0",
                  index % 2 === 0 ? "md:flex-row" : "md:flex-row-reverse"
                )}
                initial={{ opacity: 0, x: index % 2 === 0 ? -50 : 50 }}
                animate={{
                  opacity: journeyInView ? 1 : 0,
                  x: journeyInView ? 0 : index % 2 === 0 ? -50 : 50,
                }}
                transition={{ duration: 0.8, delay: index * 0.2 }}
              >
                <div
                  className={cn(
                    "w-full md:w-5/12",
                    index % 2 === 0 ? "md:text-right md:pr-8" : "md:text-left md:pl-8"
                  )}
                >
                  <Card className="bg-white/10 backdrop-blur-md border-white/20 hover:bg-white/20 transition-all duration-500 group">
                    <CardContent className="p-6">
                      <div
                        className={cn(
                          "flex items-center gap-3 mb-3",
                          index % 2 === 0 ? "justify-end" : "justify-start"
                        )}
                      >
                        <motion.div
                          className={cn(
                            "size-10 rounded-full bg-gradient-to-r flex items-center justify-center text-white",
                            item.color
                          )}
                          whileHover={{ scale: 1.2, rotate: 360 }}
                          transition={{ duration: 0.3 }}
                        >
                          {item.icon}
                        </motion.div>
                        <span className="text-2xl font-bold text-white">{item.year}</span>
                      </div>
                      <h3 className="text-xl font-bold text-white mb-2">{item.title}</h3>
                      <p className="text-gray-300">{item.description}</p>
                    </CardContent>
                  </Card>
                </div>

                {/* Timeline dot */}
                <motion.div
                  className="absolute left-0 md:left-1/2 transform md:-translate-x-1/2 size-6 rounded-full bg-white shadow-lg z-10"
                  initial={{ scale: 0 }}
                  animate={{ scale: journeyInView ? 1 : 0 }}
                  transition={{ duration: 0.5, delay: index * 0.2 + 0.5 }}
                  whileHover={{ scale: 1.5 }}
                >
                  <motion.div
                    className="size-full rounded-full bg-gradient-to-r from-primary to-purple-500"
                    animate={{ rotate: 360 }}
                    transition={{
                      duration: 2,
                      repeat: Number.POSITIVE_INFINITY,
                      ease: "linear",
                    }}
                  />
                </motion.div>
              </motion.div>
            ))}
          </div>




        </div>
      </section>

      {/* Mission & Vision Section */}
      <section className="py-20 md:py-32 bg-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(59,130,246,0.05),transparent_70%)]" />

        <div className="container px-4 md:px-6 relative">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="text-center md:text-left mb-16"
          >
            <p className="text-xs font-bold tracking-[0.2em] text-blue-600 uppercase mb-6">
              Our Purpose
            </p>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-light mb-6 text-gray-900 max-w-4xl leading-tight">
              Guiding principles that shape our journey and define our future.
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-8 max-w-6xl mx-auto">
            {/* Mission Card */}
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="group"
            >
              <Card className="h-full border border-gray-100 bg-white shadow-xl hover:shadow-2xl transition-all duration-500 overflow-hidden rounded-none hover:-translate-y-2">
                <div
                  className="relative h-48 overflow-hidden bg-cover bg-center"
                  style={{ backgroundImage: "url('/mission.png')" }}
                >
                  <div className="absolute inset-0 bg-black/10 group-hover:bg-black/0 transition-colors duration-500" />
                </div>
                <CardContent className="p-8">
                  <h3 className="text-3xl font-bold mb-4 text-gray-900">Our Mission</h3>
                  <p className="text-gray-600 text-lg leading-relaxed">
                    To empower businesses worldwide with innovative, cutting-edge software solutions that drive digital transformation and unlock new possibilities. We are committed to delivering excellence through creativity, technical expertise, and a deep understanding of our clients' needs.
                  </p>
                </CardContent>
              </Card>
            </motion.div>

            {/* Vision Card */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="group"
            >
              <Card className="h-full border border-gray-100 bg-white shadow-xl hover:shadow-2xl transition-all duration-500 overflow-hidden rounded-none hover:-translate-y-2">
                <div
                  className="relative h-48 overflow-hidden bg-cover bg-center"
                  style={{ backgroundImage: "url('/vision.png')" }}
                >
                  <div className="absolute inset-0 bg-black/10 group-hover:bg-black/0 transition-colors duration-500" />
                </div>
                <CardContent className="p-8">
                  <h3 className="text-3xl font-bold mb-4 text-gray-900">Our Vision</h3>
                  <p className="text-gray-600 text-lg leading-relaxed">
                    To be a global leader in AI-powered software development, recognized for our innovation, integrity, and impact. We envision a future where technology seamlessly integrates with human potential, creating solutions that inspire progress and transform industries worldwide.
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section
        ref={valuesRef}
        className="py-20 md:py-32 bg-[#040f25] relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_50%,rgba(59,130,246,0.05),transparent_50%)]" />

        <div className="container px-4 md:px-6 relative">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: valuesInView ? 1 : 0, y: valuesInView ? 0 : 50 }}
            transition={{ duration: 0.8 }}
            className="text-center md:text-left mb-16"
          >
            <p className="text-xs font-bold tracking-[0.2em] text-gray-400 uppercase mb-6">
              Core Values
            </p>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-light mb-6 text-white max-w-4xl leading-tight">
              What drives us forward every single day.
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-0">
            {values.map((value, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: valuesInView ? 1 : 0, y: valuesInView ? 0 : 50 }}
                transition={{ duration: 0.8, delay: value.delay }}
                className="group"
              >
                <div className="flex flex-col h-full cursor-pointer w-full bg-transparent hover:bg-white transition-colors duration-500 p-5 md:p-6 group">
                  <div className="relative h-48 md:h-56 overflow-hidden flex-shrink-0 mb-6">
                    <motion.div
                      className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                      style={{ backgroundImage: `url(${value.image})` }}
                      transition={{ duration: 0.5 }}
                    />
                    <div className="absolute inset-0 bg-black/10 group-hover:bg-black/0 transition-colors duration-500 pointer-events-none" />
                  </div>

                  <div className="flex flex-col flex-grow">
                    <h3 className="text-xl font-bold text-white group-hover:text-gray-900 transition-colors duration-500 mb-4 flex items-center">
                      {value.title}
                      <ChevronRight className="ml-2 size-5 transition-all duration-300 group-hover:translate-x-1 text-white group-hover:text-blue-600 opacity-0 group-hover:opacity-100" />
                    </h3>
                    <p className="text-gray-400 group-hover:text-gray-600 transition-colors duration-500 leading-relaxed text-sm md:text-base">
                      {value.description}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Founder's Vision Section */}
      <section className="py-24 relative bg-white border-y border-gray-200 overflow-hidden">
        <div className="container px-4 md:px-6 relative z-10 max-w-[1400px] mx-auto">
          <div className="flex flex-col md:flex-row-reverse gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.8 }}
              className="w-full md:w-1/3 flex justify-center"
            >
              <div className="w-64 h-64 md:w-80 md:h-80 rounded-full overflow-hidden border border-slate-100 shadow-xl shadow-slate-200/40 relative group bg-slate-50">
                <div className="absolute inset-0 bg-blue-900/10 group-hover:bg-transparent transition-colors duration-500 z-20 pointer-events-none"></div>
                <AnimatePresence mode="wait">
                  <motion.img
                    key={currentFounderIndex}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    src={founderImageUrl}
                    alt="Founder's Vision"
                    className="absolute inset-0 w-full h-full object-cover transition-all duration-700 z-10"
                  />
                </AnimatePresence>
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.8, staggerChildren: 0.2 }}
              className="w-full md:w-2/3 space-y-8 text-center md:text-left"
            >
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                className="text-xs font-bold tracking-[0.2em] text-blue-600 uppercase"
              >
                Executive Leadership
              </motion.p>
              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                className="text-4xl md:text-5xl lg:text-6xl font-light text-gray-900 leading-[1.1]"
              >
                Founder's Vision
              </motion.h2>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                className="relative"
              >
                <p className="text-xl md:text-2xl text-gray-600 font-light leading-relaxed tracking-wide italic pb-8 border-b border-gray-200">
                  "We built DiracAI not just to engineer software, but to pioneer the future of enterprise intelligence. Our mission has always been simple: to be the most trusted partner for businesses looking to accelerate their strategic growth through transformative artificial intelligence and scalable digital infrastructure. Trust is the foundation of every solution we build."
                </p>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
              >
                <div className="text-2xl font-light text-gray-900 mb-1">Founder Board</div>
                <div className="text-[10px] font-bold uppercase tracking-[0.3em] text-blue-600">DiracAI</div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Expertise Section */}
      <section
        ref={expertiseRef}
        className="py-20 md:py-32 bg-[#040f25] relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(99,102,241,0.15),transparent_50%)] pointer-events-none" />

        <div className="container px-4 md:px-6 relative z-10 max-w-[1400px] mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: expertiseInView ? 1 : 0, y: expertiseInView ? 0 : 50 }}
            transition={{ duration: 0.8 }}
            className="text-center md:text-left mb-16"
          >
            <p className="text-xs font-bold tracking-[0.2em] text-gray-400 uppercase mb-6">
              How We Help Clients
            </p>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-light mb-6 text-white max-w-3xl leading-tight">
              Let's turn your AI ambitions into your next big advantage.
            </h2>
          </motion.div>

          {/* Dynamic Services Grid (Max 4) */}
          <div className="flex flex-wrap justify-center gap-0 relative z-10">
            {aboutServices.map((service, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: expertiseInView ? 1 : 0, y: expertiseInView ? 0 : 50 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="group flex flex-col w-full md:w-[calc(50%-12px)] lg:w-[calc(25%-18px)]"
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
                        <ChevronRight className="ml-2 size-5 transition-all duration-300 group-hover:translate-x-1 text-white group-hover:text-blue-600 opacity-0 group-hover:opacity-100" />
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
              Trusted & Certified
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl">
              Our commitment to excellence is recognized by leading industry bodies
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

      {/* CTA Section */}
      <section className="w-full py-24 md:py-32 relative overflow-hidden bg-[#245091] text-white border-t border-[#245091]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.1),transparent_60%)] pointer-events-none" />

        <div className="container px-4 md:px-6 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="text-center max-w-4xl mx-auto"
          >
            <p className="text-xs font-bold tracking-[0.2em] text-black/80 uppercase mb-6">
              Let's Connect
            </p>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-light mb-6 text-white leading-tight">
              Ready to Transform Your Vision?
            </h2>

            <motion.p
              className="text-lg md:text-xl text-blue-50 mb-12 leading-relaxed"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.2 }}
            >
              Let's collaborate to turn your boldest ideas into groundbreaking digital realities. The future of
              innovation starts with a conversation.
            </motion.p>

            <motion.div
              className="flex flex-col sm:flex-row gap-4 justify-center items-center"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.4 }}
            >
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="w-full sm:w-auto">
                <Link href="/projects" className="block">
                  <Button
                    size="lg"
                    className="w-full sm:w-auto rounded-full px-8 py-6 text-base font-semibold bg-white text-blue-600 hover:bg-gray-100 shadow-xl border border-white"
                  >
                    Start Your Project
                    <Rocket className="ml-2 size-4" />
                  </Button>
                </Link>
              </motion.div>

              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="w-full sm:w-auto">
                <Link href="/" className="block">
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full sm:w-auto rounded-full px-8 py-6 text-base font-semibold border-2 border-white text-white bg-transparent hover:bg-white/10 transition-all duration-300"
                  >
                    Explore Our Work
                    <ArrowRight className="ml-2 size-4" />
                  </Button>
                </Link>
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Footer - Keep original */}
      <footer className="w-full border-t bg-background/95 backdrop-blur-sm relative z-20">
        <div className="container px-4 py-10 md:px-6 lg:py-16">
          <div className="grid gap-8 lg:grid-cols-4">
            {/* Company Info */}
            <div className="lg:col-span-1">
              <div className="flex items-center gap-2 font-bold mb-4">
                <img
                  src="/logo.png"
                  alt="DiracAI Logo"
                  className="size-8 rounded-lg object-cover"
                />
                <span>DiracAI</span>
              </div>
              <p className="text-sm text-muted-foreground mb-6">
                Our insights to your inbox
              </p>
              <div className="flex gap-2">
                <input
                  type="email"
                  placeholder="Your Email..."
                  className="flex-1 px-3 py-2 text-sm border border-border rounded-md bg-background"
                />
                <Button size="sm">Send</Button>
              </div>
            </div>

            {/* Our Company */}
            <div>
              <h4 className="text-sm font-bold mb-4">Our Company</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link
                    href="/about"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    About DiracAI
                  </Link>
                </li>
                <li>
                  <Link
                    href="/blog"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Blog
                  </Link>
                </li>
                <li>
                  <Link
                    href="/team"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Career
                  </Link>

                </li>
                <li>
                  <Link
                    href="/contact"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link
                    href="/holidays"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Holidays
                  </Link>
                </li>
                <li>
                  <Link
                    href="/privacy-policy"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/terms-and-conditions"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Terms & Conditions
                  </Link>
                </li>
                <li>
                  <Link
                    href="/refund-policy"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Refund & Returns Policy
                  </Link>
                </li>

              </ul>
            </div>

            {/* Our Products */}
            <div>
              <h4 className="text-sm font-bold mb-4">Our Products</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link
                    href="#"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    DashoApp
                  </Link>
                </li>
                <li>
                  <Link
                    href="#"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Learning Management System
                  </Link>
                </li>
                <li>
                  <Link
                    href="#"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Institute Management System
                  </Link>
                </li>
                <li>
                  <Link
                    href="#"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Exam Management System
                  </Link>
                </li>
              </ul>
            </div>

            {/* Our Services */}
            <div>
              <h4 className="text-sm font-bold mb-4">Our Services</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link
                    href="/it-services"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Custom Web Development
                  </Link>
                </li>
                <li>
                  <Link
                    href="/it-services"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Mobile Development
                  </Link>
                </li>
                <li>
                  <Link
                    href="/digital-marketing"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Digital Marketing Services
                  </Link>
                </li>
                <li>
                  <Link
                    href="/it-services"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Database Management
                  </Link>
                </li>
                <li>
                  <Link
                    href="/it-services"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    EdTech Platform Development
                  </Link>
                </li>
                <li>
                  <Link
                    href="/it-services"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Data Analytics Solutions
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Contact Info */}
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

          {/* Copyright */}
          <div className="flex flex-col gap-4 sm:flex-row justify-between items-center border-t border-border/40 pt-8 mt-8">
            <p className="text-xs text-muted-foreground">
              © 2024 DiracAI. All Rights Reserved.
            </p>
            <div className="flex gap-4">
              <Link
                href="#"
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                Refund Policy
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
