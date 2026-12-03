"use client"
import { API_URL } from '@/lib/config';
import { resolveMediaUrl } from '@/lib/media';
import { motion } from "framer-motion"
import { Card } from "@/components/ui/card"
import Image from "next/image"
import { useState, useEffect } from "react"
import { X, ChevronLeft, ChevronRight } from "lucide-react"

interface GalleryItem {
  id: string;
  title: string;
  description: string;
  category: string;
  image: string;
  created_at: string;
}

export default function GalleryPage() {
  const [selectedImage, setSelectedImage] = useState<number | null>(null)
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

  // Fetch gallery data from API
  useEffect(() => {
    const fetchGalleryData = async () => {
      try {
        setLoading(true)
        const response = await fetch(`${API_URL}/api/gallery/`)

        if (!response.ok) {
          throw new Error('Failed to fetch gallery data')
        }

        const data = await response.json()
        setGalleryItems(data)
      } catch (err) {
        console.error('Error fetching gallery data:', err)
        setError('Failed to load gallery images')
      } finally {
        setLoading(false)
      }
    }

    fetchGalleryData()
  }, [API_URL])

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
    hidden: { opacity: 0, scale: 0.8 },
    visible: {
      opacity: 1,
      scale: 1,
    },
  }

  // Group and sort gallery items by category with proper order
  const groupedByCategory = galleryItems
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()) // Oldest first
    .reduce((acc, item) => {
      if (!acc[item.category]) {
        acc[item.category] = [];
      }
      acc[item.category].push(item);
      return acc;
    }, {} as Record<string, GalleryItem[]>);

  // Define the category order
  const categoryOrder = ['office', 'events', 'celebration', 'others'];
  const categories = categoryOrder.filter(category => groupedByCategory[category]);

  const openModal = (index: number) => {
    setSelectedImage(index)
  }

  const closeModal = () => {
    setSelectedImage(null)
  }

  const nextImage = () => {
    if (selectedImage !== null) {
      setSelectedImage((selectedImage + 1) % galleryItems.length)
    }
  }

  const prevImage = () => {
    if (selectedImage !== null) {
      setSelectedImage(selectedImage === 0 ? galleryItems.length - 1 : selectedImage - 1)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center">
        <div className="container px-4 md:px-6 text-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-4"
          >
            <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-lg text-muted-foreground">Loading gallery...</p>
          </motion.div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center">
        <div className="container px-4 md:px-6 text-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-4"
          >
            <p className="text-lg text-red-600">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
            >
              Try Again
            </button>
          </motion.div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-[100dvh] flex-col">
      {/* Premium Hero Section */}
      <section className="relative w-full pt-40 pb-20 md:pt-48 md:pb-24 flex items-center justify-center overflow-hidden">
        {/* Background Image & Overlay */}
        <div className="absolute inset-0 z-0">
          <Image
            src="/hero background photos/gallery.png"
            alt="Leadership Background"
            fill
            className="object-cover object-center"
            priority
          />
          <div className="absolute inset-0 bg-black/70" />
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
              Our Gallery <br className="hidden md:block" />
            </h1>

            <p className="text-lg md:text-xl text-blue-50 leading-relaxed max-w-2xl mx-auto md:mx-0">
              Explore our modern office spaces, team celebrations, and collaborative work environment            </p>
          </motion.div>
        </div>
      </section>

      {/* Gallery Section */}
      <section className="w-full py-20 md:py-32 bg-background">
        <div className="container px-4 md:px-6">
          {categories.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-xl text-muted-foreground">No gallery images found.</p>
            </div>
          ) : (
            categories.map((category) => (
              <div key={category} className="mb-16">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  className="text-center md:text-left mb-12"
                >
                  <p className="text-xs font-bold tracking-[0.2em] text-[#2563eb] uppercase mb-4">
                    Gallery Category
                  </p>
                  <h2 className="text-4xl md:text-5xl font-light text-gray-900 leading-tight">
                    {category === 'office' ? 'Office Spaces' :
                      category === 'events' ? 'Company Events' :
                        category === 'celebration' ? 'Celebrations' : 'Other Gallery Items'}
                  </h2>
                </motion.div>
                <motion.div
                  variants={containerVariants}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
                >
                  {groupedByCategory[category].map((item, i) => (
                    <motion.div
                      key={item.id}
                      variants={itemVariants}
                      className="group cursor-pointer"
                      onClick={() => {
                        // Find the global index for modal navigation
                        const globalIndex = galleryItems.findIndex(g => g.id === item.id)
                        openModal(globalIndex)
                      }}
                    >
                      <div className="relative w-full h-72 rounded-none border border-slate-100 shadow-xl shadow-slate-200/40 overflow-hidden transition-all duration-500">
                        <div className="absolute inset-0 bg-slate-100">
                          <Image
                            src={resolveMediaUrl(item.image)}
                            alt={item.title}
                            fill
                            className="object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                          <div className="absolute bottom-6 left-6 right-6 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-4 group-hover:translate-y-0">

                            <h3 className="text-white font-bold text-xl mb-1">{item.title || "Untitled"}</h3>
                            <p className="text-white/70 text-sm line-clamp-2">{item.description || ""}</p>
                          </div>
                          <div className="absolute top-6 right-6 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                            <div className="bg-white/20 backdrop-blur-md rounded-full p-2.5 shadow-lg">
                              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                              </svg>
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Image Modal */}
      {selectedImage !== null && galleryItems[selectedImage] && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/90 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={closeModal}
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            className="relative max-w-6xl max-h-[90vh] w-full h-full"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              onClick={closeModal}
              className="absolute top-4 right-4 z-10 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            {/* Navigation Buttons */}
            <button
              onClick={prevImage}
              className="absolute left-4 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 transition-colors"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              onClick={nextImage}
              className="absolute right-4 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 transition-colors"
            >
              <ChevronRight className="w-6 h-6" />
            </button>

            {/* Image */}
            <div className="relative w-full h-full flex items-center justify-center">
              <Image
                src={resolveMediaUrl(galleryItems[selectedImage]?.image)}
                alt={galleryItems[selectedImage].title || "Gallery Image"}
                fill
                className="object-contain"
                sizes="90vw"
              />
            </div>

            {/* Image Info */}
            <div className="absolute bottom-4 left-4 right-4 bg-black/50 backdrop-blur-sm rounded-lg p-4 text-white">
              <h3 className="text-xl font-bold mb-2">{galleryItems[selectedImage].title || "Untitled"}</h3>
              <p className="text-white/80">{galleryItems[selectedImage].description || "No description"}</p>
              <div className="flex justify-between items-center mt-2">
                <span className="text-white/60 text-sm capitalize">
                  {galleryItems[selectedImage].category === 'office' ? 'Office Space' :
                    galleryItems[selectedImage].category === 'events' ? 'Company Event' :
                      galleryItems[selectedImage].category === 'celebration' ? 'Celebration' : 'Other'}
                </span>
                <span className="text-white/60 text-sm">
                  {selectedImage + 1} of {galleryItems.length}
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  )
}
