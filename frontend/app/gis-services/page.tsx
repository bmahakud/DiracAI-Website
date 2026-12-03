"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CircleCheck, Mail, MapPin, Phone } from "lucide-react";
import { API_URL } from "@/lib/config";
import { resolveMediaUrl } from "@/lib/media";
import { Button } from "@/components/ui/button";

type GISService = {
  id: string;
  slug?: string;
  title: string;
  description: string;
  image: string;
  features?: string[];
};

function GISServiceCard({
  service,
  imageUrl,
}: {
  service: GISService;
  imageUrl: string;
}) {
  const featureList = Array.isArray(service.features) ? service.features.slice(0, 3) : [];

  return (
    <article className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        <img
          src={imageUrl}
          alt={service.title}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
      </div>

      <div className="space-y-4 p-5">
        <div className="space-y-2">
          <h2 className="text-lg font-bold tracking-tight text-slate-900 line-clamp-2">
            {service.title}
          </h2>
          <p className="text-sm leading-6 text-slate-600 line-clamp-4">
            {service.description}
          </p>
        </div>

        {featureList.length > 0 && (
          <div className="space-y-2">
            {featureList.map((feature) => (
              <div key={feature} className="flex items-start gap-2 text-xs text-slate-500">
                <CircleCheck className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                <span>{feature}</span>
              </div>
            ))}
          </div>
        )}

        <Link
          href={`/gis-services/${service.slug || service.id}`}
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
        >
          Learn More
          <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </article>
  );
}

export default function GISServicesPage() {
  const [services, setServices] = useState<GISService[]>([]);
  const [loading, setLoading] = useState(true);

  const getImageUrl = (imagePath?: string | null, fallback = "/placeholder.svg") =>
    resolveMediaUrl(imagePath, fallback);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      try {
        const response = await fetch(`${API_URL}/api/gis-services/`, { cache: "no-store" });
        if (!response.ok) {
          if (!cancelled) setServices([]);
          return;
        }
        const data = await response.json();
        const list = Array.isArray(data) ? data : data?.results || [];
        if (!cancelled) setServices(list);
      } catch (error) {
        console.error("Error fetching GIS services:", error);
        if (!cancelled) setServices([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    run();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      <section className="border-b border-slate-200 bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.10),_transparent_38%),linear-gradient(to_bottom,_#f8fffc,_#f8fafc)]">
        <div className="mx-auto max-w-7xl px-6 py-24 text-center">
          <div className="mx-auto max-w-3xl space-y-5">
            <h1 className="text-4xl font-bold tracking-tight text-emerald-700 md:text-5xl">
              GIS Services
            </h1>
            <p className="text-lg font-medium text-slate-700">
              Precision Geospatial Solutions
            </p>
            <p className="mx-auto max-w-2xl text-sm leading-7 text-slate-500 md:text-base">
              From Photogrammetry to LiDAR, we deliver accurate, actionable geographic data for infrastructure, environment, and planning.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto max-w-7xl px-6">
          {loading ? (
            <div className="py-20 text-center text-slate-500">Loading GIS services...</div>
          ) : services.length === 0 ? (
            <div className="py-20 text-center text-slate-500">No GIS services available.</div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {services.map((service) => (
                <GISServiceCard
                  key={service.id}
                  service={service}
                  imageUrl={getImageUrl(service.image, "/placeholder.svg")}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <footer className="w-full border-t bg-background/95 backdrop-blur-sm relative z-20">
        <div className="container px-4 py-10 md:px-6 lg:py-16">
          <div className="grid gap-8 lg:grid-cols-4">
            <div className="lg:col-span-1">
              <div className="flex items-center gap-2 font-bold mb-4">
                <Image src="/logo.png" alt="DiracAI Logo" width={32} height={32} className="size-8 rounded-lg object-cover" />
                <span>DiracAI</span>
              </div>
              <p className="text-sm text-muted-foreground mb-6">Our insights to your inbox</p>
              <div className="flex gap-2">
                <input type="email" placeholder="Your Email..." className="flex-1 px-3 py-2 text-sm border border-border rounded-md bg-background" />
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
                <li><Link href="/digital-marketing" className="text-muted-foreground hover:text-foreground transition-colors">Digital Marketing Services</Link></li>
                <li><Link href="/gis-services" className="text-muted-foreground hover:text-foreground transition-colors">GIS Services</Link></li>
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
                  <p className="text-muted-foreground">HIG-306, K-5, Kalinga Vihar,<br />Bhubaneswar, Odisha, India<br />Pin: 751007</p>
                </div>
              </div>
              <div className="flex items-center gap-3"><Phone className="size-5 text-primary flex-shrink-0" /><div className="text-sm"><p className="font-medium">Phone</p><p className="text-muted-foreground">+91 7008639757</p></div></div>
              <div className="flex items-center gap-3"><Mail className="size-5 text-primary flex-shrink-0" /><div className="text-sm"><p className="font-medium">Email</p><p className="text-muted-foreground">contact@diracai.com</p></div></div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
