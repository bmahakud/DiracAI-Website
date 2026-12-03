"use client"
import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Linkedin, Award, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { API_URL } from '@/lib/config';
import { resolveMediaUrl } from '@/lib/media';
import { generateSlug } from "@/lib/team";

export default function LeadershipPage() {
  const [leaders, setLeaders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTeam = async () => {
      try {
        const response = await fetch(`${API_URL}/api/team/`);
        const data = await response.json();
        // Filter for founders/leaders
        const filtered = data.filter((member: any) =>
          member.member_type === 'founder' ||
          member.role.toLowerCase().includes('founder') ||
          member.role.toLowerCase().includes('partner')
        );

        // Sort founders: Bibhu first, then Ipsit, then Varghese
        const getRank = (name: string) => {
          const lowerName = name.toLowerCase();
          if (lowerName.includes('bibhu')) return 1;
          if (lowerName.includes('ipsit')) return 2;
          if (lowerName.includes('varghese')) return 3;
          return 4;
        };
        filtered.sort((a: any, b: any) => getRank(a.name) - getRank(b.name));

        setLeaders(filtered);
      } catch (error) {
        console.error("Failed to fetch team data:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchTeam();
  }, []);

  return (
    <main className="min-h-screen bg-[#fafbfc] overflow-hidden">

      {/* Premium Hero Section */}
      <section className="relative w-full pt-40 pb-20 md:pt-48 md:pb-24 flex items-center justify-center overflow-hidden">
        {/* Background Image & Overlay */}
        <div className="absolute inset-0 z-0">
          <Image
            src="/hero background photos/leadership.png"
            alt="Leadership Background"
            fill
            className="object-cover object-center"
            priority
          />
          <div className="absolute inset-0 bg-black/50" />
        </div>

        {/* Subtle Background Gradients */}
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-blue-100/30 rounded-full blur-[120px] -translate-y-1/2 translate-x-1/3 pointer-events-none z-0" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-indigo-50/40 rounded-full blur-[100px] translate-y-1/3 -translate-x-1/4 pointer-events-none z-0" />

        <div className="container px-4 md:px-8 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="text-center md:text-left max-w-4xl"
          >


            <h1 className="text-5xl md:text-6xl lg:text-7xl font-light tracking-tight mb-8 text-white leading-[1.1]">
              The Architects of <br className="hidden md:block" />
              <span className="text-transparent bg-clip-text bg-[#2563eb]">DiracAI's Future</span>
            </h1>

            <p className="text-lg md:text-xl text-blue-50 leading-relaxed max-w-2xl mx-auto md:mx-0">
              Meet the Founders turning bold concepts into transformative AI solutions, leading our mission together to redefine enterprise intelligence.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Leadership Equal Grid Layout */}
      <section className="py-12 pb-32">
        <div className="container px-4 md:px-8 max-w-[1400px] mx-auto">
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 xl:gap-12"
            >
              {leaders.map((leader, index) => (
                <div key={index} className="group relative flex flex-col h-full">
                  <div className="absolute inset-0 bg-blue-600/5 rounded-[2.5rem] scale-95 opacity-0 group-hover:scale-100 group-hover:opacity-100 transition-all duration-500" />

                  <Link href={`/team/${generateSlug(leader.name)}`} className="relative flex flex-col h-full bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/40 overflow-hidden hover:-translate-y-2 transition-all duration-500">

                    {/* Image Block */}
                    <div className="relative h-[400px] w-full overflow-hidden bg-slate-100 flex-shrink-0">
                      <Image
                        src={resolveMediaUrl(leader.image)}
                        alt={leader.name}
                        fill
                        className="object-cover object-top transition-transform duration-1000 group-hover:scale-105"
                        sizes="(max-width: 1024px) 100vw, 33vw"
                        priority={index < 3}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/40 to-transparent opacity-60 group-hover:opacity-40 transition-opacity duration-500" />

                      {/* LinkedIn Float */}
                      {leader.linkedin_url && (
                        <div className="absolute top-4 right-4 z-10">
                          <Button
                            variant="secondary"
                            size="icon"
                            className="w-10 h-10 bg-white/90 backdrop-blur-md hover:bg-[#0077b5] hover:text-white text-[#0077b5] rounded-full shadow-lg transition-all duration-300"
                            onClick={(e) => {
                              e.preventDefault();
                              window.open(leader.linkedin_url, '_blank');
                            }}
                          >
                            <Linkedin className="w-4 h-4" />
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Content Block */}
                    <div className="flex flex-col flex-grow p-8">
                      <div className="mb-4">
                        <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-2 tracking-tight group-hover:text-blue-600 transition-colors duration-300">
                          {leader.name}
                        </h2>
                        <p className="text-lg font-semibold text-[#245091]">{leader.role}</p>
                      </div>

                      <div className="prose prose-slate max-w-none text-slate-500 text-base leading-relaxed line-clamp-3 mb-8 flex-grow">
                        {leader.bio}
                      </div>

                      <div className="mt-auto pt-6 border-t border-slate-100 flex items-center justify-between text-slate-600 font-semibold group-hover:text-blue-600 transition-colors duration-300">
                        <span>View Full Profile</span>
                        <ArrowRight className="w-5 h-5 transform group-hover:translate-x-1 transition-transform duration-300" />
                      </div>
                    </div>
                  </Link>

                </div>
              ))}
            </motion.div>
          )}
        </div>
      </section>



    </main>
  );
}
