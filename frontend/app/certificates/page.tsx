"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { API_URL } from "@/lib/config";
import { resolveMediaUrl } from "@/lib/media";
import { ArrowLeft, Check, Shield } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default function CertificatesPage() {
  const [certificates, setCertificates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_URL}/api/certificates/`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setCertificates(data);
        }
      })
      .catch(err => console.error("Failed to fetch certificates", err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Hero Section */}
      <section className="pt-32 pb-16 bg-[#0f172a] text-white overflow-hidden relative">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(37,99,235,0.1),transparent_70%)]" />
        <div className="container px-4 md:px-6 relative z-10">
          <Link href="/" className="inline-flex items-center text-blue-400 hover:text-blue-300 mb-8 transition-colors">
            <ArrowLeft className="mr-2 size-4" />
            Back to Home
          </Link>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <p className="text-xs font-bold tracking-[0.2em] text-blue-400 uppercase mb-4">
              Credentials & Recognition
            </p>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-light mb-6 leading-tight">
              Our Certifications
            </h1>
            <p className="text-xl text-gray-300 max-w-2xl">
              Our commitment to quality, security, and excellence is validated through prestigious global and national certifications.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Certifications Grid */}
      <section className="container px-4 md:px-6 mt-16 max-w-7xl mx-auto">
        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : certificates.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-gray-500 text-lg">No certificates available at the moment.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {certificates.map((cert, index) => (
              <motion.div
                key={cert.id || index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <Card className="h-full border border-gray-200 shadow-sm hover:shadow-xl transition-shadow duration-300 overflow-hidden bg-white">
                  <div className="relative h-56 bg-white border-b border-gray-100 flex items-center justify-center p-8 group">
                    {resolveMediaUrl(typeof cert?.photo === "string" ? cert.photo : null, "") ? (
                      <Image
                        src={resolveMediaUrl(typeof cert?.photo === "string" ? cert.photo : null, "")}
                        alt={`${cert.name} Logo`}
                        fill
                        className="object-contain p-8 transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-gray-400">
                        <Shield className="size-10 mb-2" />
                        <span className="text-xs font-medium text-center">{cert.name}</span>
                      </div>
                    )}
                  </div>
                  <CardContent className="p-8 relative">
                    <div className="absolute -top-6 right-6 size-12 bg-blue-600 rounded-full flex items-center justify-center text-white shadow-lg border-4 border-white">
                      <Shield className="size-5" />
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900 mb-2 mt-2">{cert.name}</h3>
                    <p className="text-gray-600 mb-8 min-h-[48px]">{cert.description}</p>
                    
                    <div className="space-y-4">
                      <div className="flex flex-col border-b border-gray-50 pb-4">
                        <span className="text-xs text-gray-500 uppercase font-semibold tracking-wider mb-1">Certificate No</span>
                        <span className="font-mono text-sm text-gray-900 font-medium bg-gray-50 px-2 py-1 rounded w-fit border border-gray-100">
                          {cert.certificate_no || "N/A"}
                        </span>
                      </div>
                      <div className="flex flex-col border-b border-gray-50 pb-4">
                        <span className="text-xs text-gray-500 uppercase font-semibold tracking-wider mb-1">Issued By</span>
                        <span className="text-sm text-gray-900 font-medium">
                          {cert.issued_by || "N/A"}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs text-gray-500 uppercase font-semibold tracking-wider mb-1">Validity</span>
                        <div>
                          <span
                            className={cn(
                              "inline-flex font-medium px-3 py-1 rounded-full text-xs items-center",
                              cert.validity === "Lifetime" || cert.validity === "Permanent" || cert.validity === "Active"
                                ? "bg-green-100 text-green-700"
                                : "bg-blue-100 text-blue-700"
                            )}
                          >
                            {cert.validity === "Lifetime" || cert.validity === "Permanent" || cert.validity === "Active" ? (
                              <Check className="size-3 mr-1" />
                            ) : null}
                            {cert.validity || "N/A"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
