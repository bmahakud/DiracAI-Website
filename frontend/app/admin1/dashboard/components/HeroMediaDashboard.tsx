"use client";

import React, { useEffect, useState, useRef, useMemo } from "react";
import { Trash2, MonitorPlay, Film, Image as ImageIcon, UploadCloud, Check, RotateCcw, Save } from "lucide-react";
import { API_URL } from "@/lib/config";
import { resolveMediaUrl } from "@/lib/media";
import { motion, AnimatePresence } from "framer-motion";
import useAuth from "@/hooks/useAuth";

interface HeroMedia {
  id: number;
  media_type: 'video' | 'image';
  title: string;
  heading: string;
  subheading: string;
  button_text?: string;
  button_link?: string;
  duration: number;
  is_selected: boolean;
  order: number;
  video_url: string | null;
  image_url: string | null;
  uploaded_at: string;
}

export default function HeroMediaDashboard() {
  const auth = useAuth();
  const [mediaList, setMediaList] = useState<HeroMedia[]>([]);
  const [originalList, setOriginalList] = useState<HeroMedia[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchMedia = async () => {
    try {
      const response = await auth.authFetch(`${API_URL}/api/hero-videos/`, {
        method: "GET"
      });
      if (response.ok) {
        const data = await response.json();
        setMediaList(data);
        setOriginalList(JSON.parse(JSON.stringify(data)));
      } else {
        setError("Failed to fetch hero media.");
      }
    } catch (err) {
      setError("An error occurred while fetching.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedia();
  }, []);

  // Compute selected media dynamically based on state
  const selectedMedia = useMemo(() => {
    return mediaList.filter(m => m.is_selected).sort((a, b) => a.order - b.order);
  }, [mediaList]);

  // Slideshow Timer Logic
  useEffect(() => {
    if (selectedMedia.length <= 1) return;
    const slide = selectedMedia[currentSlideIndex] || selectedMedia[0];
    const durationMs = (slide.duration || 5) * 1000;
    const timer = setTimeout(() => {
      setCurrentSlideIndex((prev) => (prev + 1) % selectedMedia.length);
    }, durationMs);
    return () => clearTimeout(timer);
  }, [currentSlideIndex, selectedMedia]);

  useEffect(() => {
    if (currentSlideIndex >= selectedMedia.length) {
       setCurrentSlideIndex(0);
    }
  }, [selectedMedia.length, currentSlideIndex]);

  // Check if there are changes by comparing mediaList to originalList
  const hasChanges = useMemo(() => {
    return JSON.stringify(mediaList) !== JSON.stringify(originalList);
  }, [mediaList, originalList]);

  // Sort media: Selected items first (ordered by their 'order'), then unselected items (newest first)
  const sortedMediaList = useMemo(() => {
    return [...mediaList].sort((a, b) => {
      if (a.is_selected && !b.is_selected) return -1;
      if (!a.is_selected && b.is_selected) return 1;
      if (a.is_selected && b.is_selected) return a.order - b.order;
      return b.id - a.id;
    });
  }, [mediaList]);

  const updateMedia = (id: number, updates: Partial<HeroMedia>) => {
    setMediaList(prev => {
      const newList = prev.map(m => m.id === id ? { ...m, ...updates } : m);
      
      // If we just toggled selection, re-calculate order to put new items at the end
      if (updates.is_selected !== undefined) {
        const newlySelected = updates.is_selected;
        if (newlySelected) {
          const maxOrder = Math.max(0, ...newList.filter(m => m.is_selected && m.id !== id).map(m => m.order));
          return newList.map(m => m.id === id ? { ...m, order: maxOrder + 1 } : m);
        }
      }
      return newList;
    });
  };

  const handleFileUpload = async (files: FileList | File[]) => {
    if (!files.length) return;
    setLoading(true);
    
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const data = new FormData();
        data.append("title", file.name.split('.')[0]);
        data.append("duration", "5");
        data.append("heading", "");
        data.append("subheading", "");
        data.append("button_text", "");
        data.append("button_link", "");
        data.append("order", "999"); // Will be sorted at the end
        data.append("is_selected", "false"); // Default to library, not selected
        data.append("file", file);

        const response = await auth.authFetch(`${API_URL}/api/hero-videos/`, {
          method: "POST",
          body: data,
        });

        if (!response.ok) throw new Error("Upload failed");
      }
      await fetchMedia();
    } catch (err) {
      alert("Error uploading files.");
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this media entirely?")) return;
    try {
      const response = await auth.authFetch(`${API_URL}/api/hero-videos/${id}/`, {
        method: "DELETE"
      });
      if (response.ok) {
        setMediaList(prev => prev.filter(m => m.id !== id));
        setOriginalList(prev => prev.filter(m => m.id !== id));
      } else {
        alert("Failed to delete media.");
      }
    } catch (err) {
      alert("Error deleting media.");
    }
  };

  const handleReset = () => {
    if (confirm("Discard all unsaved changes?")) {
      setMediaList(JSON.parse(JSON.stringify(originalList)));
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const modifiedItems = mediaList.filter(current => {
        const original = originalList.find(o => o.id === current.id);
        if (!original) return false;
        return current.duration !== original.duration || 
               current.order !== original.order || 
               current.is_selected !== original.is_selected ||
               current.heading !== original.heading ||
               current.subheading !== original.subheading ||
               current.button_text !== original.button_text ||
               current.button_link !== original.button_link;
      });

      for (const item of modifiedItems) {
        await auth.authFetch(`${API_URL}/api/hero-videos/${item.id}/`, {
          method: "PATCH",
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            duration: item.duration,
            order: item.order,
            is_selected: item.is_selected,
            heading: item.heading,
            subheading: item.subheading,
            button_text: item.button_text,
            button_link: item.button_link
          })
        });
      }
      
      await fetchMedia();
    } catch (err) {
      alert("Error saving changes.");
    } finally {
      setSaving(false);
    }
  };

  const getMediaUrl = (url: string | null) =>
    resolveMediaUrl(url, "");

  const currentPreviewSlide = selectedMedia[currentSlideIndex];

  return (
    <div className="pb-32">
      <style dangerouslySetInnerHTML={{__html: `
        input[type=number]::-webkit-inner-spin-button, 
        input[type=number]::-webkit-outer-spin-button { 
          -webkit-appearance: none; 
          margin: 0; 
        }
        input[type=number] {
          -moz-appearance: textfield;
        }
      `}} />

      {/* 1. Upload Zone */}
      <div 
        className="w-full border-2 border-dashed border-gray-300 rounded-xl p-10 flex flex-col items-center justify-center bg-white hover:bg-blue-50/50 hover:border-[#2452FF] transition-all cursor-pointer shadow-sm group mb-8"
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files) handleFileUpload(e.dataTransfer.files);
        }}
      >
        <UploadCloud className="w-10 h-10 text-gray-400 group-hover:text-[#2452FF] mb-3 transition-colors" />
        <span className="text-gray-600 font-medium group-hover:text-gray-900 transition-colors">Upload New Video / Image</span>
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          multiple 
          accept="video/mp4,video/webm,image/jpeg,image/png,image/webp" 
          onChange={(e) => {
            if (e.target.files) handleFileUpload(e.target.files);
          }} 
        />
      </div>

      {error && <div className="bg-red-50 text-red-600 p-4 rounded-md mb-6">{error}</div>}

      {/* 2. Media Library Grid */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-gray-600 text-lg font-bold">Media Library ({mediaList.length})</h2>
        <p className="text-sm text-gray-500">Selected items will play on the homepage slideshow.</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#2452FF]"></div></div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
          {sortedMediaList.map((media, index) => {
            const isSelected = media.is_selected;
            // The display order in the UI is just its relative rank among selected items
            const displayRank = isSelected ? index + 1 : null;
            
            return (
              <div key={media.id} className={`flex flex-col bg-white rounded-2xl overflow-hidden border-2 transition-all ${isSelected ? 'border-[#2452FF] shadow-md shadow-blue-900/10' : 'border-gray-100 hover:border-gray-200 shadow-sm'}`}>
                <div className="aspect-video relative bg-gray-100 group shrink-0">
                  {media.media_type === 'image' && getMediaUrl(media.image_url) ? (
                    <img src={getMediaUrl(media.image_url)} alt={media.title} className="w-full h-full object-cover" />
                  ) : media.media_type === 'video' && getMediaUrl(media.video_url) ? (
                    <video src={getMediaUrl(media.video_url)} autoPlay loop muted playsInline className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 bg-gray-50">
                      <MonitorPlay className="w-8 h-8 mb-2 opacity-50" />
                      <span className="text-xs font-medium px-4 text-center text-gray-500">Processing Media...</span>
                    </div>
                  )}
                  
                  <div className="absolute top-3 left-3 bg-black/60 p-1.5 rounded-md text-white backdrop-blur-sm shadow-sm">
                    {media.media_type === 'video' ? <Film className="w-4 h-4" /> : <ImageIcon className="w-4 h-4" />}
                  </div>
                  
                  {isSelected && (
                    <div className="absolute top-3 right-3 w-7 h-7 rounded-full bg-[#2452FF] flex items-center justify-center text-white font-bold text-xs shadow-lg">
                      #{displayRank}
                    </div>
                  )}
                </div>
                
                <div className="p-4 border-t border-gray-100 flex flex-col flex-1">
                  <h3 className="font-semibold text-gray-900 mb-4 truncate text-sm" title={media.title}>{media.title}</h3>
                  
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div>
                      <label className="text-[10px] uppercase font-bold text-gray-400 block mb-1">Play Order</label>
                      <input 
                        type="number" 
                        value={media.order} 
                        onChange={(e) => updateMedia(media.id, { order: parseInt(e.target.value) || 0 })}
                        className={`w-full border rounded text-sm px-3 py-1.5 outline-none transition-all font-medium ${isSelected ? 'bg-gray-50 border-gray-200 focus:border-[#2452FF] focus:ring-1 focus:ring-[#2452FF] text-gray-700' : 'bg-transparent border-gray-100 text-gray-400 focus:border-gray-300'}`}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase font-bold text-gray-400 block mb-1">Time (Seconds)</label>
                      <input 
                        type="number" 
                        value={media.duration} 
                        onChange={(e) => updateMedia(media.id, { duration: parseInt(e.target.value) || 0 })}
                        min="1"
                        className={`w-full border rounded text-sm px-3 py-1.5 outline-none transition-all font-medium ${isSelected ? 'bg-gray-50 border-gray-200 focus:border-[#2452FF] focus:ring-1 focus:ring-[#2452FF] text-gray-700' : 'bg-transparent border-gray-100 text-gray-400 focus:border-gray-300'}`}
                      />
                    </div>
                  </div>

                  <div className="mb-4 space-y-3">
                    <div>
                      <label className="text-[10px] uppercase font-bold text-gray-400 block mb-1">Custom Heading (Optional)</label>
                      <textarea
                        value={media.heading || ""}
                        onChange={(e) => updateMedia(media.id, { heading: e.target.value })}
                        placeholder="Default heading used if empty..."
                        rows={2}
                        className={`w-full border rounded text-xs px-3 py-2 outline-none transition-all resize-none ${isSelected ? 'bg-gray-50 border-gray-200 focus:border-[#2452FF] text-gray-700' : 'bg-transparent border-gray-100 text-gray-400 focus:border-gray-300'}`}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase font-bold text-gray-400 block mb-1">Custom Subheading (Optional)</label>
                      <textarea
                        value={media.subheading || ""}
                        onChange={(e) => updateMedia(media.id, { subheading: e.target.value })}
                        placeholder="Default subheading used if empty..."
                        rows={2}
                        className={`w-full border rounded text-xs px-3 py-2 outline-none transition-all resize-none ${isSelected ? 'bg-gray-50 border-gray-200 focus:border-[#2452FF] text-gray-700' : 'bg-transparent border-gray-100 text-gray-400 focus:border-gray-300'}`}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] uppercase font-bold text-gray-400 block mb-1">Link Text</label>
                        <input
                          type="text"
                          value={media.button_text || ""}
                          onChange={(e) => updateMedia(media.id, { button_text: e.target.value })}
                          placeholder="e.g., Learn More"
                          className={`w-full border rounded text-xs px-3 py-2 outline-none transition-all ${isSelected ? 'bg-gray-50 border-gray-200 focus:border-[#2452FF] text-gray-700' : 'bg-transparent border-gray-100 text-gray-400 focus:border-gray-300'}`}
                        />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase font-bold text-gray-400 block mb-1">Link URL</label>
                        <input
                          type="text"
                          value={media.button_link || ""}
                          onChange={(e) => updateMedia(media.id, { button_link: e.target.value })}
                          placeholder="e.g., /contact"
                          className={`w-full border rounded text-xs px-3 py-2 outline-none transition-all ${isSelected ? 'bg-gray-50 border-gray-200 focus:border-[#2452FF] text-gray-700' : 'bg-transparent border-gray-100 text-gray-400 focus:border-gray-300'}`}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mt-auto">
                    <button 
                      onClick={() => updateMedia(media.id, { is_selected: !isSelected })}
                      className={`flex-1 py-2.5 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
                        isSelected 
                        ? 'bg-[#1e40af] hover:bg-[#1e3a8a] text-white shadow-sm' 
                        : 'bg-blue-50/50 hover:bg-blue-100 text-[#2452FF]'
                      }`}
                    >
                      {isSelected && <Check className="w-4 h-4" />} {isSelected ? 'Selected' : 'Select'}
                    </button>
                    <button 
                      onClick={() => handleDelete(media.id)}
                      className="p-2.5 text-gray-400 hover:text-red-600 bg-gray-50 hover:bg-red-50 rounded-lg transition-colors shrink-0 border border-gray-100 hover:border-red-100"
                      title="Delete entirely"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 3. Bottom Sticky Action Bar */}
      <div className="fixed bottom-0 left-[256px] right-0 bg-white/95 backdrop-blur-xl border-t border-gray-200 p-4 px-8 flex items-center justify-between z-40 shadow-[0_-4px_15px_-3px_rgba(0,0,0,0.05)]">
        <button 
          onClick={handleReset} 
          disabled={!hasChanges || saving}
          className="flex items-center gap-2 text-gray-500 hover:text-gray-900 font-semibold transition-colors disabled:opacity-30"
        >
          <RotateCcw className="w-4 h-4" /> Reset changes
        </button>
        <button 
          onClick={handleSave} 
          disabled={!hasChanges || saving} 
          className="bg-[#9333ea] hover:bg-[#7e22ce] text-white px-8 py-3 rounded-lg font-bold flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg disabled:hover:shadow-none"
        >
          {saving ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <Save className="w-5 h-5" />
          )}
          Save Changes
        </button>
      </div>
    </div>
  );
}
