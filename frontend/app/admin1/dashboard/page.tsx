"use client";

import { API_URL } from "@/lib/config";
import { useState, useRef, useEffect, useMemo, Suspense } from "react";
import "react-easy-crop/react-easy-crop.css";
import Cropper, { Area } from "react-easy-crop";
import { motion } from "framer-motion";
import { useCallback } from "react";
import BlogAdmin from "@/components/admin/BlogAdmin";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import SiteModifier from "@/components/admin/SiteModifier";
import HeroMediaDashboard from "./components/HeroMediaDashboard";
import EmployeeCertificates from "./components/EmployeeCertificates";
import AdminSidebar from "@/components/admin/AdminSidebar";

import {
  Users,
  Briefcase,
  Image as ImageIcon,
  Plus,
  Edit,
  Trash2,
  Search,
  X,
  Save,
  Check,
  LayoutDashboard,
  Calendar,
  MapPin,
  Filter,
  TrendingUp,
  Award,
  Activity,
  Download,
  Upload,
  Settings,
  Star,
  ExternalLink,
  Play,
  Package,
  Tag,
  ShoppingCart,
  DollarSign,
  BarChart3,
  Globe,
  Cpu,
  Target,
  CheckCircle,
  AlertCircle,
  Clock,
  Eye,
  EyeOff,
  ExternalLinkIcon,
  PenLine,
  MessageSquare,
  User,
  UserPlus,
  FileText,
  XCircle,
  Linkedin,
  Lightbulb,
  Building2,
  FolderKanban,
  ChevronDown,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Crop,
  ZoomIn,
  Loader2,
  Ticket,
}
  from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Image from "next/image";

import useAuth from "@/hooks/useAuth";
import { getAdminAccessToken } from "@/lib/auth-tokens";
import { loadAdminBlogs, BLOGS_UPDATED_EVENT } from "@/lib/admin-blog-store";

// Add this after the other interfaces (after Product interface)
interface Testimonial {
  id: number;
  name: string;
  company: string;
  role: string;
  text: string;
  image: string | null;
  linkedin: string;
  status: 'active' | 'inactive';
  sort_order: number;
  created_at: string;
}

export interface Certificate {
  id?: number;
  name: string;
  description: string;
  certificate_no: string;
  issued_by: string;
  validity: string;
  image?: string | null;
  photo?: any;
  updated_at?: string;
}

type TestimonialForm = Omit<Testimonial, 'image'> & { image: string | File | null };

export interface ContactInquiry {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  subject: string;
  message: string;
  admin_reply: string;
  replied_at: string;
  created_at: string;
}

// Employee Interface
interface Employee {
  id: string;
  login_id?: string;           // phone or email (legacy)
  email?: string;
  phone?: string;
  is_active?: boolean;
  private_project?: any;
  private_project_id?: string | number | null;
  private_project_title?: string;
  employee_id: string;         // unique ID (e.g., DI10001)
  name: string;
  designation: string;         // from dropdown list
  profile_pic: string | File | null;
  location: string;
  employment_type: string;     // e.g., Full-time, Intern
  qualification: string;
  documents: string | File | null;
  joining_documents: string | File | null;
  documents_submitted_to_admin: string | File | null;
  status: "active" | "inactive";
  linkedin_url?: string;
  created_at: string;
  updated_at: string;
}

type EmployeeForm = Omit<Employee, "profile_pic" | "documents"> & {
  profile_pic: string | File | null;
  documents: string | File | null;
  joining_documents: string | File | null;
  documents_submitted_to_admin: string | File | null;
  password?: string; // optional field for admin-set password
};

const cleanText = (value: unknown) => {
  if (typeof value === "string") return value.trim().replace(/^`+|`+$/g, "").trim();
  if (typeof value === "number") return String(value);
  return "";
};

const resolveMediaUrl = (value: unknown) => {
  const v = cleanText(value);
  if (!v) return "";
  if (v.startsWith("http://") || v.startsWith("https://")) return v;
  if (v.startsWith("/")) return `${API_URL}${v}`;
  return `${API_URL}/${v}`;
};

const withCacheBuster = (url: string, key: unknown) => {
  if (!url) return "";
  const k = cleanText(key);
  if (!k) return url;
  return url.includes("?") ? `${url}&v=${encodeURIComponent(k)}` : `${url}?v=${encodeURIComponent(k)}`;
};

const normalizeEmploymentTypeValue = (value: unknown) => {
  const raw = cleanText(value).toLowerCase();
  if (!raw) return "";
  if (raw === "full-time" || raw === "full time") return "full_time";
  if (raw === "part-time" || raw === "part time") return "part_time";
  return raw.replace(/-/g, "_").replace(/\s+/g, "_");
};

const getEmployeePrivateProjectId = (employee: any) => {
  const raw =
    employee?.private_project_id ??
    employee?.private_project?.id ??
    employee?.private_project;
  return raw === undefined || raw === null ? "" : String(raw);
};

const getEmployeePrivateProjectTitle = (employee: any) =>
  cleanText(employee?.private_project_title) ||
  cleanText(employee?.private_project?.title) ||
  cleanText(employee?.private_project?.name) ||
  "";

// Types
interface TeamMember {
  id: string;
  name: string;
  role: string;
  department: string;
  image: string | File;
  bio: string;
  location: string;
  joinDate: string;
  memberID?: string;
  skills: string[];
  status: "Active" | "Alumni";
  member_type: "founder" | "executive" | "employee" | "alumni";
  education?: string;
  achievements?: string[];
  experience?: string;
  linkedin_url?: string;
}

interface Project {
  id: string;
  title: string;
  shortDescription: string;
  description: string;
  image: string;
  banner_image?: string;
  gallery: string[];
  icon: string;
  category: string;
  technologies: string[] | string;
  color: string;
  stats: Record<string, string>;
  details: string;
  challenges: string[] | string;
  outcomes: string[] | string;
  timeline: string;
  team: string;
  client: string;
  liveUrl?: string;
  videoUrl?: string;
  status: "completed" | "ongoing" | "planned";
  featured?: boolean;
  testimonial?: {
    name?: string;
    role?: string;
    image?: string;
    quote?: string;
    rating?: number;
  };
  testimonial_name?: string;
  testimonial_role?: string;
  testimonial_image?: string;
  testimonial_quote?: string;
  testimonial_rating?: number;
  sortOrder?: number;
  pdf_booklet?: any;
  assigned_employee_ids?: number[];
  assigned_employee_codes?: string[];
}

interface GalleryItem {
  id: string;
  title: string;
  description: string;
  category: string;
  image: string;
  created_at: string;
  tags?: string[];
}

interface Product {
  id: string;
  name: string;
  tagline: string;
  iconText: string;
  cover: string;
  gallery: string[];
  description: string;
  fullDescription: string;
  features: string[];
  outcomes: string[];
  challenges: string[];
  technologies: string[];
  stats: { label: string; value: string }[];
  liveUrl?: string;
  status: "Live" | "In Development" | "Coming Soon";
  category: string;
  platforms: string[];
  integrations: string[];
  support: string[];
  show_on_homepage?: boolean;
  documentationUrl?: string;
  demoUrl?: string;
  featured: boolean;
  sortOrder: number;
  color?: string;
  pricing?: string;

  createdAt: string;
  updatedAt: string;
}
type ExploreUseCase = {
  title: string;
  description: string;
  image: string | File;
  layout?: "image_left" | "image_right";
};

type ExploreCardBlock = {
  title: string;
  description: string;
  features: string[];
};

type ExploreSubsection = {
  title: string;
  slug: string;
  short_description: string;
  description: string;
  images: (string | File)[];
  technologies: string[];
  developers: number[];
  use_cases: ExploreUseCase[];
  highlight: string;
  key_benefits: string[];
  primary_block: ExploreCardBlock;
  secondary_block: ExploreCardBlock;
};

type ExploreSection = {
  title: string;
  subsections: ExploreSubsection[];
};

// GIS Services Interface
interface GisService {
  id: string;
  title: string;
  description: string;
  image: string | File;
  long_description: string;
  features: string[];
  benefits: string[];
  technologies: string[];
  developers: number[]; // IDs of TeamMember
  demo_video_url?: string;
  status: "active" | "inactive";
  sort_order: number;
  created_at: string;
  updated_at: string;
  use_cases?: ExploreUseCase[];
  explore?: ExploreSection;
}

// IT Services Interface
interface Service {
  id: string;
  title: string;
  description: string;
  image: string | File;
  long_description: string;
  features: string[];
  benefits: string[];
  technologies: string[];
  developers: number[]; // IDs of TeamMember
  demo_video_url?: string;
  status: "active" | "inactive";
  sort_order: number;
  show_on_homepage?: boolean;
  created_at: string;
  updated_at: string;
  use_cases?: ExploreUseCase[];
  explore?: ExploreSection;
  pdf_booklet?: string | File | null;
}

type ServiceForm = Omit<Service, "image"> & { image: string | File };

const isFile = (value: unknown): value is File =>
  typeof value === "object" && value instanceof File;

type TeamMemberForm = Omit<TeamMember, "image"> & { image: string | File };
type ProjectForm = Omit<Project, "image" | "technologies" | "challenges" | "outcomes" | "gallery"> & {
  image: string | File;
  banner_image?: string | File;
  gallery?: (string | File)[];
  technologies: string[] | string;
  challenges: string[] | string;
  outcomes: string[] | string;
  testimonial_name?: string;
  testimonial_role?: string;
  testimonial_image?: string;
  testimonial_quote?: string;
  testimonial_rating?: number;
  sortOrder?: number;
  pdf_booklet?: any;
};
type GalleryItemForm = Omit<GalleryItem, "image"> & { image: string | File | null };
type ProductForm = Omit<Product, "cover"> & { cover: string | File };

// Initial Data
const initialTeam: TeamMember[] = [];
const initialProjects: Project[] = [];
const initialGallery: GalleryItem[] = [];
const initialProducts: Product[] = [];
const initialGisServices: GisService[] = [];
const initialServices: Service[] = [];
const initialSolutions: Service[] = [];
const initialTestimonials: Testimonial[] = [];
const initialEmployees: Employee[] = [];

// Leave Request Interface
interface LeaveRequest {
  id: number;
  employee: number;
  employee_name?: string;
  leave_type: 'paid' | 'unpaid';
  start_date: string;
  end_date: string;
  session: 'full_day' | 'first_half' | 'second_half';
  days_count?: number;
  total_days?: number;
  paid_days?: number | string;
  unpaid_days?: number | string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  rejection_reason?: string;
  documents?: string;
  created_at: string;
  updated_at?: string;
}

// Overtime Request Interface
interface OvertimeRequest {
  id: number;
  employee: number;
  employee_name?: string;
  date: string;
  hours: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  work_description_1?: string;
  work_description_2?: string;
  rejection_reason?: string;
  extra_pay?: number;
  extra_pay_per_hour?: number;
  created_at: string;
}

// Employee Document Interface
interface EmployeeDocument {
  id: number;
  employee: number;
  employee_name?: string;
  title: string;
  file: string;
  uploaded_at: string;
  description?: string;
  document_type?: string;
  status?: 'pending' | 'verified' | 'rejected';
  rejection_reason?: string;
}

// Employee Ticket Interface
interface EmployeeTicket {
  id?: number;
  ticket_id?: number | string;
  ticketId?: number | string;
  employee?: number | string | { id?: number | string; name?: string };
  employee_id?: number | string;
  employeeId?: number | string;
  employee_name?: string;
  title?: string;
  ticket_title?: string;
  Ticket_Title?: string;
  subject?: string;
  description?: string;
  details?: string;
  status?: 'pending' | 'in-progress' | 'resolved' | 'closed';
  created_at?: string;
  createdAt?: string;
  updated_at?: string;
  updatedAt?: string;
  closed_at?: string;
  Reassigned_to?: number | string | null;
  reassigned_to?: number | string | null;
  assigned_to?: number | string | null;
  Reassigned_to_name?: string;
  priority?: "low" | "medium" | "high" | string;
  assigned_at?: string | null;
  assignment_history?: any[];
}

// Project constants
const projectCategories = [
  "mobile",
  "fintech",
  "saas",
  "edtech",
  "ai",
  "blockchain",
  "devops",
  "ecommerce",
  "govtech",
  "enterprise",
];

const productCategories = [
  "education",
  "business",
  "productivity",
  "analytics",
  "communication",
  "development",
  "design",
  "marketing",
  "finance",
  "healthcare",
];

const colorOptions = [
  "from-blue-500 to-purple-600",
  "from-green-500 to-emerald-600",
  "from-orange-500 to-red-600",
  "from-purple-500 to-pink-600",
  "from-indigo-500 to-blue-600",
  "from-gray-600 to-gray-800",
  "from-cyan-500 to-blue-600",
  "from-yellow-500 to-orange-600",
  "from-teal-500 to-green-600",
  "from-pink-500 to-rose-600",
  "from-violet-500 to-purple-600",
];

const platformOptions = [
  "web",
  "mobile",
  "desktop",
  "cloud",
  "self-hosted",
  "api",
  "browser-extension",
];

const integrationOptions = [
  "google-workspace",
  "microsoft-365",
  "slack",
  "zoom",
  "stripe",
  "paypal",
  "github",
  "gitlab",
  "jira",
  "notion",
  "salesforce",
  "hubspot",
];

const supportOptions = [
  "email",
  "phone",
  "chat",
  "documentation",
  "tutorials",
  "community-forum",
  "dedicated-support",
  "training-sessions",
];

// Employee designations
const employeeDesignations = [
  "Full Stack Developer",
  "Frontend Developer",
  "Backend Developer",
  "Blockchain Developer",
  "Mobile App Developer",
  "DevOps Engineer",
  "Data Scientist",
  "ML/AI Engineer",
  "UI/UX Designer",
  "QA Engineer",
  "Support Staff",
  "HR",
  "Accountant",
  "Intern",
  "ML/AI Intern",
  "Software Developer Intern",
  "GIS Intern",
  "GIS Project Manager",
  "Project Manager",
  "Director",
  "Founder",
];


// Helper function for status colors
const getStatusColor = (status: string) => {
  switch (status) {
    case "completed":
    case "Live":
      return "bg-green-500";
    case "ongoing":
    case "In Development":
      return "bg-blue-500";
    case "planned":
    case "Coming Soon":
      return "bg-gray-500";
    default:
      return "bg-gray-500";
  }
};

const getStatusText = (status: string) => {
  switch (status) {
    case "completed":
      return "Completed";
    case "ongoing":
      return "Ongoing";
    case "planned":
      return "Planned";
    case "Live":
      return "Live";
    case "In Development":
      return "In Development";
    case "Coming Soon":
      return "Coming Soon";
    default:
      return status;
  }
};

const getPricingTypeColor = (type: string) => {
  switch (type) {
    case "free":
      return "bg-green-100 text-green-800";
    case "paid":
      return "bg-blue-100 text-blue-800";
    case "freemium":
      return "bg-purple-100 text-purple-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
};

// Team Modal Component
const TeamModal = ({
  isOpen,
  onClose,
  member,
  onSave,
  isEdit = false,
}: {
  isOpen: boolean;
  onClose: () => void;
  member: Partial<TeamMember> | null;
  onSave: (member: Partial<TeamMemberForm>) => void;
  isEdit?: boolean;
}) => {
  const [localMember, setLocalMember] = useState<Partial<TeamMemberForm>>(() => ({
    name: "",
    role: "",
    department: "",
    image: "",
    bio: "",
    location: "",
    joinDate: "",
    memberID: "",
    skills: [],
    status: "Active",
    member_type: "employee",
    education: "",
    achievements: [],
    experience: "",
  }));

  const [imagePreview, setImagePreview] = useState<string>("");
  const [isInitialized, setIsInitialized] = useState(false);

  // Crop state
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState<string>("");
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [isCropping, setIsCropping] = useState(false);

  // Define the crop ratio (397:287)
  const CROP_RATIO = 397 / 287; // approximately 1.383

  // Initialize only once when modal opens
  useEffect(() => {
    if (isOpen && !isInitialized) {
      if (member) {
        setLocalMember({
          name: member.name || "",
          role: member.role || "",
          department: member.department || "",
          image: member.image || "",
          bio: member.bio || "",
          location: member.location || "",
          joinDate: member.joinDate || "",
          memberID: member.memberID || "",
          skills: member.skills || [],
          status: member.status || "Active",
          member_type: member.member_type || "employee",
          education: member.education || "",
          achievements: member.achievements || [],
          experience: member.experience || "",
        });

        if (!member.image) {
          setImagePreview("");
        } else if (typeof member.image === "string") {
          if (member.image.startsWith("http")) {
            setImagePreview(member.image);
          } else {
            setImagePreview(`${API_URL}${member.image}`);
          }
        } else {
          setImagePreview(URL.createObjectURL(member.image));
        }
      } else {
        setLocalMember({
          name: "",
          role: "",
          department: "",
          image: "",
          bio: "",
          location: "",
          joinDate: "",
          skills: [],
          status: "Active",
          member_type: "employee",
          education: "",
          achievements: [],
          experience: "",
        });
        setImagePreview("");
      }
      setIsInitialized(true);
    }
  }, [isOpen, member, isInitialized]);

  // Reset when modal closes
  useEffect(() => {
    if (!isOpen) {
      setIsInitialized(false);
    }
  }, [isOpen]);

  // Handle image upload - opens crop modal
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setCropImageSrc(event.target.result as string);
          setCropModalOpen(true);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Handle crop completion
  const onCropComplete = useCallback((croppedArea: Area, croppedAreaPixels: Area) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  // Create cropped image
  const createCroppedImage = useCallback(async () => {
    if (!cropImageSrc || !croppedAreaPixels) {
      console.error('Missing crop data');
      return;
    }

    try {
      setIsCropping(true);

      const image = new window.Image();
      image.crossOrigin = 'anonymous';

      const imageLoaded = new Promise((resolve, reject) => {
        image.onload = () => resolve(true);
        image.onerror = () => reject(new Error('Failed to load image'));
      });

      image.src = cropImageSrc;
      await imageLoaded;

      const canvas = document.createElement('canvas');
      canvas.width = croppedAreaPixels.width;
      canvas.height = croppedAreaPixels.height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Could not get canvas context');
      }

      ctx.drawImage(
        image,
        croppedAreaPixels.x,
        croppedAreaPixels.y,
        croppedAreaPixels.width,
        croppedAreaPixels.height,
        0,
        0,
        croppedAreaPixels.width,
        croppedAreaPixels.height
      );

      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, 'image/jpeg', 0.95);
      });

      if (!blob) {
        throw new Error('Failed to create image blob');
      }

      const fileName = `cropped-${Date.now()}.jpg`;
      const croppedFile = new File([blob], fileName, {
        type: 'image/jpeg',
        lastModified: Date.now()
      });

      setLocalMember(prev => ({
        ...prev,
        image: croppedFile,
      }));

      const previewUrl = URL.createObjectURL(blob);
      setImagePreview(previewUrl);

      setIsCropping(false);
      setCropModalOpen(false);
      setCropImageSrc('');

    } catch (error) {
      console.error('Error cropping image:', error);
      setIsCropping(false);
      alert('Failed to crop image. Please try again.');
    }
  }, [cropImageSrc, croppedAreaPixels]);

  const handleSave = () => {
    onSave(localMember);
  };

  const addSkill = () => {
    setLocalMember((prev) => ({
      ...prev,
      skills: [...(prev.skills || []), ""],
    }));
  };

  const updateSkill = (index: number, value: string) => {
    const updatedSkills = [...(localMember.skills || [])];
    updatedSkills[index] = value;
    setLocalMember((prev) => ({
      ...prev,
      skills: updatedSkills,
    }));
  };

  const removeSkill = (index: number) => {
    setLocalMember((prev) => ({
      ...prev,
      skills: prev.skills?.filter((_, i) => i !== index) || [],
    }));
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Main Team Modal */}
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        >
          <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
            <h2 className="text-lg font-bold">
              {isEdit ? "Edit Team Member" : "Add Team Member"}
            </h2>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>

          <div className="p-6 space-y-4">
            {/* Profile Image Section with Crop Option */}
            <div className="flex flex-col items-center mb-6">
              <div className="relative w-32 h-32 mb-4">
                {imagePreview ? (
                  <Image
                    src={imagePreview}
                    alt="Profile preview"
                    fill
                    className="rounded-full object-cover border-4 border-white shadow-lg"
                    sizes="128px"
                  />
                ) : (
                  <div className="w-full h-full rounded-full bg-gray-200 flex items-center justify-center">
                    <Users className="w-16 h-16 text-gray-400" />
                  </div>
                )}
              </div>
              <div className="flex flex-col items-center">
                <Label htmlFor="image-upload" className="cursor-pointer">
                  <Button variant="outline" size="sm" asChild>
                    <span>
                      <Upload className="w-4 h-4 mr-2" />
                      {localMember.image ? "Change Photo" : "Upload Photo"}
                    </span>
                  </Button>
                </Label>
                <Input
                  id="image-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <p className="text-xs text-gray-500 mt-2 text-center">
                  Recommended: Upload any image <br />
                  You can crop to 397:287 ratio after uploading
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Member Type *</Label>
                <select
                  value={localMember.member_type}
                  onChange={(e) =>
                    setLocalMember({
                      ...localMember,
                      member_type: e.target.value as any,
                    })
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm mt-1"
                >
                  <option value="employee">Employee</option>
                  <option value="executive">Executive</option>
                  <option value="founder">Founder</option>
                  <option value="alumni">Alumni</option>
                </select>
              </div>

              <div>
                <Label className="text-sm font-medium">Status</Label>
                <select
                  value={localMember.status}
                  onChange={(e) =>
                    setLocalMember({
                      ...localMember,
                      status: e.target.value as any,
                    })
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm mt-1"
                >
                  <option value="Active">Active</option>
                  <option value="Alumni">Alumni</option>
                </select>
              </div>

              <div>
                <Label className="text-sm font-medium">Full Name *</Label>
                <Input
                  value={localMember.name}
                  onChange={(e) =>
                    setLocalMember({ ...localMember, name: e.target.value })
                  }
                  placeholder="John Doe"
                  className="mt-1"
                />
              </div>

              <div>
                <Label className="text-sm font-medium">Role *</Label>
                <Input
                  value={localMember.role}
                  onChange={(e) =>
                    setLocalMember({ ...localMember, role: e.target.value })
                  }
                  placeholder="Software Engineer"
                  className="mt-1"
                />
              </div>

              <div>
                <Label className="text-sm font-medium">Department</Label>
                <Input
                  value={localMember.department}
                  onChange={(e) =>
                    setLocalMember({
                      ...localMember,
                      department: e.target.value,
                    })
                  }
                  placeholder="Engineering"
                  className="mt-1"
                />
              </div>

              <div>
                <Label className="text-sm font-medium">Location</Label>
                <Input
                  value={localMember.location}
                  onChange={(e) =>
                    setLocalMember({
                      ...localMember,
                      location: e.target.value,
                    })
                  }
                  placeholder="San Francisco, CA"
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-sm font-medium">Member ID</Label>
                <Input
                  value={localMember.memberID || ""}
                  onChange={(e) =>
                    setLocalMember({
                      ...localMember,
                      memberID: e.target.value,
                    })
                  }
                  placeholder="DI10001"
                  className="mt-1"
                />
              </div>

              <div>
                <Label className="text-sm font-medium">Join Date</Label>
                <Input
                  type="date"
                  value={localMember.joinDate || ""}
                  onChange={(e) =>
                    setLocalMember({
                      ...localMember,
                      joinDate: e.target.value,
                    })
                  }
                  className="mt-1"
                />
              </div>

              <div>
                <Label className="text-sm font-medium">Education</Label>
                <Input
                  value={localMember.education}
                  onChange={(e) =>
                    setLocalMember({
                      ...localMember,
                      education: e.target.value,
                    })
                  }
                  placeholder="B.S. Computer Science"
                  className="mt-1"
                />
              </div>

              <div>
                <Label className="text-sm font-medium">LinkedIn URL</Label>
                <Input
                  type="url"
                  value={localMember.linkedin_url || ""}
                  onChange={(e) =>
                    setLocalMember({
                      ...localMember,
                      linkedin_url: e.target.value,
                    })
                  }
                  placeholder="https://linkedin.com/in/username"
                  className="mt-1"
                />
              </div>
            </div>

            {/* Skills Section */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-sm font-medium">Skills</Label>
                <Button
                  type="button"
                  onClick={addSkill}
                  size="sm"
                  variant="outline"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Add Skill
                </Button>
              </div>
              <div className="space-y-2">
                {localMember.skills?.map((skill, index) => (
                  <div key={index} className="flex gap-2">
                    <Input
                      value={skill}
                      onChange={(e) => updateSkill(index, e.target.value)}
                      placeholder={`Skill ${index + 1}`}
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeSkill(index)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            {/* Bio */}
            <div>
              <Label className="text-sm font-medium">Bio *</Label>
              <Textarea
                value={localMember.bio}
                onChange={(e) =>
                  setLocalMember({ ...localMember, bio: e.target.value })
                }
                placeholder="Tell us about this team member..."
                rows={4}
                className="mt-1"
              />
            </div>
          </div>

          <div className="sticky bottom-0 bg-white border-t px-6 py-4 flex justify-end gap-3">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={!localMember.name || !localMember.role || !localMember.bio}
              className="bg-primary"
            >
              <Save className="w-4 h-4 mr-2" />
              {isEdit ? "Update Member" : "Add Member"}
            </Button>
          </div>
        </motion.div>
      </div>

      {/* Crop Modal */}
      {cropModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[999] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full"
          >
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">Crop Image</h2>
              <p className="text-sm text-gray-500">Adjust crop to 397:287 ratio</p>
              <Button variant="ghost" size="icon" onClick={() => setCropModalOpen(false)}>
                <X className="w-5 h-5" />
              </Button>
            </div>

            <div className="p-6">
              <div className="relative h-[400px] w-full bg-black rounded-lg overflow-hidden">
                {cropImageSrc && (
                  <Cropper
                    image={cropImageSrc}
                    crop={crop}
                    zoom={zoom}
                    aspect={CROP_RATIO}
                    onCropChange={setCrop}
                    onZoomChange={setZoom}
                    onCropComplete={onCropComplete}
                    cropShape="rect"
                    showGrid={true}
                    restrictPosition={false}
                    style={{
                      containerStyle: {
                        width: "100%",
                        height: "100%",
                      },
                    }}
                  />
                )}
              </div>

              <div className="mt-6 space-y-4">
                <div>
                  <Label className="text-sm font-medium mb-2 block">Zoom</Label>
                  <input
                    type="range"
                    min={1}
                    max={3}
                    step={0.1}
                    value={zoom}
                    onChange={(e) => setZoom(parseFloat(e.target.value))}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  />
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>1x</span>
                    <span>{zoom.toFixed(1)}x</span>
                    <span>3x</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="sticky bottom-0 bg-white border-t px-6 py-4 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setCropModalOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={createCroppedImage}
                disabled={isCropping}
                className="bg-primary"
              >
                {isCropping ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Cropping...
                  </div>
                ) : (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Apply Crop
                  </>
                )}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </>
  );
};

// Service Modal Component
const ServiceModal = ({
  isOpen,
  onClose,
  service,
  onSave,
  isEdit = false,
  teamMembers = [],
  entityName = "Service",
  isGis = false,
  enableExplore = false,
}: {
  isOpen: boolean;
  onClose: () => void;
  service: Partial<ServiceForm> & { explore?: ExploreSection };
  onSave: (service: Partial<ServiceForm> & { explore?: ExploreSection }) => void;
  isEdit?: boolean;
  teamMembers?: TeamMember[];
  entityName?: string;
  isGis?: boolean;
  enableExplore?: boolean;
}) => {
  const [activeTab, setActiveTab] = useState("basic");
  const [exploreImageUrlDrafts, setExploreImageUrlDrafts] = useState<
    Record<number, string>
  >({});
  const [exploreKeyBenefitsDrafts, setExploreKeyBenefitsDrafts] = useState<
    Record<number, string>
  >({});
  const [exploreTechnologiesDrafts, setExploreTechnologiesDrafts] = useState<
    Record<number, string>
  >({});
  const [explorePrimaryFeatureDrafts, setExplorePrimaryFeatureDrafts] = useState<
    Record<number, string>
  >({});
  const [exploreSecondaryFeatureDrafts, setExploreSecondaryFeatureDrafts] = useState<
    Record<number, string>
  >({});

  const slugifyTitle = (value: string) =>
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

  const [localService, setLocalService] = useState<Partial<ServiceForm>>(() => ({
    id: "",
    title: "",
    description: "",
    image: "",
    long_description: "",
    features: [],
    benefits: [],
    technologies: [],
    developers: [],
    demo_video_url: "",
    status: "active",
    sort_order: 0,
    show_on_homepage: false,
    use_cases: [],
    ...(enableExplore
      ? {
        explore: {
          title: "",
          subsections: [],
        } as ExploreSection,
      }
      : {}),
    ...service,
  }));

  useEffect(() => {
    setLocalService((prev) => ({
      ...prev,
      ...service,
      use_cases: service.use_cases ?? prev.use_cases ?? [],
      ...(enableExplore
        ? {
          explore:
            (service as any).explore ??
            (prev as any).explore ??
            ({ title: "", subsections: [] } as ExploreSection),
        }
        : { explore: undefined }),
    }));
  }, [service, enableExplore]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSave(localService);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLocalService((prev) => ({
        ...prev,
        image: file,
      }));
    }
  };

  const addListItem = (field: "features" | "benefits" | "technologies") => {
    setLocalService((prev) => ({
      ...prev,
      [field]: [...(prev[field] || []), ""],
    }));
  };

  const updateListItem = (field: "features" | "benefits" | "technologies", index: number, value: string) => {
    const updatedList = [...(localService[field] || [])];
    updatedList[index] = value;
    setLocalService((prev) => ({
      ...prev,
      [field]: updatedList,
    }));
  };

  const removeListItem = (field: "features" | "benefits" | "technologies", index: number) => {
    setLocalService((prev) => ({
      ...prev,
      [field]: prev[field]?.filter((_, i) => i !== index) || [],
    }));
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
      >
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">
            {isEdit ? `Edit ${entityName}` : `Add New ${entityName}`}
          </h2>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="w-5 h-5" />
          </Button>
        </div>

        <div className="p-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList
              className={`grid w-full ${enableExplore ? "grid-cols-5" : "grid-cols-4"} mb-6 gap-1`}
            >
              <TabsTrigger value="basic" className="text-xs py-2 px-1 truncate">
                Basic Info
              </TabsTrigger>
              <TabsTrigger value="details" className="text-xs py-2 px-1 truncate">
                Details
              </TabsTrigger>
              <TabsTrigger value="advanced" className="text-xs py-2 px-1 truncate">
                Advanced
              </TabsTrigger>
              <TabsTrigger value="useCases" className="text-xs py-2 px-1 truncate">
                Use Cases
              </TabsTrigger>
              {enableExplore && (
                <TabsTrigger value="explore" className="text-xs py-2 px-1 truncate">
                  Explore
                </TabsTrigger>
              )}
            </TabsList>

            {/* BASIC TAB */}
            <TabsContent value="basic" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="id">Service ID *</Label>
                  <Input
                    id="id"
                    value={localService.id || ""}
                    onChange={(e) =>
                      setLocalService({
                        ...localService,
                        id: e.target.value.toLowerCase().replace(/\s+/g, '-'),
                      })
                    }
                    placeholder="fullstack-development"
                    disabled={isEdit}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Unique identifier (lowercase with hyphens)
                  </p>
                </div>
                <div>
                  <Label htmlFor="title">Service Title *</Label>
                  <Input
                    id="title"
                    value={localService.title || ""}
                    onChange={(e) =>
                      setLocalService({
                        ...localService,
                        title: e.target.value,
                      })
                    }
                    placeholder="Fullstack Development"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="description">Short Description *</Label>
                <Textarea
                  id="description"
                  value={localService.description || ""}
                  onChange={(e) =>
                    setLocalService({
                      ...localService,
                      description: e.target.value,
                    })
                  }
                  placeholder="Brief description for cards..."
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="demo_video_url">Demo Video URL</Label>
                  <Input
                    id="demo_video_url"
                    value={localService.demo_video_url || ""}
                    onChange={(e) =>
                      setLocalService({
                        ...localService,
                        demo_video_url: e.target.value,
                      })
                    }
                    placeholder="https://youtube.com/watch?v=..."
                  />
                </div>
                <div>
                  <Label htmlFor="status">Status</Label>
                  <select
                    id="status"
                    value={localService.status}
                    onChange={(e) =>
                      setLocalService({
                        ...localService,
                        status: e.target.value as "active" | "inactive",
                      })
                    }
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
            </TabsContent>

            {/* DETAILS TAB */}
            <TabsContent value="details" className="space-y-4">
              <div>
                <Label htmlFor="long_description">Long Description</Label>
                <Textarea
                  id="long_description"
                  value={localService.long_description || ""}
                  onChange={(e) =>
                    setLocalService({
                      ...localService,
                      long_description: e.target.value,
                    })
                  }
                  placeholder="Detailed service description with HTML support..."
                  rows={6}
                />
                <p className="text-xs text-gray-500 mt-1">
                  You can use HTML tags for formatting
                </p>
              </div>

              {/* Features */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <Label>Features</Label>
                  <Button type="button" onClick={() => addListItem("features")} size="sm">
                    <Plus className="w-4 h-4 mr-1" />
                    Add Feature
                  </Button>
                </div>
                <div className="space-y-2">
                  {localService.features?.map((feature, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        value={feature}
                        onChange={(e) => updateListItem("features", index, e.target.value)}
                        placeholder={`Feature ${index + 1}`}
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => removeListItem("features", index)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Benefits */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <Label>Benefits</Label>
                  <Button type="button" onClick={() => addListItem("benefits")} size="sm">
                    <Plus className="w-4 h-4 mr-1" />
                    Add Benefit
                  </Button>
                </div>
                <div className="space-y-2">
                  {localService.benefits?.map((benefit, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        value={benefit}
                        onChange={(e) => updateListItem("benefits", index, e.target.value)}
                        placeholder={`Benefit ${index + 1}`}
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => removeListItem("benefits", index)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Technologies */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <Label>Technologies</Label>
                  <Button type="button" onClick={() => addListItem("technologies")} size="sm">
                    <Plus className="w-4 h-4 mr-1" />
                    Add Technology
                  </Button>
                </div>
                <div className="space-y-2">
                  {localService.technologies?.map((tech, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        value={tech}
                        onChange={(e) => updateListItem("technologies", index, e.target.value)}
                        placeholder={`Technology ${index + 1}`}
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => removeListItem("technologies", index)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>

            {/* ADVANCED TAB */}
            <TabsContent value="advanced" className="space-y-4">
              {/* Image Upload */}
              <div>
                <Label htmlFor="image">
                  {typeof localService.image === "string" && localService.image ? "Replace Service Image" : "Service Image"}
                </Label>
                <Input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setLocalService({ ...localService, image: file });
                    }
                  }}
                  className="h-10 cursor-pointer"
                  title="Choose a new image to replace the current one"
                />
                {isFile(localService.image) && (
                  <p className="text-xs text-green-600 mt-1">
                    Selected: {(localService.image as File).name}
                  </p>
                )}
                {typeof localService.image === "string" && localService.image && (
                  <div className="mt-2">
                    <p className="text-xs text-muted-foreground mb-1">Current image (leave input empty to keep):</p>
                    <img
                      src={
                        typeof service.image === "string" && service.image
                          ? service.image.startsWith("http")
                            ? service.image
                            : `${API_URL}${service.image}`
                          : "/placeholder-service.png"
                      }
                      alt="Service preview"
                      className="w-60 h-32 object-cover rounded-lg border border-border/50 mt-1"
                    />
                  </div>
                )}
              </div>
              {/* PDF Booklet */}
              <div>
                <Label htmlFor="pdf_booklet">
                  {typeof localService.pdf_booklet === "string" && localService.pdf_booklet ? "Replace PDF Booklet (stored on CDN)" : "PDF Booklet (stored on CDN)"}
                </Label>
                <Input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setLocalService({ ...localService, pdf_booklet: file });
                    }
                  }}
                  className="h-10 cursor-pointer"
                  title="Choose a new PDF to replace the current one"
                />
                {isFile(localService.pdf_booklet) && (
                  <p className="text-xs text-green-600 mt-1">
                    Selected: {(localService.pdf_booklet as File).name}
                  </p>
                )}
                {typeof localService.pdf_booklet === "string" && localService.pdf_booklet && (
                  <div className="mt-2 flex items-center gap-2">
                    <a
                      href={
                        localService.pdf_booklet.startsWith("http")
                          ? localService.pdf_booklet
                          : `${API_URL}${localService.pdf_booklet}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-medium text-blue-600 hover:underline flex items-center"
                    >
                      <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                      View Current PDF
                    </a>
                    <span className="text-xs text-muted-foreground">(leave input empty to keep this file)</span>
                  </div>
                )}
              </div>

              {/* Developers */}
              <div>
                <Label>Developers (Team Members)</Label>
                <div className="border rounded-md p-3 max-h-60 overflow-y-auto">
                  {teamMembers.map((member) => (
                    <div key={member.id} className="flex items-center gap-2 py-1">
                      <input
                        type="checkbox"
                        id={`dev-${member.id}`}
                        checked={localService.developers?.includes(Number(member.id))}
                        onChange={(e) => {
                          const currentDevs = [...(localService.developers || [])];
                          if (e.target.checked) {
                            currentDevs.push(Number(member.id));
                          } else {
                            const index = currentDevs.indexOf(Number(member.id));
                            if (index > -1) currentDevs.splice(index, 1);
                          }
                          setLocalService({
                            ...localService,
                            developers: currentDevs,
                          });
                        }}
                        className="rounded border-gray-300"
                      />
                      <Label htmlFor={`dev-${member.id}`} className="text-sm cursor-pointer flex-1">
                        {member.name} - {member.role}
                      </Label>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Select team members involved in this service
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="sort_order">Sort Order</Label>
                  <Input
                    id="sort_order"
                    type="number"
                    value={localService.sort_order || 0}
                    onChange={(e) =>
                      setLocalService({
                        ...localService,
                        sort_order: parseInt(e.target.value) || 0,
                      })
                    }
                    placeholder="0"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Lower numbers appear first
                  </p>
                </div>

                {/* Show on Home Page Toggle */}
                <div>
                  <Label>Home Page Visibility</Label>
                  <div className="flex items-center gap-2 mt-2 p-3 border rounded-md">
                    <input
                      type="checkbox"
                      id="show_on_homepage"
                      checked={localService.show_on_homepage || false}
                      onChange={(e) =>
                        setLocalService({
                          ...localService,
                          show_on_homepage: e.target.checked,
                        })
                      }
                      className="w-4 h-4 rounded border-gray-300"
                    />
                    <div className="flex flex-col">
                      <Label htmlFor="show_on_homepage" className="cursor-pointer text-sm font-medium">
                        Show on Home Page
                      </Label>
                      <span className="text-xs text-gray-500 mt-0.5">
                        Display this service in the Home Page "What We Do" section.
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* USE CASES TAB */}
            <TabsContent value="useCases" className="space-y-4">
              <div className="flex justify-between items-center">
                <Label>Use Cases</Label>
                <Button
                  type="button"
                  onClick={() => {
                    setLocalService((prev) => ({
                      ...prev,
                      use_cases: [
                        ...(prev.use_cases || []),
                        {
                          title: "",
                          description: "",
                          image: "",
                          layout:
                            (prev.use_cases?.length || 0) % 2 === 0
                              ? "image_left"
                              : "image_right",
                        },
                      ],
                    }));
                  }}
                  size="sm"
                >
                  <Plus className="w-4 h-4 mr-1" /> Add Use Case
                </Button>
              </div>

              <div className="space-y-6">
                {(localService.use_cases || []).map((uc, index) => {
                  const imageValue = uc.image;
                  const previewSrc =
                    imageValue instanceof File
                      ? URL.createObjectURL(imageValue)
                      : typeof imageValue === "string" && imageValue
                        ? imageValue.startsWith("http")
                          ? imageValue
                          : `${API_URL}${imageValue.startsWith("/") ? "" : "/"}${imageValue}`
                        : "";

                  return (
                    <Card key={index} className="p-4 border border-gray-200">
                      <div className="flex justify-between items-start mb-3">
                        <h4 className="font-medium">Use Case #{index + 1}</h4>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            const updated = [...(localService.use_cases || [])];
                            updated.splice(index, 1);
                            setLocalService((prev) => ({ ...prev, use_cases: updated }));
                          }}
                          className="text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>

                      <div className="space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <Label className="text-xs">Title</Label>
                            <Input
                              value={uc.title}
                              onChange={(e) => {
                                const updated = [...(localService.use_cases || [])];
                                updated[index] = {
                                  ...updated[index],
                                  title: e.target.value,
                                };
                                setLocalService((prev) => ({ ...prev, use_cases: updated }));
                              }}
                              placeholder="e.g., Urban Planning"
                            />
                          </div>

                          <div>
                            <Label className="text-xs">Layout</Label>
                            <select
                              value={uc.layout || "image_left"}
                              onChange={(e) => {
                                const updated = [...(localService.use_cases || [])];
                                updated[index] = {
                                  ...updated[index],
                                  layout: e.target.value as "image_left" | "image_right",
                                };
                                setLocalService((prev) => ({ ...prev, use_cases: updated }));
                              }}
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            >
                              <option value="image_left">Left Image | Right Text</option>
                              <option value="image_right">Right Image | Left Text</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <Label className="text-xs">Description</Label>
                          <Textarea
                            value={uc.description}
                            onChange={(e) => {
                              const updated = [...(localService.use_cases || [])];
                              updated[index] = {
                                ...updated[index],
                                description: e.target.value,
                              };
                              setLocalService((prev) => ({ ...prev, use_cases: updated }));
                            }}
                            placeholder="Describe how this applies..."
                            rows={3}
                          />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <Label className="text-xs">Image Upload</Label>
                            <Input
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const updated = [...(localService.use_cases || [])];
                                updated[index] = { ...updated[index], image: file };
                                setLocalService((prev) => ({ ...prev, use_cases: updated }));
                              }}
                            />
                          </div>

                          <div>
                            <Label className="text-xs">Image URL</Label>
                            <Input
                              value={typeof uc.image === "string" ? uc.image : ""}
                              onChange={(e) => {
                                const updated = [...(localService.use_cases || [])];
                                updated[index] = { ...updated[index], image: e.target.value };
                                setLocalService((prev) => ({ ...prev, use_cases: updated }));
                              }}
                              placeholder="https://example.com/image.jpg"
                            />
                          </div>
                        </div>

                        {previewSrc && (
                          <div className="mt-2">
                            <img
                              src={previewSrc}
                              alt="Preview"
                              className="w-40 h-24 object-cover rounded"
                              onError={(e) => (e.currentTarget.style.display = "none")}
                            />
                          </div>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>

              {(!localService.use_cases || localService.use_cases.length === 0) && (
                <p className="text-sm text-gray-500 text-center py-8 border border-dashed rounded-lg">
                  No use cases added yet. Click "Add Use Case" to start.
                </p>
              )}
            </TabsContent>

            {enableExplore && (
              <TabsContent value="explore" className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-sm">Explore Box Title (optional)</Label>
                  <Input
                    value={(localService as any).explore?.title || ""}
                    onChange={(e) => {
                      setLocalService((prev) => ({
                        ...prev,
                        explore: {
                          title: e.target.value,
                          subsections: (prev as any).explore?.subsections || [],
                        },
                      }));
                    }}
                    placeholder={`Explore ${localService.title || ""}`}
                  />
                </div>

                <div className="flex justify-between items-center">
                  <Label>Explore Subsections</Label>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setLocalService((prev) => ({
                        ...prev,
                        explore: {
                          title: (prev as any).explore?.title || "",
                          subsections: [
                            ...(((prev as any).explore?.subsections as ExploreSubsection[]) || []),
                            {
                              title: "",
                              slug: "",
                              short_description: "",
                              description: "",
                              images: [],
                              technologies: [],
                              developers: [],
                              use_cases: [],
                              highlight: "",
                              key_benefits: [],
                              primary_block: { title: "", description: "", features: [] },
                              secondary_block: { title: "", description: "", features: [] },
                            },
                          ],
                        },
                      }));
                    }}
                  >
                    <Plus className="w-4 h-4 mr-1" /> Add Subsection
                  </Button>
                </div>

                <div className="space-y-6">
                  {(((localService as any).explore?.subsections as ExploreSubsection[]) || []).map(
                    (sub, index) => (
                      <Card key={index} className="p-4 border border-gray-200">
                        <div className="flex justify-between items-start mb-3">
                          <h4 className="font-medium">Subsection #{index + 1}</h4>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-600"
                            onClick={() => {
                              setLocalService((prev) => ({
                                ...prev,
                                explore: {
                                  title: (prev as any).explore?.title || "",
                                  subsections: (
                                    (((prev as any).explore?.subsections as ExploreSubsection[]) || []).filter(
                                      (_, i) => i !== index
                                    )
                                  ),
                                },
                              }));
                            }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>

                        <div className="space-y-3">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                              <Label className="text-xs">Title</Label>
                              <Input
                                value={sub.title}
                                onChange={(e) => {
                                  const title = e.target.value;
                                  const slug = slugifyTitle(title);
                                  setLocalService((prev) => {
                                    const current =
                                      (((prev as any).explore?.subsections as ExploreSubsection[]) || []).slice();
                                    current[index] = { ...current[index], title, slug };
                                    return {
                                      ...prev,
                                      explore: {
                                        title: (prev as any).explore?.title || "",
                                        subsections: current,
                                      },
                                    };
                                  });
                                }}
                                placeholder="Advanced DSM Classification"
                              />
                            </div>
                            <div>
                              <Label className="text-xs">Slug (auto)</Label>
                              <Input value={sub.slug} disabled placeholder="advanced-dsm-classification" />
                            </div>
                          </div>

                          <div>
                            <Label className="text-xs">Short Description</Label>
                            <Textarea
                              value={sub.short_description}
                              onChange={(e) => {
                                const value = e.target.value;
                                setLocalService((prev) => {
                                  const current =
                                    (((prev as any).explore?.subsections as ExploreSubsection[]) || []).slice();
                                  current[index] = { ...current[index], short_description: value };
                                  return {
                                    ...prev,
                                    explore: {
                                      title: (prev as any).explore?.title || "",
                                      subsections: current,
                                    },
                                  };
                                });
                              }}
                              rows={2}
                              placeholder="Short summary shown under the subsection title"
                            />
                          </div>

                          <div>
                            <Label className="text-xs">Description</Label>
                            <Textarea
                              value={sub.description}
                              onChange={(e) => {
                                const value = e.target.value;
                                setLocalService((prev) => {
                                  const current =
                                    (((prev as any).explore?.subsections as ExploreSubsection[]) || []).slice();
                                  current[index] = { ...current[index], description: value };
                                  return {
                                    ...prev,
                                    explore: {
                                      title: (prev as any).explore?.title || "",
                                      subsections: current,
                                    },
                                  };
                                });
                              }}
                              rows={4}
                              placeholder="Full subsection description"
                            />
                          </div>

                          <div>
                            <Label className="text-xs">Highlight Paragraph</Label>
                            <Textarea
                              value={sub.highlight || ""}
                              onChange={(e) => {
                                const value = e.target.value;
                                setLocalService((prev) => {
                                  const current =
                                    (((prev as any).explore?.subsections as ExploreSubsection[]) || []).slice();
                                  current[index] = { ...current[index], highlight: value };
                                  return {
                                    ...prev,
                                    explore: {
                                      title: (prev as any).explore?.title || "",
                                      subsections: current,
                                    },
                                  };
                                });
                              }}
                              rows={4}
                              placeholder="Highlight paragraph shown beside the LiDAR content cards"
                            />
                          </div>

                          <div>
                            <Label className="text-xs">Key Benefits (comma-separated)</Label>
                            <Input
                              value={
                                exploreKeyBenefitsDrafts[index] ??
                                (sub.key_benefits || []).join(", ")
                              }
                              onChange={(e) => {
                                const raw = e.target.value;
                                setExploreKeyBenefitsDrafts((prev) => ({
                                  ...prev,
                                  [index]: raw,
                                }));
                                const list = raw
                                  .split(",")
                                  .map((item) => item.trim())
                                  .filter(Boolean);
                                setLocalService((prev) => {
                                  const current =
                                    (((prev as any).explore?.subsections as ExploreSubsection[]) || []).slice();
                                  current[index] = { ...current[index], key_benefits: list };
                                  return {
                                    ...prev,
                                    explore: {
                                      title: (prev as any).explore?.title || "",
                                      subsections: current,
                                    },
                                  };
                                });
                              }}
                              placeholder="Accurate terrain, Faster planning, Better visualization"
                            />
                          </div>

                          <Card className="p-4 border border-gray-200 bg-muted/20">
                            <div className="space-y-3">
                              <Label className="text-xs font-semibold">Primary Service Card</Label>
                              <Input
                                value={sub.primary_block?.title || ""}
                                onChange={(e) => {
                                  const value = e.target.value;
                                  setLocalService((prev) => {
                                    const current =
                                      (((prev as any).explore?.subsections as ExploreSubsection[]) || []).slice();
                                    current[index] = {
                                      ...current[index],
                                      primary_block: {
                                        title: value,
                                        description: current[index]?.primary_block?.description || "",
                                        features: current[index]?.primary_block?.features || [],
                                      },
                                    };
                                    return {
                                      ...prev,
                                      explore: {
                                        title: (prev as any).explore?.title || "",
                                        subsections: current,
                                      },
                                    };
                                  });
                                }}
                                placeholder="End-to-End LiDAR Solutions"
                              />
                              <Textarea
                                value={sub.primary_block?.description || ""}
                                onChange={(e) => {
                                  const value = e.target.value;
                                  setLocalService((prev) => {
                                    const current =
                                      (((prev as any).explore?.subsections as ExploreSubsection[]) || []).slice();
                                    current[index] = {
                                      ...current[index],
                                      primary_block: {
                                        title: current[index]?.primary_block?.title || "",
                                        description: value,
                                        features: current[index]?.primary_block?.features || [],
                                      },
                                    };
                                    return {
                                      ...prev,
                                      explore: {
                                        title: (prev as any).explore?.title || "",
                                        subsections: current,
                                      },
                                    };
                                  });
                                }}
                                rows={3}
                                placeholder="Primary card description"
                              />
                              <Input
                                value={
                                  explorePrimaryFeatureDrafts[index] ??
                                  (sub.primary_block?.features || []).join(", ")
                                }
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  setExplorePrimaryFeatureDrafts((prev) => ({
                                    ...prev,
                                    [index]: raw,
                                  }));
                                  const list = raw
                                    .split(",")
                                    .map((item) => item.trim())
                                    .filter(Boolean);
                                  setLocalService((prev) => {
                                    const current =
                                      (((prev as any).explore?.subsections as ExploreSubsection[]) || []).slice();
                                    current[index] = {
                                      ...current[index],
                                      primary_block: {
                                        title: current[index]?.primary_block?.title || "",
                                        description: current[index]?.primary_block?.description || "",
                                        features: list,
                                      },
                                    };
                                    return {
                                      ...prev,
                                      explore: {
                                        title: (prev as any).explore?.title || "",
                                        subsections: current,
                                      },
                                    };
                                  });
                                }}
                                placeholder="Data Acquisition, Point Cloud Processing, 3D Modeling"
                              />
                            </div>
                          </Card>

                          <Card className="p-4 border border-gray-200 bg-muted/20">
                            <div className="space-y-3">
                              <Label className="text-xs font-semibold">Secondary Service Card</Label>
                              <Input
                                value={sub.secondary_block?.title || ""}
                                onChange={(e) => {
                                  const value = e.target.value;
                                  setLocalService((prev) => {
                                    const current =
                                      (((prev as any).explore?.subsections as ExploreSubsection[]) || []).slice();
                                    current[index] = {
                                      ...current[index],
                                      secondary_block: {
                                        title: value,
                                        description: current[index]?.secondary_block?.description || "",
                                        features: current[index]?.secondary_block?.features || [],
                                      },
                                    };
                                    return {
                                      ...prev,
                                      explore: {
                                        title: (prev as any).explore?.title || "",
                                        subsections: current,
                                      },
                                    };
                                  });
                                }}
                                placeholder="Strategic Urban Planning & Design"
                              />
                              <Textarea
                                value={sub.secondary_block?.description || ""}
                                onChange={(e) => {
                                  const value = e.target.value;
                                  setLocalService((prev) => {
                                    const current =
                                      (((prev as any).explore?.subsections as ExploreSubsection[]) || []).slice();
                                    current[index] = {
                                      ...current[index],
                                      secondary_block: {
                                        title: current[index]?.secondary_block?.title || "",
                                        description: value,
                                        features: current[index]?.secondary_block?.features || [],
                                      },
                                    };
                                    return {
                                      ...prev,
                                      explore: {
                                        title: (prev as any).explore?.title || "",
                                        subsections: current,
                                      },
                                    };
                                  });
                                }}
                                rows={3}
                                placeholder="Secondary card description"
                              />
                              <Input
                                value={
                                  exploreSecondaryFeatureDrafts[index] ??
                                  (sub.secondary_block?.features || []).join(", ")
                                }
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  setExploreSecondaryFeatureDrafts((prev) => ({
                                    ...prev,
                                    [index]: raw,
                                  }));
                                  const list = raw
                                    .split(",")
                                    .map((item) => item.trim())
                                    .filter(Boolean);
                                  setLocalService((prev) => {
                                    const current =
                                      (((prev as any).explore?.subsections as ExploreSubsection[]) || []).slice();
                                    current[index] = {
                                      ...current[index],
                                      secondary_block: {
                                        title: current[index]?.secondary_block?.title || "",
                                        description: current[index]?.secondary_block?.description || "",
                                        features: list,
                                      },
                                    };
                                    return {
                                      ...prev,
                                      explore: {
                                        title: (prev as any).explore?.title || "",
                                        subsections: current,
                                      },
                                    };
                                  });
                                }}
                                placeholder="Urban Design, Strategic Planning, Policy Analysis"
                              />
                            </div>
                          </Card>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                              <Label className="text-xs">Images Upload (multiple)</Label>
                              <Input
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={(e) => {
                                  const files = Array.from(e.target.files || []);
                                  if (files.length === 0) return;
                                  setLocalService((prev) => {
                                    const current =
                                      (((prev as any).explore?.subsections as ExploreSubsection[]) || []).slice();
                                    const prevImages = current[index]?.images || [];
                                    current[index] = {
                                      ...current[index],
                                      images: [...prevImages, ...files],
                                    };
                                    return {
                                      ...prev,
                                      explore: {
                                        title: (prev as any).explore?.title || "",
                                        subsections: current,
                                      },
                                    };
                                  });
                                }}
                              />
                            </div>
                            <div>
                              <Label className="text-xs">Add Image URL (optional)</Label>
                              <div className="flex gap-2">
                                <Input
                                  value={exploreImageUrlDrafts[index] || ""}
                                  onChange={(e) =>
                                    setExploreImageUrlDrafts((prev) => ({
                                      ...prev,
                                      [index]: e.target.value,
                                    }))
                                  }
                                  placeholder="https://example.com/image.jpg"
                                />
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={() => {
                                    const url = (exploreImageUrlDrafts[index] || "").trim();
                                    if (!url) return;
                                    setLocalService((prev) => {
                                      const current =
                                        (((prev as any).explore?.subsections as ExploreSubsection[]) || []).slice();
                                      const prevImages = current[index]?.images || [];
                                      current[index] = {
                                        ...current[index],
                                        images: [...prevImages, url],
                                      };
                                      return {
                                        ...prev,
                                        explore: {
                                          title: (prev as any).explore?.title || "",
                                          subsections: current,
                                        },
                                      };
                                    });
                                    setExploreImageUrlDrafts((prev) => ({ ...prev, [index]: "" }));
                                  }}
                                >
                                  Add
                                </Button>
                              </div>
                            </div>
                          </div>

                          {(sub.images?.length || 0) > 0 && (
                            <div className="flex flex-wrap gap-2">
                              {sub.images.map((img, imgIdx) => {
                                const src =
                                  img instanceof File
                                    ? URL.createObjectURL(img)
                                    : typeof img === "string" && img
                                      ? img
                                      : "";
                                return (
                                  <div key={imgIdx} className="relative">
                                    <img
                                      src={src}
                                      alt="Preview"
                                      className="w-24 h-16 object-cover rounded border"
                                      onError={(e) => (e.currentTarget.style.display = "none")}
                                    />
                                    <button
                                      type="button"
                                      className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-600 text-white text-xs"
                                      onClick={() => {
                                        setLocalService((prev) => {
                                          const current =
                                            (((prev as any).explore?.subsections as ExploreSubsection[]) || []).slice();
                                          const images = (current[index]?.images || []).filter(
                                            (_, i) => i !== imgIdx
                                          );
                                          current[index] = { ...current[index], images };
                                          return {
                                            ...prev,
                                            explore: {
                                              title: (prev as any).explore?.title || "",
                                              subsections: current,
                                            },
                                          };
                                        });
                                      }}
                                    >
                                      ×
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          <div>
                            <Label className="text-xs">Technicals (comma-separated)</Label>
                            <Input
                              value={
                                exploreTechnologiesDrafts[index] ??
                                (sub.technologies || []).join(", ")
                              }
                              onChange={(e) => {
                                const raw = e.target.value;
                                setExploreTechnologiesDrafts((prev) => ({
                                  ...prev,
                                  [index]: raw,
                                }));

                                const list = raw
                                  .split(",")
                                  .map((v) => v.trim())
                                  .filter(Boolean);

                                setLocalService((prev) => {
                                  const current =
                                    (((prev as any).explore?.subsections as ExploreSubsection[]) || []).slice();
                                  current[index] = { ...current[index], technologies: list };
                                  return {
                                    ...prev,
                                    explore: {
                                      title: (prev as any).explore?.title || "",
                                      subsections: current,
                                    },
                                  };
                                });
                              }}
                              placeholder="Point Cloud, Classification, QA"
                            />
                          </div>

                          <div>
                            <Label className="text-xs">Team Members (optional)</Label>
                            <div className="max-h-40 overflow-auto border rounded-md p-2 space-y-2">
                              {teamMembers.map((member) => {
                                const checked = (sub.developers || []).includes(Number(member.id));
                                return (
                                  <div key={member.id} className="flex items-center gap-2">
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={(e) => {
                                        const next = new Set(sub.developers || []);
                                        if (e.target.checked) next.add(Number(member.id));
                                        else next.delete(Number(member.id));

                                        setLocalService((prev) => {
                                          const current =
                                            (((prev as any).explore?.subsections as ExploreSubsection[]) || []).slice();
                                          current[index] = {
                                            ...current[index],
                                            developers: Array.from(next),
                                          };
                                          return {
                                            ...prev,
                                            explore: {
                                              title: (prev as any).explore?.title || "",
                                              subsections: current,
                                            },
                                          };
                                        });
                                      }}
                                      className="rounded border-gray-300"
                                    />
                                    <span className="text-sm">{member.name} - {member.role}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          <div>
                            <div className="flex items-center justify-between">
                              <Label className="text-xs">Subsection Use Cases (optional)</Label>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setLocalService((prev) => {
                                    const current =
                                      (((prev as any).explore?.subsections as ExploreSubsection[]) || []).slice();
                                    const prevUC = current[index]?.use_cases || [];
                                    current[index] = {
                                      ...current[index],
                                      use_cases: [
                                        ...prevUC,
                                        {
                                          title: "",
                                          description: "",
                                          image: "",
                                          layout:
                                            (prevUC.length || 0) % 2 === 0 ? "image_left" : "image_right",
                                        },
                                      ],
                                    };
                                    return {
                                      ...prev,
                                      explore: {
                                        title: (prev as any).explore?.title || "",
                                        subsections: current,
                                      },
                                    };
                                  });
                                }}
                              >
                                <Plus className="w-3 h-3 mr-1" /> Add
                              </Button>
                            </div>

                            {(sub.use_cases || []).length > 0 && (
                              <div className="space-y-3 mt-2">
                                {(sub.use_cases || []).map((uc, ucIdx) => (
                                  <Card key={ucIdx} className="p-3 border border-gray-200">
                                    <div className="flex justify-between items-start mb-2">
                                      <span className="text-sm font-medium">Use Case #{ucIdx + 1}</span>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="text-red-600"
                                        onClick={() => {
                                          setLocalService((prev) => {
                                            const current =
                                              (((prev as any).explore?.subsections as ExploreSubsection[]) || []).slice();
                                            const ucList = (current[index]?.use_cases || []).filter(
                                              (_, i) => i !== ucIdx
                                            );
                                            current[index] = { ...current[index], use_cases: ucList };
                                            return {
                                              ...prev,
                                              explore: {
                                                title: (prev as any).explore?.title || "",
                                                subsections: current,
                                              },
                                            };
                                          });
                                        }}
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </Button>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                      <div>
                                        <Label className="text-[11px]">Title</Label>
                                        <Input
                                          value={uc.title}
                                          onChange={(e) => {
                                            const value = e.target.value;
                                            setLocalService((prev) => {
                                              const current =
                                                (((prev as any).explore?.subsections as ExploreSubsection[]) || []).slice();
                                              const ucList = (current[index]?.use_cases || []).slice();
                                              ucList[ucIdx] = { ...ucList[ucIdx], title: value };
                                              current[index] = { ...current[index], use_cases: ucList };
                                              return {
                                                ...prev,
                                                explore: {
                                                  title: (prev as any).explore?.title || "",
                                                  subsections: current,
                                                },
                                              };
                                            });
                                          }}
                                        />
                                      </div>
                                      <div>
                                        <Label className="text-[11px]">Layout</Label>
                                        <select
                                          value={uc.layout || "image_left"}
                                          onChange={(e) => {
                                            const value = e.target.value as "image_left" | "image_right";
                                            setLocalService((prev) => {
                                              const current =
                                                (((prev as any).explore?.subsections as ExploreSubsection[]) || []).slice();
                                              const ucList = (current[index]?.use_cases || []).slice();
                                              ucList[ucIdx] = { ...ucList[ucIdx], layout: value };
                                              current[index] = { ...current[index], use_cases: ucList };
                                              return {
                                                ...prev,
                                                explore: {
                                                  title: (prev as any).explore?.title || "",
                                                  subsections: current,
                                                },
                                              };
                                            });
                                          }}
                                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                        >
                                          <option value="image_left">Left Image | Right Text</option>
                                          <option value="image_right">Right Image | Left Text</option>
                                        </select>
                                      </div>
                                    </div>

                                    <div className="mt-2">
                                      <Label className="text-[11px]">Description</Label>
                                      <Textarea
                                        rows={2}
                                        value={uc.description}
                                        onChange={(e) => {
                                          const value = e.target.value;
                                          setLocalService((prev) => {
                                            const current =
                                              (((prev as any).explore?.subsections as ExploreSubsection[]) || []).slice();
                                            const ucList = (current[index]?.use_cases || []).slice();
                                            ucList[ucIdx] = { ...ucList[ucIdx], description: value };
                                            current[index] = { ...current[index], use_cases: ucList };
                                            return {
                                              ...prev,
                                              explore: {
                                                title: (prev as any).explore?.title || "",
                                                subsections: current,
                                              },
                                            };
                                          });
                                        }}
                                      />
                                    </div>

                                    <div className="mt-2">
                                      <Label className="text-[11px]">Image URL</Label>
                                      <Input
                                        value={typeof uc.image === "string" ? uc.image : ""}
                                        onChange={(e) => {
                                          const value = e.target.value;
                                          setLocalService((prev) => {
                                            const current =
                                              (((prev as any).explore?.subsections as ExploreSubsection[]) || []).slice();
                                            const ucList = (current[index]?.use_cases || []).slice();
                                            ucList[ucIdx] = { ...ucList[ucIdx], image: value };
                                            current[index] = { ...current[index], use_cases: ucList };
                                            return {
                                              ...prev,
                                              explore: {
                                                title: (prev as any).explore?.title || "",
                                                subsections: current,
                                              },
                                            };
                                          });
                                        }}
                                        placeholder="https://example.com/image.jpg"
                                      />
                                    </div>
                                  </Card>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </Card>
                    )
                  )}

                  {((((localService as any).explore?.subsections as ExploreSubsection[]) || []).length === 0) && (
                    <p className="text-sm text-gray-500 text-center py-8 border border-dashed rounded-lg">
                      Explore is optional. Add a subsection to enable the Explore box on the GIS service page.
                    </p>
                  )}
                </div>
              </TabsContent>
            )}
          </Tabs>

          <div className="sticky bottom-0 bg-white border-t px-6 py-4 flex justify-end gap-3 mt-6">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={!localService.id || !localService.title || !localService.description}
              className="bg-primary"
            >
              <Save className="w-4 h-4 mr-2" />
              {isEdit ? `Update ${entityName}` : `Add ${entityName}`}
            </Button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

// Employee Modal Component
import { EmployeeModal, EmployeeDetailsModal } from "./EmployeeModals";

function AdminDashboardContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  // Drive active tab from URL ?tab= param
  const tabFromUrl = searchParams?.get("tab") ?? "employees";
  const [activeTab, setActiveTab] = useState(tabFromUrl);
  const [siteModifierOpen, setSiteModifierOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<"company" | "project">("company");
  const [projectDropdownOpen, setProjectDropdownOpen] = useState(false);

  const companyTabValues = useMemo(
    () => ["employees", "current-projects", "employee-certificates", "leave-requests", "overtime-requests", "employee-docs"],
    []
  );

  // Keep activeTab & category in sync with URL
  useEffect(() => {
    if (tabFromUrl === "tickets") {
      router.replace("/admin1/dashboard/tickets");
      return;
    }
    setActiveTab(tabFromUrl);
    if (companyTabValues.includes(tabFromUrl)) {
      setSelectedCategory("company");
    } else {
      setSelectedCategory("project");
    }
  }, [tabFromUrl, companyTabValues, router]);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    router.replace(`/admin1/dashboard?tab=${tab}`, { scroll: false });
  };
  const auth = useAuth("admin");
  const [user, setUser] = useState<{ username?: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdminVerified, setIsAdminVerified] = useState(false);
  const [blogCount, setBlogCount] = useState(0);
  const [blogDraftCount, setBlogDraftCount] = useState(0);

  useEffect(() => {
    if (auth.adminLoading || (auth as any).isLoggingOut) return;
    const token = getAdminAccessToken();
    if (!token) {
      router.replace("/login?mode=admin");
      return;
    }
  }, [auth.adminLoading, (auth as any).isLoggingOut, router]);

  useEffect(() => {
    const sync = () => {
      const blogs = loadAdminBlogs();
      setBlogCount(blogs.length);
      setBlogDraftCount(blogs.filter((b) => b.status === "draft").length);
    };
    sync();

    window.addEventListener(BLOGS_UPDATED_EVENT, sync);
    return () => window.removeEventListener(BLOGS_UPDATED_EVENT, sync);
  }, []);

  // Contact Inquiries State
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [loadingInquiries, setLoadingInquiries] = useState(false);
  const [isReplyModalOpen, setIsReplyModalOpen] = useState(false);
  const [selectedInquiry, setSelectedInquiry] = useState<ContactInquiry | null>(null);
  const [replyMessage, setReplyMessage] = useState("");
  const [replyingStatus, setReplyingStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");

  const fetchInquiries = useCallback(async () => {
    setLoadingInquiries(true);
    try {
      const token = getAdminAccessToken();
      const res = await fetch(`${API_URL}/api/admin/contact-inquiries/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setInquiries(data);
      }
    } catch (err) {
      console.error("Error fetching inquiries:", err);
    } finally {
      setLoadingInquiries(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "inquiries") {
      fetchInquiries();
    }
  }, [activeTab, fetchInquiries]);

  // Team State
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(initialTeam);
  const [teamSearch, setTeamSearch] = useState("");
  const [teamDeptFilter, setTeamDeptFilter] = useState("all");
  const [teamStatusFilter, setTeamStatusFilter] = useState("all");
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [editingTeamMember, setEditingTeamMember] = useState<TeamMember | null>(null);
  const [isEditTeamMode, setIsEditTeamMode] = useState(false);

  // Certificates State
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [certificateSearch, setCertificateSearch] = useState("");
  const [isAddCertificateModalOpen, setIsAddCertificateModalOpen] = useState(false);
  const [isEditCertificateModalOpen, setIsEditCertificateModalOpen] = useState(false);
  const [selectedCertificate, setSelectedCertificate] = useState<Certificate | null>(null);
  const [newCertificate, setNewCertificate] = useState<Certificate>({
    name: "",
    description: "",
    certificate_no: "",
    issued_by: "",
    validity: "",
  });

  // Projects State
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [employeeProjects, setEmployeeProjects] = useState<Project[]>([]);
  const [projectCreateScope, setProjectCreateScope] = useState<"public" | "current">("public");
  const [projectSearch, setProjectSearch] = useState("");
  const [projectCategoryFilter, setProjectCategoryFilter] = useState("all");
  const [projectStatusFilter, setProjectStatusFilter] = useState("all");
  const [openProjectMenu, setOpenProjectMenu] = useState<string | null>(null);
  useEffect(() => {
    if (!openProjectMenu) return;
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const wrapper = target?.closest("[data-project-menu-id]") as HTMLElement | null;
      if (wrapper && wrapper.dataset.projectMenuId === openProjectMenu) return;
      setOpenProjectMenu(null);
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [openProjectMenu]);
  const [isAddProjectModalOpen, setIsAddProjectModalOpen] = useState(false);
  const [isAddBlogsModalOpen, setIsAddBlogsModalOpen] = useState(false);
  const [isEditProjectModalOpen, setIsEditProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [editedProject, setEditedProject] = useState<Partial<Project>>({});
  const [newProject, setNewProject] = useState<Partial<ProjectForm>>({
    title: "",
    shortDescription: "",
    description: "",
    category: "mobile",
    client: "",
    image: "",
    technologies: "",
    status: "planned",
    timeline: "",
    team: "",
    color: "from-blue-500 to-purple-600",
    featured: false,
    details: "",
    challenges: "",
    outcomes: "",
    stats: {},
    gallery: [],
    icon: "Briefcase",
    testimonial: undefined,
  });

  // Gallery State
  const [gallery, setGallery] = useState<GalleryItem[]>(initialGallery);
  const [isAddingGallery, setIsAddingGallery] = useState(false);
  const [editingGalleryId, setEditingGalleryId] = useState<string | null>(null);
  const [editedGallery, setEditedGallery] = useState<Partial<GalleryItemForm>>({});
  const [gallerySearch, setGallerySearch] = useState("");
  const [galleryCategoryFilter, setGalleryCategoryFilter] = useState("all");
  const [isAddGalleryModalOpen, setIsAddGalleryModalOpen] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [newGalleryItem, setNewGalleryItem] = useState<Partial<GalleryItemForm>>({
    title: "",
    description: "",
    category: "",
    image: null,
    created_at: "",
  });

  // Products State
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [productSearch, setProductSearch] = useState("");
  const [productCategoryFilter, setProductCategoryFilter] = useState("all");
  const [productStatusFilter, setProductStatusFilter] = useState("all");
  const [isAddProductModalOpen, setIsAddProductModalOpen] = useState(false);
  const [isEditProductModalOpen, setIsEditProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editedProduct, setEditedProduct] = useState<Partial<Product>>({});
  const [newProduct, setNewProduct] = useState<Partial<Product>>({
    name: "",
    tagline: "",
    iconText: "",
    cover: "",
    gallery: [],
    description: "",
    fullDescription: "",
    features: [],
    outcomes: [],
    challenges: [],
    technologies: [],
    stats: [],
    liveUrl: "",
    status: "In Development",
    category: "education",
    platforms: [],
    integrations: [],
    support: [],
    documentationUrl: "",
    demoUrl: "",
    featured: false,
    sortOrder: 0,
  });
  // ==================== GIS SERVICES FUNCTIONS (new) ====================
  const addGisService = async (
    serviceData: Partial<ServiceForm> & { explore?: ExploreSection }
  ) => {
    try {
      const normalized: Partial<ServiceForm> = { ...serviceData };

      if (normalized.use_cases) {
        normalized.use_cases = (await resolveUseCasesForSave(
          normalized.use_cases as any
        )) as any;
      }

      if ((normalized as any).explore) {
        (normalized as any).explore = await resolveExploreForSave(
          (normalized as any).explore
        );
      }

      const formData = new FormData();
      Object.entries(normalized).forEach(([key, value]) => {
        if (value === undefined || value === null) return;

        if (key === "image") {
          if (value instanceof File) {
            formData.append("image", value);
          }
          return;
        }

        if (key === "pdf_booklet") {
          if (value instanceof File) {
            formData.append("pdf_booklet", value);
          }
          return;
        }

        if (key === "explore") {
          formData.append(key, JSON.stringify(value));
          return;
        }

        if (Array.isArray(value)) {
          formData.append(key, JSON.stringify(value));
        } else {
          formData.append(key, value.toString());
        }
      });

      const res = await auth.authFetch(`${API_URL}/api/gis-services/`, {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const created = await res.json();
        setGisServices((prev) => [...prev, created]);
        setIsAddGisServiceModalOpen(false);
        setNewGisService({
          id: "",
          title: "",
          description: "",
          image: "",
          long_description: "",
          features: [],
          benefits: [],
          technologies: [],
          developers: [],
          demo_video_url: "",
          status: "active",
          sort_order: 0,
          use_cases: [],
        });
        alert("GIS Service added successfully!");
      } else {
        const errorData = await res.json();
        console.error("Failed to add GIS service:", errorData);
        alert(`Failed to add GIS service: ${errorData.message || "Unknown error"}`);
      }
    } catch (err) {
      console.error("Error adding GIS service:", err);
      alert("Error adding GIS service. Please try again.");
    }
  };

  const updateGisService = async (
    id: string,
    updatedData: Partial<ServiceForm> & { explore?: ExploreSection }
  ) => {
    try {
      const normalized: Partial<ServiceForm> = { ...updatedData };

      if (normalized.use_cases) {
        normalized.use_cases = (await resolveUseCasesForSave(
          normalized.use_cases as any
        )) as any;
      }

      if ((normalized as any).explore) {
        (normalized as any).explore = await resolveExploreForSave(
          (normalized as any).explore
        );
      }

      const formData = new FormData();
      Object.entries(normalized).forEach(([key, value]) => {
        if (value === undefined || value === null) return;

        if (key === "image") {
          if (value instanceof File) {
            formData.append("image", value);
          }
          return;
        }

        if (key === "pdf_booklet") {
          if (value instanceof File) {
            formData.append("pdf_booklet", value);
          }
          return;
        }

        if (key === "explore") {
          formData.append(key, JSON.stringify(value));
          return;
        }

        if (Array.isArray(value)) {
          formData.append(key, JSON.stringify(value));
        } else {
          formData.append(key, value.toString());
        }
      });

      const res = await auth.authFetch(`${API_URL}/api/gis-services/${id}/`, {
        method: "PUT",
        body: formData,
      });

      if (res.ok) {
        const updated = await res.json();
        setGisServices((prev) => prev.map((s) => (s.id === id ? updated : s)));
        setIsEditGisServiceModalOpen(false);
        setEditingGisService(null);
        alert("GIS Service updated successfully!");
      } else {
        const errorData = await res.json();
        console.error("Failed to update GIS service:", errorData);
        alert(`Failed to update GIS service: ${JSON.stringify(errorData)}`);
      }
    } catch (err) {
      console.error("Error updating GIS service:", err);
      alert("Error updating GIS service. Please try again.");
    }
  };

  // GIS Services State
  const [gisServices, setGisServices] = useState<GisService[]>(initialGisServices);
  const [gisServiceSearch, setGisServiceSearch] = useState("");
  const [gisServiceStatusFilter, setGisServiceStatusFilter] = useState("all");
  const [isAddGisServiceModalOpen, setIsAddGisServiceModalOpen] = useState(false);
  const [isEditGisServiceModalOpen, setIsEditGisServiceModalOpen] = useState(false);
  const [editingGisService, setEditingGisService] = useState<GisService | null>(null);
  const [newGisService, setNewGisService] = useState<
    Partial<ServiceForm> & { explore?: ExploreSection }
  >({
    id: "",
    title: "",
    description: "",
    image: "",
    long_description: "",
    features: [],
    benefits: [],
    technologies: [],
    developers: [],
    demo_video_url: "",
    status: "active",
    sort_order: 0,
    use_cases: [],
    explore: { title: "", subsections: [] },
  });

  // IT Solutions State
  const [solutions, setSolutions] = useState<Service[]>(initialSolutions);
  const [solutionSearch, setSolutionSearch] = useState("");
  const [solutionStatusFilter, setSolutionStatusFilter] = useState("all");
  const [isAddSolutionModalOpen, setIsAddSolutionModalOpen] = useState(false);
  const [isEditSolutionModalOpen, setIsEditSolutionModalOpen] = useState(false);
  const [editingSolution, setEditingSolution] = useState<Service | null>(null);
  const [newSolution, setNewSolution] = useState<
    Partial<ServiceForm> & { explore?: ExploreSection }
  >({
    id: "",
    title: "",
    description: "",
    image: "",
    long_description: "",
    features: [],
    benefits: [],
    technologies: [],
    developers: [],
    demo_video_url: "",
    status: "active",
    sort_order: 0,
    use_cases: [],
    explore: { title: "", subsections: [] },
  });

  // Services State
  const [services, setServices] = useState<Service[]>(initialServices);
  const [serviceSearch, setServiceSearch] = useState("");
  const [serviceStatusFilter, setServiceStatusFilter] = useState("all");
  const [isAddServiceModalOpen, setIsAddServiceModalOpen] = useState(false);
  const [isEditServiceModalOpen, setIsEditServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [newService, setNewService] = useState<
    Partial<ServiceForm> & { explore?: ExploreSection }
  >({
    id: "",
    title: "",
    description: "",
    image: "",
    long_description: "",
    features: [],
    benefits: [],
    technologies: [],
    developers: [],
    demo_video_url: "",
    status: "active",
    sort_order: 0,
    use_cases: [],
    explore: { title: "", subsections: [] },
  });

  // Testimonials State
  const [testimonials, setTestimonials] = useState<Testimonial[]>(initialTestimonials);
  const [testimonialSearch, setTestimonialSearch] = useState("");
  const [testimonialStatusFilter, setTestimonialStatusFilter] = useState("all");
  const [isAddTestimonialModalOpen, setIsAddTestimonialModalOpen] = useState(false);
  const [isEditTestimonialModalOpen, setIsEditTestimonialModalOpen] = useState(false);
  const [editingTestimonial, setEditingTestimonial] = useState<Testimonial | null>(null);
  const [newTestimonial, setNewTestimonial] = useState<Partial<TestimonialForm>>({
    name: "",
    company: "",
    role: "",
    text: "",
    image: null,
    linkedin: "",
    status: "active",
    sort_order: 0,
  });

  // Employees State
  const [employees, setEmployees] = useState<Employee[]>(initialEmployees);
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [employeeDesignationFilter, setEmployeeDesignationFilter] = useState("all");
  const [employeeStatusFilter, setEmployeeStatusFilter] = useState("all");
  const [employeePage, setEmployeePage] = useState<number>(1);
  const [employeePageSize] = useState<number>(10);
  const [currentProjectSearch, setCurrentProjectSearch] = useState("");
  const [currentProjectAssignmentFilter, setCurrentProjectAssignmentFilter] = useState<"all" | "assigned" | "unassigned">(
    "assigned"
  );
  const [privateProjectStatusFilter, setPrivateProjectStatusFilter] = useState("all");
  const [privateProjectSort, setPrivateProjectSort] = useState("newest");
  const [privateProjectPage, setPrivateProjectPage] = useState<number>(1);
  const [privateProjectPageSize] = useState<number>(10);
  const [privateProjects, setPrivateProjects] = useState<Project[]>([]);
  const [privateProjectPlansById, setPrivateProjectPlansById] = useState<Record<string, any>>({});
  const [loadingPrivateProjects, setLoadingPrivateProjects] = useState(true);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [isAddEmployeeModalOpen, setIsAddEmployeeModalOpen] = useState(false);
  const [isEditEmployeeModalOpen, setIsEditEmployeeModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [isEmployeeDetailsModalOpen, setIsEmployeeDetailsModalOpen] = useState(false);
  const [viewingEmployee, setViewingEmployee] = useState<Employee | null>(null);
  const [selectedAssignmentEmployee, setSelectedAssignmentEmployee] = useState<any | null>(null);
  const [newEmployee, setNewEmployee] = useState<Partial<EmployeeForm>>({
    login_id: "",
    email: "",
    phone: "",
    employee_id: "",
    name: "",
    designation: "",
    password: "",
    profile_pic: null,
    location: "",
    employment_type: "",
    qualification: "",
    documents: null,
    linkedin_url: "",
    status: "active",
  });

  // Leave Requests State
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [leaveSearch, setLeaveSearch] = useState('');
  const [leaveStatusFilter, setLeaveStatusFilter] = useState('all');
  const [selectedLeaveRequest, setSelectedLeaveRequest] = useState<LeaveRequest | null>(null);
  const [isLeaveDetailsOpen, setIsLeaveDetailsOpen] = useState(false);

  // Overtime Requests State
  const [overtimeRequests, setOvertimeRequests] = useState<OvertimeRequest[]>([]);
  const [overtimeSearch, setOvertimeSearch] = useState('');
  const [overtimeStatusFilter, setOvertimeStatusFilter] = useState('all');

  // Employee Documents State
  const [employeeDocuments, setEmployeeDocuments] = useState<EmployeeDocument[]>([]);
  const [docSearch, setDocSearch] = useState('');
  const [docStatusFilter, setDocStatusFilter] = useState('all');

  const employeeLabelByKey = useMemo(() => {
    const map: Record<string, string> = {};
    employees.forEach((e: any) => {
      const id = e?.id != null ? String(e.id) : "";
      const code = (e as any)?.employee_id != null ? String((e as any).employee_id) : "";
      const name = cleanText((e as any)?.name) || cleanText((e as any)?.username) || cleanText((e as any)?.email) || "Employee";
      const label = `${name} (${code || id || "-"})`;
      if (id) map[id] = label;
      if (code) map[code] = label;
    });
    return map;
  }, [employees]);

  const toScalarKey = (value: any): string => {
    if (value === undefined || value === null) return "";
    if (typeof value === "string" || typeof value === "number") return String(value);
    if (typeof value === "object") {
      const id =
        (value as any)?.id ??
        (value as any)?.employee_id ??
        (value as any)?.employeeId ??
        (value as any)?.employee_code ??
        (value as any)?.pk ??
        (value as any)?.employee;
      return id === undefined || id === null ? "" : String(id);
    }
    return "";
  };

  const extractIdList = (value: any): string[] => {
    const out: string[] = [];

    const pushId = (v: any) => {
      const s = cleanText(v);
      if (s) out.push(s);
    };

    if (value == null) return out;

    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (item == null) return;
        if (typeof item === "object") {
          pushId((item as any)?.id ?? (item as any)?.employee_id ?? (item as any)?.employeeId ?? (item as any)?.employee);
          return;
        }
        pushId(item);
      });
    } else if (typeof value === "object") {
      pushId((value as any)?.id ?? (value as any)?.employee_id ?? (value as any)?.employeeId ?? (value as any)?.employee);
    } else {
      pushId(value);
    }

    return Array.from(new Set(out));
  };

  const extractNameList = (value: any): string[] => {
    const out: string[] = [];
    const pushName = (v: any) => {
      const s = cleanText(v);
      if (s) out.push(s);
    };

    if (value == null) return out;

    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (item == null) return;
        if (typeof item === "object") {
          pushName((item as any)?.name ?? (item as any)?.employee_name ?? (item as any)?.label);
          return;
        }
        pushName(item);
      });
    } else if (typeof value === "object") {
      pushName((value as any)?.name ?? (value as any)?.employee_name ?? (value as any)?.label);
    } else {
      pushName(value);
    }

    return Array.from(new Set(out));
  };

  const getTicketAssigneeIds = (t: any): string[] => {
    if (t && typeof t === "object" && Object.prototype.hasOwnProperty.call(t, "assigned_to")) {
      return extractIdList((t as any)?.assigned_to);
    }
    const direct =
      (t as any)?.assigned_to_ids ??
      (t as any)?.assignees ??
      (t as any)?.assigned_to_id ??
      (t as any)?.assigned_to ??
      (t as any)?.Reassigned_to ??
      (t as any)?.reassigned_to;
    return extractIdList(direct);
  };

  const getTicketAssigneeLabel = (t: any): string => {
    const ids = getTicketAssigneeIds(t);
    const assignedRaw =
      (t as any)?.assigned_to ??
      (t as any)?.assignees ??
      (t as any)?.assigned_to_ids ??
      (t as any)?.assigned_to_id;
    const embeddedNames = extractNameList(assignedRaw);

    const labels =
      ids.length > 0
        ? ids.map((id) => employeeLabelByKey[id] || (id ? `Employee #${id}` : "")).filter(Boolean)
        : embeddedNames;

    return labels.length > 0 ? labels.join(", ") : "Unassigned";
  };

  const [scrollProgress, setScrollProgress] = useState(0);
  const isAnyModalOpen =
    isTeamModalOpen ||
    isAddProjectModalOpen ||
    isEditProjectModalOpen ||
    isAddProductModalOpen ||
    isEditProductModalOpen ||
    isAddGalleryModalOpen ||
    isAddServiceModalOpen ||
    isEditServiceModalOpen ||
    isAddGisServiceModalOpen ||
    isEditGisServiceModalOpen ||
    isAddTestimonialModalOpen ||
    isEditTestimonialModalOpen ||
    isAddEmployeeModalOpen ||
    isEditEmployeeModalOpen;

  useEffect(() => {
    const updateScrollProgress = () => {
      if (isAnyModalOpen) return;
      const scrollTop = window.scrollY;
      const docHeight = document.body.scrollHeight - window.innerHeight;
      const progress = scrollTop / docHeight;
      setScrollProgress(progress);
    };

    window.addEventListener("scroll", updateScrollProgress);
    return () => window.removeEventListener("scroll", updateScrollProgress);
  }, [isAnyModalOpen]);

  useEffect(() => {
    const handler = (event: any) => {
      const detail = event?.detail;
      const pid = cleanText(detail?.projectId) || cleanText(detail?.project_id) || cleanText(detail?.id);
      const plan = detail?.plan;
      if (!pid || !plan) return;
      setPrivateProjectPlansById((prev) => ({ ...prev, [pid]: plan }));
    };
    window.addEventListener("dirac-current-project-plan-updated", handler as EventListener);
    return () => window.removeEventListener("dirac-current-project-plan-updated", handler as EventListener);
  }, []);

  useEffect(() => {
    if (!isAnyModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isAnyModalOpen]);

  // Toast effect
  useEffect(() => {
    if (showToast) {
      const timer = setTimeout(() => {
        setShowToast(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [showToast]);

  // Get unique values for filters
  const departments = [
    "all",
    ...Array.from(
      new Set(teamMembers.map((m) => m.department).filter(Boolean))
    ),
  ];
  const galleryCategories = [
    "all",
    "office",
    "events",
    "celebration",
    "others",
  ];

  // Fetch all data
  useEffect(() => {
    let cancelled = false;
    const fetchData = async () => {
      // Don't fetch if auth is still loading — wait for it to settle first
      if (auth.loading) return;

      if (!cancelled) {
        setLoadingEmployees(true);
      }

      // Auth is done loading; if no token, redirect and stop the spinner
      const token = getAdminAccessToken();
      if (!token) {
        if (!cancelled) {
          setLoading(false);
          setLoadingPrivateProjects(false);
          setLoadingProjects(false);
          setLoadingEmployees(false);
        }
        router.replace("/login?mode=admin");
        return;
      }

      try {
        const listify = (v: any) =>
          Array.isArray(v)
            ? v
            : Array.isArray(v?.results)
              ? v.results
              : Array.isArray(v?.data)
                ? v.data
                : Array.isArray(v?.items)
                  ? v.items
                  : [];

        let compact: any = null;

        try {
          const adminRes = await auth.authFetch(`${API_URL}/api/admin/dashboard/`, { method: "GET" });
          if (adminRes.ok) {
            const adminData = await adminRes.json();
            if(!adminData?.user){
              throw new Error("Admin verification failed.");
            }
            if (!cancelled){
              setUser(adminData.user);
              setIsAdminVerified(true);
            }
            compact =
              adminData?.dashboard && typeof adminData.dashboard === "object"
                ? adminData.dashboard
                : adminData?.data && typeof adminData.data === "object"
                  ? adminData.data
                  : adminData && typeof adminData === "object"
                    ? adminData
                    : null;
          } else if (adminRes.status === 404) {
            throw new Error("Admin endpoint not found, using fallback");
            if (!cancelled) setUser({ username: "Admin" });
          } else if (adminRes.status === 401 || adminRes.status === 403) {
            if (!cancelled) {
              const maybeEmployee = (auth as any)?.user && (auth as any).user.employee_id;
              router.replace(maybeEmployee ? "/employee/dashboard" : "/login");
              setLoading(false);
            }
            return;
          } else {
            throw new Error(`Admin API failed with status: ${adminRes.status}`);
          }
        } catch (adminError) {
          console.error("Admin fetch failed:", adminError);

          if (!cancelled) {
            setUser(null);
            setLoading(false);
            router.replace("/login?mode=admin");
          }

          return;
        }

        if (!cancelled) setLoading(false);

        const hasCompact =
          compact &&
          (compact.team ||
            compact.team_members ||
            compact.projects ||
            compact.employee_projects ||
            compact.employeeProjects ||
            compact.gallery ||
            compact.products ||
            compact.gis_services ||
            compact.gisServices ||
            compact.services ||
            compact.testimonials ||
            compact.employees ||
            compact.leave_requests ||
            compact.leaveRequests ||
            compact.overtime_requests ||
            compact.overtimeRequests ||
            compact.employee_documents ||
            compact.employeeDocuments ||
            compact.private_projects ||
            compact.privateProjects);

        if (hasCompact) {
          if (!cancelled && (compact.team || compact.team_members)) {
            const raw = compact.team ?? compact.team_members;
            const arr = listify(raw);
            if (!cancelled) setTeamMembers(arr);
          }
          if (!cancelled && compact.projects) {
            const arr = listify(compact.projects);
            if (!cancelled) setProjects(arr);
          }
          if (!cancelled && (compact.employee_projects || compact.employeeProjects)) {
            const raw = compact.employee_projects ?? compact.employeeProjects;
            const arr = listify(raw);
            if (!cancelled) setEmployeeProjects(arr);
          }
          if (!cancelled && compact.gallery) {
            const arr = listify(compact.gallery);
            if (!cancelled) setGallery(arr);
          }
          if (!cancelled && compact.products) {
            const arr = listify(compact.products);
            if (!cancelled) setProducts(arr);
          }
          if (!cancelled && (compact.gis_services || compact.gisServices)) {
            const raw = compact.gis_services ?? compact.gisServices;
            const arr = listify(raw);
            if (!cancelled) setGisServices(arr);
          }
          if (!cancelled && compact.services) {
            const arr = listify(compact.services);
            if (!cancelled) setServices(arr);
          }
          if (!cancelled && compact.testimonials) {
            const arr = listify(compact.testimonials);
            if (!cancelled) setTestimonials(arr);
          }
          if (!cancelled && compact.employees) {
            const arr = listify(compact.employees);
            if (!cancelled) {
              setEmployees(arr);
              setLoadingEmployees(false);
            }
          }
          if (!cancelled && (compact.leave_requests || compact.leaveRequests)) {
            const raw = compact.leave_requests ?? compact.leaveRequests;
            const arr = listify(raw);
            if (!cancelled) setLeaveRequests(arr);
          }
          if (!cancelled && (compact.overtime_requests || compact.overtimeRequests)) {
            const raw = compact.overtime_requests ?? compact.overtimeRequests;
            const arr = listify(raw);
            if (!cancelled) setOvertimeRequests(arr);
          }
          if (!cancelled && (compact.employee_documents || compact.employeeDocuments)) {
            const raw = compact.employee_documents ?? compact.employeeDocuments;
            const arr = listify(raw);
            if (!cancelled) setEmployeeDocuments(arr);
          }

          try {
            const rawPlans = compact.private_projects ?? compact.privateProjects;
            const arr = listify(rawPlans);
            if (!cancelled) setPrivateProjects(arr);
            let planMap: Record<string, any> = {};
            if (Array.isArray(arr) && arr.length > 0) {
              planMap = arr.reduce((acc: Record<string, any>, item: any) => {
                const pid = cleanText(item?.project_id) || cleanText(item?.project?.id) || cleanText(item?.id);
                if (pid) acc[pid] = item;
                return acc;
              }, {});
            }

            if (!cancelled) setPrivateProjectPlansById(planMap);
          } catch {
            if (!cancelled) setPrivateProjects([]);
            if (!cancelled) setPrivateProjectPlansById({});
          } finally {
            if (!cancelled) setLoadingPrivateProjects(false);
          }

          if (!cancelled) setLoadingProjects(false);
          return;
        }

        const fetchPrivateProjectsPromise = (async () => {
          try {
            const currentProjectListUrls = [
              `${API_URL}/api/private-projects/`,
            ];
            let planMap: Record<string, any> = {};
            for (const url of currentProjectListUrls) {
              const res = await auth.authFetch(url, { method: "GET" });
              if (!res.ok) continue;
              const raw = await res.json().catch(() => null);
              const arr = Array.isArray(raw) ? raw : raw?.results || [];
              if (!Array.isArray(arr)) continue;
              if (!cancelled) setPrivateProjects(arr);
              planMap = arr.reduce((acc: Record<string, any>, item: any) => {
                const pid =
                  cleanText(item?.project_id) ||
                  cleanText(item?.project?.id) ||
                  cleanText(item?.id);
                if (pid) acc[pid] = item;
                return acc;
              }, {});
              break;
            }

            if (!cancelled) setPrivateProjectPlansById(planMap);
          } catch {
            if (!cancelled) setPrivateProjects([]);
            if (!cancelled) setPrivateProjectPlansById({});
          } finally {
            if (!cancelled) setLoadingPrivateProjects(false);
          }
        })();

        const requests = [
          auth.authFetch(`${API_URL}/api/team/`, { method: "GET" }),
          auth.authFetch(`${API_URL}/api/projects/`, { method: "GET" }),
          auth.authFetch(`${API_URL}/api/employees/projects/`, { method: "GET" }),
          auth.authFetch(`${API_URL}/api/gallery/`, { method: "GET" }),
          auth.authFetch(`${API_URL}/api/products/`, { method: "GET" }),
          auth.authFetch(`${API_URL}/api/gis-services/`, { method: "GET" }),
          auth.authFetch(`${API_URL}/api/services/`, { method: "GET" }),
          auth.authFetch(`${API_URL}/api/it-solutions/`, { method: "GET" }),
          auth.authFetch(`${API_URL}/api/testimonials/`, { method: "GET" }),
          auth.authFetch(`${API_URL}/api/employees/?nopaginate=true`, { method: "GET" }),
          auth.authFetch(`${API_URL}/api/leave-requests/`, { method: "GET" }),
          auth.authFetch(`${API_URL}/api/overtime-requests/`, { method: "GET" }),
          auth.authFetch(`${API_URL}/api/employee-documents/`, { method: "GET" }),
        ] as const;

        const [
          teamRes,
          projectRes,
          employeeProjectsRes,
          galleryRes,
          productsRes,
          gisservicesRes,
          servicesRes,
          solutionsRes,
          testimonialsRes,
          employeesRes,
          leaveRes,
          overtimeRes,
          docsRes,
        ] = (await Promise.allSettled(requests)).map((r) => (r.status === "fulfilled" ? r.value : null));

        if (!cancelled && teamRes?.ok) {
          const teamData = await teamRes.json().catch(() => []);
          if (!cancelled) setTeamMembers(Array.isArray(teamData) ? teamData : teamData?.results || []);
        }
        if (!cancelled && projectRes?.ok) {
          const projectData = await projectRes.json().catch(() => []);
          if (!cancelled) setProjects(Array.isArray(projectData) ? projectData : projectData?.results || []);
        }
        if (!cancelled) setLoadingProjects(false);

        if (!cancelled && employeeProjectsRes?.ok) {
          const raw = await employeeProjectsRes.json().catch(() => []);
          const arr = Array.isArray(raw) ? raw : raw.results || [];
          if (!cancelled) setEmployeeProjects(Array.isArray(arr) ? arr : []);
        }

        await fetchPrivateProjectsPromise;

        if (!cancelled && galleryRes?.ok) {
          const galleryData = await galleryRes.json().catch(() => []);
          if (!cancelled) setGallery(Array.isArray(galleryData) ? galleryData : galleryData?.results || []);
        }
        if (!cancelled && productsRes?.ok) {
          const productsData = await productsRes.json().catch(() => []);
          if (!cancelled) setProducts(Array.isArray(productsData) ? productsData : productsData?.results || []);
        }
        if (!cancelled && gisservicesRes?.ok) {
          const gisData = await gisservicesRes.json().catch(() => []);
          if (!cancelled) setGisServices(Array.isArray(gisData) ? gisData : gisData?.results || []);
        }
        if (!cancelled && servicesRes?.ok) {
          const servicesData = await servicesRes.json().catch(() => []);
          if (!cancelled) setServices(Array.isArray(servicesData) ? servicesData : servicesData?.results || []);
        }
        if (!cancelled && solutionsRes?.ok) {
          const solutionsData = await solutionsRes.json().catch(() => []);
          if (!cancelled) setSolutions(Array.isArray(solutionsData) ? solutionsData : solutionsData?.results || []);
        }
        if (!cancelled && testimonialsRes?.ok) {
          const testimonialsData = await testimonialsRes.json().catch(() => []);
          if (!cancelled) setTestimonials(Array.isArray(testimonialsData) ? testimonialsData : testimonialsData?.results || []);
        }
        if (!cancelled && employeesRes?.ok) {
          const employeesData = await employeesRes.json().catch(() => []);
          const arr = Array.isArray(employeesData) ? employeesData : employeesData.results || [];
          if (!cancelled) setEmployees(Array.isArray(arr) ? arr : []);
        }
        if (!cancelled) setLoadingEmployees(false);
        if (!cancelled && leaveRes?.ok) {
          const leaveData = await leaveRes.json().catch(() => []);
          if (!cancelled) setLeaveRequests(Array.isArray(leaveData) ? leaveData : leaveData?.results || []);
        }
        if (!cancelled && overtimeRes?.ok) {
          const overtimeData = await overtimeRes.json().catch(() => []);
          if (!cancelled) setOvertimeRequests(Array.isArray(overtimeData) ? overtimeData : overtimeData?.results || []);
        }
        if (!cancelled && docsRes?.ok) {
          const docsData = await docsRes.json().catch(() => []);
          if (!cancelled) setEmployeeDocuments(Array.isArray(docsData) ? docsData : docsData?.results || []);
        }

        // Fetch Certificates
        try {
          const certRes = await auth.authFetch(`${API_URL}/api/certificates/`, { method: "GET" });
          if (!cancelled && certRes.ok) {
            const certData = await certRes.json().catch(() => []);
            const arr = Array.isArray(certData) ? certData : certData?.results || [];
            if (!cancelled) setCertificates(Array.isArray(arr) ? arr : []);
          }
        } catch (err) {
          console.error("Error fetching certificates:", err);
        }

      } catch (err) {
        console.error("Error fetching data:", err);
      } finally {
        if (!cancelled) {
          setLoadingPrivateProjects(false);
          setLoadingProjects(false);
          setLoadingEmployees(false);
        }
      }
    };
    fetchData();
    return () => {
      cancelled = true;
    };
  }, [auth, router]);

  // Team Functions
  const handleAddTeamMember = () => {
    setEditingTeamMember(null);
    setIsEditTeamMode(false);
    setIsTeamModalOpen(true);
  };

  const handleEditTeamMember = (member: TeamMember) => {
    setEditingTeamMember(member);
    setIsEditTeamMode(true);
    setIsTeamModalOpen(true);
  };

  const handleSaveTeamMember = async (memberData: Partial<TeamMemberForm>) => {
    try {
      const formData = new FormData();
      Object.entries(memberData).forEach(([key, value]) => {
        if (value === undefined || value === null) return;

        if (key === "image") {
          if (value instanceof File) {
            formData.append("image", value);
          }
          return;
        }

        if (Array.isArray(value)) {
          formData.append(key, JSON.stringify(value));
        } else {
          formData.append(key, value.toString());
        }
      });

      let url = `${API_URL}/api/team/`;
      let method = "POST";

      if (isEditTeamMode && editingTeamMember?.id) {
        url = `${API_URL}/api/team/${editingTeamMember.id}/`;
        method = "PUT";
      }

      const res = await auth.authFetch(url, { method, body: formData });

      if (res.ok) {
        const data = await res.json();

        if (isEditTeamMode && editingTeamMember?.id) {
          setTeamMembers((prev) =>
            prev.map((m) => (m.id === editingTeamMember.id ? data : m))
          );
        } else {
          setTeamMembers((prev) => [...prev, data]);
        }

        setIsTeamModalOpen(false);
        setEditingTeamMember(null);
        alert(`Team member ${isEditTeamMode ? "updated" : "added"} successfully!`);
      } else {
        const errorData = await res.json();
        console.error("Failed to save team member:", errorData);
        alert(`Failed to save team member: ${errorData.message || "Unknown error"}`);
      }
    } catch (err) {
      console.error("Error saving team member:", err);
      alert("Error saving team member. Please try again.");
    }
  };

  const deleteTeamMember = async (member: TeamMember) => {
    try {
      const res = await auth.authFetch(`${API_URL}/api/team/${member.id}/`, { method: "DELETE" });

      if (res.ok) {
        window.location.reload();
      } else {
        alert(`Failed to delete team member. Status: ${res.status}`);
      }
    } catch (err) {
      console.error("Delete error:", err);
      alert("Error deleting team member. Please try again.");
    }
  };

  // Testimonials Functions
  const addTestimonial = async (testimonialData: Partial<TestimonialForm>) => {
    try {
      const formData = new FormData();

      Object.entries(testimonialData).forEach(([key, value]) => {
        if (value === undefined || value === null) return;

        if (key === "image") {
          if (value instanceof File) {
            formData.append("image", value);
          }
          return;
        }

        formData.append(key, value.toString());
      });

      const res = await auth.authFetch(`${API_URL}/api/testimonials/`, {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const created = await res.json();
        setTestimonials((prev) => [...prev, created]);
        setIsAddTestimonialModalOpen(false);
        setNewTestimonial({
          name: "",
          company: "",
          role: "",
          text: "",
          image: null,
          linkedin: "",
          status: "active",
          sort_order: 0,
        });
        alert("Testimonial added successfully!");
      } else {
        const errorData = await res.json();
        console.error("Failed to add testimonial:", errorData);
        alert(`Failed to add testimonial: ${errorData.message || "Unknown error"}`);
      }
    } catch (err) {
      console.error("Error adding testimonial:", err);
      alert("Error adding testimonial. Please try again.");
    }
  };

  const updateTestimonial = async (id: number, updatedData: Partial<TestimonialForm>) => {
    try {
      const formData = new FormData();

      Object.entries(updatedData).forEach(([key, value]) => {
        if (value === undefined || value === null) return;

        if (key === "image") {
          if (value instanceof File) {
            formData.append("image", value);
          }
          return;
        }

        formData.append(key, value.toString());
      });

      const res = await auth.authFetch(`${API_URL}/api/testimonials/${id}/`, {
        method: "PUT",
        body: formData,
      });

      if (res.ok) {
        const updated = await res.json();
        setTestimonials((prev) => prev.map((t) => (t.id === id ? updated : t)));
        setIsEditTestimonialModalOpen(false);
        setEditingTestimonial(null);
        alert("Testimonial updated successfully!");
      } else {
        const errorData = await res.json();
        console.error("Failed to update testimonial:", errorData);
        alert(`Failed to update testimonial: ${JSON.stringify(errorData)}`);
      }
    } catch (err) {
      console.error("Error updating testimonial:", err);
      alert("Error updating testimonial. Please try again.");
    }
  };

  const deleteTestimonial = async (id: number) => {
    if (!confirm("Are you sure you want to delete this testimonial? This action cannot be undone.")) {
      return;
    }

    try {
      const res = await auth.authFetch(`${API_URL}/api/testimonials/${id}/`, {
        method: "DELETE",
      });

      if (res.ok) {
        setTestimonials((prev) => prev.filter((t) => t.id !== id));
        alert("Testimonial deleted successfully!");
      } else {
        alert("Failed to delete testimonial. Please try again.");
      }
    } catch (err) {
      console.error(err);
      alert("Error deleting testimonial. Please try again.");
    }
  };

  const handleEditTestimonial = (testimonial: Testimonial) => {
    setEditingTestimonial(testimonial);
    setIsEditTestimonialModalOpen(true);
  };

  // Employee Functions
  const addEmployee = async (employeeData: Partial<EmployeeForm>) => {
    try {
      const formatFieldError = (err: any): string => {
        if (!err) return "";
        if (typeof err === "string") return err;
        if (Array.isArray(err)) return err.join(", ");
        if (typeof err === "object") {
          const parts: string[] = [];
          Object.entries(err).forEach(([k, v]) => {
            const fieldName = k.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
            const valStr = Array.isArray(v) ? v.join(", ") : typeof v === "object" ? JSON.stringify(v) : String(v);
            parts.push(`${fieldName}: ${valStr}`);
          });
          return parts.join(" | ");
        }
        return String(err);
      };

      const formData = new FormData();
      Object.entries(employeeData).forEach(([key, value]) => {
        if (value === undefined || value === null) return;
        if (key === "profile_pic" || key === "documents") {
          if (value instanceof File) {
            formData.append(key, value);
          }
          return;
        }
        if (key === "password") {
          if (value) {
            formData.append("password", value.toString().trim());
          }
          return;
        }
        formData.append(key, value.toString().trim());
      });

      const res = await auth.authFetch(`${API_URL}/api/employees/`, {
        method: "POST",
        body: formData,
      }, "admin");

      const data = await res.json().catch(() => null);

      if (res.ok && data && data.id) {
        setEmployees((prev) => [...prev, data]);
        setIsAddEmployeeModalOpen(false);
        setNewEmployee({
          login_id: "",
          email: "",
          phone: "",
          employee_id: "",
          name: "",
          designation: "",
          password: "",
          profile_pic: null,
          location: "",
          employment_type: "",
          qualification: "",
          documents: null,
          linkedin_url: "",
          status: "active",
        });
        alert("Employee added successfully!");
      } else {
        console.error("Failed to add employee:", data);
        const msg = formatFieldError(data) || "Unknown error";
        alert(`Failed to add employee: ${msg}`);
      }
    } catch (err) {
      console.error("Error adding employee:", err);
      alert("Error adding employee. Please try again.");
    }
  };

  const updateEmployee = async (id: string, updatedData: Partial<EmployeeForm>) => {
    try {
      const formatFieldError = (err: any): string => {
        if (!err) return "";
        if (typeof err === "string") return err;
        if (Array.isArray(err)) return err.join(", ");
        if (typeof err === "object") {
          const parts: string[] = [];
          Object.entries(err).forEach(([k, v]) => {
            const fieldName = k.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
            const valStr = Array.isArray(v) ? v.join(", ") : typeof v === "object" ? JSON.stringify(v) : String(v);
            parts.push(`${fieldName}: ${valStr}`);
          });
          return parts.join(" | ");
        }
        return String(err);
      };

      const formData = new FormData();
      Object.entries(updatedData).forEach(([key, value]) => {
        if (value === undefined || value === null) return;
        if (
          key === "joining_documents" ||
          key === "documents_submitted_to_admin" ||
          key === "created_at" ||
          key === "updated_at" ||
          key === "id"
        ) {
          return;
        }
        if (key === "profile_pic" || key === "documents") {
          if (value instanceof File) {
            formData.append(key, value);
          }
          return;
        }
        if (key === "password") {
          if (value) {
            formData.append("password", value.toString().trim());
          }
          return;
        }
        if (key === "private_project") {
          if (typeof value === "object" && value !== null) {
            const pId = (value as any).id;
            if (pId !== undefined && pId !== null && pId !== "") {
              formData.append("private_project", String(pId));
            }
          } else if (value !== "") {
            formData.append("private_project", String(value));
          }
          return;
        }
        formData.append(key, value.toString().trim());
      });

      const res = await auth.authFetch(`${API_URL}/api/employees/${id}/`, {
        method: "PATCH",
        body: formData,
      }, "admin");

      const data = await res.json().catch(() => null);

      if (res.ok && data && data.id) {
        setEmployees((prev) => prev.map((e) => (e.id === id ? data : e)));
        setIsEditEmployeeModalOpen(false);
        setEditingEmployee(null);
        alert("Employee updated successfully!");
      } else {
        console.error("Failed to update employee:", data);
        const msg = formatFieldError(data) || "Unknown error";
        alert(`Failed to update employee: ${msg}`);
      }
    } catch (err) {
      console.error("Error updating employee:", err);
      alert("Error updating employee. Please try again.");
    }
  };

  const deleteEmployee = async (id: string) => {
    if (!confirm("Are you sure you want to delete this employee? This action cannot be undone.")) return;
    try {
      const res = await auth.authFetch(`${API_URL}/api/employees/${id}/`, {
        method: "DELETE",
      }, "admin");
      if (res.ok) {
        setEmployees((prev) => prev.filter((e) => e.id !== id));
        alert("Employee deleted successfully!");
      } else {
        alert("Failed to delete employee. Please try again.");
      }
    } catch (err) {
      console.error(err);
      alert("Error deleting employee. Please try again.");
    }
  };

  const handleEditEmployee = (employee: Employee) => {
    router.push(`/admin1/dashboard/employees/${employee.id}?mode=edit`);
  };

  const handleViewEmployeeDetails = (employee: Employee) => {
    router.push(`/admin1/dashboard/employees/${employee.id}`);
  };

  const resetEmployeePassword = async (employeeId: string, newPassword: string) => {
    if (!newPassword || newPassword.trim().length < 4) {
      alert("Password must be at least 4 characters");
      return;
    }
    try {
      const formData = new FormData();
      formData.append("password", newPassword.trim());
      const res = await auth.authFetch(`${API_URL}/api/employees/${employeeId}/`, {
        method: "PATCH",
        body: formData,
      });
      if (res.ok) {
        const updated = await res.json();
        setEmployees((prev) => prev.map((e) => (e.id === employeeId ? updated : e)));
        alert("Password updated successfully!");
      } else {
        const errorData = await res.json().catch(() => null);
        alert(errorData?.detail || errorData?.message || "Failed to update password");
      }
    } catch (err) {
      console.error(err);
      alert("Error updating password. Please try again.");
    }
  };

  const fetchProjectById = async (projectId: string): Promise<Project | null> => {
    try {
      const urls = [
        `${API_URL}/api/private-projects/${projectId}/`,
      ];
      for (const url of urls) {
        const res = await auth.authFetch(url, { method: "GET" });
        if (!res.ok) continue;
        return await res.json();
      }
      return null;
    } catch {
      return null;
    }
  };

  const privateProjectAssignmentLookup = useMemo(() => {
    const byEmployeeId: Record<string, { projectId: string; projectTitle: string; status: string }> = {};
    const byEmployeeCode: Record<string, { projectId: string; projectTitle: string; status: string }> = {};

    for (const project of privateProjects) {
      const pid = String(project.id);
      const embeddedPlan =
        (project as any)?.plan && typeof (project as any).plan === "object" ? (project as any).plan : null;
      const plan = embeddedPlan || privateProjectPlansById[pid] || null;
      const assignments = Array.isArray(plan?.assignments)
        ? plan.assignments
        : Array.isArray(plan?.employees)
          ? plan.employees
          : [];
      const projectTitle = cleanText(plan?.project_name) || "";

      for (const assignment of assignments) {
        const employeeId = cleanText((assignment as any)?.employee);
        const status = cleanText((assignment as any)?.status);
        if (employeeId) byEmployeeId[employeeId] = { projectId: pid, projectTitle, status };
        const employeeCode = cleanText((assignment as any)?.employee_id).toLowerCase();
        if (employeeCode) byEmployeeCode[employeeCode] = { projectId: pid, projectTitle, status };
      }
    }

    return { byEmployeeId, byEmployeeCode };
  }, [privateProjects, privateProjectPlansById]);

  const getEmployeeAllPrivateProjects = useCallback(
    (employee: any) => {
      if (!employee) return [];
      const empId = cleanText(employee.id);
      const empCode = cleanText(employee.employee_id).toLowerCase();
      const directId = cleanText(getEmployeePrivateProjectId(employee));

      const projectMap = new Map<string, any>();

      // 1. Direct private project
      if (directId) {
        const p = privateProjects.find((proj) => String(proj.id) === directId);
        if (p) projectMap.set(directId, p);
      }

      // 2. Projects from assignments / ticket_assignments / assigned_employee_ids
      for (const project of privateProjects) {
        const pid = String(project.id);
        const embeddedPlan =
          (project as any)?.plan && typeof (project as any).plan === "object" ? (project as any).plan : null;
        const plan = embeddedPlan || privateProjectPlansById[pid] || null;
        const assignments = Array.isArray(plan?.assignments)
          ? plan.assignments
          : Array.isArray(plan?.employees)
            ? plan.employees
            : [];
        const ticketAssignments = Array.isArray(plan?.ticket_assignments) ? plan.ticket_assignments : [];

        const isAssigned = assignments.some((a: any) => {
          const aId = cleanText((a as any)?.employee);
          const aCode = cleanText((a as any)?.employee_id).toLowerCase();
          return (empId && aId === empId) || (empCode && aCode === empCode);
        });

        const hasTickets = ticketAssignments.some((ta: any) => {
          const taEmp = cleanText((ta as any)?.employee?.id ?? (ta as any)?.employee);
          const taCode = cleanText((ta as any)?.employee_id).toLowerCase();
          return (empId && taEmp === empId) || (empCode && taCode === empCode);
        });

        const assignedIds = Array.isArray(project.assigned_employee_ids) ? project.assigned_employee_ids : [];
        const isInAssignedIds = assignedIds.some((id: any) => String(id) === empId);

        const assignedCodes = Array.isArray(project.assigned_employee_codes) ? project.assigned_employee_codes : [];
        const isInAssignedCodes = Boolean(empCode) && assignedCodes.some((code: any) => cleanText(code).toLowerCase() === empCode);

        if (isAssigned || hasTickets || isInAssignedIds || isInAssignedCodes) {
          projectMap.set(pid, project);
        }
      }

      return Array.from(projectMap.values());
    },
    [privateProjects, privateProjectPlansById]
  );

  const resolveEmployeePrivateProject = useCallback(
    (employee: any) => {
      const allProjs = getEmployeeAllPrivateProjects(employee);
      const directProjectId = getEmployeePrivateProjectId(employee);
      const employeeIdKey = cleanText(employee?.id);
      const employeeCodeKey = cleanText(employee?.employee_id).toLowerCase();
      const fromAssignments =
        (employeeIdKey && privateProjectAssignmentLookup.byEmployeeId[employeeIdKey]) ||
        (employeeCodeKey && privateProjectAssignmentLookup.byEmployeeCode[employeeCodeKey]) ||
        null;

      const projectId = directProjectId || fromAssignments?.projectId || (allProjs.length > 0 ? String(allProjs[0].id) : "");
      const project = projectId
        ? privateProjects.find((p) => String(p.id) === String(projectId)) || (allProjs.length > 0 ? allProjs[0] : null)
        : null;
      const projectTitle =
        getEmployeePrivateProjectTitle(employee) ||
        fromAssignments?.projectTitle ||
        (project?.title || project?.project_name || "");
      const assignmentStatus = fromAssignments?.status || "";
      return { projectId: projectId ? String(projectId) : "", projectTitle, project, allProjects: allProjs, assignmentStatus };
    },
    [getEmployeeAllPrivateProjects, privateProjectAssignmentLookup, privateProjects]
  );

  const getEmployeeProjectTickets = useCallback(
    (emp: any, pId: string, proj: any) => {
      if (!pId || !emp) return [];
      const plan = proj?.plan || privateProjectPlansById[pId] || null;
      const pTickets: any[] = Array.isArray(plan?.tickets)
        ? plan.tickets
        : Array.isArray(proj?.tickets)
          ? proj.tickets
          : [];
      const tAssignments: any[] = Array.isArray(plan?.ticket_assignments) ? plan.ticket_assignments : [];

      const empIdStr = String(emp.id);
      const empIdNum = Number(emp.id);
      const empCode = cleanText(emp.employee_id).toLowerCase();

      return pTickets.filter((t: any) => {
        const tId = t?.id;
        // 1. Check bridge ticket assignments
        if (tId && tAssignments.length > 0) {
          const matchTa = tAssignments.some((ta: any) => {
            const taTicketId = ta?.ticket?.id ?? ta?.ticket;
            if (taTicketId && String(taTicketId) === String(tId)) {
              const taEmp = String(ta?.employee?.id ?? ta?.employee ?? "");
              const taCode = cleanText(ta?.employee_id ?? "").toLowerCase();
              return taEmp === empIdStr || (Boolean(empCode) && taCode === empCode);
            }
            return false;
          });
          if (matchTa) return true;
        }

        // 2. Check assigned_employee_ids
        if (Array.isArray(t?.assigned_employee_ids)) {
          if (t.assigned_employee_ids.some((id: any) => String(id) === empIdStr || Number(id) === empIdNum)) {
            return true;
          }
        }

        // 3. Check assignees
        if (Array.isArray(t?.assignees)) {
          if (
            t.assignees.some((a: any) => {
              const aId = String(a?.id ?? a ?? "");
              const aCode = cleanText(a?.employee_code ?? a?.employee_id ?? "").toLowerCase();
              return aId === empIdStr || (Boolean(empCode) && aCode === empCode);
            })
          ) {
            return true;
          }
        }

        // 4. Check assigned_to
        const assignedToId = String(t?.assigned_to?.id ?? t?.assigned_to ?? "");
        if (assignedToId && assignedToId === empIdStr) return true;

        // 5. Check creator employee
        const creatorId = String(t?.employee?.id ?? t?.employee ?? "");
        if (creatorId && creatorId === empIdStr) return true;

        return false;
      });
    },
    [privateProjectPlansById]
  );

  const currentProjectCards = useMemo(() => {
    return privateProjects.map((project) => {
      const pid = String(project.id);
      const embeddedPlan = (project as any)?.plan && typeof (project as any).plan === "object" ? (project as any).plan : null;
      const plan = embeddedPlan || privateProjectPlansById[pid] || null;
      const assignments = Array.isArray(plan?.assignments)
        ? plan.assignments
        : Array.isArray(plan?.employees)
          ? plan.employees
          : [];
      const totalAssigned = assignments.length;
      const completedAssigned = assignments.filter((a: any) => cleanText(a?.status) === "completed").length;

      const assignedEmployeesSet = new Set<string>();
      for (const assignment of assignments) {
        const employeeId = cleanText((assignment as any)?.employee);
        const employeeCode = cleanText((assignment as any)?.employee_id);
        if (employeeId) assignedEmployeesSet.add(`id:${employeeId}`);
        else if (employeeCode) assignedEmployeesSet.add(`code:${employeeCode}`);
      }
      if (assignedEmployeesSet.size === 0) {
        for (const employee of employees) {
          const resolved = resolveEmployeePrivateProject(employee);
          if (resolved.projectId === pid) {
            const employeeId = cleanText((employee as any)?.id);
            const employeeCode = cleanText((employee as any)?.employee_id);
            assignedEmployeesSet.add(employeeId ? `id:${employeeId}` : `code:${employeeCode}`);
          }
        }
      }

      // Project-level status determination (never mutated by employee task counts)
      const rawStatus = (
        cleanText((project as any)?.status) ||
        cleanText((project as any)?.project?.status) ||
        cleanText(plan?.status) ||
        cleanText(privateProjectPlansById[pid]?.status) ||
        cleanText(privateProjectPlansById[pid]?.project?.status) ||
        "planned"
      ).toLowerCase();

      let resolvedStatus = "planned";
      if (rawStatus === "completed" || rawStatus === "done" || rawStatus === "resolved") {
        resolvedStatus = "completed";
      } else if (
        rawStatus === "ongoing" ||
        rawStatus === "active" ||
        rawStatus === "in_progress" ||
        rawStatus === "in-progress"
      ) {
        resolvedStatus = "ongoing";
      } else if (rawStatus === "on_hold" || rawStatus === "on-hold" || rawStatus === "paused") {
        resolvedStatus = "on-hold";
      } else {
        resolvedStatus = "planned";
      }

      // Project-level progress determination (completely independent of employee task completion)
      const rawProgress =
        (project as any)?.completion_percentage ??
        (project as any)?.progress ??
        (project as any)?.completion ??
        (project as any)?.stats?.progress ??
        plan?.completion_percentage ??
        plan?.progress ??
        null;

      let completion = 0;
      if (rawProgress !== null && rawProgress !== undefined && !Number.isNaN(Number(rawProgress))) {
        completion = Math.min(100, Math.max(0, Math.round(Number(rawProgress))));
      } else if (resolvedStatus === "completed") {
        completion = 100;
      } else if (resolvedStatus === "ongoing") {
        completion = 50;
      } else if (resolvedStatus === "on-hold") {
        completion = 0;
      } else {
        completion = 0;
      }

      return {
        id: pid,
        title: cleanText(plan?.project_name) || cleanText((project as any)?.title) || cleanText((project as any)?.project?.title) || `Private Project ${pid}`,
        status: resolvedStatus || "planned",
        assignedEmployees: assignedEmployeesSet.size,
        totalAssigned,
        completedAssigned,
        completion,
      };
    });
  }, [privateProjects, privateProjectPlansById, employees, resolveEmployeePrivateProject]);

  const privateProjectIds = useMemo(() => {
    const ids = new Set<string>();
    for (const project of privateProjects) {
      const id = cleanText((project as any)?.project_id) || cleanText((project as any)?.id);
      if (id) ids.add(id);
    }
    for (const id of Object.keys(privateProjectPlansById)) {
      const value = cleanText(id);
      if (value) ids.add(value);
    }
    return ids;
  }, [privateProjects, privateProjectPlansById]);

  const publicProjects = useMemo(() => {
    return projects.filter((project) => !privateProjectIds.has(cleanText((project as any)?.id)));
  }, [projects, privateProjectIds]);

  const updateLeaveStatus = async (id: number, status: string, rejectionReason?: string) => {
    try {
      const res = await auth.authFetch(`${API_URL}/api/leave-requests/${id}/`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          status === "rejected"
            ? { status, rejection_reason: rejectionReason || "" }
            : { status }
        ),
      });
      if (res.ok) {
        const updated = await res.json();
        setLeaveRequests(prev => prev.map(r => r.id === id ? updated : r));
        alert('Leave request status updated successfully!');
      } else {
        alert('Failed to update leave request status');
      }
    } catch (err) {
      console.error(err);
      alert('Error updating leave request status');
    }
  };

  const handleRejectLeave = (id: number) => {
    const reason = window.prompt("Enter rejection reason:");
    if (!reason || !reason.trim()) return;
    updateLeaveStatus(id, "rejected", reason.trim());
  };

  // Overtime Requests Status Update
  const updateOvertimeStatus = async (
    id: number,
    status: string,
    extraPay?: number,
    rejectionReason?: string
  ) => {
    try {
      const body =
        status === "approved"
          ? { status, extra_pay: extraPay || 0 }
          : status === "rejected"
            ? { status, rejection_reason: rejectionReason || "" }
            : { status };
      const res = await auth.authFetch(`${API_URL}/api/overtime-requests/${id}/`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const updated = await res.json();
        setOvertimeRequests(prev => prev.map(r => r.id === id ? updated : r));
        alert('Overtime request status updated successfully!');
      } else {
        alert('Failed to update overtime request status');
      }
    } catch (err) {
      console.error(err);
      alert('Error updating overtime request status');
    }
  };

  const handleApproveOvertime = (id: number) => {
    const raw = window.prompt("Enter Extra Pay Amount (₹):", "0");
    if (raw === null) return;
    const value = parseInt(raw, 10);
    if (Number.isNaN(value) || value < 0) {
      alert("Invalid extra pay amount");
      return;
    }
    updateOvertimeStatus(id, "approved", value);
  };

  const handleRejectOvertime = (id: number) => {
    const reason = window.prompt("Enter rejection reason:");
    if (!reason || !reason.trim()) return;
    updateOvertimeStatus(id, "rejected", undefined, reason.trim());
  };

  const updateDocumentStatus = async (id: number, status: "verified" | "rejected", rejectionReason?: string) => {
    try {
      const body =
        status === "rejected"
          ? { status, rejection_reason: rejectionReason || "" }
          : { status };
      const res = await auth.authFetch(`${API_URL}/api/employee-documents/${id}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const updated = await res.json();
        setEmployeeDocuments((prev) => prev.map((d) => (d.id === id ? updated : d)));
        alert("Document status updated successfully!");
      } else {
        alert("Failed to update document status");
      }
    } catch (err) {
      console.error(err);
      alert("Error updating document status");
    }
  };

  const handleRejectDocument = (id: number) => {
    const reason = window.prompt("Enter rejection reason:");
    if (!reason || !reason.trim()) return;
    updateDocumentStatus(id, "rejected", reason.trim());
  };

  // Service Functions
  const uploadImageFile = async (file: File): Promise<string> => {
    const token = getAdminAccessToken();

    const endpoints = [
      `${API_URL}/api/admin/upload-image/`,
      `${API_URL}/api/upload-image/`,
      `${API_URL}/api/admin/blogs/upload/`,
    ];

    for (const endpoint of endpoints) {
      try {
        const formData = new FormData();
        formData.append("image", file);

        const res = token
          ? await auth.authFetch(endpoint, { method: "POST", body: formData })
          : await fetch(endpoint, { method: "POST", body: formData });

        if (!res.ok) continue;

        const data = await res.json();
        const url = data.url || data.image_url || data.path;
        if (typeof url === "string" && url) return url;
      } catch {
        continue;
      }
    }

    throw new Error("Image upload failed");
  };

  const sanitizeRemoteUrl = (value: unknown) => {
    if (typeof value !== "string") return "";
    const trimmed = value.trim();
    return trimmed.replace(/^`+/, "").replace(/`+$/, "").trim();
  };

  const slugifyTitle = (value: string) =>
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

  const resolveUseCasesForSave = async (useCases: Service["use_cases"]) => {
    return Promise.all(
      (useCases || []).map(async (uc, idx) => {
        const layout =
          uc.layout ?? (idx % 2 === 0 ? "image_left" : "image_right");

        let image = uc.image;
        if (image instanceof File) {
          image = await uploadImageFile(image);
        }

        return {
          title: uc.title || "",
          description: uc.description || "",
          image: sanitizeRemoteUrl(typeof image === "string" ? image : ""),
          layout,
        };
      })
    );
  };

  const resolveExploreForSave = async (explore: unknown): Promise<ExploreSection> => {
    const e = (explore || {}) as any;
    const title = typeof e.title === "string" ? e.title : "";
    const subsections: any[] = Array.isArray(e.subsections) ? e.subsections : [];

    const resolvedSubsections: ExploreSubsection[] = await Promise.all(
      subsections.map(async (sub: any) => {
        const subTitle = typeof sub.title === "string" ? sub.title : "";
        const slug = sanitizeRemoteUrl(typeof sub.slug === "string" ? sub.slug : "") || slugifyTitle(subTitle);
        const short_description = typeof sub.short_description === "string" ? sub.short_description : "";
        const description = typeof sub.description === "string" ? sub.description : "";

        const imagesRaw: any[] = Array.isArray(sub.images) ? sub.images : [];
        const imagesResolved = await Promise.all(
          imagesRaw.map(async (img) => {
            if (img instanceof File) return await uploadImageFile(img);
            return sanitizeRemoteUrl(img);
          })
        );

        const technologies = Array.isArray(sub.technologies)
          ? sub.technologies.map((t: any) => String(t)).filter(Boolean)
          : [];

        const developers = Array.isArray(sub.developers)
          ? sub.developers.map((d: any) => Number(d)).filter((n: number) => !Number.isNaN(n))
          : [];

        const use_cases = (await resolveUseCasesForSave(sub.use_cases || [])) as ExploreUseCase[];
        const highlight = typeof sub.highlight === "string" ? sub.highlight : "";
        const key_benefits = Array.isArray(sub.key_benefits)
          ? sub.key_benefits.map((item: any) => String(item).trim()).filter(Boolean)
          : [];
        const normalizeBlock = (block: any): ExploreCardBlock => ({
          title: typeof block?.title === "string" ? block.title : "",
          description: typeof block?.description === "string" ? block.description : "",
          features: Array.isArray(block?.features)
            ? block.features.map((item: any) => String(item).trim()).filter(Boolean)
            : [],
        });

        return {
          title: subTitle,
          slug,
          short_description,
          description,
          images: imagesResolved.filter(Boolean),
          technologies,
          developers,
          use_cases,
          highlight,
          key_benefits,
          primary_block: normalizeBlock(sub.primary_block),
          secondary_block: normalizeBlock(sub.secondary_block),
        };
      })
    );

    return {
      title,
      subsections: resolvedSubsections.filter((s) => s.title && s.slug),
    };
  };

  const addService = async (
    serviceData: Partial<ServiceForm> & { explore?: ExploreSection }
  ) => {
    try {
      const normalized: Partial<ServiceForm> = { ...serviceData };

      if (normalized.use_cases) {
        normalized.use_cases = (await resolveUseCasesForSave(
          normalized.use_cases as any
        )) as any;
      }

      if ((normalized as any).explore) {
        (normalized as any).explore = await resolveExploreForSave(
          (normalized as any).explore
        );
      }

      const formData = new FormData();

      Object.entries(normalized).forEach(([key, value]) => {
        if (value === undefined || value === null) return;

        if (key === "image") {
          if (value instanceof File) {
            formData.append("image", value);
          }
          return;
        }

        if (key === "pdf_booklet") {
          if (value instanceof File) {
            formData.append("pdf_booklet", value);
          }
          return;
        }

        if (key === "explore") {
          formData.append(key, JSON.stringify(value));
          return;
        }

        if (Array.isArray(value)) {
          formData.append(key, JSON.stringify(value));
        } else {
          formData.append(key, value.toString());
        }
      });

      const res = await auth.authFetch(`${API_URL}/api/services/`, {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const created = await res.json();
        setServices((prev) => [...prev, created]);
        setIsAddServiceModalOpen(false);
        setNewService({
          id: "",
          title: "",
          description: "",
          image: "",
          long_description: "",
          features: [],
          benefits: [],
          technologies: [],
          developers: [],
          demo_video_url: "",
          status: "active",
          sort_order: 0,
          use_cases: [],
          explore: { title: "", subsections: [] },
        });
        alert("Service added successfully!");
      } else {
        const errorData = await res.json();
        console.error("Failed to add service:", errorData);
        alert(`Failed to add service: ${errorData.message || "Unknown error"}`);
      }
    } catch (err) {
      console.error("Error adding service:", err);
      alert("Error adding service. Please try again.");
    }
  };

  const updateService = async (
    id: string,
    updatedData: Partial<ServiceForm> & { explore?: ExploreSection }
  ) => {
    try {
      const normalized: Partial<ServiceForm> = { ...updatedData };

      if (normalized.use_cases) {
        normalized.use_cases = (await resolveUseCasesForSave(
          normalized.use_cases as any
        )) as any;
      }

      if ((normalized as any).explore) {
        (normalized as any).explore = await resolveExploreForSave(
          (normalized as any).explore
        );
      }

      const formData = new FormData();

      Object.entries(normalized).forEach(([key, value]) => {
        if (value === undefined || value === null) return;

        if (key === "image") {
          if (value instanceof File) {
            formData.append("image", value);
          }
          return;
        }

        if (key === "pdf_booklet") {
          if (value instanceof File) {
            formData.append("pdf_booklet", value);
          }
          return;
        }

        if (key === "explore") {
          formData.append(key, JSON.stringify(value));
          return;
        }

        if (Array.isArray(value)) {
          formData.append(key, JSON.stringify(value));
        } else {
          formData.append(key, value.toString());
        }
      });

      const res = await auth.authFetch(`${API_URL}/api/services/${id}/`, {
        method: "PUT",
        body: formData,
      });

      if (res.ok) {
        const updated = await res.json();
        setServices((prev) => prev.map((s) => (s.id === id ? updated : s)));
        setIsEditServiceModalOpen(false);
        setEditingService(null);
        alert("Service updated successfully!");
      } else {
        const errorData = await res.json();
        console.error("Failed to update service:", errorData);
        alert(`Failed to update service: ${JSON.stringify(errorData)}`);
      }
    } catch (err) {
      console.error("Error updating service:", err);
      alert("Error updating service. Please try again.");
    }
  };

  const deleteService = async (id: string) => {
    if (!confirm("Are you sure you want to delete this service? This action cannot be undone.")) {
      return;
    }

    try {
      const res = await auth.authFetch(`${API_URL}/api/services/${id}/`, {
        method: "DELETE",
      });

      if (res.ok) {
        setServices((prev) => prev.filter((s) => s.id !== id));
        alert("Service deleted successfully!");
      } else {
        alert("Failed to delete service. Please try again.");
      }
    } catch (err) {
      console.error(err);
      alert("Error deleting service. Please try again.");
    }
  };

  const addSolution = async (
    serviceData: Partial<ServiceForm> & { explore?: ExploreSection }
  ) => {
    try {
      const normalized: Partial<ServiceForm> = { ...serviceData };

      if (normalized.use_cases) {
        normalized.use_cases = (await resolveUseCasesForSave(
          normalized.use_cases as any
        )) as any;
      }

      if ((normalized as any).explore) {
        (normalized as any).explore = await resolveExploreForSave(
          (normalized as any).explore
        );
      }

      const formData = new FormData();

      Object.entries(normalized).forEach(([key, value]) => {
        if (value === undefined || value === null) return;

        if (key === "image") {
          if (value instanceof File) {
            formData.append("image", value);
          }
          return;
        }

        if (key === "pdf_booklet") {
          if (value instanceof File) {
            formData.append("pdf_booklet", value);
          }
          return;
        }

        if (key === "explore") {
          formData.append(key, JSON.stringify(value));
          return;
        }

        if (Array.isArray(value)) {
          formData.append(key, JSON.stringify(value));
        } else {
          formData.append(key, value.toString());
        }
      });

      const res = await auth.authFetch(`${API_URL}/api/it-solutions/`, {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const created = await res.json();
        setSolutions((prev) => [...prev, created]);
        setIsAddSolutionModalOpen(false);
        setNewSolution({
          id: "",
          title: "",
          description: "",
          image: "",
          long_description: "",
          features: [],
          benefits: [],
          technologies: [],
          developers: [],
          demo_video_url: "",
          status: "active",
          sort_order: 0,
          use_cases: [],
          explore: { title: "", subsections: [] },
        });
        alert("IT Solution added successfully!");
      } else {
        const errorData = await res.json();
        console.error("Failed to add IT solution:", errorData);
        alert(`Failed to add IT solution: ${errorData.message || "Unknown error"}`);
      }
    } catch (err) {
      console.error("Error adding IT solution:", err);
      alert("Error adding IT solution. Please try again.");
    }
  };

  const updateSolution = async (
    id: string,
    updatedData: Partial<ServiceForm> & { explore?: ExploreSection }
  ) => {
    try {
      const normalized: Partial<ServiceForm> = { ...updatedData };

      if (normalized.use_cases) {
        normalized.use_cases = (await resolveUseCasesForSave(
          normalized.use_cases as any
        )) as any;
      }

      if ((normalized as any).explore) {
        (normalized as any).explore = await resolveExploreForSave(
          (normalized as any).explore
        );
      }

      const formData = new FormData();

      Object.entries(normalized).forEach(([key, value]) => {
        if (value === undefined || value === null) return;

        if (key === "image") {
          if (value instanceof File) {
            formData.append("image", value);
          }
          return;
        }

        if (key === "pdf_booklet") {
          if (value instanceof File) {
            formData.append("pdf_booklet", value);
          }
          return;
        }

        if (key === "explore") {
          formData.append(key, JSON.stringify(value));
          return;
        }

        if (Array.isArray(value)) {
          formData.append(key, JSON.stringify(value));
        } else {
          formData.append(key, value.toString());
        }
      });

      const res = await auth.authFetch(`${API_URL}/api/it-solutions/${id}/`, {
        method: "PUT",
        body: formData,
      });

      if (res.ok) {
        const updated = await res.json();
        setSolutions((prev) => prev.map((s) => (s.id === id ? updated : s)));
        setIsEditSolutionModalOpen(false);
        setEditingSolution(null);
        alert("IT Solution updated successfully!");
      } else {
        const errorData = await res.json();
        console.error("Failed to update IT solution:", errorData);
        alert(`Failed to update IT solution: ${JSON.stringify(errorData)}`);
      }
    } catch (err) {
      console.error("Error updating IT solution:", err);
      alert("Error updating IT solution. Please try again.");
    }
  };

  const deleteSolution = async (id: string) => {
    if (!confirm("Are you sure you want to delete this IT solution? This action cannot be undone.")) {
      return;
    }

    try {
      const res = await auth.authFetch(`${API_URL}/api/it-solutions/${id}/`, {
        method: "DELETE",
      });

      if (res.ok) {
        setSolutions((prev) => prev.filter((s) => s.id !== id));
        alert("IT Solution deleted successfully!");
      } else {
        alert("Failed to delete IT solution. Please try again.");
      }
    } catch (err) {
      console.error(err);
      alert("Error deleting IT solution. Please try again.");
    }
  };

  const handleEditGisService = (service: GisService) => {
    setEditingGisService(service);
    setIsEditGisServiceModalOpen(true);
  };

  const deleteGisService = async (id: string) => {
    if (!confirm("Are you sure you want to delete this GIS service? This action cannot be undone.")) return;
    try {
      const res = await auth.authFetch(`${API_URL}/api/gis-services/${id}/`, { method: "DELETE" });
      if (res.ok) {
        setGisServices((prev) => prev.filter((g) => g.id !== id));
        alert("GIS service deleted successfully");
      } else {
        alert("Failed to delete GIS service. Please try again.");
      }
    } catch (err) {
      console.error(err);
      alert("Error deleting GIS service. Please try again.");
    }
  };

  const handleEditService = (service: Service) => {
    setEditingService(service);
    setIsEditServiceModalOpen(true);
  };

  // Project Functions
  const validateProject = (project: Partial<ProjectForm>): string[] => {
    const errors: string[] = [];
    if (!project.title?.trim()) errors.push("Title is required");
    if (!project.shortDescription?.trim())
      errors.push("Short description is required");
    if (project.shortDescription && project.shortDescription.length > 200) {
      errors.push("Short description should be under 200 characters");
    }
    const testimonialQuote =
      project.testimonial_quote ?? project.testimonial?.quote ?? "";
    const testimonialName =
      project.testimonial_name ?? project.testimonial?.name ?? "";
    if (testimonialQuote && !testimonialName) {
      errors.push("Client name is required if testimonial is provided");
    }
    return errors;
  };

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: string,
    isEdit: boolean = false
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      if (isEdit) {
        setEditedProject((prev) => ({
          ...prev,
          [field]: file,
        }));
      } else {
        setNewProject((prev) => ({
          ...prev,
          [field]: file,
        }));
      }
    }
  };

  const addProject = async (newProjectData: Partial<ProjectForm>) => {
    const validationErrors = validateProject(newProjectData);
    if (validationErrors.length > 0) {
      alert(`Please fix the following errors:\n${validationErrors.join("\n")}`);
      return;
    }

    try {
      const formData = new FormData();

      // Basic fields
      formData.append("title", newProjectData.title || "");
      formData.append("shortDescription", newProjectData.shortDescription || "");
      formData.append("description", newProjectData.description || "");
      formData.append("category", newProjectData.category || "mobile");
      formData.append("client", newProjectData.client || "");
      formData.append("status", newProjectData.status || "planned");
      formData.append("timeline", newProjectData.timeline || "");
      formData.append("team", newProjectData.team || "");
      formData.append("color", newProjectData.color || "from-blue-500 to-purple-600");
      formData.append("icon", newProjectData.icon || "Briefcase");
      formData.append("details", newProjectData.details || "");
      formData.append("liveUrl", newProjectData.liveUrl || "");
      formData.append("videoUrl", newProjectData.videoUrl || "");
      formData.append("featured", newProjectData.featured ? "true" : "false");
      if (newProjectData.sortOrder !== undefined) {
        formData.append("sortOrder", String(newProjectData.sortOrder));
      }

      // Send as proper JSON strings
      formData.append("technologies", JSON.stringify(
        typeof newProjectData.technologies === "string"
          ? newProjectData.technologies
            .split(",")
            .map((tech: string) => tech.trim())
            .filter((tech: string) => tech)
          : Array.isArray(newProjectData.technologies)
            ? newProjectData.technologies
            : []
      ));

      formData.append("challenges", JSON.stringify(
        typeof newProjectData.challenges === "string"
          ? newProjectData.challenges
            .split("\n")
            .map((challenge: string) => challenge.trim())
            .filter((challenge: string) => challenge)
          : Array.isArray(newProjectData.challenges)
            ? newProjectData.challenges
            : []
      ));

      formData.append("outcomes", JSON.stringify(
        typeof newProjectData.outcomes === "string"
          ? newProjectData.outcomes
            .split("\n")
            .map((outcome: string) => outcome.trim())
            .filter((outcome: string) => outcome)
          : Array.isArray(newProjectData.outcomes)
            ? newProjectData.outcomes
            : []
      ));

      // Default empty values for other JSON fields
      formData.append("stats", JSON.stringify(newProjectData.stats || {}));

      const existingGallery: string[] = [];
      const newGalleryFiles: File[] = [];

      (newProjectData.gallery || []).forEach(item => {
        if (isFile(item)) {
          newGalleryFiles.push(item);
        } else if (typeof item === 'string' && item.trim() !== '') {
          existingGallery.push(item);
        }
      });

      formData.append("gallery", JSON.stringify(existingGallery));
      newGalleryFiles.forEach(file => formData.append("gallery_files", file));

      // Testimonial fields
      formData.append("testimonial_name", newProjectData.testimonial?.name || "");
      formData.append("testimonial_role", newProjectData.testimonial?.role || "");
      formData.append("testimonial_image", newProjectData.testimonial?.image || "");
      formData.append("testimonial_quote", newProjectData.testimonial?.quote || "");
      formData.append("testimonial_rating", newProjectData.testimonial?.rating?.toString() || "5");

      if (isFile(newProjectData.image)) {
        formData.append("image", newProjectData.image);
      }

      if (isFile(newProjectData.banner_image)) {
        formData.append("banner_image", newProjectData.banner_image);
      }

      if (newProjectData.pdf_booklet instanceof File) {
        formData.append("pdf_booklet", newProjectData.pdf_booklet);
      }

      const createUrl =
        projectCreateScope === "current" ? `${API_URL}/api/employees/projects/` : `${API_URL}/api/projects/`;
      const res = await auth.authFetch(createUrl, {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const created = await res.json();
        if (projectCreateScope === "current") {
          setEmployeeProjects((prev) => [...prev, created]);
        } else {
          setProjects((prev) => [...prev, created]);
        }
        setIsAddProjectModalOpen(false);
        setNewProject({
          title: "",
          shortDescription: "",
          description: "",
          category: "mobile",
          client: "",
          image: "",
          technologies: "",
          status: "planned",
          timeline: "",
          team: "",
          color: "from-blue-500 to-purple-600",
          featured: false,
          details: "",
          challenges: "",
          outcomes: "",
          stats: {},
          gallery: [],
          icon: "Briefcase",
          testimonial: undefined,
        });
        alert("Project added successfully!");
      } else {
        const errorData = await res.json();
        console.error("Failed to add project:", errorData);
        alert(`Failed to add project: ${errorData.message || "Unknown error"}`);
      }
    } catch (err) {
      console.error("Error adding project:", err);
      alert("Error adding project. Please try again.");
    }
  };

  const updateProject = async (id: string, updatedData: Partial<ProjectForm>) => {
    const validationErrors = validateProject(updatedData);
    if (validationErrors.length > 0) {
      alert(`Please fix the following errors:\n${validationErrors.join("\n")}`);
      return;
    }

    try {
      const formData = new FormData();

      Object.entries(updatedData).forEach(([key, value]) => {
        if (value === undefined || value === null) return;

        if (key === "image") {
          if (value instanceof File) {
            formData.append("image", value);
          }
          return;
        } else if (key === "banner_image") {
          if (value instanceof File) {
            formData.append("banner_image", value);
          }
          return;
        } else if (key === "pdf_booklet") {
          if (value instanceof File) {
            formData.append("pdf_booklet", value);
          }
          return;
        } else if (key === "pdf_booklet_url") {
          // read-only, skip
          return;
        } else if (key === "technologies") {
          formData.append(
            key,
            JSON.stringify(
              typeof value === "string"
                ? value
                  .split(",")
                  .map((tech: string) => tech.trim())
                  .filter((tech: string) => tech)
                : Array.isArray(value)
                  ? value
                  : []
            )
          );
        } else if (key === "challenges") {
          formData.append(
            key,
            JSON.stringify(
              typeof value === "string"
                ? value
                  .split("\n")
                  .map((challenge: string) => challenge.trim())
                  .filter((challenge: string) => challenge)
                : Array.isArray(value)
                  ? value
                  : []
            )
          );
        } else if (key === "outcomes") {
          formData.append(
            key,
            JSON.stringify(
              typeof value === "string"
                ? value
                  .split("\n")
                  .map((outcome: string) => outcome.trim())
                  .filter((outcome: string) => outcome)
                : Array.isArray(value)
                  ? value
                  : []
            )
          );
        } else if (key === "gallery") {
          const existingGallery: string[] = [];
          const newGalleryFiles: File[] = [];
          (Array.isArray(value) ? value : []).forEach(item => {
            if (isFile(item)) {
              newGalleryFiles.push(item);
            } else if (typeof item === 'string' && item.trim() !== '') {
              existingGallery.push(item);
            }
          });
          formData.append("gallery", JSON.stringify(existingGallery));
          newGalleryFiles.forEach(file => formData.append("gallery_files", file));
        } else if (typeof value === "object") {
          formData.append(key, JSON.stringify(value));
        } else if (typeof value === "boolean") {
          formData.append(key, value.toString());
        } else {
          formData.append(key, value.toString());
        }
      });

      const res = await auth.authFetch(`${API_URL}/api/projects/${id}/`, { method: "PUT", body: formData });

      const responseData = await res.json();

      if (res.ok) {
        setProjects((prev) =>
          prev.map((p) => (p.id === id ? responseData : p))
        );
        setIsEditProjectModalOpen(false);
        setEditingProject(null);
        setEditedProject({});
        alert("Project updated successfully!");
      } else {
        console.error("Failed to update project:", responseData);
        alert(`Failed to update project: ${JSON.stringify(responseData)}`);
      }
    } catch (err) {
      console.error("Error updating project:", err);
      alert("Error updating project. Please try again.");
    }
  };

  const deleteProject = async (id: string) => {
    if (!confirm("Are you sure you want to delete this project? This action cannot be undone.")) {
      return;
    }

    try {
      const res = await auth.authFetch(`${API_URL}/api/projects/${id}/`, { method: "DELETE" });

      if (res.ok) {
        setProjects((prev) => prev.filter((p) => p.id !== id));
        alert("Project deleted successfully!");
      } else {
        alert("Failed to delete project. Please try again.");
      }
    } catch (err) {
      console.error(err);
      alert("Error deleting project. Please try again.");
    }
  };

  const deletePrivateProjectPlan = async (id: string) => {
    if (!confirm("Are you sure you want to delete this private project plan? This action cannot be undone.")) {
      return;
    }

    try {
      const res = await auth.authFetch(`${API_URL}/api/private-projects/${id}/`, { method: "DELETE" });

      if (res.ok) {
        setPrivateProjects((prev) => prev.filter((project) => String(project.id) !== String(id)));
        setPrivateProjectPlansById((prev) => {
          const next = { ...prev };
          delete next[String(id)];
          return next;
        });
        setEmployees((prev) =>
          prev.map((employee) => {
            const projectId = getEmployeePrivateProjectId(employee);
            if (String(projectId) !== String(id)) return employee;
            return {
              ...employee,
              private_project: null,
              private_project_id: null,
              private_project_title: "",
            };
          })
        );

        alert("Private project plan deleted successfully!");
      } else {
        const errorData = await res.json().catch(() => null);
        alert(errorData?.detail || "Failed to delete private project plan. Please try again.");
      }
    } catch (err) {
      console.error(err);
      alert("Error deleting private project plan. Please try again.");
    }
  };

  const handleEditProject = (project: Project) => {
    const mappedProject = {
      ...project,
      shortDescription: project.shortDescription || "",
      liveUrl: project.liveUrl || "",
      videoUrl: project.videoUrl || "",
      pdf_booklet_url: (project as any).pdf_booklet_url || "",
      testimonial: project.testimonial_name
        ? {
          name: project.testimonial_name,
          role: project.testimonial_role || "",
          image: project.testimonial_image || "",
          quote: project.testimonial_quote || "",
          rating: project.testimonial_rating || 5,
        }
        : undefined,
      technologies: Array.isArray(project.technologies)
        ? project.technologies.join(", ")
        : project.technologies || "",
      challenges: Array.isArray(project.challenges)
        ? project.challenges.join("\n")
        : project.challenges || "",
      outcomes: Array.isArray(project.outcomes)
        ? project.outcomes.join("\n")
        : project.outcomes || "",
    };

    setEditingProject(mappedProject);
    setEditedProject({});
    setIsEditProjectModalOpen(true);
  };

  const resetNewProjectForm = () => {
    setNewProject({
      title: "",
      shortDescription: "",
      description: "",
      category: "mobile",
      client: "",
      image: "",
      technologies: "",
      status: "planned",
      timeline: "",
      team: "",
      color: "from-blue-500 to-purple-600",
      featured: false,
      details: "",
      challenges: "",
      outcomes: "",
      stats: {},
      gallery: [],
      icon: "Briefcase",
      testimonial: undefined,
    });
  };

  // Gallery Functions
  const resetGalleryForm = () => {
    setNewGalleryItem({
      title: "",
      description: "",
      category: "office",
      image: null,
    });
  };

  const addGalleryItem = async (newItem: Partial<GalleryItemForm>) => {
    setIsAddingGallery(true);
    try {
      const formData = new FormData();
      formData.append("title", newItem.title || "");
      formData.append("description", newItem.description || "");
      formData.append("category", newItem.category || "office");

      if (newItem.image instanceof File) {
        formData.append("image", newItem.image);
      }

      if (newItem.tags) {
        formData.append("tags", JSON.stringify(newItem.tags));
      }

      const res = await auth.authFetch(`${API_URL}/api/gallery/`, { method: "POST", body: formData });

      if (res.ok) {
        const created = await res.json();
        setGallery((prev) => [...prev, created]);
        setIsAddGalleryModalOpen(false);
        resetGalleryForm();
        setShowToast(true);
      } else {
        const errorData = await res.json();
        console.error("Failed to add gallery item:", errorData);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsAddingGallery(false);
    }
  };

  const updateGalleryItem = async (
    id: string,
    updatedData: Partial<GalleryItemForm>
  ) => {
    try {
      const formData = new FormData();

      Object.entries(updatedData).forEach(([key, value]) => {
        if (value === undefined || value === null) return;

        if (key === "image") {
          if (value instanceof File) {
            formData.append("image", value);
          }
          return;
        }

        if (Array.isArray(value)) {
          formData.append(key, JSON.stringify(value));
        } else {
          formData.append(key, value.toString());
        }
      });

      const res = await auth.authFetch(`${API_URL}/api/gallery/${id}/`, { method: "PUT", body: formData });

      if (res.ok) {
        const updated = await res.json();
        setGallery((prev) => prev.map((g) => (g.id === id ? updated : g)));
        setEditingGalleryId(null);
        setEditedGallery({});
      } else {
        const errorData = await res.json();
        console.error("Failed to update gallery item:", errorData);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const deleteGalleryItem = async (id: string) => {
    try {
      const res = await auth.authFetch(`${API_URL}/api/gallery/${id}/`, { method: "DELETE" });
      if (res.ok) {
        setGallery((prev) => prev.filter((g) => g.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Product Functions
  const normalizeStringList = (value: unknown): string[] => {
    const fromArray = (arr: unknown[]): string[] => {
      const out: string[] = [];
      const stack = [...arr];
      while (stack.length) {
        const item = stack.shift();
        if (Array.isArray(item)) {
          stack.unshift(...item);
          continue;
        }
        if (item === undefined || item === null) continue;
        if (typeof item === "string") {
          const s = item.trim();
          if (s) out.push(s);
          continue;
        }
        if (typeof item === "object") {
          const maybeValue = (item as any).value;
          if (typeof maybeValue === "string") {
            const s = maybeValue.trim();
            if (s) out.push(s);
            continue;
          }
        }
        const s = String(item).trim();
        if (s) out.push(s);
      }
      return out;
    };

    if (Array.isArray(value)) return fromArray(value);
    if (typeof value === "string") {
      const s = value.trim();
      if (!s) return [];
      try {
        const parsed = JSON.parse(s);
        if (Array.isArray(parsed)) return fromArray(parsed);
      } catch {
        // ignore
      }
      return s
        .split(/\r?\n|,/g)
        .map((x) => x.trim())
        .filter(Boolean);
    }
    if (value === undefined || value === null) return [];
    return [String(value).trim()].filter(Boolean);
  };

  const normalizeStatsList = (
    value: unknown
  ): { label: string; value: string }[] => {
    const fromArray = (arr: unknown[]): { label: string; value: string }[] => {
      const out: { label: string; value: string }[] = [];
      for (const item of arr) {
        if (item === undefined || item === null) continue;
        if (Array.isArray(item)) {
          const label = String(item[0] ?? "").trim();
          const val = String(item[1] ?? "").trim();
          if (label || val) out.push({ label, value: val });
          continue;
        }
        if (typeof item === "object") {
          const obj = item as any;
          const label = String(obj.label ?? "").trim();
          const val = String(obj.value ?? "").trim();
          if (label || val) out.push({ label, value: val });
          continue;
        }
      }
      return out;
    };

    if (Array.isArray(value)) return fromArray(value);
    if (typeof value === "string") {
      const s = value.trim();
      if (!s) return [];
      try {
        const parsed = JSON.parse(s);
        if (Array.isArray(parsed)) return fromArray(parsed);
      } catch {
        // ignore
      }
      return [];
    }
    if (value && typeof value === "object") {
      return Object.entries(value as Record<string, unknown>)
        .map(([k, v]) => ({ label: String(k).trim(), value: String(v ?? "").trim() }))
        .filter((x) => x.label || x.value);
    }
    return [];
  };

  const validateProduct = (product: Partial<Product>): string[] => {
    const errors: string[] = [];
    if (!product.name?.trim()) errors.push("Product name is required");
    if (!product.tagline?.trim()) errors.push("Tagline is required");
    if (!product.description?.trim()) errors.push("Description is required");
    if (!product.fullDescription?.trim())
      errors.push("Full description is required");
    if (normalizeStringList(product.features).length === 0)
      errors.push("At least one feature is required");
    return errors;
  };

  const addProduct = async (newProductData: Partial<Product>) => {
    const validationErrors = validateProduct(newProductData);
    if (validationErrors.length > 0) {
      alert(`Please fix the following errors:\n${validationErrors.join("\n")}`);
      return;
    }

    try {
      const formData = new FormData();
      const skipKeys = new Set(["id", "createdAt", "updatedAt", "gallery"]);
      const stringListKeys = new Set([
        "features",
        "outcomes",
        "challenges",
        "technologies",
        "platforms",
        "integrations",
        "support",
      ]);

      Object.keys(newProductData).forEach((key) => {
        if (skipKeys.has(key)) return;
        const value = newProductData[key as keyof Product];

        if (value === undefined || value === null) return;

        if (key === "cover") {
          if (value instanceof File) {
            formData.append("cover", value);
          }
          return;
        }

        if (key.startsWith("gallery_")) {
          if (value instanceof File) {
            formData.append(key, value);
          }
          return;
        }

        if (value instanceof File) {
          return;
        }

        if (key === "stats") {
          const normalizedStats = normalizeStatsList(value);
          normalizedStats.forEach((s) => formData.append(key, JSON.stringify(s)));
          return;
        }

        if (stringListKeys.has(key)) {
          const normalizedList = normalizeStringList(value);
          normalizedList.forEach((item) => formData.append(key, item));
          return;
        }

        if (typeof value === "object") {
          formData.append(key, JSON.stringify(value));
          return;
        }

        if (typeof value === "boolean") {
          formData.append(key, value.toString());
        } else {
          formData.append(key, value.toString());
        }
      });

      Object.keys(newProductData).forEach((key) => {
        if (key.startsWith("gallery_")) {
          const value = newProductData[key as keyof Product];
          if (value instanceof File) {
            formData.append(key, value);
          }
        }
      });

      const res = await auth.authFetch(`${API_URL}/api/products/`, {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const created = await res.json();
        setProducts((prev) => [...prev, created]);
        setIsAddProductModalOpen(false);
        resetNewProductForm();
        alert("Product added successfully!");
      } else {
        let body: unknown = null;
        try {
          body = await res.json();
        } catch {
          body = await res.text().catch(() => "");
        }

        const category =
          res.status === 400
            ? "Backend validation error"
            : res.status === 401 || res.status === 403
              ? "Auth error"
              : res.status >= 500
                ? "Backend server error"
                : "Request failed";

        alert(`${category} (HTTP ${res.status}): ${typeof body === "string" ? body : JSON.stringify(body)}`);
      }
    } catch (err) {
      console.error("Error adding product:", err);
      if (err instanceof Error && err.message === "Not authenticated") {
        alert("Frontend auth error: Not authenticated. Please login again.");
      } else {
        alert("Network/Frontend error adding product. Please try again.");
      }
    }
  };

  const updateProduct = async (id: string, updatedData: Partial<Product>) => {
    const validationErrors = validateProduct(updatedData);
    if (validationErrors.length > 0) {
      alert(`Please fix the following errors:\n${validationErrors.join("\n")}`);
      return;
    }

    try {
      const formData = new FormData();
      const skipKeys = new Set(["id", "createdAt", "updatedAt", "gallery"]);
      const stringListKeys = new Set([
        "features",
        "outcomes",
        "challenges",
        "technologies",
        "platforms",
        "integrations",
        "support",
      ]);

      Object.keys(updatedData).forEach((key) => {
        if (skipKeys.has(key)) return;
        const value = updatedData[key as keyof Product];

        if (value === undefined || value === null) return;

        if (key === "cover") {
          if (value instanceof File) {
            formData.append("cover", value);
          }
          return;
        }

        if (key.startsWith("gallery_")) {
          if (value instanceof File) {
            formData.append(key, value);
          }
          return;
        }

        if (value instanceof File) {
          return;
        }

        if (key === "stats") {
          const normalizedStats = normalizeStatsList(value);
          normalizedStats.forEach((s) => formData.append(key, JSON.stringify(s)));
          return;
        }

        if (stringListKeys.has(key)) {
          const normalizedList = normalizeStringList(value);
          normalizedList.forEach((item) => formData.append(key, item));
          return;
        }

        if (typeof value === "object") {
          formData.append(key, JSON.stringify(value));
          return;
        }

        if (typeof value === "boolean") {
          formData.append(key, value.toString());
        } else {
          formData.append(key, value.toString());
        }
      });

      Object.keys(updatedData).forEach((key) => {
        if (key.startsWith("gallery_")) {
          const value = updatedData[key as keyof Product];
          if (value instanceof File) {
            formData.append(key, value);
          }
        }
      });

      const res = await auth.authFetch(`${API_URL}/api/products/${id}/`, {
        method: "PUT",
        body: formData,
      });

      if (res.ok) {
        const updated = await res.json();
        setProducts((prev) => prev.map((p) => (p.id === id ? updated : p)));
        setIsEditProductModalOpen(false);
        setEditingProduct(null);
        setEditedProduct({});
        alert("Product updated successfully!");
      } else {
        let body: unknown = null;
        try {
          body = await res.json();
        } catch {
          body = await res.text().catch(() => "");
        }

        const category =
          res.status === 400
            ? "Backend validation error"
            : res.status === 401 || res.status === 403
              ? "Auth error"
              : res.status >= 500
                ? "Backend server error"
                : "Request failed";

        alert(`${category} (HTTP ${res.status}): ${typeof body === "string" ? body : JSON.stringify(body)}`);
      }
    } catch (err) {
      console.error("Error updating product:", err);
      if (err instanceof Error && err.message === "Not authenticated") {
        alert("Frontend auth error: Not authenticated. Please login again.");
      } else {
        alert("Network/Frontend error updating product. Please try again.");
      }
    }
  };

  const deleteProduct = async (id: string) => {
    if (!confirm("Are you sure you want to delete this product? This action cannot be undone.")) {
      return;
    }

    try {
      const res = await auth.authFetch(`${API_URL}/api/products/${id}/`, {
        method: "DELETE",
      });

      if (res.ok) {
        setProducts((prev) => prev.filter((p) => p.id !== id));
        alert("Product deleted successfully!");
      } else {
        alert("Failed to delete product. Please try again.");
      }
    } catch (err) {
      console.error(err);
      alert("Error deleting product. Please try again.");
    }
  };

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product);
    setEditedProduct({});
    setIsEditProductModalOpen(true);
  };

  const resetNewProductForm = () => {
    setNewProduct({
      name: "",
      tagline: "",
      iconText: "",
      color: "from-blue-500 to-purple-600",
      cover: "",
      gallery: [],
      description: "",
      fullDescription: "",
      features: [],
      outcomes: [],
      challenges: [],
      technologies: [],
      stats: [],
      liveUrl: "",
      status: "In Development",
      category: "education",

      platforms: [],
      integrations: [],
      support: [],
      documentationUrl: "",
      demoUrl: "",
      pricing: "",
      featured: false,
      sortOrder: 0,
    });
  };
  const ProjectModal = ({
    isOpen,
    onClose,
    project,
    onSave,
    isEdit = false,
  }: {
    isOpen: boolean;
    onClose: () => void;
    project: Partial<ProjectForm>;
    onSave: (project: Partial<ProjectForm>) => void;
    isEdit?: boolean;
  }) => {
    const [activeTab, setActiveTab] = useState("basic");
    const [allProjects, setAllProjects] = useState<(Project & { sortOrder?: number })[]>([]);
    const [availableSortOrders, setAvailableSortOrders] = useState<number[]>([]);
    useEffect(() => {
      if (isOpen) {
        fetchAllProjects();
      }
    }, [isOpen]);

    const fetchAllProjects = async () => {
      try {
        const res = await auth.authFetch(`${API_URL}/api/projects/`, { method: "GET" });
        if (res.ok) {
          const projects = await res.json();
          setAllProjects(projects);
          // Generate available sort orders (1 to total projects + 1)
          const maxOrder = Math.max(...projects.map((p: Project) => p.sortOrder || 0), 0);
          const orders = [];
          for (let i = 1; i <= maxOrder + 1; i++) {
            orders.push(i);
          }
          setAvailableSortOrders(orders);
        }
      } catch (err) {
        console.error("Error fetching projects for sort order:", err);
      }
    };

    // Helper function to get project title by sort order
    const getProjectTitleByOrder = (order: number) => {
      if (!allProjects.length) return "";
      const project = allProjects.find(p => p.sortOrder === order && p.id !== localProject.id);
      return project ? project.title : "Empty slot";
    };

    // Helper to check if an order is taken
    const isOrderTaken = (order: number) => {
      if (!allProjects.length) return false;
      return allProjects.some(p => p.sortOrder === order && p.id !== localProject.id);
    };
    const [localProject, setLocalProject] = useState<Partial<ProjectForm>>(() => {
      if (isEdit && project) {
        return {
          ...project,
          testimonial: project.testimonial_name
            ? {
              name: project.testimonial_name,
              role: project.testimonial_role || "",
              image: project.testimonial_image || "",
              quote: project.testimonial_quote || "",
              rating: project.testimonial_rating || 5,
            }
            : undefined,
          technologies: Array.isArray(project.technologies)
            ? project.technologies.join(", ")
            : project.technologies || "",
          challenges: Array.isArray(project.challenges)
            ? project.challenges.join("\n")
            : project.challenges || "",
          outcomes: Array.isArray(project.outcomes)
            ? project.outcomes.join("\n")
            : project.outcomes || "",
        };
      }
      return project;
    });

    useEffect(() => {
      setLocalProject(project);
    }, [project]);

    const handleSave = () => {
      const backendData: any = {
        ...localProject,
      };

      if (typeof localProject.technologies === "string") {
        backendData.technologies = localProject.technologies;
      } else if (Array.isArray(localProject.technologies)) {
        backendData.technologies = localProject.technologies.join(", ");
      } else {
        backendData.technologies = "";
      }

      if (typeof localProject.challenges === "string") {
        backendData.challenges = localProject.challenges;
      } else if (Array.isArray(localProject.challenges)) {
        backendData.challenges = localProject.challenges.join("\n");
      } else {
        backendData.challenges = "";
      }

      if (typeof localProject.outcomes === "string") {
        backendData.outcomes = localProject.outcomes;
      } else if (Array.isArray(localProject.outcomes)) {
        backendData.outcomes = localProject.outcomes.join("\n");
      } else {
        backendData.outcomes = "";
      }

      if (localProject.testimonial) {
        backendData.testimonial_name = localProject.testimonial.name || "";
        backendData.testimonial_role = localProject.testimonial.role || "";
        backendData.testimonial_image = localProject.testimonial.image || "";
        backendData.testimonial_quote = localProject.testimonial.quote || "";
        backendData.testimonial_rating = localProject.testimonial.rating || 5;
      } else {
        backendData.testimonial_name = "";
        backendData.testimonial_role = "";
        backendData.testimonial_image = "";
        backendData.testimonial_quote = "";
        backendData.testimonial_rating = 5;
      }
      if (localProject.sortOrder !== undefined) {
        backendData.sortOrder = localProject.sortOrder;
      }
      delete backendData.testimonial;

      backendData.stats = backendData.stats || {};
      backendData.gallery = backendData.gallery || [];
      backendData.featured = backendData.featured || false;

      console.log("Saving project with sortOrder:", backendData.sortOrder);
      onSave(backendData);
    };

    // Crop state for ProjectModal
    const [projectCropModalOpen, setProjectCropModalOpen] = useState(false);
    const [projectCropImageSrc, setProjectCropImageSrc] = useState<string>("");
    const [projectCropFileName, setProjectCropFileName] = useState<string>("");
    const [projectOriginalFile, setProjectOriginalFile] = useState<File | null>(null);
    const [projectCropTarget, setProjectCropTarget] = useState<"banner_image" | "image">("banner_image");
    const [projectCrop, setProjectCrop] = useState({ x: 0, y: 0 });
    const [projectZoom, setProjectZoom] = useState(1);
    const [projectCroppedAreaPixels, setProjectCroppedAreaPixels] = useState<Area | null>(null);
    const [isProjectCropping, setIsProjectCropping] = useState(false);

    const currentProjectAspect = projectCropTarget === "banner_image" ? 16 / 6.5 : 16 / 9;

    const getPreviewUrl = (img: File | string | undefined | null) => {
      if (!img) return null;
      if (img instanceof File) {
        return URL.createObjectURL(img);
      }
      if (typeof img === "string" && img.trim() !== "") {
        const clean = img.split("?")[0];
        if (clean.startsWith("http") || clean.startsWith("blob:") || clean.startsWith("data:")) {
          return clean;
        }
        return `${API_URL}${clean.startsWith("/") ? "" : "/"}${clean}`;
      }
      return null;
    };

    const [customCategoryInput, setCustomCategoryInput] = useState("");

    const handleAddCustomCategory = () => {
      if (!customCategoryInput.trim()) return;
      const newCat = customCategoryInput.trim();
      const current = (localProject.category || "").split(",").map(c => c.trim()).filter(Boolean);
      if (!current.includes(newCat)) {
        const updated = [...current, newCat];
        setLocalProject({ ...localProject, category: updated.join(",") });
      }
      setCustomCategoryInput("");
    };

    const handleImageUpload = (
      e: React.ChangeEvent<HTMLInputElement>,
      field: string
    ) => {
      const file = e.target.files?.[0];
      if (file) {
        setProjectCropFileName(file.name);
        setProjectOriginalFile(file);
        const reader = new FileReader();
        reader.onload = (event) => {
          if (event.target?.result) {
            setProjectCropImageSrc(event.target.result as string);
            setProjectCropTarget(field as "banner_image" | "image");
            setProjectCrop({ x: 0, y: 0 });
            setProjectZoom(1);
            setProjectCropModalOpen(true);
          }
        };
        reader.readAsDataURL(file);
        e.target.value = "";
      }
    };

    const onProjectCropComplete = useCallback((_croppedArea: Area, croppedAreaPixels: Area) => {
      setProjectCroppedAreaPixels(croppedAreaPixels);
    }, []);

    const applyProjectCrop = useCallback(async () => {
      if (!projectCropImageSrc || !projectCroppedAreaPixels) return;
      try {
        setIsProjectCropping(true);
        const image = new window.Image();
        image.crossOrigin = "anonymous";

        const loaded = new Promise((resolve, reject) => {
          image.onload = () => resolve(true);
          image.onerror = () => reject(new Error("Failed to load image"));
        });
        image.src = projectCropImageSrc;
        await loaded;

        const canvas = document.createElement("canvas");
        canvas.width = projectCroppedAreaPixels.width;
        canvas.height = projectCroppedAreaPixels.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas context failed");

        ctx.drawImage(
          image,
          projectCroppedAreaPixels.x,
          projectCroppedAreaPixels.y,
          projectCroppedAreaPixels.width,
          projectCroppedAreaPixels.height,
          0,
          0,
          projectCroppedAreaPixels.width,
          projectCroppedAreaPixels.height
        );

        const blob = await new Promise<Blob | null>((resolve) => {
          canvas.toBlob(resolve, "image/jpeg", 0.95);
        });

        if (!blob) throw new Error("Blob creation failed");

        const cleanBase = (projectCropFileName || "project")
          .replace(/\.[^/.]+$/, "")
          .replace(/[^a-zA-Z0-9_-]/g, "_")
          .slice(0, 30);
        const prefix = projectCropTarget === "banner_image" ? "hero" : "thumb";
        const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const filename = `${prefix}_${cleanBase}_${uniqueSuffix}.jpg`;
        const croppedFile = new File([blob], filename, { type: "image/jpeg" });

        setLocalProject((prev) => ({
          ...prev,
          [projectCropTarget]: croppedFile,
        }));
        setProjectCropModalOpen(false);
      } catch (err) {
        console.error("Error cropping image:", err);
      } finally {
        setIsProjectCropping(false);
      }
    }, [projectCropImageSrc, projectCroppedAreaPixels, projectCropTarget, projectCropFileName]);

    const useOriginalProjectImage = () => {
      const cleanBase = (projectCropFileName || "original")
        .replace(/\.[^/.]+$/, "")
        .replace(/[^a-zA-Z0-9_-]/g, "_")
        .slice(0, 30);
      const prefix = projectCropTarget === "banner_image" ? "hero" : "thumb";
      const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

      if (projectOriginalFile) {
        const ext = projectOriginalFile.name.split(".").pop() || "jpg";
        const filename = `${prefix}_${cleanBase}_${uniqueSuffix}.${ext}`;
        const file = new File([projectOriginalFile], filename, { type: projectOriginalFile.type });
        setLocalProject((prev) => ({
          ...prev,
          [projectCropTarget]: file,
        }));
        setProjectCropModalOpen(false);
      } else {
        fetch(projectCropImageSrc)
          .then((res) => res.blob())
          .then((blob) => {
            const ext = blob.type ? blob.type.split("/")[1] || "jpg" : "jpg";
            const filename = `${prefix}_${cleanBase}_${uniqueSuffix}.${ext}`;
            const file = new File([blob], filename, { type: blob.type || "image/jpeg" });
            setLocalProject((prev) => ({
              ...prev,
              [projectCropTarget]: file,
            }));
          })
          .finally(() => setProjectCropModalOpen(false));
      }
    };

    if (!isOpen) return null;

    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
        >
          <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
            <h2 className="text-lg font-bold">
              {isEdit ? "Edit Project" : "Add New Project"}
            </h2>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>

          <div className="p-6">
            <Tabs
              value={activeTab}
              onValueChange={setActiveTab}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-3 md:grid-cols-5 mb-6 gap-1">
                <TabsTrigger
                  value="basic"
                  className="text-xs py-2 px-1 truncate"
                >
                  Basic
                </TabsTrigger>
                <TabsTrigger
                  value="details"
                  className="text-xs py-2 px-1 truncate"
                >
                  Details
                </TabsTrigger>
                <TabsTrigger
                  value="media"
                  className="text-xs py-2 px-1 truncate"
                >
                  Media
                </TabsTrigger>
                <TabsTrigger
                  value="testimonial"
                  className="text-xs py-2 px-1 truncate"
                >
                  Testimonial
                </TabsTrigger>
                <TabsTrigger
                  value="advanced"
                  className="text-xs py-2 px-1 truncate"
                >
                  Advanced
                </TabsTrigger>
              </TabsList>

              <TabsContent value="basic" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="title">Project Title *</Label>
                    <Input
                      id="title"
                      value={localProject.title || ""}
                      onChange={(e) =>
                        setLocalProject({
                          ...localProject,
                          title: e.target.value,
                        })
                      }
                      placeholder="Enter project title"
                    />
                  </div>
                  <div>
                    <Label htmlFor="category">Category *</Label>
                    {/* Multi-select category checkboxes */}
                    <div className="border border-input rounded-md p-3 bg-background mt-1">
                      <div className="grid grid-cols-2 gap-2">
                        {projectCategories.map((cat) => {
                          const selected = (localProject.category || "").split(",").map(c => c.trim()).filter(Boolean);
                          const isChecked = selected.includes(cat);
                          return (
                            <label key={cat} className="flex items-center gap-2 cursor-pointer hover:bg-muted/50 rounded px-1 py-0.5 transition-colors">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  const current = (localProject.category || "").split(",").map(c => c.trim()).filter(Boolean);
                                  let updated: string[];
                                  if (e.target.checked) {
                                    updated = [...current, cat];
                                  } else {
                                    updated = current.filter(c => c !== cat);
                                  }
                                  setLocalProject({ ...localProject, category: updated.join(",") });
                                }}
                                className="rounded border-input accent-primary"
                              />
                              <span className="text-sm">{cat.charAt(0).toUpperCase() + cat.slice(1)}</span>
                            </label>
                          );
                        })}
                      </div>

                      {/* Add Custom / Other Category */}
                      <div className="mt-3 pt-3 border-t flex gap-2">
                        <Input
                          placeholder="Add custom category (e.g. Healthcare)..."
                          value={customCategoryInput}
                          onChange={(e) => setCustomCategoryInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddCustomCategory();
                            }
                          }}
                          className="h-8 text-xs flex-1"
                        />
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={handleAddCustomCategory}
                          className="h-8 px-3 text-xs font-semibold"
                        >
                          + Add Other
                        </Button>
                      </div>

                      {!(localProject.category || "").split(",").filter(Boolean).length && (
                        <p className="text-xs text-amber-600 mt-2">Please select or add at least one category</p>
                      )}
                      {(localProject.category || "").split(",").filter(Boolean).length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-3 pt-2 border-t">
                          {(localProject.category || "").split(",").map(c => c.trim()).filter(Boolean).map(cat => (
                            <span key={cat} className="inline-flex items-center gap-1.5 text-xs bg-primary/10 text-primary font-medium rounded-full px-2.5 py-1">
                              {cat.charAt(0).toUpperCase() + cat.slice(1)}
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = (localProject.category || "").split(",").map(c => c.trim()).filter(c => c && c !== cat);
                                  setLocalProject({ ...localProject, category: updated.join(",") });
                                }}
                                className="hover:text-destructive font-bold text-sm leading-none ml-0.5"
                              >×</button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="shortDescription">
                      Short Description *
                    </Label>
                    <Input
                      id="shortDescription"
                      value={localProject.shortDescription || ""}
                      onChange={(e) =>
                        setLocalProject({
                          ...localProject,
                          shortDescription: e.target.value,
                        })
                      }
                      placeholder="Short description for cards"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      {localProject.shortDescription?.length || 0}/200
                      characters
                    </p>
                  </div>
                  <div>
                    <Label htmlFor="status">Status</Label>
                    <select
                      id="status"
                      value={localProject.status}
                      onChange={(e) =>
                        setLocalProject({
                          ...localProject,
                          status: e.target.value as any,
                        })
                      }
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="planned">Planned</option>
                      <option value="ongoing">Ongoing</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="client">Client</Label>
                    <Input
                      id="client"
                      value={localProject.client || ""}
                      onChange={(e) =>
                        setLocalProject({
                          ...localProject,
                          client: e.target.value,
                        })
                      }
                      placeholder="Client name or organization"
                    />
                  </div>
                  <div>
                    <Label htmlFor="timeline">Timeline</Label>
                    <Input
                      id="timeline"
                      value={localProject.timeline || ""}
                      onChange={(e) =>
                        setLocalProject({
                          ...localProject,
                          timeline: e.target.value,
                        })
                      }
                      placeholder="e.g., 6 months, Q2 2024"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="description">Full Description</Label>
                  <Textarea
                    id="description"
                    value={localProject.description || ""}
                    onChange={(e) =>
                      setLocalProject({
                        ...localProject,
                        description: e.target.value,
                      })
                    }
                    placeholder="Detailed project description..."
                    rows={4}
                  />
                </div>
              </TabsContent>

              <TabsContent value="details" className="space-y-4">
                <div>
                  <Label htmlFor="details">Project Details</Label>
                  <Textarea
                    id="details"
                    value={localProject.details || ""}
                    onChange={(e) =>
                      setLocalProject({
                        ...localProject,
                        details: e.target.value,
                      })
                    }
                    placeholder="Comprehensive project overview, technical details, approach..."
                    rows={6}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="team">Team</Label>
                    <Input
                      id="team"
                      value={localProject.team || ""}
                      onChange={(e) =>
                        setLocalProject({
                          ...localProject,
                          team: e.target.value,
                        })
                      }
                      placeholder="e.g., 3 developers, 1 designer, 1 PM"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="technologies">
                      Technologies (comma separated)
                    </Label>
                    <Input
                      id="technologies"
                      value={
                        Array.isArray(localProject.technologies)
                          ? localProject.technologies.join(", ")
                          : localProject.technologies || ""
                      }
                      onChange={(e) =>
                        setLocalProject({
                          ...localProject,
                          technologies: e.target.value,
                        })
                      }
                      placeholder="React, Node.js, MongoDB, AWS"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="challenges">
                      Challenges (one per line)
                    </Label>
                    <Textarea
                      id="challenges"
                      value={
                        Array.isArray(localProject.challenges)
                          ? localProject.challenges.join("\n")
                          : localProject.challenges || ""
                      }
                      onChange={(e) =>
                        setLocalProject({
                          ...localProject,
                          challenges: e.target.value,
                        })
                      }
                      placeholder="Key challenges faced during project..."
                      rows={4}
                    />
                  </div>
                  <div>
                    <Label htmlFor="outcomes">Outcomes (one per line)</Label>
                    <Textarea
                      id="outcomes"
                      value={
                        Array.isArray(localProject.outcomes)
                          ? localProject.outcomes.join("\n")
                          : localProject.outcomes || ""
                      }
                      onChange={(e) =>
                        setLocalProject({
                          ...localProject,
                          outcomes: e.target.value,
                        })
                      }
                      placeholder="Key results and achievements..."
                      rows={4}
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="media" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="image">Upload Main Image (Card Thumbnail)</Label>
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, "image")}
                      className="h-10"
                    />
                    {getPreviewUrl(localProject.image) && (
                      <div className="mt-2 flex items-center gap-3 p-2 bg-slate-50 border border-slate-200 rounded-lg shadow-sm">
                        <div className="relative w-20 h-14 rounded-md overflow-hidden bg-slate-200 border border-slate-300 flex-shrink-0">
                          <img
                            src={getPreviewUrl(localProject.image)!}
                            alt="Thumbnail preview"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0 text-xs">
                          <p className="font-semibold text-slate-700 truncate">Card Thumbnail Preview</p>
                          <p className="text-slate-500 truncate">{isFile(localProject.image) ? localProject.image.name : localProject.image}</p>
                        </div>
                      </div>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="banner_image">Upload Hero/Background Image (Detail Header Page)</Label>
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, "banner_image")}
                      className="h-10"
                    />
                    {getPreviewUrl(localProject.banner_image) && (
                      <div className="mt-2 flex items-center gap-3 p-2 bg-slate-50 border border-slate-200 rounded-lg shadow-sm">
                        <div className="relative w-24 h-14 rounded-md overflow-hidden bg-slate-200 border border-slate-300 flex-shrink-0">
                          <img
                            src={getPreviewUrl(localProject.banner_image)!}
                            alt="Hero background preview"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0 text-xs">
                          <p className="font-semibold text-slate-700 truncate">Hero Header Background</p>
                          <p className="text-slate-500 truncate">{isFile(localProject.banner_image) ? localProject.banner_image.name : localProject.banner_image}</p>
                        </div>
                      </div>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="liveUrl">Live Project URL</Label>
                    <Input
                      id="liveUrl"
                      value={localProject.liveUrl || ""}
                      onChange={(e) =>
                        setLocalProject({
                          ...localProject,
                          liveUrl: e.target.value,
                        })
                      }
                      placeholder="https://project-domain.com"
                    />
                  </div>
                  <div>
                    <Label htmlFor="videoUrl">Video URL</Label>
                    <Input
                      id="videoUrl"
                      value={localProject.videoUrl || ""}
                      onChange={(e) =>
                        setLocalProject({
                          ...localProject,
                          videoUrl: e.target.value,
                        })
                      }
                      placeholder="https://youtube.com/watch?v=..."
                    />
                  </div>
                  <div>
                    <Label htmlFor="pdf_booklet" className="flex items-center gap-1.5">
                      <span className="text-[#245091]">📄</span>
                      PDF Booklet (stored on CDN)
                    </Label>
                    <Input
                      id="pdf_booklet"
                      type="file"
                      accept="application/pdf"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setLocalProject({ ...localProject, pdf_booklet: file });
                        }
                      }}
                      className="h-10"
                    />
                    {localProject.pdf_booklet instanceof File && (
                      <p className="text-xs text-green-600 mt-1">
                        Selected: {localProject.pdf_booklet.name}
                      </p>
                    )}
                    {typeof (localProject as any).pdf_booklet_url === "string" && (localProject as any).pdf_booklet_url && !(localProject.pdf_booklet instanceof File) && (
                      <a
                        href={(localProject as any).pdf_booklet_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-[#245091] underline mt-1 inline-block"
                      >
                        View current PDF
                      </a>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="gallery">
                      Gallery Images
                    </Label>
                    <Input
                      id="gallery"
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []);
                        if (files.length > 0) {
                          setLocalProject({
                            ...localProject,
                            gallery: [...(localProject.gallery || []), ...files]
                          });
                        }
                        e.target.value = ''; // Reset input to allow selecting same files again
                      }}
                    />
                    <div className="mt-2 flex flex-wrap gap-2">
                      {(localProject.gallery || []).map((item, index) => (
                        <div key={index} className="relative group border rounded-md p-1">
                          {typeof item === 'string' ? (
                            <img src={resolveMediaUrl(item)} alt={`Gallery ${index}`} className="w-16 h-16 object-cover rounded" />
                          ) : (
                            <img src={URL.createObjectURL(item as File)} alt={`Gallery ${index}`} className="w-16 h-16 object-cover rounded" />
                          )}
                          <button
                            type="button"
                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => {
                              const newGallery = [...(localProject.gallery || [])];
                              newGallery.splice(index, 1);
                              setLocalProject({
                                ...localProject,
                                gallery: newGallery
                              });
                            }}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="testimonial" className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                  <div className="flex items-center gap-2 text-blue-800">
                    <Users className="w-4 h-4" />
                    <span className="text-sm font-medium">
                      Client Testimonial
                    </span>
                  </div>
                  <p className="text-blue-700 text-xs mt-1">
                    Add a client testimonial to showcase feedback for this
                    project.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="testimonialName">Client Name</Label>
                    <Input
                      id="testimonialName"
                      value={localProject.testimonial?.name || ""}
                      onChange={(e) =>
                        setLocalProject({
                          ...localProject,
                          testimonial: {
                            ...localProject.testimonial,
                            name: e.target.value,
                          },
                        })
                      }
                      placeholder="e.g., Dr. Sarah Johnson"
                    />
                  </div>
                  <div>
                    <Label htmlFor="testimonialRole">
                      Client Role & Company
                    </Label>
                    <Input
                      id="testimonialRole"
                      value={localProject.testimonial?.role || ""}
                      onChange={(e) =>
                        setLocalProject({
                          ...localProject,
                          testimonial: {
                            ...localProject.testimonial,
                            role: e.target.value,
                          },
                        })
                      }
                      placeholder="e.g., Dean of Technology, Westlake University"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="testimonialImage">Client Photo URL</Label>
                    <Input
                      id="testimonialImage"
                      value={localProject.testimonial?.image || ""}
                      onChange={(e) =>
                        setLocalProject({
                          ...localProject,
                          testimonial: {
                            ...localProject.testimonial,
                            image: e.target.value,
                          },
                        })
                      }
                      placeholder="https://example.com/client-photo.jpg"
                    />
                  </div>
                  <div>
                    <Label htmlFor="testimonialRating">Rating</Label>
                    <div className="flex items-center gap-2">
                      <select
                        id="testimonialRating"
                        value={localProject.testimonial?.rating || 5}
                        onChange={(e) =>
                          setLocalProject({
                            ...localProject,
                            testimonial: {
                              ...localProject.testimonial,
                              rating: parseInt(e.target.value),
                            },
                          })
                        }
                        className="flex h-10 w-20 rounded-md border border-input bg-background px-3 py-2 text-sm"
                      >
                        {[1, 2, 3, 4, 5].map((rating) => (
                          <option key={rating} value={rating}>
                            {rating} {rating === 1 ? "Star" : "Stars"}
                          </option>
                        ))}
                      </select>
                      <div className="flex gap-1">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${i < (localProject.testimonial?.rating || 5)
                              ? "fill-yellow-400 text-yellow-400"
                              : "text-gray-300"
                              }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <Label htmlFor="testimonialQuote">Testimonial Quote</Label>
                  <Textarea
                    id="testimonialQuote"
                    value={localProject.testimonial?.quote || ""}
                    onChange={(e) =>
                      setLocalProject({
                        ...localProject,
                        testimonial: {
                          ...localProject.testimonial,
                          quote: e.target.value,
                        },
                      })
                    }
                    placeholder="Client's testimonial about the project..."
                    rows={5}
                    className="resize-none"
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="includeTestimonial"
                    checked={!!localProject.testimonial?.name}
                    onChange={(e) => {
                      if (!e.target.checked) {
                        setLocalProject({
                          ...localProject,
                          testimonial: undefined,
                        });
                      } else {
                        setLocalProject({
                          ...localProject,
                          testimonial: {
                            name: "",
                            role: "",
                            image: "",
                            quote: "",
                            rating: 5,
                          },
                        });
                      }
                    }}
                    className="rounded border-gray-300"
                  />
                  <Label
                    htmlFor="includeTestimonial"
                    className="text-sm font-medium leading-none"
                  >
                    Include Client Testimonial
                  </Label>
                </div>
              </TabsContent>

              <TabsContent value="advanced" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="color">Color Gradient</Label>
                    <select
                      id="color"
                      value={localProject.color}
                      onChange={(e) =>
                        setLocalProject({
                          ...localProject,
                          color: e.target.value,
                        })
                      }
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      {colorOptions.map((color) => (
                        <option key={color} value={color}>
                          {color.replace("from-", "").replace("to-", " → ")}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="icon">Icon</Label>
                    <select
                      id="icon"
                      value={localProject.icon}
                      onChange={(e) =>
                        setLocalProject({
                          ...localProject,
                          icon: e.target.value,
                        })
                      }
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="Briefcase">Briefcase</option>
                      <option value="GraduationCap">Graduation Cap</option>
                      <option value="Brain">Brain (AI)</option>
                      <option value="BarChart">Bar Chart</option>
                      <option value="Database">Database</option>
                      <option value="ShoppingCart">Shopping Cart</option>
                      <option value="Globe">Globe</option>
                      <option value="Server">Server</option>
                      <option value="Blocks">Blocks</option>
                      <option value="Code">Code</option>
                      <option value="Smartphone">Smartphone</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="stat1">Stat 1 Value</Label>
                    <Input
                      id="stat1"
                      placeholder="e.g., 10K+"
                      value={localProject.stats?.users || ""}
                      onChange={(e) =>
                        setLocalProject({
                          ...localProject,
                          stats: {
                            ...localProject.stats,
                            users: e.target.value,
                          },
                        })
                      }
                    />
                    <Label
                      htmlFor="stat1Label"
                      className="text-xs text-gray-500 mt-1"
                    >
                      Label (e.g., users)
                    </Label>
                  </div>
                  <div>
                    <Label htmlFor="stat2">Stat 2 Value</Label>
                    <Input
                      id="stat2"
                      placeholder="e.g., 4.8"
                      value={localProject.stats?.rating || ""}
                      onChange={(e) =>
                        setLocalProject({
                          ...localProject,
                          stats: {
                            ...localProject.stats,
                            rating: e.target.value,
                          },
                        })
                      }
                    />
                    <Label
                      htmlFor="stat2Label"
                      className="text-xs text-gray-500 mt-1"
                    >
                      Label (e.g., rating)
                    </Label>
                  </div>
                  <div>
                    <Label htmlFor="stat3">Stat 3 Value</Label>
                    <Input
                      id="stat3"
                      placeholder="e.g., 50K+"
                      value={localProject.stats?.downloads || ""}
                      onChange={(e) =>
                        setLocalProject({
                          ...localProject,
                          stats: {
                            ...localProject.stats,
                            downloads: e.target.value,
                          },
                        })
                      }
                    />
                    <Label
                      htmlFor="stat3Label"
                      className="text-xs text-gray-500 mt-1"
                    >
                      Label (e.g., downloads)
                    </Label>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="featured"
                    checked={localProject.featured || false}
                    onChange={(e) =>
                      setLocalProject({
                        ...localProject,
                        featured: e.target.checked,
                      })
                    }
                    className="rounded border-gray-300"
                  />
                  <Label
                    htmlFor="featured"
                    className="text-sm font-medium leading-none"
                  >
                    Featured Project
                  </Label>
                </div>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="sortOrder">Sort Position</Label>
                    <p className="text-xs text-gray-500 mb-2">
                      Choose where this project should appear in the list (1 = first position)
                    </p>

                    <div className="flex flex-col space-y-3">
                      {/* Current position indicator */}
                      {localProject.sortOrder && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-blue-800">Current Position</span>
                            <Badge className="bg-blue-500">#{localProject.sortOrder}</Badge>
                          </div>
                        </div>
                      )}

                      {/* Sort order dropdown */}
                      <div className="relative">
                        <select
                          id="sortOrder"
                          value={localProject.sortOrder || ""}
                          onChange={(e) => {
                            const newOrder = parseInt(e.target.value);
                            if (!isNaN(newOrder)) {
                              // Show confirmation if order is taken
                              if (isOrderTaken(newOrder) && !isEdit) {
                                if (!confirm(`Position #${newOrder} is currently occupied by "${getProjectTitleByOrder(newOrder)}". Moving this project here will swap positions. Continue?`)) {
                                  return;
                                }
                              }
                              setLocalProject({
                                ...localProject,
                                sortOrder: newOrder,
                              });
                            }
                          }}
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        >
                          <option value="">Select position...</option>
                          {availableSortOrders.map((order) => {
                            const taken = isOrderTaken(order);
                            const projectTitle = getProjectTitleByOrder(order);
                            const isCurrent = localProject.sortOrder === order;

                            return (
                              <option
                                key={order}
                                value={order}
                              >
                                Position #{order} {isCurrent ? "(Current)" : ""}
                              </option>
                            );
                          })}
                        </select>
                      </div>

                      {/* Visual position preview */}
                      {availableSortOrders.length > 0 && (
                        <div className="mt-4 border rounded-lg overflow-hidden">
                          <div className="bg-gray-50 px-3 py-2 border-b">
                            <span className="text-xs font-medium text-gray-700">Current Order Preview</span>
                          </div>
                          <div className="p-3 max-h-60 overflow-y-auto">
                            {availableSortOrders.slice(0, 10).map((order) => {
                              const projectAtPosition = allProjects.find(p => p.sortOrder === order);
                              const isThisProject = localProject.sortOrder === order;
                              const isSelected = localProject.sortOrder === order;

                              return (
                                <div
                                  key={order}
                                  className={`flex items-center gap-3 py-2 border-b last:border-0 text-sm
                    ${isSelected ? 'bg-blue-50 -mx-3 px-3 rounded' : ''}`}
                                >
                                  <Badge variant="outline" className="w-8 justify-center">
                                    #{order}
                                  </Badge>
                                  <div className="flex-1">
                                    {projectAtPosition && !isThisProject ? (
                                      <div className="flex items-center gap-2">
                                        <span className="text-gray-900">{projectAtPosition.title}</span>
                                        <Badge variant="secondary" className="text-xs">
                                          Current
                                        </Badge>
                                      </div>
                                    ) : isThisProject ? (
                                      <div className="flex items-center gap-2">
                                        <span className="text-blue-600 font-medium">
                                          {localProject.title || "Current Project"}
                                        </span>
                                        <Badge className="bg-blue-500 text-xs">
                                          New Position
                                        </Badge>
                                      </div>
                                    ) : (
                                      <span className="text-gray-400">Empty slot</span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                            {availableSortOrders.length > 10 && (
                              <p className="text-xs text-gray-500 text-center mt-2">
                                + {availableSortOrders.length - 10} more positions
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      Lower numbers appear first. Projects with the same sort order will be sorted by creation date.
                    </p>
                  </div>
                </div>
              </TabsContent>
            </Tabs>

            <div className="sticky bottom-0 bg-white border-t px-6 py-4 flex justify-end gap-3 mt-6">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                disabled={!localProject.title || !localProject.shortDescription}
                className="bg-primary"
              >
                <Save className="w-4 h-4 mr-2" />
                {isEdit ? "Update Project" : "Add Project"}
              </Button>
            </div>
          </div>
        </motion.div>

        {projectCropModalOpen && (
          <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-[999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-slate-200"
            >
              <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base flex items-center gap-2">
                    <Crop className="w-5 h-5 text-blue-400" />
                    {projectCropTarget === "banner_image"
                      ? "Crop Hero Header Background (16:6.5 Widescreen Preview)"
                      : "Crop Card Thumbnail Image (16:9 Aspect Ratio)"}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {projectCropTarget === "banner_image"
                      ? "Drag & zoom to choose exactly what appears on the project detail page header."
                      : "Drag & zoom to frame the card thumbnail image."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setProjectCropModalOpen(false)}
                  className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div className="relative h-[360px] w-full bg-slate-950 rounded-xl overflow-hidden shadow-inner border border-slate-800">
                  {projectCropImageSrc && (
                    <Cropper
                      image={projectCropImageSrc}
                      crop={projectCrop}
                      zoom={projectZoom}
                      aspect={currentProjectAspect}
                      onCropChange={setProjectCrop}
                      onZoomChange={setProjectZoom}
                      onCropComplete={onProjectCropComplete}
                      showGrid={true}
                    />
                  )}
                </div>

                <div className="flex items-center gap-4 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <ZoomIn className="w-4 h-4 text-slate-500" />
                  <span className="text-xs font-bold text-slate-600">Zoom:</span>
                  <input
                    type="range"
                    min={1}
                    max={3}
                    step={0.05}
                    value={projectZoom}
                    onChange={(e) => setProjectZoom(Number(e.target.value))}
                    className="flex-1 accent-blue-600 h-2 bg-slate-200 rounded-lg cursor-pointer"
                  />
                  <span className="text-xs font-mono text-slate-500">{projectZoom.toFixed(2)}x</span>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <Button variant="outline" type="button" onClick={useOriginalProjectImage}>
                    Use Original
                  </Button>
                  <Button
                    type="button"
                    onClick={applyProjectCrop}
                    disabled={isProjectCropping}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-md"
                  >
                    {isProjectCropping ? "Saving Crop..." : "Crop & Save Image"}
                  </Button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </div>
    );
  };

  // Product Modal Component - Simplified version
  // Product Modal Component - Fixed version (no blinking on scroll)
  const ProductModal = ({
    isOpen,
    onClose,
    product,
    onSave,
    isEdit = false,
  }: {
    isOpen: boolean;
    onClose: () => void;
    product: Partial<Product>;
    onSave: (product: Partial<Product>) => void;
    isEdit?: boolean;
  }) => {
    const [activeTab, setActiveTab] = useState("basic");
    const isInitialMount = useRef(true);

    // Use a state that persists across re-renders
    const [localProduct, setLocalProduct] = useState<Partial<Product>>(() => {
      return {
        name: "",
        tagline: "",
        iconText: "",
        cover: "",
        description: "",
        fullDescription: "",
        features: [],
        outcomes: [],
        challenges: [],
        technologies: [],
        stats: [],
        liveUrl: "",
        status: "In Development",
        category: "education",
        platforms: [],
        integrations: [],
        support: [],
        documentationUrl: "",
        demoUrl: "",
        featured: false,
        sortOrder: 0,
        ...product,
      };
    });

    // ✅ FIX: Separate state for gallery files (not part of product data)
    const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
    const [existingGalleryImages, setExistingGalleryImages] = useState<any[]>(
      []
    );

    // Only update when modal opens or product data fundamentally changes
    useEffect(() => {
      if (isInitialMount.current) {
        isInitialMount.current = false;
        return;
      }

      // Only update when the modal opens with new product data
      if (isOpen && product) {
        setLocalProduct((prev) => ({
          ...prev,
          ...product,
        }));
        // Reset gallery files when editing existing product
        setGalleryFiles([]);
      }
    }, [isOpen, product]);
    // Fetch existing gallery images when editing
    useEffect(() => {
      if (isOpen && isEdit && product?.id) {
        const fetchGalleryImages = async () => {
          try {
            const res = await auth.authFetch(
              `${API_URL}/api/products/${product.id}/gallery/`
            );
            if (res.ok) {
              const galleryData = await res.json();
              setExistingGalleryImages(galleryData);
            } else {
              let body: unknown = null;
              try {
                body = await res.json();
              } catch {
                body = await res.text().catch(() => "");
              }
              console.error("Failed to fetch gallery images:", {
                status: res.status,
                body,
              });
            }
          } catch (err) {
            console.error("Error fetching gallery images:", err);
          }
        };
        fetchGalleryImages();
      } else {
        setExistingGalleryImages([]);
      }
    }, [isOpen, isEdit, product?.id]);

    // Reset form only when modal completely closes
    useEffect(() => {
      if (!isOpen) {
        const timer = setTimeout(() => {
          if (!isEdit) {
            setLocalProduct({
              name: "",
              tagline: "",
              iconText: "",
              cover: "",
              description: "",
              fullDescription: "",
              features: [],
              outcomes: [],
              challenges: [],
              technologies: [],
              stats: [],
              liveUrl: "",
              status: "In Development",
              category: "education",
              platforms: [],
              integrations: [],
              support: [],
              documentationUrl: "",
              demoUrl: "",
              featured: false,
              sortOrder: 0,
            });
            setGalleryFiles([]);
          }
          setActiveTab("basic");
        }, 300);
        return () => clearTimeout(timer);
      }
    }, [isOpen, isEdit]);

    // Don't return null - keep the modal in DOM but hide it
    if (!isOpen) {
      return (
        <div style={{ display: "none" }}>
          {/* Hidden placeholder to maintain state */}
        </div>
      );
    }

    const handleSave = () => {
      // ✅ FIX: Create FormData to properly handle file uploads
      const formData = new FormData();

      // Append all product data
      Object.keys(localProduct).forEach((key) => {
        const value = localProduct[key as keyof Product];
        if (value !== undefined && value !== null) {
          if (Array.isArray(value)) {
            formData.append(key, JSON.stringify(value));
          } else if (typeof value === "boolean") {
            formData.append(key, value.toString());
          } else if (isFile(value)) {
            // Files will be handled separately
            if (key === "cover") {
              formData.append("cover", value);
            }
          } else {
            formData.append(key, value.toString());
          }
        }
      });

      // ✅ FIX: Append gallery files with proper field names
      galleryFiles.forEach((file, index) => {
        console.log(`🖼️ Adding gallery file gallery_${index}:`, file.name);
        formData.append(`gallery_${index}`, file);
      });

      // Convert FormData back to object for the onSave function
      // This is a bit hacky but maintains your existing API
      const productData: any = {
        ...localProduct,
      };

      // Add gallery files directly to the object
      galleryFiles.forEach((file, index) => {
        productData[`gallery_${index}`] = file;
      });

      console.log("📤 Sending product data with gallery files:", {
        product: localProduct,
        galleryFiles: galleryFiles.map((f) => f.name),
        formDataKeys: Array.from(formData.keys()),
      });

      onSave(productData);
    };

    const handleImageUpload = (
      e: React.ChangeEvent<HTMLInputElement>,
      field: string
    ) => {
      const file = e.target.files?.[0];
      if (file) {
        setLocalProduct((prev) => ({
          ...prev,
          [field]: file,
        }));
      }
    };

    const handleGalleryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files && files.length > 0) {
        const newGallery = Array.from(files);
        setGalleryFiles((prev) => [...prev, ...newGallery]);
      }
    };

    const removeGalleryImage = (index: number) => {
      setGalleryFiles((prev) => prev.filter((_, i) => i !== index));
    };
    const deleteExistingGalleryImage = async (galleryId: number) => {
      try {
        const res = await auth.authFetch(
          `${API_URL}/api/products/gallery/${galleryId}/`,
          { method: "DELETE" }
        );

        if (res.ok) {
          setExistingGalleryImages((prev) =>
            prev.filter((img) => img.id !== galleryId)
          );
        } else {
          let body: unknown = null;
          try {
            body = await res.json();
          } catch {
            body = await res.text().catch(() => "");
          }
          console.error("Failed to delete gallery image:", {
            status: res.status,
            body,
          });
          alert("Failed to delete gallery image");
        }
      } catch (err) {
        console.error("Error deleting gallery image:", err);
        alert("Error deleting gallery image");
      }
    };

    const addFeature = () => {
      setLocalProduct((prev) => ({
        ...prev,
        features: [...(prev.features || []), ""],
      }));
    };

    const updateFeature = (index: number, value: string) => {
      const updatedFeatures = [...(localProduct.features || [])];
      updatedFeatures[index] = value;
      setLocalProduct((prev) => ({
        ...prev,
        features: updatedFeatures,
      }));
    };

    const removeFeature = (index: number) => {
      setLocalProduct((prev) => ({
        ...prev,
        features: prev.features?.filter((_, i) => i !== index) || [],
      }));
    };

    const addStat = () => {
      setLocalProduct((prev) => ({
        ...prev,
        stats: [...(prev.stats || []), { label: "", value: "" }],
      }));
    };

    const updateStat = (index: number, field: string, value: string) => {
      const updatedStats = [...(localProduct.stats || [])];
      updatedStats[index] = { ...updatedStats[index], [field]: value };
      setLocalProduct((prev) => ({
        ...prev,
        stats: updatedStats,
      }));
    };

    const removeStat = (index: number) => {
      setLocalProduct((prev) => ({
        ...prev,
        stats: prev.stats?.filter((_, i) => i !== index) || [],
      }));
    };

    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-y-auto"
        >
          <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
            <h2 className="text-lg font-bold">
              {isEdit ? "Edit Product" : "Add New Product"}
            </h2>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>

          <div className="p-6">
            <Tabs
              value={activeTab}
              onValueChange={setActiveTab}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-4 mb-6 gap-1">
                <TabsTrigger
                  value="basic"
                  className="text-xs py-2 px-1 truncate"
                >
                  Basic Info
                </TabsTrigger>
                <TabsTrigger
                  value="description"
                  className="text-xs py-2 px-1 truncate"
                >
                  Description
                </TabsTrigger>
                <TabsTrigger
                  value="media"
                  className="text-xs py-2 px-1 truncate"
                >
                  Media
                </TabsTrigger>
                <TabsTrigger
                  value="advanced"
                  className="text-xs py-2 px-1 truncate"
                >
                  Advanced
                </TabsTrigger>
              </TabsList>

              {/* BASIC TAB */}
              <TabsContent value="basic" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="name">Product Name *</Label>
                    <Input
                      id="name"
                      value={localProduct.name || ""}
                      onChange={(e) =>
                        setLocalProduct({
                          ...localProduct,
                          name: e.target.value,
                        })
                      }
                      placeholder="Enter product name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="tagline">Tagline *</Label>
                    <Input
                      id="tagline"
                      value={localProduct.tagline || ""}
                      onChange={(e) =>
                        setLocalProduct({
                          ...localProduct,
                          tagline: e.target.value,
                        })
                      }
                      placeholder="Short catchy tagline"
                    />
                  </div>
                  <div>
                    <Label htmlFor="iconText">Icon Text</Label>
                    <Input
                      id="iconText"
                      value={localProduct.iconText || ""}
                      onChange={(e) =>
                        setLocalProduct({
                          ...localProduct,
                          iconText: e.target.value,
                        })
                      }
                      placeholder="Single character or short text"
                      maxLength={3}
                    />
                  </div>
                  <div>
                    <Label htmlFor="category">Category *</Label>
                    <select
                      id="category"
                      value={localProduct.category}
                      onChange={(e) =>
                        setLocalProduct({
                          ...localProduct,
                          category: e.target.value,
                        })
                      }
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      {productCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat.charAt(0).toUpperCase() + cat.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="status">Status</Label>
                    <select
                      id="status"
                      value={localProduct.status}
                      onChange={(e) =>
                        setLocalProduct({
                          ...localProduct,
                          status: e.target.value as any,
                        })
                      }
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="Live">Live</option>
                      <option value="In Development">In Development</option>
                      <option value="Coming Soon">Coming Soon</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="liveUrl">Live URL</Label>
                    <Input
                      id="liveUrl"
                      value={localProduct.liveUrl || ""}
                      onChange={(e) =>
                        setLocalProduct({
                          ...localProduct,
                          liveUrl: e.target.value,
                        })
                      }
                      placeholder="https://product-domain.com"
                    />
                  </div>
                  <div>
                    <Label htmlFor="demoUrl">Demo URL</Label>
                    <Input
                      id="demoUrl"
                      value={localProduct.demoUrl || ""}
                      onChange={(e) =>
                        setLocalProduct({
                          ...localProduct,
                          demoUrl: e.target.value,
                        })
                      }
                      placeholder="https://demo.product.com"
                    />
                  </div>
                </div>
              </TabsContent>

              {/* DESCRIPTION TAB */}
              <TabsContent value="description" className="space-y-4">
                <div>
                  <Label htmlFor="description">Short Description *</Label>
                  <Textarea
                    id="description"
                    value={localProduct.description || ""}
                    onChange={(e) =>
                      setLocalProduct({
                        ...localProduct,
                        description: e.target.value,
                      })
                    }
                    placeholder="Brief description for product cards..."
                    rows={3}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    {localProduct.description?.length || 0}/300 characters
                  </p>
                </div>

                <div>
                  <Label htmlFor="fullDescription">Full Description *</Label>
                  <Textarea
                    id="fullDescription"
                    value={localProduct.fullDescription || ""}
                    onChange={(e) =>
                      setLocalProduct({
                        ...localProduct,
                        fullDescription: e.target.value,
                      })
                    }
                    placeholder="Comprehensive product description with details..."
                    rows={6}
                  />
                </div>

                {/* Technologies Field */}
                <div>
                  <Label htmlFor="technologies">Technologies</Label>
                  <div className="flex flex-wrap gap-2 p-2 border border-gray-200 rounded-md min-h-10 bg-white">
                    {localProduct.technologies?.map((tech, index) => (
                      <Badge
                        key={index}
                        variant="secondary"
                        className="flex items-center gap-1 text-xs"
                      >
                        {tech}
                        <button
                          type="button"
                          onClick={() => {
                            const updatedTech =
                              localProduct.technologies?.filter(
                                (_, i) => i !== index
                              ) || [];
                            setLocalProduct({
                              ...localProduct,
                              technologies: updatedTech,
                            });
                          }}
                          className="text-gray-500 hover:text-red-500"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </Badge>
                    ))}
                    <input
                      type="text"
                      className="flex-1 outline-none border-none bg-transparent text-sm min-w-[120px]"
                      placeholder={
                        localProduct.technologies?.length === 0
                          ? "Type technology and press Enter or comma..."
                          : "Add more technologies..."
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === ",") {
                          e.preventDefault();
                          const value = e.currentTarget.value.trim();
                          if (
                            value &&
                            !localProduct.technologies?.includes(value)
                          ) {
                            const updatedTech = [
                              ...(localProduct.technologies || []),
                              value,
                            ];
                            setLocalProduct({
                              ...localProduct,
                              technologies: updatedTech,
                            });
                            e.currentTarget.value = "";
                          }
                        }
                      }}
                      onBlur={(e) => {
                        const value = e.target.value.trim();
                        if (
                          value &&
                          !localProduct.technologies?.includes(value)
                        ) {
                          const updatedTech = [
                            ...(localProduct.technologies || []),
                            value,
                          ];
                          setLocalProduct({
                            ...localProduct,
                            technologies: updatedTech,
                          });
                          e.target.value = "";
                        }
                      }}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Type technology and press Enter or comma to add. Click × to
                    remove.
                  </p>
                </div>

                {/* Outcomes and Challenges */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <Label htmlFor="outcomes">Outcomes</Label>
                      <Badge variant="outline" className="text-xs">
                        {localProduct.outcomes?.length || 0} items
                      </Badge>
                    </div>
                    <Textarea
                      id="outcomes"
                      value={localProduct.outcomes?.join("\n") || ""}
                      onChange={(e) => {
                        const lines = e.target.value.split("\n");
                        setLocalProduct({
                          ...localProduct,
                          outcomes: lines,
                        });
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          return;
                        }
                      }}
                      placeholder={`Enter each outcome on a new line:\n• Improved efficiency\n• Cost reduction\n• Better user experience`}
                      rows={5}
                      className="font-mono text-sm"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Press Enter to create new lines. Each line becomes a
                      separate outcome.
                    </p>

                    {localProduct.outcomes &&
                      localProduct.outcomes.filter((line) => line.trim() !== "")
                        .length > 0 && (
                        <div className="mt-2 p-2 bg-gray-50 rounded border">
                          <p className="text-xs font-medium text-gray-700 mb-1">
                            Preview:
                          </p>
                          <ul className="text-xs text-gray-600 space-y-1">
                            {localProduct.outcomes
                              .filter((line) => line.trim() !== "")
                              .map((outcome, index) => (
                                <li key={index} className="flex items-start">
                                  <span className="text-green-500 mr-2">•</span>
                                  <span>{outcome}</span>
                                </li>
                              ))}
                          </ul>
                        </div>
                      )}
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <Label htmlFor="challenges">Challenges</Label>
                      <Badge variant="outline" className="text-xs">
                        {localProduct.challenges?.length || 0} items
                      </Badge>
                    </div>
                    <Textarea
                      id="challenges"
                      value={localProduct.challenges?.join("\n") || ""}
                      onChange={(e) => {
                        const lines = e.target.value.split("\n");
                        setLocalProduct({
                          ...localProduct,
                          challenges: lines,
                        });
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          return;
                        }
                      }}
                      placeholder={`Enter each challenge on a new line:\n• Scalability issues\n• Performance optimization\n• Integration complexity`}
                      rows={5}
                      className="font-mono text-sm"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Press Enter to create new lines. Each line becomes a
                      separate challenge.
                    </p>

                    {localProduct.challenges &&
                      localProduct.challenges.filter(
                        (line) => line.trim() !== ""
                      ).length > 0 && (
                        <div className="mt-2 p-2 bg-gray-50 rounded border">
                          <p className="text-xs font-medium text-gray-700 mb-1">
                            Preview:
                          </p>
                          <ul className="text-xs text-gray-600 space-y-1">
                            {localProduct.challenges
                              .filter((line) => line.trim() !== "")
                              .map((challenge, index) => (
                                <li key={index} className="flex items-start">
                                  <span className="text-blue-500 mr-2">•</span>
                                  <span>{challenge}</span>
                                </li>
                              ))}
                          </ul>
                        </div>
                      )}
                  </div>
                </div>
              </TabsContent>

              {/* MEDIA TAB - FIXED */}
              <TabsContent value="media" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="cover">Cover Image</Label>
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, "cover")}
                      className="h-10"
                    />
                    {isFile(localProduct.cover) && (
                      <p className="text-xs text-green-600 mt-1">
                        Selected: {localProduct.cover.name}
                      </p>
                    )}
                    {typeof localProduct.cover === "string" &&
                      localProduct.cover && (
                        <div className="mt-2">
                          <p className="text-xs text-gray-600">
                            Current cover image:
                          </p>
                          <img
                            src={`${API_URL}${localProduct.cover}`}
                            alt="Cover preview"
                            className="w-32 h-32 object-cover rounded-lg mt-1"
                          />
                        </div>
                      )}
                  </div>
                  <div>
                    <Label htmlFor="gallery">Gallery Images</Label>
                    <Input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleGalleryUpload}
                      className="h-10"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Select multiple images for product gallery
                    </p>
                  </div>
                </div>

                {/* ✅ FIXED: Gallery Preview showing BOTH existing and new images */}
                {(galleryFiles.length > 0 ||
                  existingGalleryImages.length > 0) && (
                    <div>
                      <Label>
                        Gallery Preview ({galleryFiles.length} new,{" "}
                        {existingGalleryImages.length} existing)
                      </Label>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2">
                        {/* Existing gallery images */}
                        {existingGalleryImages.map((image, index) => (
                          <div
                            key={`existing-${image.id}`}
                            className="relative group"
                          >
                            <div className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden">
                              <img
                                src={`${API_URL}${image.image}`}
                                alt={`Existing gallery ${index + 1}`}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              onClick={() => deleteExistingGalleryImage(image.id)}
                              className="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        ))}

                        {/* New gallery files */}
                        {galleryFiles.map((file, index) => (
                          <div key={`new-${index}`} className="relative group">
                            <div className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden">
                              <img
                                src={URL.createObjectURL(file)}
                                alt={`New gallery ${index + 1}`}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              onClick={() => removeGalleryImage(index)}
                              className="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <X className="w-3 h-3" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                {/* Show message if gallery is empty */}
                {galleryFiles.length === 0 &&
                  existingGalleryImages.length === 0 && (
                    <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-lg">
                      <ImageIcon className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                      <p className="text-gray-500 text-sm">
                        No gallery images added yet
                      </p>
                      <p className="text-gray-400 text-xs mt-1">
                        Upload images using the file input above
                      </p>
                    </div>
                  )}
              </TabsContent>

              {/* ADVANCED TAB */}
              <TabsContent value="advanced" className="space-y-4">
                {/* Features Section */}
                <div className="flex justify-between items-center">
                  <Label>Features *</Label>
                  <Button type="button" onClick={addFeature} size="sm">
                    <Plus className="w-4 h-4 mr-1" />
                    Add Feature
                  </Button>
                </div>

                <div className="space-y-3">
                  {localProduct.features?.map((feature, index) => (
                    <div key={index} className="flex gap-2 items-start">
                      <Input
                        value={feature}
                        onChange={(e) => updateFeature(index, e.target.value)}
                        placeholder={`Feature ${index + 1}`}
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => removeFeature(index)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>

                {/* Statistics Section */}
                <div className="flex justify-between items-center mt-6">
                  <Label>Statistics</Label>
                  <Button type="button" onClick={addStat} size="sm">
                    <Plus className="w-4 h-4 mr-1" />
                    Add Stat
                  </Button>
                </div>
                {/* Pricing - Simple string field */}
                <div className="space-y-2 mt-4">
                  <label className="text-xs font-medium">
                    Pricing
                  </label>
                  <input
                    className="w-full rounded-md border px-3 py-2 text-sm"
                    value={localProduct.pricing || ""}
                    onChange={(e) =>
                      setLocalProduct(prev => ({
                        ...prev,
                        pricing: e.target.value
                      }))
                    }
                    placeholder="e.g. Free, ₹499/month, Custom Pricing"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    This text will be displayed on the product card
                  </p>
                </div>
                <div className="space-y-3">
                  {localProduct.stats?.map((stat, index) => (
                    <div key={index} className="grid grid-cols-2 gap-2">
                      <Input
                        value={stat.label}
                        onChange={(e) =>
                          updateStat(index, "label", e.target.value)
                        }
                        placeholder="Label (e.g., Active Users)"
                      />
                      <div className="flex gap-2">
                        <Input
                          value={stat.value}
                          onChange={(e) =>
                            updateStat(index, "value", e.target.value)
                          }
                          placeholder="Value (e.g., 50K+)"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeStat(index)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Additional Advanced Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                  <div>
                    <Label htmlFor="documentationUrl">Documentation URL</Label>
                    <Input
                      id="documentationUrl"
                      value={localProduct.documentationUrl || ""}
                      onChange={(e) =>
                        setLocalProduct({
                          ...localProduct,
                          documentationUrl: e.target.value,
                        })
                      }
                      placeholder="https://docs.product.com"
                    />
                  </div>
                  <div>
                    <Label htmlFor="sortOrder">Sort Order</Label>
                    <Input
                      id="sortOrder"
                      type="number"
                      value={localProduct.sortOrder || 0}
                      onChange={(e) =>
                        setLocalProduct({
                          ...localProduct,
                          sortOrder: parseInt(e.target.value) || 0,
                        })
                      }
                      placeholder="0"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Lower numbers appear first
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="featured"
                    checked={localProduct.featured || false}
                    onChange={(e) =>
                      setLocalProduct({
                        ...localProduct,
                        featured: e.target.checked,
                      })
                    }
                    className="rounded border-gray-300"
                  />
                  <Label
                    htmlFor="featured"
                    className="text-sm font-medium leading-none"
                  >
                    Featured Product
                  </Label>
                </div>
              </TabsContent>
            </Tabs>

            <div className="sticky bottom-0 bg-white border-t px-6 py-4 flex justify-end gap-3 mt-6">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                disabled={
                  !localProduct.name ||
                  !localProduct.tagline ||
                  !localProduct.description ||
                  !localProduct.fullDescription
                }
                className="bg-primary"
              >
                <Save className="w-4 h-4 mr-2" />
                {isEdit ? "Update Product" : "Add Product"}
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    );
  };


  // Add this modal component near the other modal components
  const TestimonialModal = ({
    isOpen,
    onClose,
    testimonial,
    onSave,
    isEdit = false,
  }: {
    isOpen: boolean;
    onClose: () => void;
    testimonial: Partial<TestimonialForm>;
    onSave: (testimonial: Partial<TestimonialForm>) => void;
    isEdit?: boolean;
  }) => {
    const [localTestimonial, setLocalTestimonial] = useState<Partial<TestimonialForm>>(() => ({
      name: "",
      company: "",
      role: "",
      text: "",
      image: null,
      linkedin: "",
      status: "active",
      sort_order: 0,
      ...testimonial,
    }));

    useEffect(() => {
      setLocalTestimonial(testimonial);
    }, [testimonial]);

    if (!isOpen) return null;

    const handleSave = () => {
      onSave(localTestimonial);
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        setLocalTestimonial((prev) => ({
          ...prev,
          image: file,
        }));
      }
    };

    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        >
          <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
            <h2 className="text-lg font-bold">
              {isEdit ? "Edit Testimonial" : "Add Testimonial"}
            </h2>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>

          <div className="p-6 space-y-4">
            {/* Profile Image Section */}
            <div className="flex flex-col items-center mb-4">
              <div className="relative w-24 h-24 mb-4">
                {localTestimonial.image ? (
                  <img
                    src={
                      localTestimonial.image instanceof File
                        ? URL.createObjectURL(localTestimonial.image)
                        : typeof localTestimonial.image === "string" && localTestimonial.image
                          ? localTestimonial.image.startsWith("http")
                            ? localTestimonial.image
                            : `${API_URL}${localTestimonial.image}`
                          : "/default-avatar.png"
                    }
                    alt="Profile preview"
                    className="w-full h-full rounded-full object-cover border-4 border-white shadow-lg"
                  />
                ) : (
                  <div className="w-full h-full rounded-full bg-gray-200 flex items-center justify-center">
                    <User className="w-12 h-12 text-gray-400" />
                  </div>
                )}
              </div>
              <div>
                <Label htmlFor="image-upload" className="cursor-pointer">
                  <Button variant="outline" size="sm" asChild>
                    <span>
                      <Upload className="w-4 h-4 mr-2" />
                      {localTestimonial.image ? "Change Photo" : "Upload Photo"}
                    </span>
                  </Button>
                </Label>
                <Input
                  id="image-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <p className="text-xs text-gray-500 mt-2 text-center">
                  Recommended: Square photo for best results
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Full Name *</Label>
                <Input
                  value={localTestimonial.name || ""}
                  onChange={(e) =>
                    setLocalTestimonial({
                      ...localTestimonial,
                      name: e.target.value,
                    })
                  }
                  placeholder="John Doe"
                  className="mt-1"
                />
              </div>

              <div>
                <Label className="text-sm font-medium">Company *</Label>
                <Input
                  value={localTestimonial.company || ""}
                  onChange={(e) =>
                    setLocalTestimonial({
                      ...localTestimonial,
                      company: e.target.value,
                    })
                  }
                  placeholder="Company Name"
                  className="mt-1"
                />
              </div>

              <div>
                <Label className="text-sm font-medium">Role/Title *</Label>
                <Input
                  value={localTestimonial.role || ""}
                  onChange={(e) =>
                    setLocalTestimonial({
                      ...localTestimonial,
                      role: e.target.value,
                    })
                  }
                  placeholder="CEO, Manager, etc."
                  className="mt-1"
                />
              </div>

              <div>
                <Label className="text-sm font-medium">LinkedIn URL</Label>
                <Input
                  value={localTestimonial.linkedin}
                  onChange={(e) =>
                    setLocalTestimonial({
                      ...localTestimonial,
                      linkedin: e.target.value,
                    })
                  }
                  placeholder="https://linkedin.com/in/username"
                  className="mt-1"
                />
                {/* <p className="text-xs text-gray-500 mt-1">
                  Use "/#" if not available
                </p> */}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Status</Label>
                <select
                  value={localTestimonial.status}
                  onChange={(e) =>
                    setLocalTestimonial({
                      ...localTestimonial,
                      status: e.target.value as "active" | "inactive",
                    })
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm mt-1"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div>
                <Label className="text-sm font-medium">Sort Order</Label>
                <Input
                  type="number"
                  value={localTestimonial.sort_order || 0}
                  onChange={(e) =>
                    setLocalTestimonial({
                      ...localTestimonial,
                      sort_order: parseInt(e.target.value) || 0,
                    })
                  }
                  placeholder="0"
                  className="mt-1"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Lower numbers appear first
                </p>
              </div>
            </div>

            <div>
              <Label className="text-sm font-medium">Testimonial Text *</Label>
              <Textarea
                value={localTestimonial.text || ""}
                onChange={(e) =>
                  setLocalTestimonial({
                    ...localTestimonial,
                    text: e.target.value,
                  })
                }
                placeholder="What did the client say about working with us?"
                rows={6}
                className="mt-1"
              />
              <p className="text-xs text-gray-500 mt-1">
                {localTestimonial.text?.length || 0} characters
              </p>
            </div>
          </div>

          <div className="sticky bottom-0 bg-white border-t px-6 py-4 flex justify-end gap-3">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={!localTestimonial.name || !localTestimonial.company || !localTestimonial.role || !localTestimonial.text}
              className="bg-primary"
            >
              <Save className="w-4 h-4 mr-2" />
              {isEdit ? "Update Testimonial" : "Add Testimonial"}
            </Button>
          </div>
        </motion.div>
      </div>
    );
  };


  // --- Certificates Handlers ---
  const handleAddCertificate = async () => {
    try {
      const formData = new FormData();
      formData.append("name", newCertificate.name);
      formData.append("description", newCertificate.description);
      formData.append("certificate_no", newCertificate.certificate_no);
      formData.append("issued_by", newCertificate.issued_by);
      formData.append("validity", newCertificate.validity);
      if (newCertificate.photo && newCertificate.photo instanceof File) {
        formData.append("photo", newCertificate.photo);
      }

      const res = await auth.authFetch(`${API_URL}/api/certificates/`, {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const created = await res.json();
        setCertificates((prev) => [created, ...prev]);
        setIsAddCertificateModalOpen(false);
        setNewCertificate({ name: "", description: "", certificate_no: "", issued_by: "", validity: "" });
      }
    } catch (error) {
      console.error("Failed to add certificate", error);
    }
  };

  const handleEditCertificate = async () => {
    if (!selectedCertificate?.id) return;
    try {
      const formData = new FormData();
      formData.append("name", selectedCertificate.name);
      formData.append("description", selectedCertificate.description);
      formData.append("certificate_no", selectedCertificate.certificate_no);
      formData.append("issued_by", selectedCertificate.issued_by);
      formData.append("validity", selectedCertificate.validity);
      if (selectedCertificate.photo && selectedCertificate.photo instanceof File) {
        formData.append("photo", selectedCertificate.photo);
      }

      const res = await auth.authFetch(`${API_URL}/api/certificates/${selectedCertificate.id}/`, {
        method: "PUT",
        body: formData,
      });

      if (res.ok) {
        const updated = await res.json();
        setCertificates((prev) =>
          prev.map((c) => (c.id === updated.id ? updated : c))
        );
        setIsEditCertificateModalOpen(false);
      }
    } catch (error) {
      console.error("Failed to edit certificate", error);
    }
  };

  const handleDeleteCertificate = async (id: number | string) => {
    if (!confirm("Are you sure you want to delete this certificate?")) return;
    try {
      const res = await auth.authFetch(`${API_URL}/api/certificates/${id}/`, {
        method: "DELETE",
      });
      if (res.ok) {
        setCertificates((prev) => prev.filter((c) => c.id !== id));
      }
    } catch (error) {
      console.error("Failed to delete certificate", error);
    }
  };

  // Filtered Data
  const lower = (value: unknown) => (typeof value === "string" ? value.toLowerCase() : "");

  const filteredTeam = teamMembers.filter((m) => {
    const q = teamSearch.toLowerCase();
    const matchesSearch =
      lower(m.name).includes(q) || lower(m.role).includes(q);
    const matchesDept =
      teamDeptFilter === "all" || m.member_type === teamDeptFilter;
    const matchesStatus =
      teamStatusFilter === "all" ||
      m.status?.toLowerCase() === teamStatusFilter.toLowerCase();
    return matchesSearch && matchesDept && matchesStatus;
  });

  const filteredProjects = publicProjects.filter((p) => {
    const q = projectSearch.toLowerCase();
    const matchesSearch =
      lower(p.title).includes(q) || lower(p.shortDescription).includes(q);
    const matchesCategory =
      projectCategoryFilter === "all" ||
      (p.category || "").split(",").map(c => c.trim()).includes(projectCategoryFilter);
    const matchesStatus =
      projectStatusFilter === "all" || p.status === projectStatusFilter;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const filteredGallery = gallery.filter((g) => {
    const q = gallerySearch.toLowerCase();
    const matchesSearch =
      lower(g.title).includes(q) || lower(g.category).includes(q);
    const matchesCategory =
      galleryCategoryFilter === "all" || g.category === galleryCategoryFilter;
    return matchesSearch && matchesCategory;
  });

  const filteredProducts = products.filter((p) => {
    const q = productSearch.toLowerCase();
    const matchesSearch =
      lower(p.name).includes(q) || lower(p.tagline).includes(q) || lower(p.description).includes(q);
    const matchesCategory =
      productCategoryFilter === "all" || p.category === productCategoryFilter;
    const matchesStatus =
      productStatusFilter === "all" || p.status === productStatusFilter;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const filteredGIServices = gisServices.filter((s) => {
    const q = gisServiceSearch.toLowerCase();
    const matchesSearch =
      lower(s.title).includes(q) || lower(s.description).includes(q);
    const matchesStatus =
      gisServiceStatusFilter === "all" || s.status === gisServiceStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredServices = services.filter((s) => {
    const q = serviceSearch.toLowerCase();
    const matchesSearch =
      lower(s.title).includes(q) || lower(s.description).includes(q);
    const matchesStatus =
      serviceStatusFilter === "all" || s.status === serviceStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredSolutions = solutions.filter((s) => {
    const q = solutionSearch.toLowerCase();
    const matchesSearch =
      lower(s.title).includes(q) || lower(s.description).includes(q);
    const matchesStatus =
      solutionStatusFilter === "all" || s.status === solutionStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredTestimonials = testimonials.filter((t) => {
    const q = testimonialSearch.toLowerCase();
    const matchesSearch =
      lower(t.name).includes(q) || lower(t.company).includes(q) || lower(t.role).includes(q);
    const matchesStatus =
      testimonialStatusFilter === "all" || t.status === testimonialStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredEmployees = employees
    .filter((e) => {
      const q = employeeSearch.toLowerCase();
      const matchesSearch =
        lower(e.name).includes(q) ||
        lower(e.employee_id).includes(q) ||
        lower(e.login_id).includes(q) ||
        lower(e.email).includes(q) ||
        lower(e.phone).includes(q);
      const matchesDesignation =
        employeeDesignationFilter === "all" || e.designation === employeeDesignationFilter;
      const matchesStatus =
        employeeStatusFilter === "all" || e.status === employeeStatusFilter;
      return matchesSearch && matchesDesignation && matchesStatus;
    })
    .sort((a, b) => {
      const aActive = (a.status || "").toLowerCase() === "active" ? 0 : 1;
      const bActive = (b.status || "").toLowerCase() === "active" ? 0 : 1;
      return aActive - bActive;
    });

  // Stats calculations
  const activeTeam = teamMembers.filter((m) => m.status === "Active").length;
  const completedProjects = publicProjects.filter((p) => p.status === "completed").length;
  const ongoingProjects = publicProjects.filter((p) => p.status === "ongoing").length;
  const liveProducts = products.filter((p) => p.status === "Live").length;
  const activeServices = services.filter((s) => s.status === "active").length;
  const activeTestimonials = testimonials.filter((t) => t.status === 'active').length;
  const activeEmployees = employees.filter((e) => e.status === 'active').length;
  const giServiceActive = gisServices.filter((s) => s.status === 'active').length;

  if (loading || !isAdminVerified) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-slate-50/70 flex">
      {/* Left Admin Sidebar */}
      <AdminSidebar username={user?.username || "Admin"} />

      {/* Main Content Area (Offset below site fixed header top-[72px] with pt-24) */}
      <div className="flex-1 lg:pl-64 transition-all duration-300 w-full min-w-0 pt-24 pb-16">
        {/* Scroll Progress */}
        <div className="fixed top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-blue-500 to-purple-500 z-50">
          <div
            className="h-full bg-gradient-to-r from-primary to-purple-500 transition-transform duration-100"
            style={{
              transform: `scaleX(${scrollProgress})`,
              transformOrigin: "0%",
            }}
          />
        </div>

        {/* Toast Notification */}
        {showToast && (
          <div className="fixed top-4 right-4 bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg z-50">
            ✅ Image added successfully!
          </div>
        )}

        <div className="container mx-auto px-4 md:px-8">
          {/* Enhanced Glassmorphic Header Card */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/95 backdrop-blur-xl border border-slate-200/80 shadow-xl rounded-3xl p-6 md:p-8 mb-8"
          >
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/25 shrink-0">
                  <LayoutDashboard className="w-7 h-7 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">
                      DiracAI Control Center
                    </span>
                    <span className="flex items-center gap-1.5 text-[10px] text-emerald-600 font-semibold bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                      System Live
                    </span>
                  </div>
                  <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
                    Welcome, {user?.username || "Admin"} 👋
                  </h1>
                  <p className="text-xs md:text-sm text-slate-500 mt-1 font-medium">
                    Manage your employees, projects, IT services, and content efficiently.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* 10 Stats Cards — Clickable with Active Ring Highlight */}
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-5 lg:grid-cols-5 xl:grid-cols-10 gap-3 md:gap-4 mb-8">
            {[
              { tab: "testimonials", label: "Testimonials", count: testimonials.length, sub: `${activeTestimonials} Active`, icon: MessageSquare, bg: "bg-teal-50 text-teal-600 border-teal-100" },
              { tab: "team", label: "Total Team", count: teamMembers.length, sub: `${activeTeam} Active`, icon: Users, bg: "bg-blue-50 text-blue-600 border-blue-100" },
              { tab: "employees", label: "Employees", count: employees.length, sub: `${activeEmployees} Active`, icon: UserPlus, bg: "bg-amber-50 text-amber-600 border-amber-100" },
              { tab: "projects", label: "Total Projects", count: publicProjects.length, sub: `${ongoingProjects} Ongoing`, icon: Briefcase, bg: "bg-emerald-50 text-emerald-600 border-emerald-100" },
              { tab: "services", label: "IT Services", count: services.length, sub: `${activeServices} Active`, icon: Settings, bg: "bg-purple-50 text-purple-600 border-purple-100" },
              { tab: "gis-services", label: "GIS Services", count: gisServices.length, sub: `${giServiceActive} Active`, icon: Globe, bg: "bg-cyan-50 text-cyan-600 border-cyan-100" },
              { tab: "products", label: "Total Products", count: products.length, sub: `${liveProducts} Live`, icon: Package, bg: "bg-orange-50 text-orange-600 border-orange-100" },
              { tab: "projects", label: "Completed", count: completedProjects, sub: "Projects Done", icon: Award, bg: "bg-yellow-50 text-yellow-600 border-yellow-100" },
              { tab: "gallery", label: "Gallery Items", count: gallery.length, sub: "Total Images", icon: ImageIcon, bg: "bg-pink-50 text-pink-600 border-pink-100" },
              { tab: "blog", label: "Total Blogs", count: blogCount, sub: `${blogDraftCount} Drafts`, icon: PenLine, bg: "bg-indigo-50 text-indigo-600 border-indigo-100" },
            ].map((item, idx) => {
              const isActiveTab = activeTab === item.tab;
              return (
                <motion.div
                  key={idx}
                  whileHover={{ y: -4, scale: 1.02 }}
                  onClick={() => handleTabChange(item.tab)}
                  className={`
                    bg-white rounded-2xl p-4 shadow-sm border transition-all duration-200 cursor-pointer flex flex-col justify-between
                    ${isActiveTab
                      ? "border-blue-500 ring-2 ring-blue-500/40 shadow-lg shadow-blue-500/10 bg-blue-50/20"
                      : "border-slate-200/80 hover:border-blue-300 hover:shadow-md"
                    }
                  `}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center border ${item.bg}`}>
                      <item.icon className="w-4 h-4" />
                    </div>
                    {isActiveTab && (
                      <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping"></span>
                    )}
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1 truncate">{item.label}</p>
                    <p className="text-2xl font-extrabold text-slate-900 font-mono tracking-tight">{item.count}</p>
                    <p className="text-[10px] font-semibold text-slate-600 mt-1">{item.sub}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Active Module Header */}
          <div className="bg-slate-900 text-white rounded-2xl p-4 md:p-5 shadow-lg border border-slate-800 mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-blue-500 animate-pulse"></div>
              <div>
                <p className="text-[10px] font-extrabold text-blue-400 uppercase tracking-widest">
                  {companyTabValues.includes(activeTab) ? "Company Management Module" : "Website Management Module"}
                </p>
                <h2 className="text-lg font-extrabold capitalize text-white flex items-center gap-2">
                  {activeTab.replace("-", " ")}
                </h2>
              </div>
            </div>
            <div className="text-xs text-slate-400 font-medium bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-700 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <span>Managing: <code className="text-blue-300 font-mono font-bold">?tab={activeTab}</code></span>
            </div>
          </div>

          {/* Site Modifier Panel */}
          <SiteModifier open={siteModifierOpen} onClose={() => setSiteModifierOpen(false)} />


          <Tabs
            value={activeTab}
            onValueChange={handleTabChange}
            className="w-full"
          >
            {/* Full-width content area directly under stats cards */}
            <div className="w-full">

              {/* INQUIRIES TAB */}
              <TabsContent value="inquiries">
                <div className="space-y-4">
                  <Card className="bg-white border-gray-100 shadow-md">
                    <CardHeader className="pb-3 flex flex-row items-center justify-between">
                      <CardTitle className="text-sm font-semibold flex items-center gap-2">
                        <MessageSquare className="w-4 h-4 text-primary" />
                        Contact Inquiries
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {loadingInquiries ? (
                        <div className="py-10 text-center text-gray-500 text-sm">Loading inquiries...</div>
                      ) : inquiries.length === 0 ? (
                        <div className="py-10 text-center text-gray-500 text-sm">No contact inquiries found.</div>
                      ) : (
                        <div className="space-y-4">
                          {inquiries.map((inq) => (
                            <div key={inq.id} className="border border-gray-100 rounded-lg p-4 bg-gray-50 relative group">
                              <div className="flex justify-between items-start mb-2">
                                <div>
                                  <h4 className="font-semibold text-gray-900 text-sm">{inq.subject}</h4>
                                  <p className="text-xs text-gray-500">{inq.first_name} {inq.last_name} ({inq.email})</p>
                                </div>
                                <div className="flex items-center gap-2">
                                  {inq.admin_reply ? (
                                    <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-green-200">Replied</Badge>
                                  ) : (
                                    <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50">Pending</Badge>
                                  )}
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={async () => {
                                      if (!confirm("Delete this inquiry?")) return;
                                      try {
                                        const token = getAdminAccessToken();
                                        const res = await fetch(`${API_URL}/api/admin/contact-inquiries/${inq.id}/`, {
                                          method: 'DELETE',
                                          headers: { Authorization: `Bearer ${token}` }
                                        });
                                        if (res.ok) fetchInquiries();
                                      } catch (err) {
                                        console.error("Error deleting", err);
                                      }
                                    }}
                                    className="h-7 w-7 p-0 text-red-500 hover:bg-red-50 hover:text-red-600"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              </div>
                              <div className="text-sm text-gray-700 mb-3 whitespace-pre-wrap bg-white p-3 rounded border border-gray-100">
                                {inq.message}
                              </div>

                              {inq.admin_reply && (
                                <div className="mt-3 text-sm text-gray-700 bg-green-50 p-3 rounded border border-green-100">
                                  <p className="text-xs font-bold text-green-800 mb-1">Your Reply (Sent on {new Date(inq.replied_at).toLocaleDateString()}):</p>
                                  <p className="whitespace-pre-wrap">{inq.admin_reply}</p>
                                </div>
                              )}

                              {!inq.admin_reply && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => { setSelectedInquiry(inq); setReplyMessage(""); setIsReplyModalOpen(true); }}
                                  className="text-xs h-8 mt-2 text-primary border-primary/20 hover:bg-primary/5"
                                >
                                  <MessageSquare className="w-3 h-3 mr-1.5" />
                                  Reply to {inq.first_name}
                                </Button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* TEAM TAB */}
              <TabsContent value="team">
                <div className="space-y-4">
                  {/* Team Filters Section */}
                  <Card className="bg-white border-gray-100 shadow-md">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-semibold flex items-center gap-2">
                          <Filter className="w-4 h-4 text-primary" />
                          Filters & Search
                        </CardTitle>
                        <Button
                          onClick={handleAddTeamMember}
                          size="sm"
                          className="bg-gradient-to-r from-primary to-blue-600 text-white text-xs h-8"
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Add Member
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                          <Input
                            placeholder="Search by name or role..."
                            value={teamSearch}
                            onChange={(e) => setTeamSearch(e.target.value)}
                            className="h-9 text-sm pl-9 border-gray-200"
                          />
                        </div>
                        <select
                          value={teamDeptFilter}
                          onChange={(e) => setTeamDeptFilter(e.target.value)}
                          className="h-9 text-sm rounded-md border border-gray-200 bg-background px-3"
                        >
                          <option value="all">All Member Types</option>
                          <option value="founder">Founders</option>
                          <option value="executive">Executives</option>
                          <option value="employee">Employees</option>
                        </select>
                        <select
                          value={teamStatusFilter}
                          onChange={(e) => setTeamStatusFilter(e.target.value)}
                          className="h-9 text-sm rounded-md border border-gray-200 bg-background px-3"
                        >
                          <option value="all">All Status</option>
                          <option value="active">Active</option>
                          <option value="alumni">Alumni</option>
                        </select>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">
                            {filteredTeam.length} Result
                            {filteredTeam.length !== 1 ? "s" : ""}
                          </Badge>
                          {(teamSearch ||
                            teamDeptFilter !== "all" ||
                            teamStatusFilter !== "all") && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 text-xs"
                                onClick={() => {
                                  setTeamSearch("");
                                  setTeamDeptFilter("all");
                                  setTeamStatusFilter("all");
                                }}
                              >
                                <X className="w-3 h-3 mr-1" />
                                Clear
                              </Button>
                            )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Team Table */}
                  <Card className="bg-white border-gray-100 shadow-md">
                    <CardHeader className="pb-3 border-b">
                      <CardTitle className="text-sm font-semibold text-gray-700">
                        Team Members
                      </CardTitle>
                    </CardHeader>
                    <div className="overflow-x-auto">
                      {/* Desktop View */}
                      <table className="w-full hidden md:table">
                        <thead className="bg-gradient-to-r from-primary/10 to-blue-500/10 border-b">
                          <tr>
                            <th className="text-left p-2 md:p-3 text-xs font-semibold">
                              Profile
                            </th>
                            <th className="text-left p-2 md:p-3 text-xs font-semibold">
                              Name
                            </th>
                            <th className="text-left p-2 md:p-3 text-xs font-semibold">
                              Type
                            </th>
                            <th className="text-left p-2 md:p-3 text-xs font-semibold">
                              Role
                            </th>
                            <th className="text-left p-2 md:p-3 text-xs font-semibold">
                              Department
                            </th>
                            <th className="text-left p-2 md:p-3 text-xs font-semibold">
                              Status
                            </th>
                            <th className="text-left p-2 md:p-3 text-xs font-semibold">
                              Location
                            </th>
                            <th className="text-left p-2 md:p-3 text-xs font-semibold">
                              Join Date
                            </th>
                            <th className="text-left p-2 md:p-3 text-xs font-semibold">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredTeam.map((member) => (
                            <tr
                              key={member.id}
                              className="border-b hover:bg-blue-50/50"
                            >
                              <td className="p-2 md:p-3">
                                <div className="relative w-10 h-10">
                                  <Image
                                    src={
                                      typeof member.image === "string" && member.image
                                        ? member.image.startsWith("http")
                                          ? member.image
                                          : `${API_URL}${member.image}`
                                        : "/default-avatar.png"
                                    }
                                    alt={member.name}
                                    fill
                                    className="rounded-full object-cover"
                                    sizes="40px"
                                  />
                                </div>
                              </td>
                              <td className="p-2 md:p-3">
                                <p className="text-xs font-semibold">
                                  {member.name}
                                </p>
                              </td>
                              <td className="p-2 md:p-3">
                                <Badge variant="outline" className="text-xs">
                                  {member.member_type}
                                </Badge>
                              </td>
                              <td className="p-2 md:p-3">
                                <p className="text-xs">{member.role}</p>
                              </td>
                              <td className="p-2 md:p-3">
                                <Badge variant="outline" className="text-xs">
                                  {member.department}
                                </Badge>
                              </td>
                              <td className="p-2 md:p-3">
                                <Badge
                                  className={`text-xs ${lower(member.status) === "active"
                                    ? "bg-green-500"
                                    : "bg-gray-500"
                                    }`}
                                >
                                  {member.status}
                                </Badge>
                              </td>
                              <td className="p-2 md:p-3">
                                <p className="text-xs">{member.location}</p>
                              </td>
                              <td className="p-2 md:p-3">
                                <p className="text-xs">
                                  {member.joinDate || "-"}
                                </p>
                              </td>
                              <td className="p-2 md:p-3">
                                <div className="flex justify-end gap-1">
                                  <Button
                                    onClick={() => handleEditTeamMember(member)}
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 px-2"
                                  >
                                    <Edit className="w-3 h-3" />
                                  </Button>
                                  <Button
                                    onClick={() => {
                                      const confirmed = window.confirm(
                                        `Are you sure you want to delete ${member.name}? This action cannot be undone.`
                                      );
                                      if (confirmed) {
                                        deleteTeamMember(member);
                                      }
                                    }}
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 px-2 text-red-600 hover:bg-red-50"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>

                      {/* Mobile View */}
                      <div className="block md:hidden space-y-3 p-3">
                        {filteredTeam.map((member) => (
                          <Card key={member.id} className="p-4 border shadow-sm">
                            <div className="space-y-3">
                              <div className="flex items-start gap-3">
                                <div className="relative w-12 h-12 flex-shrink-0">
                                  <Image
                                    src={
                                      typeof member.image === "string" && member.image
                                        ? member.image.startsWith("http")
                                          ? member.image
                                          : `${API_URL}${member.image}`
                                        : "/default-avatar.png"
                                    }
                                    alt={member.name}
                                    fill
                                    className="rounded-full object-cover"
                                    sizes="48px"
                                  />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div>
                                    <p className="text-sm font-semibold truncate">
                                      {member.name}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                      {member.role}
                                    </p>
                                    <div className="flex items-center gap-2 mt-1">
                                      <Badge variant="outline" className="text-xs">
                                        {member.member_type}
                                      </Badge>
                                      <Badge variant="outline" className="text-xs">
                                        {member.department}
                                      </Badge>
                                      <Badge
                                        className={`text-xs ${lower(member.status) === "active"
                                          ? "bg-green-500"
                                          : "bg-gray-500"
                                          }`}
                                      >
                                        {member.status}
                                      </Badge>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-2 text-xs">
                                <div className="flex items-center gap-2">
                                  <MapPin className="w-3 h-3 text-gray-400" />
                                  <span>{member.location}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Calendar className="w-3 h-3 text-gray-400" />
                                  <span>{member.joinDate || "-"}</span>
                                </div>
                              </div>

                              <div className="flex justify-end gap-2 pt-2 border-t">
                                <Button
                                  onClick={() => handleEditTeamMember(member)}
                                  variant="outline"
                                  size="sm"
                                  className="h-8 px-3 text-xs"
                                >
                                  <Edit className="w-3 h-3 mr-1" />
                                  Edit
                                </Button>
                                <Button
                                  onClick={() => {
                                    const confirmed = window.confirm(
                                      `Are you sure you want to delete ${member.name}? This action cannot be undone.`
                                    );
                                    if (confirmed) {
                                      deleteTeamMember(member);
                                    }
                                  }}
                                  variant="destructive"
                                  size="sm"
                                  className="h-8 px-3 text-xs"
                                >
                                  <Trash2 className="w-3 h-3 mr-1" />
                                  Delete
                                </Button>
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                  </Card>
                </div>
              </TabsContent>

              {/* EMPLOYEES TAB */}
              <TabsContent value="employees" className="w-full">
                <div className="w-full space-y-6">
                  {/* Filters Card */}
                  <Card className="w-full bg-white border-gray-100 shadow-md">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-semibold flex items-center gap-2">
                          <Filter className="w-4 h-4 text-primary" />
                          Employees Management
                        </CardTitle>
                        <Button
                          onClick={() => setIsAddEmployeeModalOpen(true)}
                          size="sm"
                          className="bg-gradient-to-r from-primary to-blue-600 text-white text-xs h-8"
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Add Employee
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                          <Input
                            placeholder="Search by name, ID, email, or phone..."
                            value={employeeSearch}
                            onChange={(e) => {
                              setEmployeeSearch(e.target.value);
                              setEmployeePage(1);
                            }}
                            className="h-9 text-sm pl-9 border-gray-200"
                          />
                        </div>
                        <select
                          value={employeeDesignationFilter}
                          onChange={(e) => {
                            setEmployeeDesignationFilter(e.target.value);
                            setEmployeePage(1);
                          }}
                          className="h-9 text-sm rounded-md border border-gray-200 bg-background px-3"
                        >
                          <option value="all">All Designations</option>
                          {employeeDesignations.map((d) => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                        <select
                          value={employeeStatusFilter}
                          onChange={(e) => {
                            setEmployeeStatusFilter(e.target.value);
                            setEmployeePage(1);
                          }}
                          className="h-9 text-sm rounded-md border border-gray-200 bg-background px-3"
                        >
                          <option value="all">All Status</option>
                          <option value="active">Active</option>
                          <option value="inactive">Inactive</option>
                        </select>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">
                            {loadingEmployees ? "Loading..." : `${filteredEmployees.length} Employees`}
                          </Badge>
                          {(employeeSearch || employeeDesignationFilter !== "all" || employeeStatusFilter !== "all") && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 text-xs"
                              onClick={() => {
                                setEmployeeSearch("");
                                setEmployeeDesignationFilter("all");
                                setEmployeeStatusFilter("all");
                                setEmployeePage(1);
                              }}
                            >
                              <X className="w-3 h-3 mr-1" />
                              Clear
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Employees Table */}
                  {loadingEmployees ? (
                    <Card className="text-center py-12">
                      <CardContent>
                        <div className="size-16 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-4">
                          <Loader2 className="size-8 text-blue-600 animate-spin" />
                        </div>
                        <h3 className="text-xl font-bold mb-2 text-gray-900">
                          Loading employees...
                        </h3>
                        <p className="text-muted-foreground">
                          Please wait while employee records are being loaded
                        </p>
                      </CardContent>
                    </Card>
                  ) : filteredEmployees.length === 0 ? (
                    <Card className="text-center py-12">
                      <CardContent>
                        <div className="size-16 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
                          <UserPlus className="size-8 text-muted-foreground" />
                        </div>
                        <h3 className="text-xl font-bold mb-2">No employees found</h3>
                        <p className="text-muted-foreground mb-6">
                          {employees.length === 0
                            ? "Get started by adding your first employee"
                            : "No employees match your current filters"}
                        </p>
                        {employees.length === 0 && (
                          <Button onClick={() => setIsAddEmployeeModalOpen(true)}>
                            <Plus className="w-4 h-4 mr-2" />
                            Add Your First Employee
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  ) : (
                    (() => {
                      const totalEmployeesCount = filteredEmployees.length;
                      const totalPages = Math.max(1, Math.ceil(totalEmployeesCount / employeePageSize));
                      const currentPage = Math.min(Math.max(1, employeePage), totalPages);
                      const paginatedEmployees = filteredEmployees.slice(
                        (currentPage - 1) * employeePageSize,
                        currentPage * employeePageSize
                      );

                      return (
                        <Card className="w-full bg-white border-gray-100 shadow-md overflow-hidden">
                          <CardHeader className="pb-3 border-b">
                            <div className="flex items-center justify-between">
                              <CardTitle className="text-sm font-semibold text-gray-700">Employees</CardTitle>
                              <span className="text-xs text-gray-500">
                                Total: <span className="font-semibold text-gray-700">{totalEmployeesCount}</span>
                              </span>
                            </div>
                          </CardHeader>
                          <div className="w-full overflow-x-auto">
                            <table className="w-full text-left border-collapse table-auto">
                              <thead className="bg-gradient-to-r from-primary/10 to-blue-500/10 border-b">
                                <tr>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold whitespace-nowrap w-12">Photo</th>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold whitespace-nowrap">Name</th>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold whitespace-nowrap">Employee ID</th>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold whitespace-nowrap">Email</th>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold whitespace-nowrap">Phone</th>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold whitespace-nowrap">Designation</th>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold whitespace-nowrap">Employment Type</th>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold whitespace-nowrap">Location</th>
                                  <th className="text-left px-3 py-2.5 text-xs font-semibold whitespace-nowrap">Status</th>
                                  <th className="text-right px-3 py-2.5 text-xs font-semibold whitespace-nowrap">Actions</th>
                                </tr>
                              </thead>
                              <tbody>
                                {paginatedEmployees.map((employee) => {
                                  const emailDisplay =
                                    employee.email ||
                                    (employee.login_id && employee.login_id.includes("@")
                                      ? employee.login_id
                                      : "-");
                                  const phoneDisplay =
                                    employee.phone ||
                                    (employee.login_id && !employee.login_id.includes("@")
                                      ? employee.login_id
                                      : "-");

                                  return (
                                    <tr key={employee.id} className="border-b hover:bg-blue-50/50 transition-colors">
                                      <td className="px-3 py-2.5 w-12">
                                        <div className="relative w-8 h-8 shrink-0">
                                          {employee.profile_pic ? (
                                            <img
                                              src={
                                                withCacheBuster(
                                                  resolveMediaUrl(employee.profile_pic) || "/default-avatar.png",
                                                  employee.updated_at || employee.id
                                                )
                                              }
                                              alt={employee.name}
                                              className="w-8 h-8 rounded-full object-cover"
                                            />
                                          ) : (
                                            <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                                              <User className="w-4 h-4 text-gray-400" />
                                            </div>
                                          )}
                                        </div>
                                      </td>
                                      <td className="px-3 py-2.5">
                                        <p className="text-xs font-semibold text-gray-900 truncate max-w-[130px] xl:max-w-none" title={employee.name}>
                                          {employee.name}
                                        </p>
                                        {employee.linkedin_url && (
                                          <a
                                            href={employee.linkedin_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-blue-600 hover:text-blue-800 flex items-center gap-1 mt-0.5 text-[11px]"
                                          >
                                            <Linkedin className="w-2.5 h-2.5" /> LinkedIn
                                          </a>
                                        )}
                                      </td>
                                      <td className="px-3 py-2.5 whitespace-nowrap">
                                        <Badge variant="outline" className="text-[11px] font-mono px-1.5 py-0.5">
                                          {employee.employee_id}
                                        </Badge>
                                      </td>
                                      <td className="px-3 py-2.5">
                                        <p className="text-xs text-gray-700 truncate max-w-[160px] 2xl:max-w-none" title={emailDisplay}>
                                          {emailDisplay}
                                        </p>
                                      </td>
                                      <td className="px-3 py-2.5 whitespace-nowrap">
                                        <p className="text-xs text-gray-700">{phoneDisplay}</p>
                                      </td>
                                      <td className="px-3 py-2.5">
                                        <Badge variant="outline" className="text-[11px] font-normal truncate max-w-[120px] 2xl:max-w-none px-2 py-0.5" title={employee.designation}>
                                          {employee.designation}
                                        </Badge>
                                      </td>
                                      <td className="px-3 py-2.5 whitespace-nowrap">
                                        <p className="text-xs text-gray-700 capitalize">{employee.employment_type || "-"}</p>
                                      </td>
                                      <td className="px-3 py-2.5">
                                        <p className="text-xs text-gray-700 truncate max-w-[100px] 2xl:max-w-none" title={employee.location || "-"}>
                                          {employee.location || "-"}
                                        </p>
                                      </td>
                                      <td className="px-3 py-2.5 whitespace-nowrap">
                                        <Badge
                                          className={`text-[11px] px-2 py-0.5 ${employee.status === "active" ? "bg-green-500 hover:bg-green-600" : "bg-gray-500 hover:bg-gray-600"}`}
                                        >
                                          {employee.status}
                                        </Badge>
                                      </td>
                                      <td className="px-3 py-2.5 whitespace-nowrap text-right">
                                        <div className="flex justify-end gap-1">
                                          <Button
                                            onClick={() => handleViewEmployeeDetails(employee)}
                                            variant="ghost"
                                            size="sm"
                                            className="h-7 w-7 p-0 hover:bg-blue-50 hover:text-blue-600"
                                            title="View"
                                          >
                                            <Eye className="w-3.5 h-3.5" />
                                          </Button>
                                          <Button
                                            onClick={() => handleEditEmployee(employee)}
                                            variant="ghost"
                                            size="sm"
                                            className="h-7 w-7 p-0 hover:bg-amber-50 hover:text-amber-600"
                                            title="Edit"
                                          >
                                            <Edit className="w-3.5 h-3.5" />
                                          </Button>
                                          <Button
                                            onClick={() => deleteEmployee(employee.id)}
                                            variant="ghost"
                                            size="sm"
                                            className="h-7 w-7 p-0 text-red-600 hover:bg-red-50"
                                            title="Delete"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </Button>
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>

                          {/* Pagination Footer */}
                          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 border-t border-gray-100 bg-gray-50/50">
                            <p className="text-xs text-gray-500">
                              Showing{" "}
                              <span className="font-semibold text-gray-700">
                                {totalEmployeesCount === 0 ? 0 : (currentPage - 1) * employeePageSize + 1}
                              </span>{" "}
                              to{" "}
                              <span className="font-semibold text-gray-700">
                                {Math.min(currentPage * employeePageSize, totalEmployeesCount)}
                              </span>{" "}
                              of{" "}
                              <span className="font-semibold text-gray-700">
                                {totalEmployeesCount}
                              </span>{" "}
                              employees
                            </p>

                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={currentPage <= 1}
                                onClick={() => setEmployeePage((p) => Math.max(1, p - 1))}
                                className="h-8 px-3 text-xs border-gray-200 bg-white hover:bg-gray-50 text-gray-700 disabled:opacity-50"
                              >
                                <ChevronLeft className="w-3.5 h-3.5 mr-1" />
                                Previous
                              </Button>

                              <div className="flex items-center px-3 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-md">
                                <span>
                                  Page {currentPage} of {totalPages}
                                </span>
                              </div>

                              <Button
                                variant="outline"
                                size="sm"
                                disabled={currentPage >= totalPages}
                                onClick={() => setEmployeePage((p) => Math.min(totalPages, p + 1))}
                                className="h-8 px-3 text-xs border-gray-200 bg-white hover:bg-gray-50 text-gray-700 disabled:opacity-50"
                              >
                                Next
                                <ChevronRight className="w-3.5 h-3.5 ml-1" />
                              </Button>
                            </div>
                          </div>
                        </Card>
                      );
                    })()
                  )}
                </div>
              </TabsContent>

              {/* PRIVATE PROJECT TAB */}
              <TabsContent value="current-projects">
                <div className="space-y-6">

                  {/* PROJECT MANAGEMENT HEADER */}
                  <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 px-5 py-6 sm:px-7 sm:py-7 shadow-xl">
                    <div className="absolute -right-20 -top-20 h-48 w-48 rounded-full bg-blue-500/10 blur-3xl" />
                    <div className="absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-primary/10 blur-3xl" />

                    <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                      <div className="min-w-0">
                        <div className="mb-2 flex items-center gap-2">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/15">
                            <Activity className="h-4 w-4 text-blue-400" />
                          </div>
                          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-blue-300">
                            Company Management
                          </span>
                        </div>

                        <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                          Project Management
                        </h2>
                        <p className="mt-1 max-w-2xl text-sm text-slate-300">
                          Manage projects, employee assignments, tasks and project progress from one place.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          onClick={() => router.push("/admin1/private-projects/monitoring")}
                          variant="outline"
                          className="h-10 border-white/15 bg-white/5 px-4 text-sm text-white hover:bg-white/10 hover:text-white"
                        >
                          <Activity className="mr-2 h-4 w-4" />
                          Work Monitoring
                        </Button>

                        <Button
                          onClick={() => router.push("/admin1/private-projects/new")}
                          className="h-10 bg-white px-4 text-sm font-semibold text-slate-900 shadow-lg hover:bg-slate-100"
                        >
                          <Plus className="mr-2 h-4 w-4" />
                          New Private Project
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* PROJECT OVERVIEW */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <Card className="border-gray-100 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                      <CardContent className="p-5">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Total Projects</p>
                            <p className="mt-2 text-2xl font-bold text-gray-900">
                              {loadingPrivateProjects ? (
                                <span className="inline-block h-8 w-12 animate-pulse rounded bg-gray-200" />
                              ) : (
                                currentProjectCards.length
                              )}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                              {loadingPrivateProjects ? (
                                "Loading..."
                              ) : (() => {
                                const completedCount = currentProjectCards.filter((project) => String(project.status || "").toLowerCase() === "completed").length;
                                return completedCount > 0 ? `${completedCount} completed` : "Private projects";
                              })()}
                            </p>
                          </div>
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50">
                            <Activity className="h-5 w-5 text-blue-600" />
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="border-gray-100 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                      <CardContent className="p-5">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Planned</p>
                            <p className="mt-2 text-2xl font-bold text-gray-900">
                              {loadingPrivateProjects ? (
                                <span className="inline-block h-8 w-12 animate-pulse rounded bg-gray-200" />
                              ) : (
                                currentProjectCards.filter((project) => {
                                  const status = String(project.status || "").toLowerCase();
                                  return status === "planned" || status === "pending";
                                }).length
                              )}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">Awaiting execution</p>
                          </div>
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50">
                            <Clock className="h-5 w-5 text-amber-600" />
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="border-gray-100 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                      <CardContent className="p-5">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Active</p>
                            <p className="mt-2 text-2xl font-bold text-gray-900">
                              {loadingPrivateProjects ? (
                                <span className="inline-block h-8 w-12 animate-pulse rounded bg-gray-200" />
                              ) : (
                                currentProjectCards.filter((project) => {
                                  const status = String(project.status || "").toLowerCase();
                                  return status === "active" || status === "ongoing" || status === "in-progress" || status === "in_progress";
                                }).length
                              )}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">Currently in progress</p>
                          </div>
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50">
                            <Activity className="h-5 w-5 text-emerald-600" />
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="border-gray-100 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                      <CardContent className="p-5">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Assigned Employees</p>
                            <p className="mt-2 text-2xl font-bold text-gray-900">
                              {loadingPrivateProjects ? (
                                <span className="inline-block h-8 w-12 animate-pulse rounded bg-gray-200" />
                              ) : (
                                employees.filter((employee) => Boolean(resolveEmployeePrivateProject(employee).projectId)).length
                              )}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">Across all projects</p>
                          </div>
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50">
                            <Users className="h-5 w-5 text-violet-600" />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* PROJECTS */}
                  <Card className="overflow-hidden border-gray-200 bg-white shadow-sm">
                    <CardHeader className="border-b border-gray-100 bg-gradient-to-r from-white via-blue-50/30 to-violet-50/30 px-5 py-5 sm:px-6">
                      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100">
                              <FolderKanban className="h-4 w-4 text-blue-600" />
                            </div>
                            <div>
                              <CardTitle className="text-lg font-bold text-gray-900">Projects</CardTitle>
                              <p className="mt-0.5 text-sm text-gray-500">View and manage your private projects.</p>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline" className="rounded-full border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                            {loadingPrivateProjects
                              ? "Loading..."
                              : `${currentProjectCards.length} ${currentProjectCards.length === 1 ? "Project" : "Projects"}`}
                          </Badge>
                          <Button
                            onClick={() => router.push("/admin1/private-projects/new")}
                            className="h-9 bg-gradient-to-r from-blue-600 to-violet-600 px-4 text-xs font-semibold text-white shadow-sm hover:from-blue-700 hover:to-violet-700"
                          >
                            <Plus className="mr-1.5 h-3.5 w-3.5" />
                            New Project
                          </Button>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="p-0">
                      {loadingPrivateProjects ? (
                        <div className="flex min-h-[300px] flex-col items-center justify-center px-6 py-12 text-center">
                          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 shadow-sm">
                            <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
                          </div>
                          <h3 className="mt-4 text-sm font-semibold text-gray-900">Loading projects...</h3>
                          <p className="mt-1 max-w-sm text-xs text-gray-500">
                            Fetching private projects, employee assignments, and plan progress.
                          </p>
                        </div>
                      ) : currentProjectCards.length === 0 ? (
                        <div className="flex min-h-[280px] flex-col items-center justify-center px-6 text-center">
                          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-50 to-violet-50">
                            <FolderKanban className="h-7 w-7 text-blue-500" />
                          </div>
                          <h3 className="mt-4 text-sm font-semibold text-gray-900">No projects yet</h3>
                          <p className="mt-1 max-w-sm text-sm text-gray-500">
                            Create your first private project to start assigning employees and managing project work.
                          </p>
                          <Button
                            onClick={() => router.push("/admin1/private-projects/new")}
                            className="mt-5 h-9 bg-gradient-to-r from-blue-600 to-violet-600 text-xs text-white"
                          >
                            <Plus className="mr-1.5 h-3.5 w-3.5" />
                            Create Project
                          </Button>
                        </div>
                      ) : (
                        <>
                          <div className="border-b border-gray-100 bg-gray-50/70 px-5 py-4 sm:px-6">
                            <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
                              <div className="relative lg:col-span-6">
                                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                                <Input
                                  placeholder="Search projects by name or ID..."
                                  value={currentProjectSearch}
                                  onChange={(e) => {
                                    setCurrentProjectSearch(e.target.value);
                                    setPrivateProjectPage(1);
                                  }}
                                  className="h-10 border-gray-200 bg-white pl-9 text-sm shadow-sm"
                                />
                              </div>
                              <div className="lg:col-span-3">
                                <select
                                  value={privateProjectStatusFilter}
                                  onChange={(e) => {
                                    setPrivateProjectStatusFilter(e.target.value);
                                    setPrivateProjectPage(1);
                                  }}
                                  className="h-10 w-full rounded-md border border-gray-200 bg-white px-3 text-sm text-gray-700 shadow-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                                >
                                  <option value="all">All Status</option>
                                  <option value="planned">Planned</option>
                                  <option value="ongoing">Ongoing</option>
                                  <option value="completed">Completed</option>
                                  <option value="on-hold">On Hold</option>
                                </select>
                              </div>
                              <div className="lg:col-span-3">
                                <select
                                  value={privateProjectSort}
                                  onChange={(e) => {
                                    setPrivateProjectSort(e.target.value);
                                    setPrivateProjectPage(1);
                                  }}
                                  className="h-10 w-full rounded-md border border-gray-200 bg-white px-3 text-sm text-gray-700 shadow-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                                >
                                  <option value="newest">Newest First</option>
                                  <option value="oldest">Oldest First</option>
                                  <option value="name">Project Name</option>
                                  <option value="progress">Progress</option>
                                  <option value="deadline">Deadline</option>
                                </select>
                              </div>
                            </div>
                          </div>

                          {(() => {
                            const searchValue = currentProjectSearch.trim().toLowerCase();
                            const filteredProjects = currentProjectCards
                              .filter((project) => {
                                const rawStatus = String(project.status || "planned").toLowerCase();
                                const normalizedStatus =
                                  rawStatus === "active" || rawStatus === "ongoing" || rawStatus === "in-progress" || rawStatus === "in_progress"
                                    ? "ongoing"
                                    : rawStatus === "on_hold" || rawStatus === "on-hold" || rawStatus === "paused"
                                      ? "on-hold"
                                      : rawStatus === "pending"
                                        ? "planned"
                                        : rawStatus;
                                const matchesStatus = privateProjectStatusFilter === "all" || normalizedStatus === privateProjectStatusFilter;
                                const matchesSearch =
                                  !searchValue ||
                                  project.title.toLowerCase().includes(searchValue) ||
                                  String(project.id).toLowerCase().includes(searchValue);
                                return matchesStatus && matchesSearch;
                              })
                              .sort((a, b) => {
                                if (privateProjectSort === "name") return a.title.localeCompare(b.title);
                                if (privateProjectSort === "progress") return b.completion - a.completion;
                                if (privateProjectSort === "oldest") return Number(a.id) - Number(b.id);
                                if (privateProjectSort === "deadline") {
                                  const planA = privateProjectPlansById[String(a.id)] || {};
                                  const planB = privateProjectPlansById[String(b.id)] || {};
                                  const dateA = planA?.end_date || planA?.endDate || "9999-12-31";
                                  const dateB = planB?.end_date || planB?.endDate || "9999-12-31";
                                  return new Date(dateA).getTime() - new Date(dateB).getTime();
                                }
                                return Number(b.id) - Number(a.id);
                              });

                            const totalProjectsCount = filteredProjects.length;
                            const totalPages = Math.max(1, Math.ceil(totalProjectsCount / privateProjectPageSize));
                            const currentPage = Math.min(Math.max(1, privateProjectPage), totalPages);
                            const paginatedProjects = filteredProjects.slice(
                              (currentPage - 1) * privateProjectPageSize,
                              currentPage * privateProjectPageSize
                            );

                            if (filteredProjects.length === 0) {
                              return (
                                <div className="flex min-h-[240px] flex-col items-center justify-center px-6 text-center">
                                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100">
                                    <Search className="h-6 w-6 text-gray-400" />
                                  </div>
                                  <h3 className="mt-4 text-sm font-semibold text-gray-900">No matching projects</h3>
                                  <p className="mt-1 text-sm text-gray-500">Try changing your search or status filter.</p>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="mt-3 text-xs text-blue-600 hover:bg-blue-50"
                                    onClick={() => {
                                      setCurrentProjectSearch("");
                                      setPrivateProjectStatusFilter("all");
                                      setPrivateProjectSort("newest");
                                      setPrivateProjectPage(1);
                                    }}
                                  >
                                    <X className="mr-1.5 h-3.5 w-3.5" />
                                    Clear filters
                                  </Button>
                                </div>
                              );
                            }

                            return (
                              <>
                                <div className="overflow-x-auto">
                                  <table className="w-full min-w-[1100px]">
                                    <thead>
                                      <tr className="border-b border-gray-200 bg-gray-50/80">
                                        <th className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-gray-500">Project</th>
                                        <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-gray-500">Status</th>
                                        <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-gray-500">Timeline</th>
                                        <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-gray-500">Progress</th>
                                        <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-gray-500">Team</th>
                                        <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-gray-500">Tasks</th>
                                        <th className="px-5 py-3 text-right text-[10px] font-bold uppercase tracking-wider text-gray-500">Actions</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                      {paginatedProjects.map((card, index) => {
                                        const rawStatus = String(card.status || "planned").toLowerCase();
                                        const isActive = rawStatus === "active" || rawStatus === "ongoing" || rawStatus === "in-progress" || rawStatus === "in_progress";
                                        const isCompleted = rawStatus === "completed";
                                        const isOnHold = rawStatus === "on-hold" || rawStatus === "on_hold" || rawStatus === "paused";
                                        const statusLabel = isActive ? "Ongoing" : isCompleted ? "Completed" : isOnHold ? "On Hold" : "Planned";
                                        const statusClasses = isActive
                                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                          : isCompleted
                                            ? "border-blue-200 bg-blue-50 text-blue-700"
                                            : isOnHold
                                              ? "border-amber-200 bg-amber-50 text-amber-700"
                                              : "border-violet-200 bg-violet-50 text-violet-700";
                                        const statusDot = isActive ? "bg-emerald-500" : isCompleted ? "bg-blue-500" : isOnHold ? "bg-amber-500" : "bg-violet-500";
                                        const plan = (privateProjects.find((p) => String(p.id) === String(card.id)) as any)?.plan || privateProjectPlansById[String(card.id)] || {};
                                        const startDate = plan?.start_date || plan?.startDate || "";
                                        const endDate = plan?.end_date || plan?.endDate || "";
                                        const formatDate = (value: string) => {
                                          if (!value) return "Not set";
                                          const parsed = new Date(value);
                                          if (Number.isNaN(parsed.getTime())) return value;
                                          return parsed.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
                                        };
                                        const assignedProjectEmployees = employees.filter((employee) => String(resolveEmployeePrivateProject(employee).projectId || "") === String(card.id)).slice(0, 3);
                                        const projectInitials = card.title.split(" ").filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase() || "PR";
                                        const avatarGradients = ["from-blue-500 to-cyan-500", "from-violet-500 to-purple-600", "from-emerald-500 to-teal-600", "from-orange-500 to-pink-500"];
                                        const projectGradient = avatarGradients[index % avatarGradients.length];

                                        return (
                                          <tr
                                            key={card.id}
                                            className="group cursor-pointer bg-white transition-colors hover:bg-blue-50/40"
                                            onClick={() => router.push(`/admin1/private-projects/${card.id}/view`)}
                                          >
                                            <td className="px-5 py-4">
                                              <div className="flex items-center gap-3">
                                                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${projectGradient} text-xs font-bold text-white shadow-sm`}>
                                                  {projectInitials}
                                                </div>
                                                <div className="min-w-0">
                                                  <p className="max-w-[220px] truncate text-sm font-bold text-gray-900" title={card.title}>{card.title}</p>
                                                  <div className="mt-0.5 flex items-center gap-2">
                                                    <span className="font-mono text-[10px] text-gray-400">#{card.id}</span>
                                                    <span className="h-1 w-1 rounded-full bg-gray-300" />
                                                    <span className="text-[10px] text-gray-400">Private Project</span>
                                                  </div>
                                                </div>
                                              </div>
                                            </td>
                                            <td className="px-4 py-4">
                                              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10px] font-semibold ${statusClasses}`}>
                                                <span className={`h-1.5 w-1.5 rounded-full ${statusDot}`} />
                                                {statusLabel}
                                              </span>
                                            </td>
                                            <td className="px-4 py-4">
                                              <div className="flex items-start gap-2">
                                                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50">
                                                  <Calendar className="h-3.5 w-3.5 text-blue-600" />
                                                </div>
                                                <div>
                                                  <p className="text-xs font-medium text-gray-800">{startDate ? formatDate(startDate) : "Start not set"}</p>
                                                  <p className="mt-0.5 text-[10px] text-gray-400">{endDate ? `Ends ${formatDate(endDate)}` : "No deadline"}</p>
                                                </div>
                                              </div>
                                            </td>
                                            <td className="px-4 py-4">
                                              <div className="w-[145px]">
                                                <div className="mb-1.5 flex items-center justify-between">
                                                  <span className="text-[10px] font-medium text-gray-400">Completion</span>
                                                  <span className="text-xs font-bold text-gray-900">{card.completion}%</span>
                                                </div>
                                                <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                                                  <div className={`h-full rounded-full bg-gradient-to-r ${isCompleted ? "from-emerald-400 to-emerald-600" : "from-blue-500 to-violet-600"} transition-all duration-500`} style={{ width: `${Math.min(Math.max(card.completion, 0), 100)}%` }} />
                                                </div>
                                              </div>
                                            </td>
                                            <td className="px-4 py-4">
                                              <div className="flex items-center">
                                                <div className="flex -space-x-2">
                                                  {assignedProjectEmployees.map((employee: any, employeeIndex) => {
                                                    const imageUrl = typeof employee?.profile_pic === "string" ? resolveMediaUrl(employee.profile_pic) : "";
                                                    const employeeName = cleanText(employee?.name) || "Employee";
                                                    const initials = employeeName.split(" ").filter(Boolean).slice(0, 2).map((word: string) => word[0]).join("").toUpperCase();
                                                    return (
                                                      <div key={employee?.id || employee?.employee_id || employeeIndex} className="relative h-8 w-8 overflow-hidden rounded-full border-2 border-white bg-gradient-to-br from-slate-300 to-slate-500 shadow-sm" title={employeeName}>
                                                        {imageUrl ? <img src={imageUrl} alt={employeeName} className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center text-[9px] font-bold text-white">{initials || "U"}</div>}
                                                      </div>
                                                    );
                                                  })}
                                                </div>
                                                {card.assignedEmployees > 3 && <span className="ml-2 text-[10px] font-semibold text-gray-500">+{card.assignedEmployees - 3}</span>}
                                                {card.assignedEmployees === 0 && <span className="text-[10px] text-gray-400">No employees</span>}
                                              </div>
                                            </td>
                                            <td className="px-4 py-4">
                                              <div className="flex items-center gap-2">
                                                <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${card.completedAssigned === card.totalAssigned && card.totalAssigned > 0 ? "bg-emerald-50" : "bg-violet-50"}`}>
                                                  {card.completedAssigned === card.totalAssigned && card.totalAssigned > 0 ? <Check className="h-4 w-4 text-emerald-600" /> : <TrendingUp className="h-4 w-4 text-violet-600" />}
                                                </div>
                                                <div>
                                                  <p className="text-xs font-bold text-gray-900">{card.completedAssigned}/{card.totalAssigned}</p>
                                                  <p className="text-[10px] text-gray-400">Tasks</p>
                                                </div>
                                              </div>
                                            </td>
                                            <td
                                              className="px-5 py-4"
                                              onClick={(e) => e.stopPropagation()}
                                            >
                                              <div className="flex items-center justify-end gap-2">
                                                <Button
                                                  size="sm"
                                                  variant="outline"
                                                  className="h-8 border-blue-100 bg-blue-50 px-3 text-[11px] font-medium text-blue-700 hover:border-blue-200 hover:bg-blue-100 hover:text-blue-800"
                                                  title="View project details"
                                                  onClick={() => router.push(`/admin1/private-projects/${card.id}/view`)}
                                                >
                                                  <Eye className="mr-1.5 h-3.5 w-3.5" />
                                                  View
                                                </Button>
                                                <Button
                                                  size="sm"
                                                  variant="outline"
                                                  className="h-8 border-gray-200 bg-white px-3 text-[11px] font-medium text-gray-700 hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700"
                                                  title="Open project for editing"
                                                  onClick={() => router.push(`/admin1/private-projects/${card.id}`)}
                                                >
                                                  <PenLine className="mr-1.5 h-3.5 w-3.5" />
                                                  Open
                                                </Button>

                                                <div className="relative" data-project-menu-id={String(card.id)}>
                                                  <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="outline"
                                                    className="h-8 w-8 border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-gray-50 hover:text-gray-900"
                                                    title="More actions"
                                                    aria-label="More actions"
                                                    onClick={(e) => {
                                                      e.stopPropagation();
                                                      setOpenProjectMenu((prev) => prev === String(card.id) ? null : String(card.id));
                                                    }}
                                                  >
                                                    <span
                                                      aria-hidden="true"
                                                      className="flex h-full w-full items-center justify-center text-lg font-bold leading-none"
                                                    >
                                                      ⋯
                                                    </span>
                                                  </Button>

                                                  {openProjectMenu === String(card.id) && (
                                                    <div
                                                      className="absolute right-0 top-10 z-50 w-40 overflow-hidden rounded-lg border border-gray-200 bg-white py-1 shadow-xl"
                                                      onClick={(e) => e.stopPropagation()}
                                                    >
                                                      <button
                                                        type="button"
                                                        className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-red-600 transition-colors hover:bg-red-50"
                                                        onClick={async () => {
                                                          setOpenProjectMenu(null);
                                                          await deletePrivateProjectPlan(String(card.id));
                                                        }}
                                                      >
                                                        <Trash2 className="h-4 w-4" />
                                                        Delete Project
                                                      </button>
                                                    </div>
                                                  )}
                                                </div>
                                              </div>
                                            </td>
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                  </table>
                                </div>

                                {/* Pagination Footer */}
                                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 border-t border-gray-100 bg-gray-50/50">
                                  <p className="text-xs text-gray-500">
                                    Showing{" "}
                                    <span className="font-semibold text-gray-700">
                                      {(currentPage - 1) * privateProjectPageSize + 1}
                                    </span>{" "}
                                    to{" "}
                                    <span className="font-semibold text-gray-700">
                                      {Math.min(currentPage * privateProjectPageSize, totalProjectsCount)}
                                    </span>{" "}
                                    of{" "}
                                    <span className="font-semibold text-gray-700">
                                      {totalProjectsCount}
                                    </span>{" "}
                                    projects
                                  </p>

                                  <div className="flex items-center gap-2">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      disabled={currentPage <= 1}
                                      onClick={() => setPrivateProjectPage((p) => Math.max(1, p - 1))}
                                      className="h-8 px-3 text-xs border-gray-200 bg-white hover:bg-gray-50 text-gray-700 disabled:opacity-50"
                                    >
                                      <ChevronLeft className="w-3.5 h-3.5 mr-1" />
                                      Previous
                                    </Button>

                                    <div className="flex items-center px-3 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-md">
                                      <span>
                                        Page {currentPage} of {totalPages}
                                      </span>
                                    </div>

                                    <Button
                                      variant="outline"
                                      size="sm"
                                      disabled={currentPage >= totalPages}
                                      onClick={() => setPrivateProjectPage((p) => Math.min(totalPages, p + 1))}
                                      className="h-8 px-3 text-xs border-gray-200 bg-white hover:bg-gray-50 text-gray-700 disabled:opacity-50"
                                    >
                                      Next
                                      <ChevronRight className="w-3.5 h-3.5 ml-1" />
                                    </Button>
                                  </div>
                                </div>
                              </>
                            );
                          })()}
                        </>
                      )}
                    </CardContent>
                  </Card>

                  {/* EMPLOYEE ASSIGNMENTS */}
                  <Card className="overflow-hidden border-gray-100 bg-white shadow-sm">
                    <CardHeader className="border-b border-gray-100 bg-white px-5 py-5 sm:px-6">
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                          <CardTitle className="text-lg font-bold text-gray-900">Employee Assignments</CardTitle>
                          <p className="mt-1 text-sm text-gray-500">Track employee assignments and recent activity across projects.</p>
                        </div>
                        <Badge variant="outline" className="w-fit rounded-full border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-600">
                          {loadingPrivateProjects
                            ? "Loading..."
                            : `${employees.filter((e) => {
                              const count = getEmployeeAllPrivateProjects(e).length;
                              if (currentProjectAssignmentFilter === "assigned") return count > 0;
                              if (currentProjectAssignmentFilter === "unassigned") return count === 0;
                              return true;
                            }).length} Employees`}
                        </Badge>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-4 p-5 sm:p-6">
                      <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-3">
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                          <div className="relative md:col-span-2">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                            <Input
                              placeholder="Search by employee name, ID, or project..."
                              value={currentProjectSearch}
                              onChange={(e) => setCurrentProjectSearch(e.target.value)}
                              className="h-10 border-gray-200 bg-white pl-9 text-sm shadow-sm"
                            />
                          </div>

                          <select
                            value={currentProjectAssignmentFilter}
                            onChange={(e) => setCurrentProjectAssignmentFilter(e.target.value as "all" | "assigned" | "unassigned")}
                            className="h-10 rounded-md border border-gray-200 bg-white px-3 text-sm text-gray-700 shadow-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                          >
                            <option value="all">All Employees</option>
                            <option value="assigned">Assigned</option>
                            <option value="unassigned">Unassigned</option>
                          </select>

                          <div className="flex items-center justify-start md:justify-end">
                            {(currentProjectSearch || currentProjectAssignmentFilter !== "assigned") && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-9 text-xs text-gray-500 hover:bg-white hover:text-gray-900"
                                onClick={() => {
                                  setCurrentProjectSearch("");
                                  setCurrentProjectAssignmentFilter("assigned");
                                }}
                              >
                                <X className="mr-1.5 h-3.5 w-3.5" />
                                Clear filters
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>

                      {(() => {
                        const filteredProjectEmployees = employees.filter((e) => {
                          const resolved = resolveEmployeePrivateProject(e);
                          const projectId = resolved.projectId;
                          const projectTitle = resolved.projectTitle || "";
                          const allProjects = getEmployeeAllPrivateProjects(e);
                          const hasProjects = allProjects.length > 0 || !!projectId;

                          if (currentProjectAssignmentFilter === "assigned" && !hasProjects) return false;
                          if (currentProjectAssignmentFilter === "unassigned" && hasProjects) return false;

                          const q = currentProjectSearch.trim().toLowerCase();
                          if (!q) return true;

                          const matchesProject = allProjects.some((p: any) =>
                            String(p.title || p.name || "").toLowerCase().includes(q) ||
                            String(p.id || "").toLowerCase().includes(q)
                          );

                          return (
                            String(e.name || "").toLowerCase().includes(q) ||
                            String(e.employee_id || "").toLowerCase().includes(q) ||
                            String(projectTitle).toLowerCase().includes(q) ||
                            String(projectId || "").toLowerCase().includes(q) ||
                            matchesProject
                          );
                        });

                        if (loadingPrivateProjects) {
                          return (
                            <div className="flex min-h-[200px] flex-col items-center justify-center rounded-xl border border-gray-100 bg-gray-50/50 p-8 text-center">
                              <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                              <p className="mt-3 text-sm font-semibold text-gray-700">Loading assignments...</p>
                              <p className="mt-1 text-xs text-gray-500">Checking employee project allocations.</p>
                            </div>
                          );
                        }

                        return filteredProjectEmployees.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/60 px-6 py-10 text-center">
                            <Search className="mx-auto h-6 w-6 text-gray-300" />
                            <p className="mt-3 text-sm font-semibold text-gray-700">No employees found</p>
                            <p className="mt-1 text-xs text-gray-500">Try changing the search text or assignment filter.</p>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="mt-3 text-xs"
                              onClick={() => {
                                setCurrentProjectSearch("");
                                setCurrentProjectAssignmentFilter("assigned");
                              }}
                            >
                              Clear filters
                            </Button>
                          </div>
                        ) : (
                          <div className="overflow-hidden rounded-xl border border-gray-200">
                            <div className="overflow-x-auto">
                              <table className="w-full min-w-[950px]">
                                <thead>
                                  <tr className="border-b border-gray-200 bg-slate-50">
                                    <th className="px-4 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-500">Employee</th>
                                    <th className="px-4 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-500">Designation</th>
                                    <th className="px-4 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-500">Projects</th>
                                    <th className="px-4 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-500">Project Tickets</th>
                                    <th className="px-4 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-500">Status</th>
                                    <th className="px-4 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-500">Activity</th>
                                    <th className="px-4 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-500">Actions</th>
                                  </tr>
                                </thead>

                                <tbody className="divide-y divide-gray-100 bg-white">
                                  {filteredProjectEmployees.map((e) => {
                                    const resolved = resolveEmployeePrivateProject(e);
                                    const allProjects = getEmployeeAllPrivateProjects(e);
                                    const projectId = resolved.projectId || (allProjects.length > 0 ? allProjects[0].id : null);
                                    const project = resolved.project || (allProjects.length > 0 ? allProjects[0] : null);
                                    const empId = String(e.id);
                                    const isSelected = selectedAssignmentEmployee?.id === e.id;

                                    const allEmpProjectTickets = allProjects.flatMap((p: any) => getEmployeeProjectTickets(e, p.id, p));
                                    const uniqueProjectTicketMap = new Map<any, any>();
                                    allEmpProjectTickets.forEach((t: any) => {
                                      if (t && t.id) uniqueProjectTicketMap.set(t.id, t);
                                    });
                                    const empProjectTickets = Array.from(uniqueProjectTicketMap.values());

                                    const leaveCount = leaveRequests.filter((l) => String(l.employee) === empId).length;
                                    const overtimeCount = overtimeRequests.filter((o) => String(o.employee) === empId).length;
                                    const docsCount = employeeDocuments.filter((d) => String(d.employee) === empId).length;

                                    const lastDates: number[] = [];
                                    const latestLeave = leaveRequests.filter((l) => String(l.employee) === empId).map((l) => new Date(l.created_at).getTime()).filter((t) => !Number.isNaN(t));
                                    const latestOt = overtimeRequests.filter((o) => String(o.employee) === empId).map((o) => new Date(o.created_at).getTime()).filter((t) => !Number.isNaN(t));
                                    const latestDoc = employeeDocuments.filter((d) => String(d.employee) === empId).map((d) => new Date(d.uploaded_at).getTime()).filter((t) => !Number.isNaN(t));

                                    if (latestLeave.length) lastDates.push(Math.max(...latestLeave));
                                    if (latestOt.length) lastDates.push(Math.max(...latestOt));
                                    if (latestDoc.length) lastDates.push(Math.max(...latestDoc));

                                    const lastActivity = lastDates.length ? new Date(Math.max(...lastDates)) : null;

                                    // Resolve employee's actual task/assignment status
                                    const empPlan =
                                      (project as any)?.plan ||
                                      (projectId ? privateProjectPlansById[String(projectId)] : null) ||
                                      null;
                                    const projectAssignments = Array.isArray(empPlan?.assignments)
                                      ? empPlan.assignments
                                      : Array.isArray(empPlan?.employees)
                                        ? empPlan.employees
                                        : [];
                                    const empAssignment = projectAssignments.find((a: any) => {
                                      const aEmpId = cleanText((a as any)?.employee);
                                      const aEmpCode = cleanText((a as any)?.employee_id).toLowerCase();
                                      const myCode = cleanText(e.employee_id).toLowerCase();
                                      return (aEmpId && aEmpId === empId) || (myCode && aEmpCode === myCode);
                                    });

                                    const rawAssignmentStatus = empAssignment?.status
                                      ? cleanText(empAssignment.status)
                                      : (resolved as any)?.assignmentStatus || "";
                                    const employeeTaskStatus = rawAssignmentStatus || (projectId ? "assigned" : "unassigned");
                                    const normalizedEmployeeStatus = String(employeeTaskStatus).toLowerCase();

                                    const isEmpCompleted = normalizedEmployeeStatus === "completed";
                                    const isEmpOngoing =
                                      normalizedEmployeeStatus === "ongoing" ||
                                      normalizedEmployeeStatus === "in_progress" ||
                                      normalizedEmployeeStatus === "in-progress" ||
                                      normalizedEmployeeStatus === "active";
                                    const isEmpReview = normalizedEmployeeStatus === "review";
                                    const isEmpOnHold =
                                      normalizedEmployeeStatus === "on_hold" ||
                                      normalizedEmployeeStatus === "on-hold";

                                    const employeeStatusLabel =
                                      normalizedEmployeeStatus === "ongoing"
                                        ? "Ongoing"
                                        : normalizedEmployeeStatus === "in_progress" || normalizedEmployeeStatus === "in-progress"
                                          ? "In Progress"
                                          : normalizedEmployeeStatus === "on_hold" || normalizedEmployeeStatus === "on-hold"
                                            ? "On Hold"
                                            : normalizedEmployeeStatus === "completed"
                                              ? "Completed"
                                              : normalizedEmployeeStatus === "review"
                                                ? "Review"
                                                : normalizedEmployeeStatus === "assigned"
                                                  ? "Assigned"
                                                  : normalizedEmployeeStatus === "unassigned"
                                                    ? "Unassigned"
                                                    : normalizedEmployeeStatus.charAt(0).toUpperCase() + normalizedEmployeeStatus.slice(1);

                                    const employeeStatusClasses = isEmpCompleted
                                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                      : isEmpOngoing
                                        ? "border-blue-200 bg-blue-50 text-blue-700"
                                        : isEmpReview
                                          ? "border-violet-200 bg-violet-50 text-violet-700"
                                          : isEmpOnHold
                                            ? "border-slate-200 bg-slate-50 text-slate-700"
                                            : normalizedEmployeeStatus === "assigned"
                                              ? "border-amber-200 bg-amber-50 text-amber-700"
                                              : "border-gray-200 bg-gray-50 text-gray-600";

                                    const employeeStatusDot = isEmpCompleted
                                      ? "bg-emerald-500"
                                      : isEmpOngoing
                                        ? "bg-blue-500"
                                        : isEmpReview
                                          ? "bg-violet-500"
                                          : isEmpOnHold
                                            ? "bg-slate-400"
                                            : normalizedEmployeeStatus === "assigned"
                                              ? "bg-amber-500"
                                              : "bg-gray-400";

                                    return (
                                      <tr
                                        key={e.id}
                                        className={isSelected ? "bg-indigo-50/40 ring-1 ring-inset ring-indigo-200" : "group transition-colors hover:bg-blue-50/30"}
                                      >
                                        <td className="px-4 py-4">
                                          <div className="flex items-center gap-3">
                                            {e.profile_pic ? (
                                              <img
                                                src={withCacheBuster(resolveMediaUrl(e.profile_pic) || "/default-avatar.png", e.updated_at || e.id)}
                                                alt={e.name}
                                                className="h-9 w-9 rounded-full border border-gray-200 object-cover"
                                              />
                                            ) : (
                                              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-gray-100">
                                                <User className="h-4 w-4 text-gray-400" />
                                              </div>
                                            )}
                                            <div className="min-w-0">
                                              <div className="truncate text-sm font-semibold text-gray-900">{e.name || "-"}</div>
                                              <div className="mt-0.5 truncate font-mono text-[11px] text-gray-400">{e.employee_id}</div>
                                            </div>
                                          </div>
                                        </td>

                                        <td className="px-4 py-4">
                                          <span className="text-sm text-gray-700">{e.designation || "-"}</span>
                                        </td>

                                        <td className="px-4 py-4">
                                          <div className="min-w-0">
                                            {allProjects.length === 0 ? (
                                              <span className="text-xs text-slate-400">—</span>
                                            ) : allProjects.length === 1 ? (
                                              <div>
                                                <div className="max-w-[180px] truncate text-sm font-semibold text-gray-900" title={allProjects[0].title || allProjects[0].name || ""}>
                                                  {allProjects[0].title || allProjects[0].name || "-"}
                                                </div>
                                                <div className="mt-0.5 font-mono text-[11px] text-gray-400">#{allProjects[0].id}</div>
                                              </div>
                                            ) : (
                                              <div>
                                                <div className="flex items-center gap-1.5">
                                                  <span className="max-w-[130px] truncate text-sm font-semibold text-gray-900" title={allProjects[0].title || allProjects[0].name || ""}>
                                                    {allProjects[0].title || allProjects[0].name || "-"}
                                                  </span>
                                                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-medium bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
                                                    +{allProjects.length - 1} more
                                                  </Badge>
                                                </div>
                                                <div className="mt-0.5 text-[11px] text-gray-500 font-medium">
                                                  {allProjects.length} linked projects
                                                </div>
                                              </div>
                                            )}
                                          </div>
                                        </td>

                                        <td className="px-4 py-4">
                                          {empProjectTickets.length > 0 ? (
                                            <div className="space-y-1.5">
                                              <Badge variant="outline" className="text-[11px] font-semibold border-indigo-200 bg-indigo-50 text-indigo-700">
                                                <Ticket className="mr-1 h-3 w-3 inline" />
                                                {empProjectTickets.length} {empProjectTickets.length === 1 ? "ticket" : "tickets"}
                                              </Badge>
                                              <div className="flex flex-wrap gap-1 max-w-[200px]">
                                                {empProjectTickets.slice(0, 3).map((t: any) => {
                                                  const ticketProjId = t.private_project || t.project || projectId;
                                                  return (
                                                    <Link
                                                      key={t.id}
                                                      href={`/admin1/dashboard/tickets/${t.id}?projectId=${encodeURIComponent(ticketProjId || "")}&from=${encodeURIComponent("/admin1/dashboard?tab=current-projects")}`}
                                                      className="font-mono text-[10px] font-medium text-indigo-600 hover:text-indigo-800 bg-indigo-50/50 hover:bg-indigo-100/60 border border-indigo-200/60 rounded px-1.5 py-0.5 transition"
                                                      title={`${t.ticket_number || `#${t.id}`}: ${t.title || ""}`}
                                                    >
                                                      {t.ticket_number || `#${t.id}`}
                                                    </Link>
                                                  );
                                                })}
                                                {empProjectTickets.length > 3 && (
                                                  <span className="text-[10px] text-gray-400 self-center">
                                                    +{empProjectTickets.length - 3} more
                                                  </span>
                                                )}
                                              </div>
                                            </div>
                                          ) : allProjects.length > 0 ? (
                                            <span className="text-xs text-slate-400">0 tickets</span>
                                          ) : (
                                            <span className="text-xs text-slate-400">—</span>
                                          )}
                                        </td>

                                        <td className="px-4 py-4">
                                          <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold capitalize ${employeeStatusClasses}`}>
                                            <span className={`mr-1.5 h-1.5 w-1.5 rounded-full ${employeeStatusDot}`} />
                                            {employeeStatusLabel}
                                          </span>
                                        </td>

                                        <td className="px-4 py-4">
                                          <div className="flex max-w-[260px] flex-wrap items-center gap-1.5">
                                            <span className="rounded-md border border-gray-100 bg-gray-50 px-2 py-1 text-[10px] font-medium text-gray-600">Leaves {leaveCount}</span>
                                            <span className="rounded-md border border-gray-100 bg-gray-50 px-2 py-1 text-[10px] font-medium text-gray-600">OT {overtimeCount}</span>
                                            <span className="rounded-md border border-gray-100 bg-gray-50 px-2 py-1 text-[10px] font-medium text-gray-600">Docs {docsCount}</span>
                                            {allProjects.length > 0 && (
                                              <span className="rounded-md border border-indigo-100 bg-indigo-50 px-2 py-1 text-[10px] font-medium text-indigo-700">
                                                Tickets {empProjectTickets.length}
                                              </span>
                                            )}
                                            {lastActivity ? (
                                              <span className="ml-0.5 max-w-[130px] truncate text-[10px] text-gray-400" title={lastActivity.toLocaleString()}>
                                                {lastActivity.toLocaleString()}
                                              </span>
                                            ) : (
                                              <span className="text-[10px] text-gray-400">No recent activity</span>
                                            )}
                                          </div>
                                        </td>

                                        <td className="px-4 py-4">
                                          <div className="flex items-center gap-2">
                                            <Button
                                              size="sm"
                                              variant="outline"
                                              className="h-8 px-3 text-xs font-medium"
                                              onClick={() => handleViewEmployeeDetails(e)}
                                            >
                                              <Eye className="mr-1.5 h-3.5 w-3.5" />
                                              View
                                            </Button>

                                            {allProjects.length > 0 && (
                                              <Button
                                                size="sm"
                                                variant={isSelected ? "default" : "outline"}
                                                className={`h-8 px-2.5 text-xs font-medium ${isSelected ? "bg-indigo-600 text-white hover:bg-indigo-700" : "hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"}`}
                                                onClick={() => setSelectedAssignmentEmployee(isSelected ? null : e)}
                                                title="View all linked private projects for this employee"
                                              >
                                                <FolderKanban className="mr-1.5 h-3.5 w-3.5" />
                                                Projects ({allProjects.length})
                                              </Button>
                                            )}

                                            {projectId && (
                                              <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-8 px-3 text-xs font-medium hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                                                onClick={() => router.push(`/admin1/private-projects/${projectId}`)}
                                              >
                                                <PenLine className="mr-1.5 h-3.5 w-3.5" />
                                                Plan
                                              </Button>
                                            )}
                                          </div>
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        );
                      })()}
                    </CardContent>
                  </Card>

                  {/* SELECTED EMPLOYEE: LINKED PRIVATE PROJECTS PANEL */}
                  {selectedAssignmentEmployee && (() => {
                    const emp = selectedAssignmentEmployee;
                    const empProjects = getEmployeeAllPrivateProjects(emp);
                    return (
                      <Card className="overflow-hidden border-indigo-200 bg-white shadow-sm ring-1 ring-indigo-100">
                        <CardHeader className="border-b border-indigo-100 bg-indigo-50/50 px-5 py-4 sm:px-6">
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
                                <FolderKanban className="h-5 w-5" />
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <CardTitle className="text-base font-bold text-gray-900">
                                    Linked Private Projects
                                  </CardTitle>
                                  <Badge variant="outline" className="border-indigo-200 bg-indigo-100/50 text-indigo-700 text-xs font-semibold">
                                    {empProjects.length} {empProjects.length === 1 ? "Project" : "Projects"}
                                  </Badge>
                                </div>
                                <p className="mt-0.5 text-xs text-gray-500">
                                  All projects and associated tickets assigned to <span className="font-semibold text-gray-800">{emp.name}</span> ({emp.employee_id})
                                </p>
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2.5 text-xs text-gray-500 hover:bg-white hover:text-gray-900 self-start sm:self-auto"
                              onClick={() => setSelectedAssignmentEmployee(null)}
                            >
                              <X className="mr-1 h-3.5 w-3.5" />
                              Close
                            </Button>
                          </div>
                        </CardHeader>

                        <CardContent className="p-0">
                          {empProjects.length === 0 ? (
                            <div className="p-8 text-center text-xs text-gray-500">
                              No private projects linked to this employee.
                            </div>
                          ) : (
                            <div className="overflow-x-auto">
                              <table className="w-full min-w-[700px] text-xs">
                                <thead>
                                  <tr className="border-b border-gray-200 bg-slate-50/80">
                                    <th className="px-4 py-3 text-left font-semibold uppercase tracking-wider text-gray-500">Project Name</th>
                                    <th className="px-4 py-3 text-left font-semibold uppercase tracking-wider text-gray-500">Status</th>
                                    <th className="px-4 py-3 text-left font-semibold uppercase tracking-wider text-gray-500">Ticket Count</th>
                                    <th className="px-4 py-3 text-left font-semibold uppercase tracking-wider text-gray-500">Associated Tickets</th>
                                    <th className="px-4 py-3 text-right font-semibold uppercase tracking-wider text-gray-500">Action</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                  {empProjects.map((proj: any) => {
                                    const projTickets = getEmployeeProjectTickets(emp, proj.id, proj);
                                    const status = String(proj.status || "active").toLowerCase();
                                    const statusColor = status === "active"
                                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                      : status === "completed"
                                        ? "border-blue-200 bg-blue-50 text-blue-700"
                                        : "border-amber-200 bg-amber-50 text-amber-700";

                                    return (
                                      <tr key={proj.id} className="transition-colors hover:bg-slate-50/60">
                                        <td className="px-4 py-3 font-medium text-gray-900">
                                          <div className="flex items-center gap-2">
                                            <span className="font-semibold text-gray-900">{proj.title || proj.name || "Untitled Project"}</span>
                                            <span className="font-mono text-[10px] text-gray-400">#{proj.id}</span>
                                          </div>
                                          {proj.description && (
                                            <div className="mt-0.5 line-clamp-1 max-w-[320px] text-[11px] text-gray-500">
                                              {proj.description}
                                            </div>
                                          )}
                                        </td>
                                        <td className="px-4 py-3">
                                          <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize ${statusColor}`}>
                                            {status}
                                          </span>
                                        </td>
                                        <td className="px-4 py-3">
                                          <Badge variant="outline" className="text-[11px] font-semibold border-indigo-200 bg-indigo-50 text-indigo-700">
                                            <Ticket className="mr-1 h-3 w-3 inline" />
                                            {projTickets.length} {projTickets.length === 1 ? "ticket" : "tickets"}
                                          </Badge>
                                        </td>
                                        <td className="px-4 py-3">
                                          {projTickets.length === 0 ? (
                                            <span className="text-gray-400">No tickets for this project</span>
                                          ) : (
                                            <div className="flex flex-wrap gap-1 max-w-[300px]">
                                              {projTickets.map((t: any) => (
                                                <Link
                                                  key={t.id}
                                                  href={`/admin1/dashboard/tickets/${t.id}?projectId=${encodeURIComponent(proj.id)}&from=${encodeURIComponent("/admin1/dashboard?tab=current-projects")}`}
                                                  className="font-mono text-[10px] font-medium text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/60 rounded px-1.5 py-0.5 transition"
                                                  title={`${t.ticket_number || `#${t.id}`}: ${t.title || ""}`}
                                                >
                                                  {t.ticket_number || `#${t.id}`}
                                                </Link>
                                              ))}
                                            </div>
                                          )}
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                          <div className="flex items-center justify-end gap-1.5">
                                            <Button
                                              size="sm"
                                              variant="outline"
                                              className="h-7 px-2.5 text-xs font-medium hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                                              onClick={() => router.push(`/admin1/private-projects/${proj.id}`)}
                                            >
                                              <Eye className="mr-1 h-3 w-3" />
                                              View
                                            </Button>
                                          </div>
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })()}
                </div>
              </TabsContent>

              {/* SERVICES TAB */}
              <TabsContent value="services">
                <div className="space-y-6">
                  {/* Services Filters Section */}
                  <Card className="bg-white border-gray-100 shadow-md">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-semibold flex items-center gap-2">
                          <Filter className="w-4 h-4 text-primary" />
                          Services Management
                        </CardTitle>
                        <Button
                          onClick={() => setIsAddServiceModalOpen(true)}
                          size="sm"
                          className="bg-gradient-to-r from-primary to-blue-600 text-white text-xs h-8"
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Add Service
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                          <Input
                            placeholder="Search services..."
                            value={serviceSearch}
                            onChange={(e) => setServiceSearch(e.target.value)}
                            className="h-9 text-sm pl-9 border-gray-200"
                          />
                        </div>
                        <select
                          value={serviceStatusFilter}
                          onChange={(e) => setServiceStatusFilter(e.target.value)}
                          className="h-9 text-sm rounded-md border border-gray-200 bg-background px-3"
                        >
                          <option value="all">All Status</option>
                          <option value="active">Active</option>
                          <option value="inactive">Inactive</option>
                        </select>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">
                            {filteredServices.length} Services
                          </Badge>
                          {(serviceSearch || serviceStatusFilter !== "all") && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 text-xs"
                              onClick={() => {
                                setServiceSearch("");
                                setServiceStatusFilter("all");
                              }}
                            >
                              <X className="w-3 h-3 mr-1" />
                              Clear
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Services Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredServices.map((service) => (
                      <Card
                        key={service.id}
                        className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 group rounded-lg"
                      >
                        {/* Service Header with Image */}
                        <div className="relative h-48 overflow-hidden rounded-t-lg">
                          <img
                            src={
                              typeof service.image === "string" && service.image
                                ? service.image.startsWith("http")
                                  ? service.image
                                  : `${API_URL}${service.image}`
                                : "/placeholder-service.png"
                            }
                            alt={service.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

                          {/* Status Badge */}
                          <div className="absolute top-3 left-3">
                            <Badge
                              className={`text-xs ${service.status === "active"
                                ? "bg-green-500"
                                : "bg-gray-500"
                                }`}
                            >
                              {service.status === "active" ? "Active" : "Inactive"}
                            </Badge>
                          </div>

                          {/* Quick Actions Overlay */}
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-2">
                            <Button
                              onClick={() => handleEditService(service)}
                              size="sm"
                              className="bg-white/90 text-gray-800 hover:bg-white"
                            >
                              <Edit className="w-4 h-4 mr-1" />
                              Edit
                            </Button>
                            <Button
                              onClick={() => deleteService(service.id)}
                              size="sm"
                              className="bg-red-500/90 text-white hover:bg-red-600"
                            >
                              <Trash2 className="w-4 h-4 mr-1" />
                              Delete
                            </Button>
                          </div>
                        </div>

                        <CardContent className="p-4">
                          <div className="space-y-3">
                            <h3 className="text-lg font-semibold line-clamp-1">
                              {service.title}
                            </h3>

                            <p className="text-sm text-gray-600 line-clamp-2">
                              {service.description}
                            </p>

                            {/* Features Preview */}
                            {service.features.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {service.features.slice(0, 3).map((feature, index) => (
                                  <Badge key={index} variant="secondary" className="text-xs">
                                    {feature}
                                  </Badge>
                                ))}
                                {service.features.length > 3 && (
                                  <Badge variant="secondary" className="text-xs">
                                    +{service.features.length - 3} more
                                  </Badge>
                                )}
                              </div>
                            )}

                            {/* Service Meta */}
                            <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t">
                              <div className="flex items-center gap-2">
                                <span>
                                  {service.developers?.length || 0} developer(s)
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                {service.demo_video_url && (
                                  <a
                                    href={service.demo_video_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:text-blue-700"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <Play className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  {/* No Services Message */}
                  {filteredServices.length === 0 && (
                    <Card className="text-center py-12">
                      <CardContent>
                        <div className="size-16 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
                          <Briefcase className="size-8 text-muted-foreground" />
                        </div>
                        <h3 className="text-xl font-bold mb-2">
                          No services found
                        </h3>
                        <p className="text-muted-foreground mb-6">
                          Get started by adding your first IT service
                        </p>
                        <Button onClick={() => setIsAddServiceModalOpen(true)}>
                          <Plus className="w-4 h-4 mr-2" />
                          Add Your First Service
                        </Button>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </TabsContent>

              {/* IT SOLUTIONS TAB */}
              <TabsContent value="solutions">
                <div className="space-y-6">
                  {/* Solutions Filters Section */}
                  <Card className="bg-white border-gray-100 shadow-md">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-semibold flex items-center gap-2">
                          <Filter className="w-4 h-4 text-primary" />
                          IT Solutions Management
                        </CardTitle>
                        <Button
                          onClick={() => setIsAddSolutionModalOpen(true)}
                          size="sm"
                          className="bg-gradient-to-r from-primary to-blue-600 text-white text-xs h-8"
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Add Solution
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                          <Input
                            placeholder="Search solutions..."
                            value={solutionSearch}
                            onChange={(e) => setSolutionSearch(e.target.value)}
                            className="h-9 text-sm pl-9 border-gray-200"
                          />
                        </div>
                        <select
                          value={solutionStatusFilter}
                          onChange={(e) => setSolutionStatusFilter(e.target.value)}
                          className="h-9 text-sm rounded-md border border-gray-200 bg-background px-3"
                        >
                          <option value="all">All Status</option>
                          <option value="active">Active</option>
                          <option value="inactive">Inactive</option>
                        </select>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">
                            {filteredSolutions.length} Solutions
                          </Badge>
                          {(solutionSearch || solutionStatusFilter !== "all") && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 text-xs"
                              onClick={() => {
                                setSolutionSearch("");
                                setSolutionStatusFilter("all");
                              }}
                            >
                              <X className="w-3 h-3 mr-1" />
                              Clear
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Solutions Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredSolutions.map((service) => (
                      <Card
                        key={service.id}
                        className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 group rounded-lg"
                      >
                        {/* Service Header with Image */}
                        <div className="relative h-48 overflow-hidden rounded-t-lg">
                          <img
                            src={
                              typeof service.image === "string" && service.image
                                ? service.image.startsWith("http")
                                  ? service.image
                                  : `${API_URL}${service.image}`
                                : "/placeholder-service.png"
                            }
                            alt={service.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

                          {/* Status Badge */}
                          <div className="absolute top-3 left-3">
                            <Badge
                              className={`text-xs ${service.status === "active"
                                ? "bg-green-500"
                                : "bg-gray-500"
                                }`}
                            >
                              {service.status === "active" ? "Active" : "Inactive"}
                            </Badge>
                          </div>

                          {/* Quick Actions Overlay */}
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-2">
                            <Button
                              onClick={() => {
                                setEditingSolution(service);
                                setIsEditSolutionModalOpen(true);
                              }}
                              size="sm"
                              className="bg-white/90 text-gray-800 hover:bg-white"
                            >
                              <Edit className="w-4 h-4 mr-1" />
                              Edit
                            </Button>
                            <Button
                              onClick={() => deleteSolution(service.id)}
                              size="sm"
                              className="bg-red-500/90 text-white hover:bg-red-600"
                            >
                              <Trash2 className="w-4 h-4 mr-1" />
                              Delete
                            </Button>
                          </div>
                        </div>

                        <CardContent className="p-4">
                          <div className="space-y-3">
                            <h3 className="text-lg font-semibold line-clamp-1">
                              {service.title}
                            </h3>

                            <p className="text-sm text-gray-600 line-clamp-2">
                              {service.description}
                            </p>

                            {/* Features Preview */}
                            {service.features.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {service.features.slice(0, 3).map((feature, index) => (
                                  <Badge key={index} variant="secondary" className="text-xs">
                                    {feature}
                                  </Badge>
                                ))}
                                {service.features.length > 3 && (
                                  <Badge variant="secondary" className="text-xs">
                                    +{service.features.length - 3} more
                                  </Badge>
                                )}
                              </div>
                            )}

                            {/* Service Meta */}
                            <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t">
                              <div className="flex items-center gap-2">
                                <span>
                                  {service.developers?.length || 0} developer(s)
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                {service.demo_video_url && (
                                  <a
                                    href={service.demo_video_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:text-blue-700"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <Play className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  {/* No Solutions Message */}
                  {filteredSolutions.length === 0 && (
                    <Card className="text-center py-12">
                      <CardContent>
                        <div className="size-16 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
                          <Lightbulb className="size-8 text-muted-foreground" />
                        </div>
                        <h3 className="text-xl font-bold mb-2">
                          No IT solutions found
                        </h3>
                        <p className="text-muted-foreground mb-6">
                          Get started by adding your first IT solution
                        </p>
                        <Button onClick={() => setIsAddSolutionModalOpen(true)}>
                          <Plus className="w-4 h-4 mr-2" />
                          Add Your First Solution
                        </Button>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </TabsContent>

              {/* PROJECTS TAB */}
              <TabsContent value="projects">
                <div className="space-y-6">
                  {/* Project Filters Section */}
                  <Card className="bg-white border-gray-100 shadow-md">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-semibold flex items-center gap-2">
                          <Filter className="w-4 h-4 text-primary" />
                          Projects Management
                        </CardTitle>
                        <Button
                          onClick={() => {
                            setProjectCreateScope("public");
                            setIsAddProjectModalOpen(true);
                          }}
                          size="sm"
                          className="bg-gradient-to-r from-primary to-blue-600 text-white text-xs h-8"
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Add Project
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                          <Input
                            placeholder="Search projects..."
                            value={projectSearch}
                            onChange={(e) => setProjectSearch(e.target.value)}
                            className="h-9 text-sm pl-9 border-gray-200"
                          />
                        </div>
                        <select
                          value={projectCategoryFilter}
                          onChange={(e) =>
                            setProjectCategoryFilter(e.target.value)
                          }
                          className="h-9 text-sm rounded-md border border-gray-200 bg-background px-3"
                        >
                          <option value="all">All Categories</option>
                          {projectCategories.map((c) => (
                            <option key={c} value={c}>
                              {c.charAt(0).toUpperCase() + c.slice(1)}
                            </option>
                          ))}
                        </select>
                        <select
                          value={projectStatusFilter}
                          onChange={(e) => setProjectStatusFilter(e.target.value)}
                          className="h-9 text-sm rounded-md border border-gray-200 bg-background px-3"
                        >
                          <option value="all">All Status</option>
                          <option value="completed">Completed</option>
                          <option value="ongoing">Ongoing</option>
                          <option value="planned">Planned</option>
                        </select>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">
                            {filteredProjects.length} Projects
                          </Badge>
                          {(projectSearch ||
                            projectCategoryFilter !== "all" ||
                            projectStatusFilter !== "all") && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 text-xs"
                                onClick={() => {
                                  setProjectSearch("");
                                  setProjectCategoryFilter("all");
                                  setProjectStatusFilter("all");
                                }}
                              >
                                <X className="w-3 h-3 mr-1" />
                                Clear
                              </Button>
                            )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Projects Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredProjects.map((project) => (
                      <Card
                        key={project.id}
                        className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 group rounded-lg"
                      >
                        {/* Project Header with Image */}
                        <div className="relative h-48 overflow-hidden rounded-t-lg">
                          <Image
                            src={
                              (project.image || project.banner_image)?.startsWith("http")
                                ? (project.image || project.banner_image)!
                                : (project.image || project.banner_image)
                                  ? `${API_URL}${(project.image || project.banner_image)!.startsWith("/") ? "" : "/"}${(project.image || project.banner_image)}`
                                  : "/placeholder-project.png"
                            }
                            alt={project.title}
                            fill
                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

                          {/* Status Badge */}
                          <div className="absolute top-3 left-3">
                            <Badge
                              className={`text-xs ${getStatusColor(
                                project.status
                              )}`}
                            >
                              {getStatusText(project.status)}
                            </Badge>
                          </div>

                          {/* Featured Badge */}
                          {project.featured && (
                            <div className="absolute top-3 right-3">
                              <Badge
                                variant="secondary"
                                className="text-xs bg-yellow-500 text-white"
                              >
                                <Star className="w-3 h-3 mr-1 fill-current" />
                                Featured
                              </Badge>
                            </div>
                          )}

                          {/* Quick Actions Overlay */}
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-2">
                            <Button
                              onClick={() => handleEditProject(project)}
                              size="sm"
                              className="bg-white/90 text-gray-800 hover:bg-white"
                            >
                              <Edit className="w-4 h-4 mr-1" />
                              Edit
                            </Button>
                            <Button
                              onClick={() => deleteProject(project.id)}
                              size="sm"
                              className="bg-red-500/90 text-white hover:bg-red-600"
                            >
                              <Trash2 className="w-4 h-4 mr-1" />
                              Delete
                            </Button>
                          </div>
                        </div>

                        <CardContent className="p-4">
                          <div className="space-y-3">
                            {/* Title and Category */}
                            <div className="flex items-start justify-between">
                              <h3 className="text-lg font-semibold line-clamp-1 flex-1">
                                {project.title}
                              </h3>
                              {(() => {
                                const cats = (project.category || "").split(",").map(c => c.trim()).filter(Boolean);
                                return cats.length > 0 ? (
                                  <div className="flex flex-wrap gap-1">
                                    {cats.map(cat => (
                                      <Badge key={cat} variant="outline" className="text-xs shrink-0">
                                        {cat.charAt(0).toUpperCase() + cat.slice(1)}
                                      </Badge>
                                    ))}
                                  </div>
                                ) : null;
                              })()}
                            </div>

                            {/* Short Description */}
                            <p className="text-sm text-gray-600 line-clamp-2">
                              {project.shortDescription}
                            </p>

                            {/* Technologies */}
                            {(() => {
                              const technologies = Array.isArray(project.technologies)
                                ? project.technologies
                                : typeof project.technologies === "string"
                                  ? project.technologies
                                    .split(",")
                                    .map((t) => t.trim())
                                    .filter(Boolean)
                                  : [];
                              if (technologies.length === 0) return null;
                              return (
                                <div className="flex flex-wrap gap-1">
                                  {technologies.slice(0, 3).map((tech: string, index: number) => (
                                    <Badge key={index} variant="secondary" className="text-xs">
                                      {tech}
                                    </Badge>
                                  ))}
                                  {technologies.length > 3 && (
                                    <Badge variant="secondary" className="text-xs">
                                      +{technologies.length - 3} more
                                    </Badge>
                                  )}
                                </div>
                              );
                            })()}

                            {/* Project Meta */}
                            <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t">
                              <div className="flex items-center gap-4">
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-3 h-3" />
                                  {project.timeline || "No timeline"}
                                </span>
                                {project.client && (
                                  <span className="flex items-center gap-1">
                                    <Users className="w-3 h-3" />
                                    {project.client}
                                  </span>
                                )}
                              </div>

                              {/* Quick Stats */}
                              <div className="flex items-center gap-3">
                                {project.liveUrl && (
                                  <a
                                    href={project.liveUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:text-blue-700"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                                {project.videoUrl && (
                                  <a
                                    href={project.videoUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-red-600 hover:text-red-700"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <Play className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            </div>

                            {/* Testimonial Preview */}
                            {project.testimonial && (
                              <div className="bg-blue-50 rounded-lg p-3 mt-2">
                                <div className="flex items-center gap-2 mb-1">
                                  <div className="flex">
                                    {[...Array(5)].map((_, i) => (
                                      <Star
                                        key={i}
                                        className={`w-3 h-3 ${i < (project.testimonial?.rating ?? 0)
                                          ? "fill-yellow-400 text-yellow-400"
                                          : "text-gray-300"
                                          }`}
                                      />
                                    ))}
                                  </div>
                                  <span className="text-xs font-medium text-gray-700">
                                    {project.testimonial.name}
                                  </span>
                                </div>
                                <p className="text-xs text-gray-600 line-clamp-2 italic">
                                  "{project.testimonial.quote}"
                                </p>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  {/* Loading / No Projects Message */}
                  {loadingProjects ? (
                    <Card className="text-center py-12 border-gray-100 shadow-sm">
                      <CardContent>
                        <div className="size-16 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-4">
                          <Loader2 className="size-8 text-blue-600 animate-spin" />
                        </div>
                        <h3 className="text-xl font-bold mb-2 text-gray-900">
                          Loading projects...
                        </h3>
                        <p className="text-muted-foreground">
                          Please wait while projects are being fetched.
                        </p>
                      </CardContent>
                    </Card>
                  ) : filteredProjects.length === 0 && (
                    <Card className="text-center py-12">
                      <CardContent>
                        <div className="size-16 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
                          <Search className="size-8 text-muted-foreground" />
                        </div>
                        <h3 className="text-xl font-bold mb-2">
                          No projects found
                        </h3>
                        <p className="text-muted-foreground mb-6">
                          {publicProjects.length === 0
                            ? "Get started by adding your first project"
                            : "No projects match your current filters"}
                        </p>
                        {publicProjects.length === 0 && (
                          <Button
                            onClick={() => {
                              setProjectCreateScope("public");
                              setIsAddProjectModalOpen(true);
                            }}
                          >
                            <Plus className="w-4 h-4 mr-2" />
                            Add Your First Project
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  )}
                </div>
              </TabsContent>

              {/* GIS SERVICES TAB */}
              <TabsContent value="gis-services">
                <div className="space-y-6">
                  {/* GIS Services Filters Section */}
                  <Card className="bg-white border-gray-100 shadow-md">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-semibold flex items-center gap-2">
                          <Filter className="w-4 h-4 text-primary" />
                          GIS Services Management
                        </CardTitle>
                        <Button
                          onClick={() => setIsAddGisServiceModalOpen(true)}
                          size="sm"
                          className="bg-gradient-to-r from-primary to-blue-600 text-white text-xs h-8"
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Add GIS Service
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                          <Input
                            placeholder="Search GIS services..."
                            value={gisServiceSearch}
                            onChange={(e) => setGisServiceSearch(e.target.value)}
                            className="h-9 text-sm pl-9 border-gray-200"
                          />
                        </div>
                        <select
                          value={gisServiceStatusFilter}
                          onChange={(e) => setGisServiceStatusFilter(e.target.value)}
                          className="h-9 text-sm rounded-md border border-gray-200 bg-background px-3"
                        >
                          <option value="all">All Status</option>
                          <option value="active">Active</option>
                          <option value="inactive">Inactive</option>
                        </select>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">
                            {filteredGIServices.length} Services
                          </Badge>
                          {(gisServiceSearch || gisServiceStatusFilter !== "all") && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 text-xs"
                              onClick={() => {
                                setGisServiceSearch("");
                                setGisServiceStatusFilter("all");
                              }}
                            >
                              <X className="w-3 h-3 mr-1" />
                              Clear
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* GIS Services Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredGIServices.map((service) => (
                      <Card
                        key={service.id}
                        className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 group rounded-lg"
                      >
                        {/* Service Header with Image */}
                        <div className="relative h-48 overflow-hidden rounded-t-lg">
                          <img
                            src={
                              typeof service.image === "string" && service.image
                                ? service.image.startsWith("http")
                                  ? service.image
                                  : `${API_URL}${service.image}`
                                : "/placeholder-service.png"
                            }
                            alt={service.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

                          {/* Status Badge */}
                          <div className="absolute top-3 left-3">
                            <Badge
                              className={`text-xs ${service.status === "active"
                                ? "bg-green-500"
                                : "bg-gray-500"
                                }`}
                            >
                              {service.status === "active" ? "Active" : "Inactive"}
                            </Badge>
                          </div>

                          {/* Quick Actions Overlay */}
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-2">
                            <Button
                              onClick={() => handleEditGisService(service)}
                              size="sm"
                              className="bg-white/90 text-gray-800 hover:bg-white"
                            >
                              <Edit className="w-4 h-4 mr-1" />
                              Edit
                            </Button>
                            <Button
                              onClick={() => deleteGisService(service.id)}
                              size="sm"
                              className="bg-red-500/90 text-white hover:bg-red-600"
                            >
                              <Trash2 className="w-4 h-4 mr-1" />
                              Delete
                            </Button>
                          </div>
                        </div>

                        <CardContent className="p-4">
                          <div className="space-y-3">
                            <div className="flex items-start justify-between">
                              <h3 className="text-lg font-semibold line-clamp-1 flex-1">
                                {service.title}
                              </h3>
                              <Badge className="text-xs shrink-0 ml-2">
                                {service.status}
                              </Badge>
                            </div>

                            <p className="text-sm text-gray-600 line-clamp-2">
                              {service.description}
                            </p>

                            {service.features.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {service.features.slice(0, 3).map((feature, index) => (
                                  <Badge key={index} variant="secondary" className="text-xs">
                                    {feature}
                                  </Badge>
                                ))}
                                {service.features.length > 3 && (
                                  <Badge variant="secondary" className="text-xs">
                                    +{service.features.length - 3} more
                                  </Badge>
                                )}
                              </div>
                            )}

                            <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t">
                              <div className="flex items-center gap-2">
                                <span>{service.developers?.length || 0} developer(s)</span>
                              </div>
                              <div className="flex items-center gap-2">
                                {service.demo_video_url && (
                                  <a
                                    href={service.demo_video_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:text-blue-700"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <Play className="w-3 h-3" />
                                  </a>
                                )}
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleEditGisService(service)}
                                >
                                  <Edit className="w-3 h-3" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  {/* No GIS Services Message */}
                  {filteredGIServices.length === 0 && (
                    <Card className="text-center py-12">
                      <CardContent>
                        <div className="size-16 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
                          <Briefcase className="size-8 text-muted-foreground" />
                        </div>
                        <h3 className="text-xl font-bold mb-2">
                          No GIS services found
                        </h3>
                        <p className="text-muted-foreground mb-6">
                          Get started by adding your first GIS service
                        </p>
                        <Button onClick={() => setIsAddGisServiceModalOpen(true)}>
                          <Plus className="w-4 h-4 mr-2" />
                          Add Your First GIS Service
                        </Button>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </TabsContent>

              {/* PRODUCTS TAB */}
              <TabsContent value="products">
                <div className="space-y-6">
                  {/* Products Filters Section */}
                  <Card className="bg-white border-gray-100 shadow-md">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-semibold flex items-center gap-2">
                          <Filter className="w-4 h-4 text-primary" />
                          Products Management
                        </CardTitle>
                        <Button
                          onClick={() => setIsAddProductModalOpen(true)}
                          size="sm"
                          className="bg-gradient-to-r from-primary to-blue-600 text-white text-xs h-8"
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Add Product
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                          <Input
                            placeholder="Search products..."
                            value={productSearch}
                            onChange={(e) => setProductSearch(e.target.value)}
                            className="h-9 text-sm pl-9 border-gray-200"
                          />
                        </div>
                        <select
                          value={productCategoryFilter}
                          onChange={(e) =>
                            setProductCategoryFilter(e.target.value)
                          }
                          className="h-9 text-sm rounded-md border border-gray-200 bg-background px-3"
                        >
                          <option value="all">All Categories</option>
                          {productCategories.map((c) => (
                            <option key={c} value={c}>
                              {c.charAt(0).toUpperCase() + c.slice(1)}
                            </option>
                          ))}
                        </select>
                        <select
                          value={productStatusFilter}
                          onChange={(e) => setProductStatusFilter(e.target.value)}
                          className="h-9 text-sm rounded-md border border-gray-200 bg-background px-3"
                        >
                          <option value="all">All Status</option>
                          <option value="Live">Live</option>
                          <option value="In Development">In Development</option>
                          <option value="Coming Soon">Coming Soon</option>
                        </select>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">
                            {filteredProducts.length} Products
                          </Badge>
                          {(productSearch ||
                            productCategoryFilter !== "all" ||
                            productStatusFilter !== "all") && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 text-xs"
                                onClick={() => {
                                  setProductSearch("");
                                  setProductCategoryFilter("all");
                                  setProductStatusFilter("all");
                                }}
                              >
                                <X className="w-3 h-3 mr-1" />
                                Clear
                              </Button>
                            )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Products Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredProducts.map((product) => (
                      <Card
                        key={product.id}
                        className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 group rounded-lg"
                      >
                        {/* Product Header with Image */}
                        <div className="relative h-48 overflow-hidden rounded-t-lg">
                          <Image
                            src={
                              product.cover?.startsWith("http")
                                ? product.cover
                                : product.cover
                                  ? `${API_URL}${product.cover}`
                                  : "/placeholder-product.png"
                            }
                            alt={product.name}
                            fill
                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

                          {/* Status Badge */}
                          <div className="absolute top-3 left-3">
                            <Badge
                              className={`text-xs ${getStatusColor(
                                product.status
                              )}`}
                            >
                              {getStatusText(product.status)}
                            </Badge>
                          </div>

                          {/* Featured Badge */}
                          {product.featured && (
                            <div className="absolute top-3 right-3">
                              <Badge
                                variant="secondary"
                                className="text-xs bg-yellow-500 text-white"
                              >
                                <Star className="w-3 h-3 mr-1 fill-current" />
                                Featured
                              </Badge>
                            </div>
                          )}

                          {/* Quick Actions Overlay */}
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-2">
                            <Button
                              onClick={() => handleEditProduct(product)}
                              size="sm"
                              className="bg-white/90 text-gray-800 hover:bg-white"
                            >
                              <Edit className="w-4 h-4 mr-1" />
                              Edit
                            </Button>
                            <Button
                              onClick={() => deleteProduct(product.id)}
                              size="sm"
                              className="bg-red-500/90 text-white hover:bg-red-600"
                            >
                              <Trash2 className="w-4 h-4 mr-1" />
                              Delete
                            </Button>
                          </div>
                        </div>

                        <CardContent className="p-4">
                          <div className="space-y-3">
                            {/* Title and Category */}
                            <div className="flex items-start justify-between">
                              <h3 className="text-lg font-semibold line-clamp-1 flex-1">
                                {product.name}
                              </h3>
                              <Badge
                                variant="outline"
                                className="text-xs shrink-0 ml-2"
                              >
                                {product.category}
                              </Badge>
                            </div>

                            {/* Tagline */}
                            <p className="text-sm text-gray-600 line-clamp-2">
                              {product.tagline}
                            </p>

                            {/* Description */}
                            <p className="text-xs text-gray-500 line-clamp-2">
                              {product.description}
                            </p>

                            {/* Technologies */}
                            {product.technologies &&
                              product.technologies.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {product.technologies
                                    .slice(0, 3)
                                    .map((tech, index) => (
                                      <Badge
                                        key={index}
                                        variant="secondary"
                                        className="text-xs"
                                      >
                                        {tech}
                                      </Badge>
                                    ))}
                                  {product.technologies.length > 3 && (
                                    <Badge
                                      variant="secondary"
                                      className="text-xs"
                                    >
                                      +{product.technologies.length - 3} more
                                    </Badge>
                                  )}
                                </div>
                              )}

                            {/* Stats */}
                            {product.stats && product.stats.length > 0 && (
                              <div className="grid grid-cols-2 gap-2 pt-2 border-t">
                                {product.stats.slice(0, 2).map((stat, index) => (
                                  <div key={index} className="text-center">
                                    <p className="text-lg font-bold text-primary">
                                      {stat.value}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                      {stat.label}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Product Meta */}
                            <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t">
                              <div className="flex items-center gap-4">
                                {product.liveUrl && (
                                  <a
                                    href={product.liveUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:text-blue-700 flex items-center gap-1"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                    Live
                                  </a>
                                )}
                                {product.demoUrl && (
                                  <a
                                    href={product.demoUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-green-600 hover:text-green-700 flex items-center gap-1"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <Play className="w-3 h-3" />
                                    Demo
                                  </a>
                                )}
                              </div>

                              <div className="flex items-center gap-2">
                                {product.platforms
                                  ?.slice(0, 2)
                                  .map((platform, index) => (
                                    <Badge
                                      key={index}
                                      variant="outline"
                                      className="text-xs"
                                    >
                                      {platform}
                                    </Badge>
                                  ))}
                                {product.platforms &&
                                  product.platforms.length > 2 && (
                                    <Badge variant="outline" className="text-xs">
                                      +{product.platforms.length - 2}
                                    </Badge>
                                  )}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  {/* No Products Message */}
                  {filteredProducts.length === 0 && (
                    <Card className="text-center py-12">
                      <CardContent>
                        <div className="size-16 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
                          <Package className="size-8 text-muted-foreground" />
                        </div>
                        <h3 className="text-xl font-bold mb-2">
                          No products found
                        </h3>
                        <p className="text-muted-foreground mb-6">
                          {products.length === 0
                            ? "Get started by adding your first product"
                            : "No products match your current filters"}
                        </p>
                        {products.length === 0 && (
                          <Button onClick={() => setIsAddProductModalOpen(true)}>
                            <Plus className="w-4 h-4 mr-2" />
                            Add Your First Product
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  )}
                </div>
              </TabsContent>
              {/* EMPLOYEE CERTIFICATES TAB */}
              <TabsContent value="employee-certificates">
                <EmployeeCertificates />
              </TabsContent>

              {/* CERTIFICATES TAB */}
              <TabsContent value="certificates">
                <div className="space-y-4">
                  {/* Certificates Filters & Header */}
                  <Card className="bg-white border-gray-100 shadow-md">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-semibold flex items-center gap-2">
                          <Award className="w-4 h-4 text-primary" />
                          Manage Certificates
                        </CardTitle>
                        <Button
                          onClick={() => {
                            setNewCertificate({ name: "", description: "", certificate_no: "", issued_by: "", validity: "" });
                            setIsAddCertificateModalOpen(true);
                          }}
                          size="sm"
                          className="bg-gradient-to-r from-primary to-blue-600 text-white text-xs h-8"
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Add Certificate
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <Input
                          placeholder="Search certificates by name..."
                          value={certificateSearch}
                          onChange={(e) => setCertificateSearch(e.target.value)}
                          className="h-9 text-sm pl-9 border-gray-200 w-full md:w-1/3"
                        />
                      </div>
                    </CardContent>
                  </Card>

                  {/* Certificates Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {certificates
                      .filter((c) => c.name.toLowerCase().includes(certificateSearch.toLowerCase()))
                      .map((cert) => (
                        <Card key={cert.id} className="overflow-hidden hover:shadow-lg transition-all duration-300">
                          {cert.photo && (
                            <div className="relative h-48 bg-gray-50 border-b border-gray-100">
                              <img
                                src={typeof cert.photo === 'string' ? (cert.photo.startsWith('http') ? cert.photo : `${API_URL}${cert.photo}`) : ''}
                                alt={cert.name}
                                className="w-full h-full object-contain p-4"
                              />
                            </div>
                          )}
                          <CardContent className="p-4 relative">
                            <h3 className="font-bold text-lg mb-1">{cert.name}</h3>
                            <p className="text-sm text-gray-500 mb-3 line-clamp-2">{cert.description}</p>
                            <div className="space-y-1 text-sm">
                              <p><span className="font-medium">No:</span> {cert.certificate_no}</p>
                              <p><span className="font-medium">Issued by:</span> {cert.issued_by}</p>
                              <p><span className="font-medium">Validity:</span> {cert.validity}</p>
                            </div>
                            <div className="absolute top-4 right-4 flex gap-2">
                              <Button
                                size="icon"
                                variant="secondary"
                                className="h-8 w-8 bg-white shadow-sm border border-gray-200 hover:bg-gray-50 text-blue-600"
                                onClick={() => {
                                  setSelectedCertificate(cert);
                                  setIsEditCertificateModalOpen(true);
                                }}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="destructive"
                                className="h-8 w-8 shadow-sm border border-red-200"
                                onClick={() => cert.id && handleDeleteCertificate(cert.id)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                  </div>

                  {certificates.length === 0 && (
                    <Card className="text-center py-12">
                      <CardContent>
                        <Award className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-xl font-bold mb-2">No certificates found</h3>
                        <p className="text-gray-500 mb-4">Get started by adding your first certificate.</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </TabsContent>

              {/* GALLERY TAB */}
              <TabsContent value="gallery">
                <div className="space-y-4">
                  {/* Gallery Filters Section */}
                  <Card className="bg-white border-gray-100 shadow-md">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-semibold flex items-center gap-2">
                          <Filter className="w-4 h-4 text-primary" />
                          Filters & Search
                        </CardTitle>
                        <Button
                          onClick={() => setIsAddGalleryModalOpen(true)}
                          size="sm"
                          className="bg-gradient-to-r from-primary to-blue-600 text-white text-xs h-8"
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Add Image
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                        <div className="relative md:col-span-2">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                          <Input
                            placeholder="Search gallery..."
                            value={gallerySearch}
                            onChange={(e) => setGallerySearch(e.target.value)}
                            className="h-9 text-sm pl-9 border-gray-200"
                          />
                        </div>
                        <select
                          value={galleryCategoryFilter}
                          onChange={(e) =>
                            setGalleryCategoryFilter(e.target.value)
                          }
                          className="h-9 text-sm rounded-md border border-gray-200 bg-background px-3"
                        >
                          {galleryCategories.map((c) => (
                            <option key={c} value={c}>
                              {c === "all" ? "All Categories" : c}
                            </option>
                          ))}
                        </select>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">
                            {filteredGallery.length} Result
                            {filteredGallery.length !== 1 ? "s" : ""}
                          </Badge>
                          {(gallerySearch || galleryCategoryFilter !== "all") && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 text-xs"
                              onClick={() => {
                                setGallerySearch("");
                                setGalleryCategoryFilter("all");
                              }}
                            >
                              <X className="w-3 h-3 mr-1" />
                              Clear
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {filteredGallery.map((item) => {
                      const isEditing = editingGalleryId === item.id;

                      const getCurrentImageUrl = () => {
                        if (isEditing && isFile(editedGallery?.image)) {
                          return URL.createObjectURL(editedGallery.image);
                        }
                        if (typeof item.image === "string" && item.image) {
                          return item.image.startsWith("http")
                            ? item.image
                            : `${API_URL}${item.image}`;
                        }
                        if (isFile(item.image)) {
                          return URL.createObjectURL(item.image);
                        }
                        return "/placeholder.svg";
                      };

                      return (
                        <Card
                          key={item.id}
                          className="overflow-hidden bg-white/80 backdrop-blur-sm border-0 shadow-lg"
                        >
                          <div className="relative h-40">
                            <Image
                              src={getCurrentImageUrl()}
                              alt={item.title}
                              fill
                              className="object-cover"
                              sizes="(max-width: 768px) 50vw, 25vw"
                            />
                            {isEditing && (
                              <>
                                <label
                                  htmlFor={`edit-image-${item.id}`}
                                  className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-40 rounded-lg opacity-0 hover:opacity-100 cursor-pointer transition-opacity"
                                  title="Change image"
                                >
                                  <Edit className="w-6 h-6 text-white" />
                                </label>
                                <input
                                  id={`edit-image-${item.id}`}
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      setEditedGallery((prev) => ({
                                        ...prev,
                                        image: file,
                                      }));
                                    }
                                  }}
                                />
                              </>
                            )}
                          </div>
                          <CardContent className="p-3">
                            {isEditing ? (
                              <div className="space-y-3">
                                <div className="space-y-1">
                                  <Label className="text-xs font-medium text-gray-700">
                                    Title
                                  </Label>
                                  <Input
                                    value={editedGallery.title ?? item.title}
                                    onChange={(e) =>
                                      setEditedGallery((prev) => ({
                                        ...prev,
                                        title: e.target.value,
                                      }))
                                    }
                                    className="h-8 text-sm"
                                    placeholder="Enter title"
                                  />
                                </div>

                                <div className="space-y-1">
                                  <Label className="text-xs font-medium text-gray-700">
                                    Category
                                  </Label>
                                  <select
                                    value={
                                      editedGallery.category ?? item.category
                                    }
                                    onChange={(e) =>
                                      setEditedGallery((prev) => ({
                                        ...prev,
                                        category: e.target.value,
                                      }))
                                    }
                                    className="h-8 text-sm border rounded px-2 w-full"
                                  >
                                    <option value="office">Office</option>
                                    <option value="events">Events</option>
                                    <option value="celebration">
                                      Celebration
                                    </option>
                                    <option value="others">Others</option>
                                  </select>
                                </div>

                                <div className="space-y-1">
                                  <Label className="text-xs font-medium text-gray-700">
                                    Description
                                  </Label>
                                  <Textarea
                                    value={
                                      editedGallery.description ??
                                      item.description
                                    }
                                    onChange={(e) =>
                                      setEditedGallery((prev) => ({
                                        ...prev,
                                        description: e.target.value,
                                      }))
                                    }
                                    className="text-sm resize-none"
                                    rows={3}
                                    placeholder="Enter description"
                                  />
                                </div>

                                <div className="flex gap-2 pt-2">
                                  <Button
                                    onClick={() => {
                                      updateGalleryItem(item.id, editedGallery);
                                      if (isFile(editedGallery?.image)) {
                                        URL.revokeObjectURL(getCurrentImageUrl());
                                      }
                                    }}
                                    size="sm"
                                    className="h-8 flex-1 text-xs bg-green-600 hover:bg-green-700"
                                  >
                                    <Check className="w-3 h-3 mr-1" />
                                    Save
                                  </Button>
                                  <Button
                                    onClick={() => {
                                      if (isFile(editedGallery?.image)) {
                                        URL.revokeObjectURL(getCurrentImageUrl());
                                      }
                                      setEditingGalleryId(null);
                                      setEditedGallery({});
                                    }}
                                    variant="outline"
                                    size="sm"
                                    className="h-8 flex-1 text-xs"
                                  >
                                    <X className="w-3 h-3 mr-1" />
                                    Cancel
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <h3 className="text-xs font-semibold mb-1">
                                  {item.title || "Untitled"}
                                </h3>
                                <p className="text-xs text-gray-500 mb-2 line-clamp-2">
                                  {item.description || "No description"}
                                </p>
                                <div className="flex items-center justify-between">
                                  <Badge variant="outline" className="text-xs">
                                    {item.category}
                                  </Badge>
                                  <div className="flex gap-1">
                                    <Button
                                      onClick={() => {
                                        setEditingGalleryId(item.id);
                                        setEditedGallery({
                                          title: item.title || "",
                                          description: item.description || "",
                                          category: item.category || "office",
                                        });
                                      }}
                                      variant="ghost"
                                      size="sm"
                                      className="h-6 w-6 p-0"
                                    >
                                      <Edit className="w-3 h-3" />
                                    </Button>
                                    <Button
                                      onClick={() => {
                                        const confirmed = window.confirm(
                                          `Are you sure you want to delete this image? This action cannot be undone.`
                                        );
                                        if (confirmed) {
                                          deleteGalleryItem(item.id);
                                        }
                                      }}
                                      variant="ghost"
                                      size="sm"
                                      className="h-8 px-3 text-xs text-red-600 hover:bg-red-50"
                                    >
                                      <Trash2 className="w-3 h-3 mr-1" />
                                    </Button>
                                  </div>
                                </div>
                              </>
                            )}
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              </TabsContent>



              <TabsContent value="testimonials">
                <div className="space-y-6">
                  {/* Testimonials Filters Section */}
                  <Card className="bg-white border-gray-100 shadow-md">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-semibold flex items-center gap-2">
                          <Filter className="w-4 h-4 text-primary" />
                          Testimonials Management
                        </CardTitle>
                        <Button
                          onClick={() => setIsAddTestimonialModalOpen(true)}
                          size="sm"
                          className="bg-gradient-to-r from-primary to-blue-600 text-white text-xs h-8"
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Add Testimonial
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                          <Input
                            placeholder="Search testimonials..."
                            value={testimonialSearch}
                            onChange={(e) => setTestimonialSearch(e.target.value)}
                            className="h-9 text-sm pl-9 border-gray-200"
                          />
                        </div>
                        <select
                          value={testimonialStatusFilter}
                          onChange={(e) => setTestimonialStatusFilter(e.target.value)}
                          className="h-9 text-sm rounded-md border border-gray-200 bg-background px-3"
                        >
                          <option value="all">All Status</option>
                          <option value="active">Active</option>
                          <option value="inactive">Inactive</option>
                        </select>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">
                            {filteredTestimonials.length} Testimonials
                          </Badge>
                          {(testimonialSearch || testimonialStatusFilter !== "all") && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 text-xs"
                              onClick={() => {
                                setTestimonialSearch("");
                                setTestimonialStatusFilter("all");
                              }}
                            >
                              <X className="w-3 h-3 mr-1" />
                              Clear
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Testimonials Table */}
                  <Card className="bg-white border-gray-100 shadow-md">
                    <CardHeader className="pb-3 border-b">
                      <CardTitle className="text-sm font-semibold text-gray-700">
                        Client Testimonials
                      </CardTitle>
                    </CardHeader>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gradient-to-r from-primary/10 to-blue-500/10 border-b">
                          <tr>
                            <th className="text-left p-3 text-xs font-semibold">Photo</th>
                            <th className="text-left p-3 text-xs font-semibold">Name</th>
                            <th className="text-left p-3 text-xs font-semibold">Role & Company</th>
                            <th className="text-left p-3 text-xs font-semibold">Testimonial</th>
                            <th className="text-left p-3 text-xs font-semibold">LinkedIn</th>
                            <th className="text-left p-3 text-xs font-semibold">Status</th>
                            <th className="text-left p-3 text-xs font-semibold">Order</th>
                            <th className="text-left p-3 text-xs font-semibold">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredTestimonials.map((testimonial) => (
                            <tr key={testimonial.id} className="border-b hover:bg-blue-50/50">
                              <td className="p-3">
                                <div className="relative w-12 h-12">
                                  {testimonial.image ? (
                                    <img
                                      src={
                                        testimonial.image.startsWith("http")
                                          ? testimonial.image
                                          : `${API_URL}${testimonial.image}`
                                      }
                                      alt={testimonial.name}
                                      className="w-full h-full rounded-full object-cover"
                                    />
                                  ) : (
                                    <div className="w-full h-full rounded-full bg-gray-200 flex items-center justify-center">
                                      <User className="w-6 h-6 text-gray-400" />
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td className="p-3">
                                <p className="text-sm font-semibold">{testimonial.name}</p>
                              </td>
                              <td className="p-3">
                                <p className="text-sm">{testimonial.role}</p>
                                <p className="text-xs text-gray-500">{testimonial.company}</p>
                              </td>
                              <td className="p-3 max-w-xs">
                                <p className="text-xs text-gray-600 line-clamp-2">
                                  {testimonial.text}
                                </p>
                              </td>
                              <td className="p-3">
                                {testimonial.linkedin !== "/#" ? (
                                  <a
                                    href={testimonial.linkedin}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:text-blue-700 text-xs"
                                  >
                                    <ExternalLinkIcon className="w-4 h-4" />
                                  </a>
                                ) : (
                                  <span className="text-xs text-gray-400">N/A</span>
                                )}
                              </td>
                              <td className="p-3">
                                <Badge
                                  className={`text-xs ${testimonial.status === "active"
                                    ? "bg-green-500"
                                    : "bg-gray-500"
                                    }`}
                                >
                                  {testimonial.status}
                                </Badge>
                              </td>
                              <td className="p-3">
                                <span className="text-xs font-mono">{testimonial.sort_order}</span>
                              </td>
                              <td className="p-3">
                                <div className="flex justify-end gap-2">
                                  <Button
                                    onClick={() => handleEditTestimonial(testimonial)}
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 px-2"
                                  >
                                    <Edit className="w-3 h-3" />
                                  </Button>
                                  <Button
                                    onClick={() => {
                                      const confirmed = window.confirm(
                                        `Are you sure you want to delete ${testimonial.name}'s testimonial? This action cannot be undone.`
                                      );
                                      if (confirmed) {
                                        deleteTestimonial(testimonial.id);
                                      }
                                    }}
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 px-2 text-red-600 hover:bg-red-50"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Card>

                  {/* No Testimonials Message */}
                  {filteredTestimonials.length === 0 && (
                    <Card className="text-center py-12">
                      <CardContent>
                        <div className="size-16 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
                          <MessageSquare className="size-8 text-muted-foreground" />
                        </div>
                        <h3 className="text-xl font-bold mb-2">No testimonials found</h3>
                        <p className="text-muted-foreground mb-6">
                          {testimonials.length === 0
                            ? "Get started by adding your first client testimonial"
                            : "No testimonials match your current filters"}
                        </p>
                        {testimonials.length === 0 && (
                          <Button onClick={() => setIsAddTestimonialModalOpen(true)}>
                            <Plus className="w-4 h-4 mr-2" />
                            Add Your First Testimonial
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  )}
                </div>
              </TabsContent>

              {/* Blogs TAB */}
              <TabsContent value="blog">
                <div className="space-y-6">
                  <div className="border-2 border-dashed p-6 rounded-lg">
                    <BlogAdmin />
                  </div>
                </div>
              </TabsContent>

              {/* LEAVE REQUESTS TAB */}
              <TabsContent value="leave-requests">
                <div className="space-y-6">
                  {/* Filters Card */}
                  <Card className="bg-white border-gray-100 shadow-md">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-semibold flex items-center gap-2">
                        <Filter className="w-4 h-4 text-primary" />
                        Leave Requests
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                          <Input
                            placeholder="Search by employee or reason..."
                            value={leaveSearch}
                            onChange={(e) => setLeaveSearch(e.target.value)}
                            className="h-9 text-sm pl-9"
                          />
                        </div>
                        <select
                          value={leaveStatusFilter}
                          onChange={(e) => setLeaveStatusFilter(e.target.value)}
                          className="h-9 text-sm rounded-md border border-gray-200 px-3"
                        >
                          <option value="all">All Status</option>
                          <option value="pending">Pending</option>
                          <option value="approved">Approved</option>
                          <option value="rejected">Rejected</option>
                        </select>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">
                            {leaveRequests.filter(l =>
                              (leaveStatusFilter === 'all' || l.status === leaveStatusFilter) &&
                              (lower(l.employee_name).includes(leaveSearch.toLowerCase()) ||
                                lower(l.reason).includes(leaveSearch.toLowerCase()))
                            ).length} requests
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Requests Table */}
                  <Card className="bg-white border-gray-100 shadow-md">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gradient-to-r from-primary/10 to-blue-500/10 border-b">
                          <tr>
                            <th className="text-left p-3 text-xs font-semibold">Employee</th>
                            <th className="text-left p-3 text-xs font-semibold">Type</th>
                            <th className="text-left p-3 text-xs font-semibold">Dates</th>
                            <th className="text-left p-3 text-xs font-semibold">Days</th>
                            <th className="text-left p-3 text-xs font-semibold">Reason</th>
                            <th className="text-left p-3 text-xs font-semibold">Status</th>
                            <th className="text-left p-3 text-xs font-semibold">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {leaveRequests
                            .filter(l =>
                              (leaveStatusFilter === 'all' || l.status === leaveStatusFilter) &&
                              (lower(l.employee_name).includes(leaveSearch.toLowerCase()) ||
                                lower(l.reason).includes(leaveSearch.toLowerCase()))
                            )
                            .map(req => (
                              <tr key={req.id} className="border-b hover:bg-blue-50/50">
                                <td className="p-3 text-sm">{req.employee_name || `ID: ${req.employee}`}</td>
                                <td className="p-3 text-sm capitalize">{req.leave_type}</td>
                                <td className="p-3 text-sm">{new Date(req.start_date + "T00:00:00").toLocaleDateString("en-GB")}{" → "}{new Date(req.end_date + "T00:00:00").toLocaleDateString("en-GB")}</td>
                                <td className="p-3 text-sm font-mono">{req.total_days || req.days_count || "-"}</td>
                                <td className="p-3 text-sm max-w-xs">
                                  <div className="truncate">{req.reason}</div>
                                  {req.status === "rejected" && req.rejection_reason && (
                                    <div className="text-xs text-red-600 mt-1 truncate">
                                      {req.rejection_reason}
                                    </div>
                                  )}
                                </td>
                                <td className="p-3">
                                  <Badge className={`text-xs ${req.status === 'approved' ? 'bg-green-500' :
                                    req.status === 'rejected' ? 'bg-red-500' :
                                      'bg-yellow-500'
                                    }`}>
                                    {req.status}
                                  </Badge>
                                </td>
                                <td className="p-3">
                                  {/* View Details */}
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-7 px-2"
                                    onClick={() => {
                                      setSelectedLeaveRequest(req);
                                      setIsLeaveDetailsOpen(true);
                                    }}
                                  >
                                    <Eye className="w-3 h-3 mr-1" />
                                    View Details
                                  </Button>
                                  {req.status === 'pending' && (
                                    <div className="flex gap-2">
                                      <Button
                                        size="sm"
                                        className="h-7 px-2 bg-green-600 hover:bg-green-700"
                                        onClick={() => updateLeaveStatus(req.id, 'approved')}
                                      >
                                        <CheckCircle className="w-3 h-3 mr-1" />
                                        Approve
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="destructive"
                                        className="h-7 px-2"
                                        onClick={() => handleRejectLeave(req.id)}
                                      >
                                        <XCircle className="w-3 h-3 mr-1" />
                                        Reject
                                      </Button>
                                    </div>
                                  )}
                                  {req.documents && (
                                    <a
                                      href={req.documents}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-blue-600 hover:underline text-xs ml-2"
                                    >
                                      View Doc
                                    </a>
                                  )}
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                      {leaveRequests.filter(l =>
                        (leaveStatusFilter === 'all' || l.status === leaveStatusFilter) &&
                        (lower(l.employee_name).includes(leaveSearch.toLowerCase()) ||
                          lower(l.reason).includes(leaveSearch.toLowerCase()))
                      ).length === 0 && (
                          <div className="text-center py-8 text-gray-500">
                            <p>No leave requests found</p>
                          </div>
                        )}
                    </div>
                  </Card>
                </div>
              </TabsContent>

              {/* OVERTIME REQUESTS TAB */}
              <TabsContent value="overtime-requests">
                <div className="space-y-6">
                  {/* Filters Card */}
                  <Card className="bg-white border-gray-100 shadow-md">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-semibold flex items-center gap-2">
                        <Filter className="w-4 h-4 text-primary" />
                        Overtime Requests
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                          <Input
                            placeholder="Search by employee or reason..."
                            value={overtimeSearch}
                            onChange={(e) => setOvertimeSearch(e.target.value)}
                            className="h-9 text-sm pl-9"
                          />
                        </div>
                        <select
                          value={overtimeStatusFilter}
                          onChange={(e) => setOvertimeStatusFilter(e.target.value)}
                          className="h-9 text-sm rounded-md border border-gray-200 px-3"
                        >
                          <option value="all">All Status</option>
                          <option value="pending">Pending</option>
                          <option value="approved">Approved</option>
                          <option value="rejected">Rejected</option>
                        </select>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">
                            {overtimeRequests.filter(o =>
                              (overtimeStatusFilter === 'all' || o.status === overtimeStatusFilter) &&
                              (lower(o.employee_name).includes(overtimeSearch.toLowerCase()) ||
                                lower(o.reason).includes(overtimeSearch.toLowerCase()))
                            ).length} requests
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Requests Table */}
                  <Card className="bg-white border-gray-100 shadow-md">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gradient-to-r from-primary/10 to-blue-500/10 border-b">
                          <tr>
                            <th className="text-left p-3 text-xs font-semibold">Employee</th>
                            <th className="text-left p-3 text-xs font-semibold">Date</th>
                            <th className="text-left p-3 text-xs font-semibold">Hours</th>
                            <th className="text-left p-3 text-xs font-semibold">Reason</th>
                            <th className="text-left p-3 text-xs font-semibold">Status</th>
                            <th className="text-left p-3 text-xs font-semibold">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {overtimeRequests
                            .filter(o =>
                              (overtimeStatusFilter === 'all' || o.status === overtimeStatusFilter) &&
                              (lower(o.employee_name).includes(overtimeSearch.toLowerCase()) ||
                                lower(o.reason).includes(overtimeSearch.toLowerCase()))
                            )
                            .map(req => (
                              <tr key={req.id} className="border-b hover:bg-blue-50/50">
                                <td className="p-3 text-sm">{req.employee_name || `ID: ${req.employee}`}</td>
                                <td className="p-3 text-sm">{new Date(req.date).toLocaleDateString()}</td>
                                <td className="p-3 text-sm font-mono">{req.hours}</td>
                                <td className="p-3 text-sm max-w-xs">
                                  <div className="truncate">{req.reason}</div>
                                  {req.status === "rejected" && req.rejection_reason && (
                                    <div className="text-xs text-red-600 mt-1 truncate">
                                      {req.rejection_reason}
                                    </div>
                                  )}
                                  {req.status === "approved" && typeof req.extra_pay === "number" && (
                                    <div className="text-xs text-green-700 mt-1 truncate">
                                      Extra Pay: ₹{req.extra_pay}
                                    </div>
                                  )}
                                </td>
                                <td className="p-3">
                                  <Badge className={`text-xs ${req.status === 'approved' ? 'bg-green-500' :
                                    req.status === 'rejected' ? 'bg-red-500' :
                                      'bg-yellow-500'
                                    }`}>
                                    {req.status}
                                  </Badge>
                                </td>
                                <td className="p-3">
                                  {req.status === 'pending' && (
                                    <div className="flex gap-2">
                                      <Button
                                        size="sm"
                                        className="h-7 px-2 bg-green-600 hover:bg-green-700"
                                        onClick={() => handleApproveOvertime(req.id)}
                                      >
                                        <CheckCircle className="w-3 h-3 mr-1" />
                                        Approve
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="destructive"
                                        className="h-7 px-2"
                                        onClick={() => handleRejectOvertime(req.id)}
                                      >
                                        <XCircle className="w-3 h-3 mr-1" />
                                        Reject
                                      </Button>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                      {overtimeRequests.filter(o =>
                        (overtimeStatusFilter === 'all' || o.status === overtimeStatusFilter) &&
                        (lower(o.employee_name).includes(overtimeSearch.toLowerCase()) ||
                          lower(o.reason).includes(overtimeSearch.toLowerCase()))
                      ).length === 0 && (
                          <div className="text-center py-8 text-gray-500">
                            <p>No overtime requests found</p>
                          </div>
                        )}
                    </div>
                  </Card>
                </div>
              </TabsContent>

              {/* EMPLOYEE DOCUMENTS TAB */}
              <TabsContent value="employee-docs">
                <div className="space-y-6">
                  <Card className="bg-white border-gray-100 shadow-md">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-semibold flex items-center gap-2">
                        <FileText className="w-4 h-4 text-primary" />
                        Employee Documents
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                          <Input
                            placeholder="Search by title or employee..."
                            value={docSearch}
                            onChange={(e) => setDocSearch(e.target.value)}
                            className="h-9 text-sm pl-9"
                          />
                        </div>
                        <select
                          value={docStatusFilter}
                          onChange={(e) => setDocStatusFilter(e.target.value)}
                          className="h-9 text-sm rounded-md border border-gray-200 px-3"
                        >
                          <option value="all">All Status</option>
                          <option value="pending">Pending</option>
                          <option value="verified">Verified</option>
                          <option value="rejected">Rejected</option>
                        </select>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">
                            {employeeDocuments.filter((doc) => {
                              const status = (doc.status || "pending") as string;
                              const matchesStatus = docStatusFilter === "all" || status === docStatusFilter;
                              const q = docSearch.toLowerCase();
                              const matchesSearch =
                                lower(doc.title).includes(q) || lower(doc.employee_name).includes(q);
                              return matchesStatus && matchesSearch;
                            }).length}{" "}
                            docs
                          </Badge>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {employeeDocuments
                          .filter((doc) => {
                            const status = (doc.status || "pending") as string;
                            const matchesStatus = docStatusFilter === "all" || status === docStatusFilter;
                            const q = docSearch.toLowerCase();
                            const matchesSearch =
                              lower(doc.title).includes(q) || lower(doc.employee_name).includes(q);
                            return matchesStatus && matchesSearch;
                          })
                          .map(doc => (
                            <Card key={doc.id} className="p-4 border shadow-sm">
                              <div className="flex items-start gap-3">
                                <FileText className="w-8 h-8 text-blue-500 flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <h4 className="text-sm font-semibold truncate">{doc.title}</h4>
                                  <p className="text-xs text-gray-500">
                                    {doc.employee_name || `Employee #${toScalarKey((doc as any).employee)}`}
                                  </p>
                                  <p className="text-xs text-gray-400 mt-1">
                                    {new Date(doc.uploaded_at).toLocaleDateString()}
                                  </p>
                                  <div className="mt-2 flex items-center gap-2">
                                    <Badge
                                      className={`text-xs ${(doc.status || "pending") === "verified"
                                        ? "bg-green-500"
                                        : (doc.status || "pending") === "rejected"
                                          ? "bg-red-500"
                                          : "bg-yellow-500"
                                        }`}
                                    >
                                      {doc.status || "pending"}
                                    </Badge>
                                    {doc.document_type && (
                                      <Badge variant="outline" className="text-xs">
                                        {doc.document_type}
                                      </Badge>
                                    )}
                                  </div>
                                  {doc.description && (
                                    <p className="text-xs text-gray-600 mt-1 line-clamp-2">{doc.description}</p>
                                  )}
                                  {(doc.status || "pending") === "rejected" && doc.rejection_reason && (
                                    <p className="text-xs text-red-600 mt-2 line-clamp-2">
                                      {doc.rejection_reason}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className="mt-3 flex items-center justify-between gap-2">
                                {(doc.status || "pending") === "pending" ? (
                                  <div className="flex gap-2">
                                    <Button
                                      size="sm"
                                      className="h-7 px-2 bg-green-600 hover:bg-green-700"
                                      onClick={() => updateDocumentStatus(doc.id, "verified")}
                                    >
                                      <CheckCircle className="w-3 h-3 mr-1" />
                                      Verify
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="destructive"
                                      className="h-7 px-2"
                                      onClick={() => handleRejectDocument(doc.id)}
                                    >
                                      <XCircle className="w-3 h-3 mr-1" />
                                      Reject
                                    </Button>
                                  </div>
                                ) : (
                                  <div />
                                )}
                                <a
                                  href={doc.file}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:text-blue-800 text-xs flex items-center gap-1"
                                >
                                  <Download className="w-3 h-3" />
                                  Download
                                </a>
                              </div>
                            </Card>
                          ))}
                      </div>
                      {employeeDocuments.filter((doc) => {
                        const status = (doc.status || "pending") as string;
                        const matchesStatus = docStatusFilter === "all" || status === docStatusFilter;
                        const q = docSearch.toLowerCase();
                        const matchesSearch =
                          lower(doc.title).includes(q) || lower(doc.employee_name).includes(q);
                        return matchesStatus && matchesSearch;
                      }).length === 0 && (
                          <div className="text-center py-8 text-gray-500">
                            <p>No documents found</p>
                          </div>
                        )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* HOMEPAGE SERVICES TAB */}
              <TabsContent value="homepage">
                <div className="space-y-8">
                  {/* Hero Media Modifier */}
                  <Card className="bg-white border-gray-100 shadow-md">
                    <CardHeader className="pb-3 border-b border-gray-100">
                      <CardTitle className="text-lg font-semibold flex items-center gap-2">
                        <ImageIcon className="w-5 h-5 text-primary" />
                        Hero Section Modifier
                      </CardTitle>
                      <p className="text-sm text-gray-500 mt-1">
                        Manage videos and images for the hero section slideshow on the home page.
                      </p>
                    </CardHeader>
                    <CardContent className="pt-6">
                      <HeroMediaDashboard />
                    </CardContent>
                  </Card>

                  <Card className="bg-white border-gray-100 shadow-md">
                    <CardHeader className="pb-3 border-b border-gray-100">
                      <CardTitle className="text-sm font-semibold flex items-center gap-2">
                        <LayoutDashboard className="w-5 h-5 text-primary" />
                        Home Page Services Configuration
                      </CardTitle>
                      <p className="text-xs text-gray-500 mt-1">
                        Select which services should be displayed in the "What We Do" section on the Home Page and define their display order. Changes to visibility or order are saved immediately.
                      </p>
                    </CardHeader>
                    <CardContent className="pt-4 p-0">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-gray-50 border-b">
                            <tr>
                              <th className="px-4 py-3 font-medium text-gray-600">Service</th>
                              <th className="px-4 py-3 font-medium text-gray-600">Home Page Visibility</th>
                              <th className="px-4 py-3 font-medium text-gray-600">Sort Order</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {[...services].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)).map((service) => (
                              <tr key={service.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-4 py-3">
                                  <div className="font-medium text-gray-900">{service.title}</div>
                                  <div className="text-xs text-gray-500 line-clamp-1">{service.description}</div>
                                </td>
                                <td className="px-4 py-3">
                                  <div className="flex items-center gap-2">
                                    <label className="relative inline-flex items-center cursor-pointer">
                                      <input
                                        type="checkbox"
                                        className="sr-only peer"
                                        checked={service.show_on_homepage || false}
                                        onChange={async (e) => {
                                          const newChecked = e.target.checked;
                                          // Optimistic update
                                          setServices((prev) => prev.map((s) => (s.id === service.id ? { ...s, show_on_homepage: newChecked } : s)));
                                          try {
                                            const res = await auth.authFetch(`${API_URL}/api/services/${service.id}/`, {
                                              method: "PUT",
                                              headers: {
                                                "Content-Type": "application/json",
                                              },
                                              body: JSON.stringify({ show_on_homepage: newChecked }),
                                            });
                                            if (!res.ok) {
                                              // Revert on failure
                                              setServices((prev) => prev.map((s) => (s.id === service.id ? { ...s, show_on_homepage: !newChecked } : s)));
                                              console.error("Failed response:", await res.text());
                                            }
                                          } catch (err) {
                                            // Revert on error
                                            setServices((prev) => prev.map((s) => (s.id === service.id ? { ...s, show_on_homepage: !newChecked } : s)));
                                            console.error("Failed to update homepage visibility", err);
                                          }
                                        }}
                                      />
                                      <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
                                    </label>
                                    <span className={`text-xs font-medium ${service.show_on_homepage ? 'text-primary' : 'text-gray-400'}`}>
                                      {service.show_on_homepage ? 'Visible' : 'Hidden'}
                                    </span>
                                  </div>
                                </td>
                                <td className="px-4 py-3">
                                  <Input
                                    type="number"
                                    value={service.sort_order || 0}
                                    className="w-20 h-8"
                                    onChange={async (e) => {
                                      const newOrder = parseInt(e.target.value);
                                      if (isNaN(newOrder)) return;

                                      const oldOrder = service.sort_order;
                                      if (newOrder !== oldOrder) {
                                        // Find if another service has this order
                                        const swapService = services.find(s => s.id !== service.id && s.sort_order === newOrder);

                                        // Optimistic update
                                        setServices((prev) => prev.map((s) => {
                                          if (s.id === service.id) return { ...s, sort_order: newOrder };
                                          if (swapService && s.id === swapService.id) return { ...s, sort_order: oldOrder };
                                          return s;
                                        }));

                                        try {
                                          // Update the current service
                                          const promises = [
                                            auth.authFetch(`${API_URL}/api/services/${service.id}/`, {
                                              method: "PUT",
                                              headers: { "Content-Type": "application/json" },
                                              body: JSON.stringify({ sort_order: newOrder }),
                                            })
                                          ];

                                          // If there is a swap service, update it too
                                          if (swapService) {
                                            promises.push(
                                              auth.authFetch(`${API_URL}/api/services/${swapService.id}/`, {
                                                method: "PUT",
                                                headers: { "Content-Type": "application/json" },
                                                body: JSON.stringify({ sort_order: oldOrder }),
                                              })
                                            );
                                          }

                                          const results = await Promise.all(promises);
                                          const failed = results.some(res => !res.ok);

                                          if (failed) {
                                            // Revert on failure
                                            setServices((prev) => prev.map((s) => {
                                              if (s.id === service.id) return { ...s, sort_order: oldOrder };
                                              if (swapService && s.id === swapService.id) return { ...s, sort_order: newOrder };
                                              return s;
                                            }));
                                            console.error("Failed to update sort orders");
                                          }
                                        } catch (err) {
                                          // Revert on error
                                          setServices((prev) => prev.map((s) => {
                                            if (s.id === service.id) return { ...s, sort_order: oldOrder };
                                            if (swapService && s.id === swapService.id) return { ...s, sort_order: newOrder };
                                            return s;
                                          }));
                                          console.error("Error updating sort order", err);
                                        }
                                      }
                                    }}
                                  />
                                </td>
                              </tr>
                            ))}
                            {services.length === 0 && (
                              <tr>
                                <td colSpan={3} className="px-4 py-8 text-center text-gray-500">
                                  No IT services found. Add services in the IT Services tab first.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>

                  {/* HOMEPAGE PRODUCTS TAB */}
                  <Card className="bg-white border-gray-100 shadow-md mt-8">
                    <CardHeader className="pb-3 border-b border-gray-100">
                      <CardTitle className="text-sm font-semibold flex items-center gap-2">
                        <LayoutDashboard className="w-5 h-5 text-primary" />
                        Home Page Products Configuration
                      </CardTitle>
                      <p className="text-xs text-gray-500 mt-1">
                        Select which products should be displayed in the "Our Products" section on the Home Page and define their display order. Changes to visibility or order are saved immediately.
                      </p>
                    </CardHeader>
                    <CardContent className="pt-4 p-0">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-gray-50 border-b">
                            <tr>
                              <th className="px-4 py-3 font-medium text-gray-600">Product</th>
                              <th className="px-4 py-3 font-medium text-gray-600">Home Page Visibility</th>
                              <th className="px-4 py-3 font-medium text-gray-600">Sort Order</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {[...products].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)).map((product) => (
                              <tr key={product.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-4 py-3">
                                  <div className="font-medium text-gray-900">{product.name}</div>
                                  <div className="text-xs text-gray-500 line-clamp-1">{product.tagline}</div>
                                </td>
                                <td className="px-4 py-3">
                                  <div className="flex items-center gap-2">
                                    <label className="relative inline-flex items-center cursor-pointer">
                                      <input
                                        type="checkbox"
                                        className="sr-only peer"
                                        checked={product.show_on_homepage || false}
                                        onChange={async (e) => {
                                          const newChecked = e.target.checked;
                                          // Optimistic update
                                          setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, show_on_homepage: newChecked } : p)));
                                          try {
                                            const res = await auth.authFetch(`${API_URL}/api/products/${product.id}/`, {
                                              method: "PUT",
                                              headers: {
                                                "Content-Type": "application/json",
                                              },
                                              body: JSON.stringify({ show_on_homepage: newChecked }),
                                            });
                                            if (!res.ok) {
                                              // Revert on failure
                                              setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, show_on_homepage: !newChecked } : p)));
                                              console.error("Failed response:", await res.text());
                                            }
                                          } catch (err) {
                                            // Revert on error
                                            setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, show_on_homepage: !newChecked } : p)));
                                            console.error("Failed to update homepage visibility", err);
                                          }
                                        }}
                                      />
                                      <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
                                    </label>
                                    <span className={`text-xs font-medium ${product.show_on_homepage ? 'text-primary' : 'text-gray-400'}`}>
                                      {product.show_on_homepage ? 'Visible' : 'Hidden'}
                                    </span>
                                  </div>
                                </td>
                                <td className="px-4 py-3">
                                  <Input
                                    type="number"
                                    value={product.sortOrder || 0}
                                    className="w-20 h-8"
                                    onChange={async (e) => {
                                      const newOrder = parseInt(e.target.value);
                                      if (isNaN(newOrder)) return;

                                      const oldOrder = product.sortOrder;
                                      if (newOrder !== oldOrder) {
                                        // Find if another product has this order
                                        const swapProduct = products.find(p => p.id !== product.id && p.sortOrder === newOrder);

                                        // Optimistic update
                                        setProducts((prev) => prev.map((p) => {
                                          if (p.id === product.id) return { ...p, sortOrder: newOrder };
                                          if (swapProduct && p.id === swapProduct.id) return { ...p, sortOrder: oldOrder };
                                          return p;
                                        }));

                                        try {
                                          // Update the current product
                                          const promises = [
                                            auth.authFetch(`${API_URL}/api/products/${product.id}/`, {
                                              method: "PUT",
                                              headers: { "Content-Type": "application/json" },
                                              body: JSON.stringify({ sortOrder: newOrder }),
                                            })
                                          ];

                                          // If there is a swap product, update it too
                                          if (swapProduct) {
                                            promises.push(
                                              auth.authFetch(`${API_URL}/api/products/${swapProduct.id}/`, {
                                                method: "PUT",
                                                headers: { "Content-Type": "application/json" },
                                                body: JSON.stringify({ sortOrder: oldOrder }),
                                              })
                                            );
                                          }

                                          const results = await Promise.all(promises);
                                          const failed = results.some(res => !res.ok);

                                          if (failed) {
                                            // Revert on failure
                                            setProducts((prev) => prev.map((p) => {
                                              if (p.id === product.id) return { ...p, sortOrder: oldOrder };
                                              if (swapProduct && p.id === swapProduct.id) return { ...p, sortOrder: newOrder };
                                              return p;
                                            }));
                                            console.error("Failed to update sort orders");
                                          }
                                        } catch (err) {
                                          // Revert on error
                                          setProducts((prev) => prev.map((p) => {
                                            if (p.id === product.id) return { ...p, sortOrder: oldOrder };
                                            if (swapProduct && p.id === swapProduct.id) return { ...p, sortOrder: newOrder };
                                            return p;
                                          }));
                                          console.error("Error updating sort order", err);
                                        }
                                      }
                                    }}
                                  />
                                </td>
                              </tr>
                            ))}
                            {products.length === 0 && (
                              <tr>
                                <td colSpan={3} className="px-4 py-8 text-center text-gray-500">
                                  No products found. Add products in the Products tab first.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </div>

        { /* Modals */}

        <TestimonialModal
          isOpen={isAddTestimonialModalOpen}
          onClose={() => {
            setIsAddTestimonialModalOpen(false);
            setNewTestimonial({
              name: "",
              company: "",
              role: "",
              text: "",
              image: null,
              linkedin: "",
              status: "active",
              sort_order: 0,
            });
          }}
          testimonial={newTestimonial}
          onSave={addTestimonial}
          isEdit={false}
        />

        {/* Edit Testimonial Modal */}
        <TestimonialModal
          isOpen={isEditTestimonialModalOpen}
          onClose={() => {
            setIsEditTestimonialModalOpen(false);
            setEditingTestimonial(null);
          }}
          testimonial={editingTestimonial || {}}
          onSave={(updatedTestimonial) =>
            updateTestimonial(editingTestimonial!.id, updatedTestimonial)
          }
          isEdit={true}
        />

        <TeamModal
          isOpen={isTeamModalOpen}
          onClose={() => {
            setIsTeamModalOpen(false);
            setEditingTeamMember(null);
          }}
          member={editingTeamMember}
          onSave={handleSaveTeamMember}
          isEdit={isEditTeamMode}
        />

        {/* Add IT Service Modal */}
        <ServiceModal
          isOpen={isAddServiceModalOpen}
          onClose={() => {
            setIsAddServiceModalOpen(false);
            setNewService({
              id: "",
              title: "",
              description: "",
              image: "",
              long_description: "",
              features: [],
              benefits: [],
              technologies: [],
              developers: [],
              demo_video_url: "",
              status: "active",
              sort_order: 0,
              use_cases: [],
              explore: { title: "", subsections: [] },
            });
          }}
          service={newService}
          onSave={addService}
          isEdit={false}
          teamMembers={teamMembers}
          entityName="IT Service"
          isGis={false}
          enableExplore={true}
        />

        {/* Edit IT Service Modal */}
        <ServiceModal
          isOpen={isEditServiceModalOpen}
          onClose={() => {
            setIsEditServiceModalOpen(false);
            setEditingService(null);
          }}
          service={editingService || {}}
          onSave={(updatedService) =>
            updateService(editingService!.id, updatedService)
          }
          isEdit={true}
          teamMembers={teamMembers}
          entityName="IT Service"
          isGis={false}
          enableExplore={true}
        />

        {/* Add IT Solution Modal */}
        <ServiceModal
          isOpen={isAddSolutionModalOpen}
          onClose={() => {
            setIsAddSolutionModalOpen(false);
            setNewSolution({
              id: "",
              title: "",
              description: "",
              image: "",
              long_description: "",
              features: [],
              benefits: [],
              technologies: [],
              developers: [],
              demo_video_url: "",
              status: "active",
              sort_order: 0,
              use_cases: [],
              explore: { title: "", subsections: [] },
            });
          }}
          service={newSolution}
          onSave={addSolution}
          isEdit={false}
          teamMembers={teamMembers}
          entityName="IT Solution"
          isGis={false}
          enableExplore={true}
        />

        {/* Edit IT Solution Modal */}
        <ServiceModal
          isOpen={isEditSolutionModalOpen}
          onClose={() => {
            setIsEditSolutionModalOpen(false);
            setEditingSolution(null);
          }}
          service={editingSolution || {}}
          onSave={(updatedSolution) =>
            updateSolution(editingSolution!.id, updatedSolution)
          }
          isEdit={true}
          teamMembers={teamMembers}
          entityName="IT Solution"
          isGis={false}
          enableExplore={true}
        />

        {/* Add GIS Service Modal */}
        <ServiceModal
          isOpen={isAddGisServiceModalOpen}
          onClose={() => {
            setIsAddGisServiceModalOpen(false);
            setNewGisService({
              id: "",
              title: "",
              description: "",
              image: "",
              long_description: "",
              features: [],
              benefits: [],
              technologies: [],
              developers: [],
              demo_video_url: "",
              status: "active",
              sort_order: 0,
              use_cases: [],
              explore: { title: "", subsections: [] },
            });
          }}
          service={newGisService}
          onSave={addGisService}
          isEdit={false}
          teamMembers={teamMembers}
          entityName="GIS Service"
          isGis={true}
          enableExplore={true}
        />

        {/* Edit GIS Service Modal */}
        <ServiceModal
          isOpen={isEditGisServiceModalOpen}
          onClose={() => {
            setIsEditGisServiceModalOpen(false);
            setEditingGisService(null);
          }}
          service={editingGisService || {}}
          onSave={(updated) => updateGisService(editingGisService!.id, updated)}
          isEdit={true}
          teamMembers={teamMembers}
          entityName="GIS Service"
          isGis={true}
          enableExplore={true}
        />

        {/* Add Project Modal */}
        <ProjectModal
          isOpen={isAddProjectModalOpen}
          onClose={() => {
            setIsAddProjectModalOpen(false);
            resetNewProjectForm();
          }}
          project={newProject}
          onSave={addProject}
          isEdit={false}
        />

        {/* Edit Project Modal */}
        <ProjectModal
          isOpen={isEditProjectModalOpen}
          onClose={() => {
            setIsEditProjectModalOpen(false);
            setEditingProject(null);
            setEditedProject({});
          }}
          project={editingProject || {}}
          onSave={(updatedProject) =>
            updateProject(editingProject!.id, updatedProject)
          }
          isEdit={true}
        />

        {/* Add Product Modal */}
        <ProductModal
          isOpen={isAddProductModalOpen}
          onClose={() => {
            setIsAddProductModalOpen(false);
            resetNewProductForm();
          }}
          product={newProduct}
          onSave={addProduct}
          isEdit={false}
        />

        {/* Edit Product Modal */}
        <ProductModal
          isOpen={isEditProductModalOpen}
          onClose={() => {
            setIsEditProductModalOpen(false);
            setEditingProduct(null);
            setEditedProduct({});
          }}
          product={editingProduct || {}}
          onSave={(updatedProduct) =>
            updateProduct(editingProduct!.id, updatedProduct)
          }
          isEdit={true}
        />

        {/* Add / Edit Certificate Modal */}
        {(isAddCertificateModalOpen || isEditCertificateModalOpen) && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b">
                <h2 className="text-xl font-bold">
                  {isEditCertificateModalOpen ? "Edit Certificate" : "Add Certificate"}
                </h2>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setIsAddCertificateModalOpen(false);
                    setIsEditCertificateModalOpen(false);
                  }}
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>

              <div className="p-6 overflow-y-auto flex-1 space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Certificate Name *</label>
                  <Input
                    value={isEditCertificateModalOpen ? selectedCertificate?.name || "" : newCertificate.name}
                    onChange={(e) => {
                      if (isEditCertificateModalOpen && selectedCertificate) {
                        setSelectedCertificate({ ...selectedCertificate, name: e.target.value });
                      } else {
                        setNewCertificate({ ...newCertificate, name: e.target.value });
                      }
                    }}
                    placeholder="e.g., ISO 9001:2015"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Description</label>
                  <textarea
                    className="w-full min-h-[100px] p-3 text-sm rounded-md border border-gray-200 bg-background resize-y"
                    value={isEditCertificateModalOpen ? selectedCertificate?.description || "" : newCertificate.description}
                    onChange={(e) => {
                      if (isEditCertificateModalOpen && selectedCertificate) {
                        setSelectedCertificate({ ...selectedCertificate, description: e.target.value });
                      } else {
                        setNewCertificate({ ...newCertificate, description: e.target.value });
                      }
                    }}
                    placeholder="Short description about this certification"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Certificate No.</label>
                    <Input
                      value={isEditCertificateModalOpen ? selectedCertificate?.certificate_no || "" : newCertificate.certificate_no}
                      onChange={(e) => {
                        if (isEditCertificateModalOpen && selectedCertificate) {
                          setSelectedCertificate({ ...selectedCertificate, certificate_no: e.target.value });
                        } else {
                          setNewCertificate({ ...newCertificate, certificate_no: e.target.value });
                        }
                      }}
                      placeholder="e.g., CERT-12345"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Issued By</label>
                    <Input
                      value={isEditCertificateModalOpen ? selectedCertificate?.issued_by || "" : newCertificate.issued_by}
                      onChange={(e) => {
                        if (isEditCertificateModalOpen && selectedCertificate) {
                          setSelectedCertificate({ ...selectedCertificate, issued_by: e.target.value });
                        } else {
                          setNewCertificate({ ...newCertificate, issued_by: e.target.value });
                        }
                      }}
                      placeholder="e.g., BSI Group"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Validity</label>
                  <Input
                    value={isEditCertificateModalOpen ? selectedCertificate?.validity || "" : newCertificate.validity}
                    onChange={(e) => {
                      if (isEditCertificateModalOpen && selectedCertificate) {
                        setSelectedCertificate({ ...selectedCertificate, validity: e.target.value });
                      } else {
                        setNewCertificate({ ...newCertificate, validity: e.target.value });
                      }
                    }}
                    placeholder="e.g., 2024 - 2027 or Lifetime"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Certificate Photo (Logo)</label>
                  <div className="flex items-center gap-4">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          if (isEditCertificateModalOpen && selectedCertificate) {
                            setSelectedCertificate({ ...selectedCertificate, photo: file });
                          } else {
                            setNewCertificate({ ...newCertificate, photo: file });
                          }
                        }
                      }}
                    />
                    {(isEditCertificateModalOpen && selectedCertificate?.photo && typeof selectedCertificate.photo === 'string') && (
                      <div className="h-12 w-12 rounded border bg-gray-50 flex items-center justify-center overflow-hidden shrink-0">
                        <img src={selectedCertificate.photo.startsWith('http') ? selectedCertificate.photo : `${API_URL}${selectedCertificate.photo}`} className="h-full object-contain" alt="Current" />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t bg-gray-50">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsAddCertificateModalOpen(false);
                    setIsEditCertificateModalOpen(false);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    if (isEditCertificateModalOpen) {
                      handleEditCertificate();
                    } else {
                      handleAddCertificate();
                    }
                  }}
                  disabled={
                    isEditCertificateModalOpen
                      ? !selectedCertificate?.name
                      : !newCertificate.name
                  }
                >
                  <Save className="w-4 h-4 mr-2" />
                  {isEditCertificateModalOpen ? "Update Certificate" : "Add Certificate"}
                </Button>
              </div>
            </motion.div>
          </div>
        )}

        {/* Add Gallery Modal */}
        {isAddGalleryModalOpen && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
                <h2 className="text-lg font-bold">Add Gallery Image</h2>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsAddGalleryModalOpen(false)}
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <Label className="text-xs">Title *</Label>
                  <Input
                    value={newGalleryItem.title}
                    onChange={(e) =>
                      setNewGalleryItem({
                        ...newGalleryItem,
                        title: e.target.value,
                      })
                    }
                    className="h-9 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs">Category</Label>
                      <select
                        value={newGalleryItem.category}
                        onChange={(e) =>
                          setNewGalleryItem({
                            ...newGalleryItem,
                            category: e.target.value,
                          })
                        }
                        className="h-9 text-sm rounded-md border border-gray-200 bg-background px-3"
                      >
                        <option value="office">Office</option>
                        <option value="events">Events</option>
                        <option value="celebration">Celebration</option>
                        <option value="others">Others</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div>
                  <Label className="text-xs">Upload Image</Label>
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      setNewGalleryItem({
                        ...newGalleryItem,
                        image: file || null,
                      });
                    }}
                    className="h-9 text-sm"
                  />
                </div>
                <div>
                  <Label className="text-xs">Description</Label>
                  <Textarea
                    value={newGalleryItem.description}
                    onChange={(e) =>
                      setNewGalleryItem({
                        ...newGalleryItem,
                        description: e.target.value,
                      })
                    }
                    className="text-sm resize-none"
                    rows={3}
                  />
                </div>
              </div>
              <div className="sticky bottom-0 bg-white border-t px-6 py-4 flex justify-end gap-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsAddGalleryModalOpen(false);
                    resetGalleryForm();
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => addGalleryItem(newGalleryItem)}
                  disabled={!newGalleryItem.title || isAddingGallery}
                  className="bg-primary"
                >
                  {isAddingGallery ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Adding...
                    </div>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Add Image
                    </>
                  )}
                </Button>
              </div>
            </motion.div>
          </div>
        )}

        {/* Employee Modals */}
        <EmployeeModal
          isOpen={isAddEmployeeModalOpen}
          onClose={() => {
            setIsAddEmployeeModalOpen(false);
            setNewEmployee({
              login_id: "",
              email: "",
              phone: "",
              employee_id: "",
              name: "",
              designation: "",
              password: "",
              profile_pic: null,
              location: "",
              employment_type: "",
              qualification: "",
              documents: null,
              status: "active",
            });
          }}
          employee={newEmployee}
          onSave={addEmployee}
          isEdit={false}
        />

        <EmployeeModal
          isOpen={isEditEmployeeModalOpen}
          onClose={() => {
            setIsEditEmployeeModalOpen(false);
            setEditingEmployee(null);
          }}
          employee={editingEmployee || {}}
          onSave={(updated) => updateEmployee(editingEmployee!.id, updated)}
          isEdit={true}
        />

        <EmployeeDetailsModal
          isOpen={isEmployeeDetailsModalOpen}
          onClose={() => {
            setIsEmployeeDetailsModalOpen(false);
            setViewingEmployee(null);
          }}
          employee={viewingEmployee}
          leaveRequests={leaveRequests}
          overtimeRequests={overtimeRequests}
          employeeDocuments={employeeDocuments}
          projects={privateProjects}
          onFetchProjectById={fetchProjectById}
          onResetPassword={resetEmployeePassword}
        />
        <Dialog
          open={isLeaveDetailsOpen}
          onOpenChange={(open) => {
            setIsLeaveDetailsOpen(open);
            if (!open) setSelectedLeaveRequest(null);
          }}
        >
          <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Leave Request Details</DialogTitle>
              <DialogDescription>
                Review the employee's leave application.
              </DialogDescription>
            </DialogHeader>

            {selectedLeaveRequest && (
              <div className="space-y-4 text-sm">
                <div>
                  <p className="text-gray-500">Employee</p>
                  <p className="font-medium">
                    {selectedLeaveRequest.employee_name ||
                      `ID: ${selectedLeaveRequest.employee}`}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-gray-500">Leave Type</p>
                    <p className="font-medium capitalize">
                      {selectedLeaveRequest.leave_type === "paid"
                        ? "Paid Leave"
                        : "Unpaid Leave"}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-500">Session</p>
                    <p className="font-medium">
                      {selectedLeaveRequest.session?.replace("_", " ") || "Full Day"}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-500">Start Date</p>
                    <p className="font-medium">{new Date(selectedLeaveRequest.start_date + "T00:00:00").toLocaleDateString("en-GB")}</p>
                  </div>

                  <div>
                    <p className="text-gray-500">End Date</p>
                    <p className="font-medium">{new Date(selectedLeaveRequest.end_date + "T00:00:00").toLocaleDateString("en-GB")}</p>
                  </div>

                  <div>
                    <p className="text-gray-500">Total Days</p>
                    <p className="font-medium">
                      {selectedLeaveRequest.total_days ??
                        selectedLeaveRequest.days_count ??
                        "-"}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-500">Status</p>
                    <Badge>{selectedLeaveRequest.status}</Badge>
                  </div>
                </div>

                <div>
                  <p className="text-gray-500">Reason</p>
                  <p className="mt-1 whitespace-pre-wrap">
                    {selectedLeaveRequest.reason || "No reason provided"}
                  </p>
                </div>

                {selectedLeaveRequest.paid_days !== undefined && (
                  <div className="grid grid-cols-2 gap-4 border-t pt-3">
                    <div>
                      <p className="text-gray-500">Paid Days</p>
                      <p className="font-medium">{selectedLeaveRequest.paid_days}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Unpaid Days</p>
                      <p className="font-medium">{selectedLeaveRequest.unpaid_days ?? 0}</p>
                    </div>
                  </div>
                )}

                {selectedLeaveRequest.rejection_reason && (
                  <div>
                    <p className="text-gray-500">Rejection Reason</p>
                    <p className="text-red-600">
                      {selectedLeaveRequest.rejection_reason}
                    </p>
                  </div>
                )}

                {selectedLeaveRequest.documents && (
                  <a
                    href={selectedLeaveRequest.documents}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    View Supporting Document
                  </a>
                )}

                {selectedLeaveRequest.status === "pending" && (
                  <div className="flex justify-end gap-2 border-t pt-4">
                    <Button
                      variant="destructive"
                      onClick={() => {
                        handleRejectLeave(selectedLeaveRequest.id);
                        setIsLeaveDetailsOpen(false);
                        setSelectedLeaveRequest(null);
                      }}
                    >
                      Reject
                    </Button>

                    <Button
                      className="bg-green-600 hover:bg-green-700"
                      onClick={() => {
                        updateLeaveStatus(selectedLeaveRequest.id, "approved");
                        setIsLeaveDetailsOpen(false);
                        setSelectedLeaveRequest(null);
                      }}
                    >
                      <CheckCircle className="w-4 h-4 mr-1" />
                      Approve
                    </Button>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Inquiry Reply Modal */}
        {isReplyModalOpen && selectedInquiry && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-2xl shadow-2xl max-w-lg w-full"
            >
              <div className="border-b px-6 py-4 flex items-center justify-between">
                <h2 className="text-lg font-bold">Reply to Inquiry</h2>
                <Button variant="ghost" size="icon" onClick={() => setIsReplyModalOpen(false)}>
                  <X className="w-5 h-5" />
                </Button>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <p className="text-sm font-medium text-gray-500">To:</p>
                  <p className="text-sm font-bold">{selectedInquiry.first_name} {selectedInquiry.last_name} ({selectedInquiry.email})</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Subject:</p>
                  <p className="text-sm">Re: {selectedInquiry.subject}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500 mb-1">Their Message:</p>
                  <div className="text-sm bg-gray-50 p-3 rounded border whitespace-pre-wrap">
                    {selectedInquiry.message}
                  </div>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-700">Your Reply</Label>
                  <Textarea
                    rows={5}
                    placeholder="Type your reply here..."
                    value={replyMessage}
                    onChange={(e) => setReplyMessage(e.target.value)}
                    className="mt-1 resize-none"
                  />
                </div>

                {replyingStatus === "error" && (
                  <div className="text-sm text-red-600 bg-red-50 p-2 rounded border border-red-100 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" /> Failed to send reply.
                  </div>
                )}
              </div>
              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t bg-gray-50 rounded-b-2xl">
                <Button variant="outline" onClick={() => setIsReplyModalOpen(false)}>Cancel</Button>
                <Button
                  disabled={replyingStatus === "submitting" || !replyMessage.trim()}
                  onClick={async () => {
                    setReplyingStatus("submitting");
                    try {
                      const token = getAdminAccessToken();
                      const res = await fetch(`${API_URL}/api/admin/contact-inquiries/${selectedInquiry.id}/reply/`, {
                        method: "POST",
                        headers: {
                          "Content-Type": "application/json",
                          Authorization: `Bearer ${token}`
                        },
                        body: JSON.stringify({ reply_message: replyMessage })
                      });
                      if (res.ok) {
                        setReplyingStatus("success");
                        fetchInquiries();
                        setIsReplyModalOpen(false);
                      } else {
                        setReplyingStatus("error");
                      }
                    } catch (err) {
                      console.error(err);
                      setReplyingStatus("error");
                    }
                  }}
                >
                  {replyingStatus === "submitting" ? "Sending..." : "Send Reply"}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-background text-muted-foreground font-medium">Loading Admin Dashboard...</div>}>
      <AdminDashboardContent />
    </Suspense>
  );
}
























