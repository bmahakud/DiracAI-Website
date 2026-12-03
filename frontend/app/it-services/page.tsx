"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowRight, MapPin, Phone, Mail, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useState, useEffect } from "react";
import { API_URL } from "@/lib/config";
import { resolveMediaUrl } from "@/lib/media";

type Service = {
  id: string;
  title: string;
  description: string;
  image: string;
  features: string[];
  long_description: string;
  benefits: string[];
  technologies: string[];
  developers: number[];
  demo_video_url: string;
  status: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export default function ITServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        ease: [0.16, 1, 0.3, 1] as [number, number, number, number],
      },
    },
  };

  // Fetch services from API
  useEffect(() => {
    const fetchServices = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const response = await fetch(`${API_URL}/api/services/`);

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        // Filter active services and sort by sort_order
        const activeServices = data
          .filter((service: Service) => service.status === 'active')
          .sort((a: Service, b: Service) => a.sort_order - b.sort_order);

        setServices(activeServices);
      } catch (error) {
        console.error("Error fetching services:", error);
        const message = error instanceof Error ? error.message : String(error);
        setError(`Failed to load services: ${message}`);
        setServices([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchServices();
  }, []);

  const slugifyTitle = (title: string) =>
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

  const getImageUrl = (imagePath?: string | null, fallback = "/placeholder.svg") =>
    resolveMediaUrl(imagePath, fallback);

  // Generate slug from service ID and title
  const generateServiceSlug = (id: string, title: string) => {
    const titleSlug = slugifyTitle(title);
    const isNumericId = /^\d+$/.test(id);
    return isNumericId ? `${id}-${titleSlug}` : id;
  };

  return (
    <div className="flex min-h-[100dvh] flex-col">
      {/* Hero Section */}
      <section className="relative w-full min-h-[60vh] md:min-h-[70vh] flex items-center justify-start overflow-hidden bg-black">
        {/* Background Image */}
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-[url('/hero%20background%20photos/it-services.png')] bg-cover bg-center bg-no-repeat" />
          <div className="absolute inset-0 bg-black/60" />
        </div>

        <div className="container px-4 md:px-6 relative z-10 pt-20">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: "easeOut" }}
            className="text-left max-w-3xl"
          >

            <h1 className="text-5xl md:text-6xl lg:text-7xl font-light mb-8 text-white leading-tight">
              Technology Services
            </h1>
            <p className="text-xl md:text-2xl text-gray-200 mb-6 leading-relaxed">
              Tailored services for a competitive digital landscape.            </p>
            <p className="text-lg text-gray-300 leading-relaxed">
              Delivering intelligent digital services across Artificial Intelligence, Software Development, Cloud Technologies, Data Analytics, and Enterprise IT to accelerate business growth.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Services Grid Section */}
      <section className="relative w-full py-20 md:py-32 bg-white overflow-hidden">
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
              Our Expertise
            </p>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-light mb-6 text-gray-900 max-w-4xl leading-tight">
              Innovative solutions, exceptional services, and lasting business value.
            </h2>
          </motion.div>
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <Loader2 className="size-12 animate-spin text-primary mb-4" />
              <p className="text-muted-foreground">Loading our services...</p>
            </div>
          ) : error ? (
            <div className="text-center py-20">
              <div className="text-red-500 mb-4">{error}</div>
              <Button onClick={() => window.location.reload()}>
                Try Again
              </Button>
            </div>
          ) : services.length === 0 ? (
            <div className="text-center py-20">
              <h3 className="text-xl font-semibold mb-2">No Services Available</h3>
              <p className="text-muted-foreground">We're currently updating our services.</p>
            </div>
          ) : (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="grid gap-8 md:grid-cols-2 lg:grid-cols-3"
            >
              {services.map((service, i) => (
                <motion.div
                  key={service.id}
                  variants={itemVariants}
                  whileHover={{ y: -10 }}
                  className="group"
                >
                  <div className="flex flex-col h-full bg-transparent hover:bg-white hover:shadow-2xl transition-all duration-500 cursor-pointer p-5 md:p-6 group">
                    <div className="relative h-48 md:h-52 overflow-hidden flex-shrink-0 mb-5 bg-slate-100">
                      <img
                        src={getImageUrl(service.image, "/placeholder.svg")}
                        alt={service.title}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none" />
                    </div>

                    <div className="flex flex-col flex-grow">
                      <h3 className="text-xl font-bold mb-3 text-gray-900 flex items-center">
                        {service.title}
                      </h3>
                      <p className="text-muted-foreground mb-4 line-clamp-3">
                        {service.description}
                      </p>
                      <div className="space-y-2 mb-4">
                        {service.features.slice(0, 2).map((feature, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <div className="size-2 rounded-full bg-primary"></div>
                            <span className="text-sm text-muted-foreground">
                              {feature}
                            </span>
                          </div>
                        ))}
                        {service.features.length > 2 && (
                          <div className="flex items-center gap-2">
                            <div className="size-2 rounded-full bg-primary"></div>
                            <span className="text-sm text-muted-foreground">
                              And {service.features.length - 2} more...
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="mt-auto pt-4">
                        <Link
                          href={`/it-services/${generateServiceSlug(service.id, service.title)}`}
                          className="inline-flex items-center justify-center rounded-full text-sm font-medium transition-colors border border-gray-200 bg-transparent shadow-sm group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary h-9 px-4 py-2 w-max"
                        >
                          Learn More
                          <ArrowRight className="ml-2 size-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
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
  );
}