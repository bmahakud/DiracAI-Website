"use client"
import { API_URL } from '@/lib/config';
import { resolveMediaUrl } from '@/lib/media';
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import { motion, useScroll, useTransform, useSpring, useInView } from "framer-motion"
import { Github, Linkedin, Twitter, Mail, Crown, Star, Users, Phone, MapPin, Calendar, Award, Heart, ChevronRight, Rocket, Globe } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useRef, useState, useEffect } from "react"
import Link from "next/link";
import Image from "next/image";
import TeamModal from "./teammodel";
import { generateSlug } from "@/lib/team";

const CounterAnimation = ({ end, duration = 2000 }: { end: number; duration?: number }) => {
  const [count, setCount] = useState(0)
  const ref = useRef<HTMLSpanElement>(null)
  const isInView = useInView(ref, { once: true })

  useEffect(() => {
    if (isInView) {
      let startTime: number
      const animate = (currentTime: number) => {
        if (!startTime) startTime = currentTime
        const progress = Math.min((currentTime - startTime) / duration, 1)
        setCount(Math.floor(progress * end))
        if (progress < 1) {
          requestAnimationFrame(animate)
        }
      }
      requestAnimationFrame(animate)
    }
  }, [isInView, end, duration])

  return <span ref={ref}>{count}</span>
}


export default function TeamPage() {
  const [founders, setFounders] = useState<any[]>([]);
  const [executives, setExecutives] = useState<any[]>([]);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [alumniMembers, setAlumniMembers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMember, setSelectedMember] = useState<any>(null)
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const [projects, setProjects] = useState<Array<{ client?: string | null }>>([]);
  const [loading, setLoading] = useState(true);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  })

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  })

  // Function to extract year from date
  const getYearFromDate = (dateString: string) => {
    if (!dateString) return "2024";
    try {
      const date = new Date(dateString);
      return date.getFullYear().toString();
    } catch (error) {
      // If it's already just a year, return it
      if (/^\d{4}$/.test(dateString)) {
        return dateString;
      }
      return "2024";
    }
  };

  // Function to sort by join date (earliest first)
  const sortByJoinDate = (members: any[]) => {
    return [...members].sort((a, b) => {
      const dateA = a.joinDate ? new Date(a.joinDate).getTime() : new Date().getTime();
      const dateB = b.joinDate ? new Date(b.joinDate).getTime() : new Date().getTime();
      return dateA - dateB; // Ascending order (earliest first)
    });
  };

  // Fetch team data with member_type filtering
  useEffect(() => {
    const fetchTeamData = async () => {
      try {
        setIsLoading(true);
        setError(null);
        console.log("Fetching team data from:", `${API_URL}/api/team/`);

        const response = await fetch(`${API_URL}/api/team/`);

        console.log("Response status:", response.status);
        console.log("Response ok:", response.ok);

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        console.log("Raw API response:", data);

        // Check if data is an array
        if (!Array.isArray(data)) {
          throw new Error("API response is not an array");
        }

        // Let's see what member_type values actually exist
        const allMemberTypes = data.map((member: any) => member.member_type);
        console.log("All member_type values in data:", [...new Set(allMemberTypes)]);

        // Validate and transform data based on member_type
        const processMember = (member: any) => ({
          ...member,
          image: resolveMediaUrl(member?.image),
          bio: member.bio || "Team member at DiracAI",
          skills: member.skills || [],
          department: member.department || "General",
          location: member.location || "Bhubaneswar, India",
          joinDate: member.joinDate || "2024",  // Convert to year only
          achievements: member.achievements || [],
          experience: member.experience || "",
          education: member.education || "",
          linkedin_url: member.linkedin_url || "",
          social: member.social || {
            linkedin: "#",
            twitter: "#",
            github: "#",
            email: "#"
          }
        });

        // Filter by member_type and status, then sort by join date
        const foundersData = sortByJoinDate(
          data
            .filter((member: any) => member.member_type === 'founder' && member.status === 'Active')
            .map(processMember)
        );

        const executivesData = sortByJoinDate(
          data
            .filter((member: any) => member.member_type === 'executive' && member.status === 'Active')
            .map(processMember)
        );

        const employeesData = sortByJoinDate(
          data
            .filter((member: any) => member.member_type === 'employee' && member.status === 'Active')
            .map(processMember)
        );

        const alumniData = data
          .filter((member: any) => member.status === 'Alumni')
          .map(member => ({
            ...processMember(member),
            bio: member.bio || "Former team member at DiracAI"
          }));

        console.log("Founders (sorted):", foundersData);
        console.log("Executives (sorted):", executivesData);
        console.log("Employees (sorted):", employeesData);
        console.log("Alumni:", alumniData);

        setFounders(foundersData);
        setExecutives(executivesData);
        setTeamMembers(employeesData);
        setAlumniMembers(alumniData);
      } catch (error) {
        console.error("Error fetching team data:", error);
        const message = error instanceof Error ? error.message : String(error);
        setError(`Failed to load team data: ${message}`);
        setFounders([]);
        setExecutives([]);
        setTeamMembers([]);
        setAlumniMembers([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchTeamData();
  }, []);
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



  const parallaxY = useTransform(smoothProgress, [0, 1], [0, -100])
  const parallaxY2 = useTransform(smoothProgress, [0, 1], [0, -200])
  const scaleProgress = useTransform(smoothProgress, [0, 0.5], [1, 1.1])

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 50, scale: 0.9 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
    },
  }
  const teammember = teamMembers.length + executives.length + founders.length
  console.log("Total team members:", teammember);



  return (
    <div ref={containerRef} className="flex min-h-[100dvh] flex-col relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="fixed inset-0 pointer-events-none">
        <motion.div
          style={{ y: parallaxY }}
          className="absolute top-20 left-10 w-32 h-32 bg-gradient-to-br from-primary/20 to-blue-500/20 rounded-full blur-xl"
        />
        <motion.div
          style={{ y: parallaxY2 }}
          className="absolute top-40 right-20 w-24 h-24 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-full blur-xl"
        />
        <motion.div
          style={{ y: parallaxY }}
          className="absolute bottom-40 left-1/4 w-40 h-40 bg-gradient-to-br from-cyan-500/20 to-blue-500/20 rounded-full blur-xl"
        />
      </div>

      {/* Scroll Progress Indicator */}
      <motion.div
        className="fixed top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-blue-500 to-purple-500 transform-gpu z-50"
        style={{ scaleX: smoothProgress, transformOrigin: "0%" }}
      />

      {/* Floating Particles */}
      <div className="fixed inset-0 pointer-events-none">
        {[...Array(15)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 bg-primary/30 rounded-full"
            animate={{
              x: [0, 100, 0],
              y: [0, -100, 0],
              opacity: [0.3, 0.8, 0.3],
            }}
            transition={{
              duration: 10 + i * 2,
              repeat: Number.POSITIVE_INFINITY,
              ease: "linear",
            }}
            style={{
              left: `${10 + ((i * 6) % 80)}%`,
              top: `${20 + ((i * 8) % 60)}%`,
            }}
          />
        ))}
      </div>

      {/* Hero Section */}
      <section className="relative w-full min-h-[60vh] md:min-h-[80vh] flex flex-col justify-center overflow-hidden bg-black pt-20">
        {/* Background Image */}
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-[url('/hero%20background%20photos/team.png')] bg-cover bg-center bg-no-repeat" />
          <div className="absolute inset-0 bg-black/70" />
        </div>

        <div className="container px-4 md:px-6 relative z-10 py-20 flex flex-col h-full justify-center">
          <motion.div
            initial={{ opacity: 0, y: 34 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: "easeOut" }}
            className="text-left max-w-4xl w-full"
          >
            <p className="text-xs font-bold tracking-[0.2em] text-blue-400 uppercase mb-6 flex items-center gap-2">
              Our People
            </p>

            <h1 className="text-5xl md:text-6xl lg:text-7xl font-light mb-8 text-white leading-tight">
              Meet the Minds <br />
              <span className="block sm:inline bg-gradient-to-r from-blue-400 to-blue-600 bg-clip-text text-transparent">
                Building Tomorrow's Intelligence
              </span>
            </h1>

            <p className="text-xl md:text-2xl text-gray-200 mb-12 leading-relaxed max-w-3xl">
              We are researchers, engineers, designers and innovators creating enterprise AI products that transform businesses.
            </p>
          </motion.div>

          {/* Stats Cards Row */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.8 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl mb-8 md:mb-12"
          >
            {[
              { label: "Projects Completed", value: projects.length, suffix: "+" },
              { label: "Team Members", value: teamMembers.length + executives.length + founders.length, suffix: "+" },
              { label: "Years of Excellence", value: 4, suffix: "+" },
              { label: "Countries", value: 3, suffix: "+" },
            ].map((stat, i) => (
              <div key={i} className="text-left">
                <div className="text-3xl font-bold text-white mb-1">

                </div>
                <div>
                  <div className="text-2xl font-bold text-white mb-1 flex items-baseline">
                    <CounterAnimation end={stat.value} />
                    <span>{stat.suffix}</span>
                  </div>
                  <div className="text-xs font-medium text-gray-300 uppercase tracking-wider">{stat.label}</div>
                </div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Founders Section */}
      <section className="w-full py-16 relative">
        <div className="absolute inset-0 bg-gradient-to-br from-background via-blue-50/30 to-purple-50/20" />
        <div className="container px-4 md:px-6 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="text-left mb-12"
          >
            <p className="text-xs font-bold tracking-[0.2em] text-[#245091] uppercase mb-4">
              Visionaries
            </p>
            <h2 className="text-4xl md:text-5xl font-light text-gray-900 leading-tight mb-6">
              Meet Our Founders
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl">
              The driving force behind DiracAI's journey, leading innovation and transforming bold ideas into real-world AI solutions.
            </p>
          </motion.div>

          {/* Founders Loading/Empty States */}
          {isLoading ? (
            <div className="text-center py-20">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              <p className="mt-4 text-muted-foreground">Loading visionary leaders...</p>
            </div>
          ) : founders.length === 0 ? (
            <div className="text-center py-20">
              <Crown className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No Visionary Leaders Found</h3>
              <p className="text-muted-foreground">We're currently updating our leadership information.</p>
            </div>
          ) : (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="flex flex-wrap justify-center gap-10 max-w-7xl mx-auto"
            >
              {founders.map((member, i) => (
                <motion.div
                  key={i}
                  variants={itemVariants}
                  className="group relative flex flex-col w-full sm:w-[calc(50%-1.25rem)] lg:w-[calc(33.333%-1.66rem)] max-w-[400px]"
                >
                  <Link href={`/team/${generateSlug(member.name)}`} className="h-full flex flex-col">
                    <Card className="h-full flex flex-col overflow-hidden border-0 bg-transparent shadow-none group-hover:bg-white group-hover:shadow-2xl transition-all duration-500 rounded-none cursor-pointer">

                      <div className="relative h-72 overflow-hidden flex-shrink-0">
                        <div
                          className="relative w-full h-full transition-transform duration-700 ease-out group-hover:scale-110"
                        >
                          <Image
                            src={member.image || "/placeholder.svg"}
                            alt={member.name}
                            fill
                            className="object-cover object-top bg-white"
                            sizes="(max-width: 768px) 100vw, 50vw"
                            loading="lazy"
                          />
                        </div>
                        <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-black/20 to-transparent pointer-events-none" />

                        {/* LinkedIn Logo (Top Left of Photo) */}
                        {member.linkedin_url && (
                          <div className="absolute top-4 left-4 z-10">
                            <motion.div whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.9 }}>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="w-10 h-10 rounded-full bg-white/90 shadow-md hover:bg-[#0077b5] hover:text-white text-[#0077b5] border border-white/20 transition-all duration-300 flex items-center justify-center backdrop-blur-sm"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  window.open(member.linkedin_url, '_blank');
                                }}
                              >
                                <Linkedin className="w-5 h-5" />
                              </Button>
                            </motion.div>
                          </div>
                        )}
                      </div>

                      <CardContent className="p-6 flex flex-col items-center justify-center text-center flex-grow bg-transparent">
                        <h3 className="text-xl md:text-2xl font-bold text-slate-900 mb-1">{member.name}</h3>
                        <p className="text-[#245091] font-semibold text-sm md:text-base">{member.role}</p>
                      </CardContent>
                    </Card>
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          )}
        </div>
      </section>

      {/* Executive Leadership Section */}
      <section className="w-full py-16 relative">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 via-purple-50/30 to-background" />
        <div className="container px-4 md:px-6 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="text-left mb-12"
          >
            <p className="text-xs font-bold tracking-[0.2em] text-[#245091] uppercase mb-4">
              Leadership
            </p>
            <h2 className="text-4xl md:text-5xl font-light text-gray-900 leading-tight mb-6">
              Executive Leadership
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl">
              Strategic leaders driving operational excellence and innovation across all departments
            </p>
          </motion.div>

          {/* Executives Loading/Empty States */}
          {isLoading ? (
            <div className="text-center py-20">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              <p className="mt-4 text-muted-foreground">Loading executive leadership...</p>
            </div>
          ) : executives.length === 0 ? (
            <div className="text-center py-20">
              <Star className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No Executive Leadership Found</h3>
              <p className="text-muted-foreground">We're currently updating our executive team information.</p>
            </div>
          ) : (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="flex flex-wrap justify-center gap-4 md:gap-8"
            >
              {executives.map((member, i) => (
                <motion.div
                  key={i}
                  variants={itemVariants}
                  className="group relative flex flex-col w-[calc(50%-0.5rem)] sm:w-[calc(50%-1rem)] lg:w-[calc(33.333%-1.33rem)] max-w-[350px]"
                >
                  <Link href={`/team/${generateSlug(member.name)}`} className="h-full flex flex-col">
                    <Card className="h-full flex flex-col overflow-hidden border-0 bg-transparent shadow-none group-hover:bg-white group-hover:shadow-2xl transition-all duration-500 rounded-none cursor-pointer">
                      <div className="relative h-48 md:h-72 overflow-hidden flex-shrink-0">
                        <div
                          className="relative w-full h-full transition-transform duration-700 ease-out group-hover:scale-110"
                        >
                          <Image
                            src={member.image || "/placeholder.svg"}
                            alt={member.name}
                            fill
                            className="object-cover object-top"
                            sizes="(max-width: 768px) 100vw, 50vw"
                            loading="lazy"
                          />
                        </div>
                        <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-black/20 to-transparent pointer-events-none" />

                        {/* LinkedIn Logo (Top Left of Photo) */}
                        {member.linkedin_url && (
                          <div className="absolute top-4 left-4 z-10">
                            <motion.div whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.9 }}>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="w-10 h-10 rounded-full bg-white/90 shadow-md hover:bg-[#0077b5] hover:text-white text-[#0077b5] border border-white/20 transition-all duration-300 flex items-center justify-center backdrop-blur-sm"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  window.open(member.linkedin_url, '_blank');
                                }}
                              >
                                <Linkedin className="w-5 h-5" />
                              </Button>
                            </motion.div>
                          </div>
                        )}
                      </div>

                      <CardContent className="p-6 flex flex-col items-center justify-center text-center flex-grow bg-transparent">
                        <h3 className="text-xl md:text-2xl font-bold text-slate-900 mb-1">{member.name}</h3>
                        <p className="text-[#245091] font-semibold text-sm md:text-base">{member.role}</p>
                      </CardContent>
                    </Card>
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          )}
        </div>
      </section>

      {/* Team Members Section */}
      <section className="w-full py-16 relative">
        <div className="absolute inset-0 bg-gradient-to-br from-background via-blue-50/20 to-purple-50/10" />
        <div className="container px-4 md:px-6 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="text-left mb-12"
          >
            <p className="text-xs font-bold tracking-[0.2em] text-[#245091] uppercase mb-4">
              The Core
            </p>
            <h2 className="text-4xl md:text-5xl font-light text-gray-900 leading-tight mb-6">
              Our Amazing Team
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl">
              Talented professionals from around the world, united by passion and innovation
            </p>
          </motion.div>

          {/* Loading State */}
          {isLoading ? (
            <div className="text-center py-20">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              <p className="mt-4 text-muted-foreground">Loading team members...</p>
            </div>
          ) : error ? (
            <div className="text-center py-20 text-red-500">
              <p>{error}</p>
              <Button
                onClick={() => window.location.reload()}
                className="mt-4"
              >
                Retry
              </Button>
            </div>
          ) : teamMembers.length === 0 ? (
            <div className="text-center py-20">
              <Users className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No Team Members Found</h3>
              <p className="text-muted-foreground">We're currently updating our team information.</p>
            </div>
          ) : (
            /* Team Members Grid */
            <motion.div
              variants={containerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="grid gap-4 grid-cols-2 md:gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              {teamMembers.map((member, i) => (
                <motion.div
                  key={i}
                  variants={itemVariants}
                  className="group relative h-full flex flex-col"
                >
                  <Link href={`/team/${generateSlug(member.name)}`} className="h-full flex flex-col">
                    <Card className="h-full flex flex-col overflow-hidden border-0 bg-transparent shadow-none group-hover:bg-white group-hover:shadow-2xl transition-all duration-500 rounded-none cursor-pointer">
                      <div className="relative h-48 md:h-64 overflow-hidden flex-shrink-0">
                        <motion.div
                          className="relative w-full h-full"
                          whileHover={{ scale: 1.1 }}
                          transition={{ duration: 0.6 }}
                        >
                          <Image
                            src={member.image || "/placeholder.svg"}
                            alt={member.name}
                            fill
                            className="object-cover"
                            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
                            loading="lazy"
                          />
                        </motion.div>
                        <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-black/20 to-transparent" />

                        {/* LinkedIn Logo (Top Left of Photo) */}
                        {member.linkedin_url && (
                          <div className="absolute top-2 left-2 md:top-3 md:left-3 z-10">
                            <motion.div whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.9 }}>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="w-8 h-8 md:w-9 md:h-9 rounded-full bg-white/90 shadow-md hover:bg-[#0077b5] hover:text-white text-[#0077b5] border border-white/20 transition-all duration-300 flex items-center justify-center backdrop-blur-sm"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  window.open(member.linkedin_url, '_blank');
                                }}
                              >
                                <Linkedin className="w-4 h-4" />
                              </Button>
                            </motion.div>
                          </div>
                        )}
                      </div>

                      <CardContent className="p-4 md:p-6 flex flex-col items-center justify-center text-center flex-grow bg-transparent">
                        <h3 className="text-lg md:text-xl font-bold text-slate-900 mb-1">{member.name}</h3>
                        <p className="text-[#245091] font-semibold text-sm">{member.role}</p>
                      </CardContent>
                    </Card>
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          )}
        </div>
      </section>

      {/* Alumni Section */}
      <section className="w-full py-32 relative">
        <div className="absolute inset-0 bg-gradient-to-br from-muted/30 via-background to-muted/20" />
        <div className="container px-4 md:px-6 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="text-left mb-20"
          >
            <p className="text-xs font-bold tracking-[0.2em] text-[#245091] uppercase mb-4">
              Legacy
            </p>
            <h2 className="text-4xl md:text-5xl font-light text-gray-900 leading-tight mb-6">
              Our Alumni
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl">
              Valued contributors who helped shape our journey and continue to inspire us
            </p>
          </motion.div>

          {/* Alumni Loading/Empty States */}
          {isLoading ? (
            <div className="text-center py-10">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-muted-foreground mx-auto"></div>
            </div>
          ) : alumniMembers.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-muted-foreground">No alumni members to display.</p>
            </div>
          ) : (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="grid gap-4 grid-cols-2 md:gap-8 md:grid-cols-2 lg:grid-cols-3 max-w-4xl mx-auto"
            >
              {alumniMembers.map((member, i) => (
                <motion.div
                  key={i}
                  variants={itemVariants}
                  className="group relative"
                >
                  <Card className="h-full overflow-hidden border-0 bg-transparent shadow-none group-hover:bg-white group-hover:shadow-2xl transition-all duration-500 rounded-none opacity-80 cursor-pointer">
                    <div className="relative h-40 md:h-56 overflow-hidden">
                      <motion.div
                        className="relative w-full h-full"
                        whileHover={{ scale: 1.05 }}
                        transition={{ duration: 0.6 }}
                      >
                        <Image
                          src={member.image || "/placeholder.svg"}
                          alt={member.name}
                          fill
                          className="object-cover bg-white grayscale group-hover:grayscale-0 transition-all duration-500"
                          sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          loading="lazy"
                        />
                      </motion.div>
                      <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-black/10 to-transparent" />

                      {/* Alumni Badge */}
                      <div className="absolute top-2 right-2 md:top-4 md:right-4">
                        <Badge className="bg-muted text-muted-foreground text-xs">Alumni</Badge>
                      </div>

                      {/* Tenure */}
                      <div className="absolute bottom-2 left-2 md:bottom-4 md:left-4">
                        <div className="text-white text-xs bg-black/40 px-1 py-1 md:px-2 rounded-full backdrop-blur-sm">
                          {getYearFromDate(member.joinDate)} -
                        </div>
                      </div>
                    </div>

                    <CardContent className="p-3 md:p-6">
                      <div className="mb-2 md:mb-4">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-sm md:text-xl font-bold mb-1 text-muted-foreground">{member.name}</h3>
                          {member.linkedin_url && (
                            <motion.div whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.9 }} className="flex-shrink-0">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="w-5 h-5 md:w-7 md:h-7 rounded-full bg-primary/10 hover:bg-primary hover:text-white transition-all duration-300 flex items-center justify-center"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  window.open(member.linkedin_url, '_blank');
                                }}
                              >
                                <Linkedin className="w-2.5 h-2.5 md:w-3.5 h-3.5" />
                              </Button>
                            </motion.div>
                          )}
                        </div>
                        <p className="text-muted-foreground/80 font-semibold text-xs md:text-sm">{member.role}</p>
                        <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground/70">
                          <MapPin className="w-2 h-2 md:w-3 md:h-3" />
                          {member.location}
                        </div>
                      </div>

                      <p className="text-muted-foreground/70 text-xs md:text-sm mt-2">
                        <span className="font-medium"></span> {member.education || "Not specified"}
                      </p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </motion.div>
          )}
        </div>
      </section>

      {/* Call to Action Section */}
      <section className="w-full py-32 relative">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-blue-50/50 to-purple-50/30" />
        <div className="container px-4 md:px-6 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="text-center max-w-4xl mx-auto"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-6">
              Ready to{" "}
              <span className="bg-gradient-to-r from-primary to-blue-600 bg-clip-text text-transparent">
                Join Our Team?
              </span>
            </h2>
            <p className="text-xl text-muted-foreground mb-8 leading-relaxed">
              We're always looking for passionate individuals who want to make a difference in the world of AI and
              technology.
            </p>
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button
                size="lg"
                className="bg-gradient-to-r from-primary to-blue-600 hover:from-primary/90 hover:to-blue-600/90 text-white px-8 py-4 text-lg rounded-full shadow-xl"
              >
                View Open Positions
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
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

            {/* Our Company */}
            <div>
              <h4 className="text-sm font-bold mb-4">Our Company</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/about" className="text-muted-foreground hover:text-foreground transition-colors">
                    About DiracAI
                  </Link>
                </li>
                <li>
                  <Link href="/blog" className="text-muted-foreground hover:text-foreground transition-colors">
                    Blog
                  </Link>
                </li>
                <li>
                  <Link href="/team" className="text-muted-foreground hover:text-foreground transition-colors">
                    Career
                  </Link>
                </li>
                <li>
                  <Link href="/holidays" className="text-muted-foreground hover:text-foreground transition-colors">
                    Holidays
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="text-muted-foreground hover:text-foreground transition-colors">
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link href="/privacy-policy" className="text-muted-foreground hover:text-foreground transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms-of-service" className="text-muted-foreground hover:text-foreground transition-colors">
                    Terms & Conditions
                  </Link>
                </li>
                <li>
                  <Link href="/refund-policy" className="text-muted-foreground hover:text-foreground transition-colors">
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
                  <Link href="#" className="text-muted-foreground hover:text-foreground transition-colors">
                    DashoApp
                  </Link>
                </li>
                <li>
                  <Link href="#" className="text-muted-foreground hover:text-foreground transition-colors">
                    Learning Management System
                  </Link>
                </li>
                <li>
                  <Link href="#" className="text-muted-foreground hover:text-foreground transition-colors">
                    Institute Management System
                  </Link>
                </li>
                <li>
                  <Link href="#" className="text-muted-foreground hover:text-foreground transition-colors">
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
                  <Link href="/it-services" className="text-muted-foreground hover:text-foreground transition-colors">
                    Custom Web Development
                  </Link>
                </li>
                <li>
                  <Link href="/it-services" className="text-muted-foreground hover:text-foreground transition-colors">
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
                  <Link href="/it-services" className="text-muted-foreground hover:text-foreground transition-colors">
                    Database Management
                  </Link>
                </li>
                <li>
                  <Link href="/it-services" className="text-muted-foreground hover:text-foreground transition-colors">
                    EdTech Platform Development
                  </Link>
                </li>
                <li>
                  <Link href="/it-services" className="text-muted-foreground hover:text-foreground transition-colors">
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
            <p className="text-xs text-muted-foreground">© 2024 DiracAI. All Rights Reserved.</p>
            <div className="flex gap-4">
              <Link href="#" className="text-xs text-muted-foreground hover:text-foreground transition-colors">
                Refund Policy
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Team Member Modal */}
      <TeamModal
        member={selectedMember}
        isOpen={open}
        onClose={() => {
          setOpen(false)
          setSelectedMember(null)
        }}
      />
    </div>
  )
}