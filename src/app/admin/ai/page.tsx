"use client";

import React, { useState, useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Brain,
  Cpu,
  Shield,
  Zap,
  Activity,
  Folder,
  Terminal,
  AlertCircle,
  CheckCircle,
  Play,
  FileText,
  Database,
  TrendingUp,
  Lock,
  Eye,
  Sparkles,
  Users,
  ArrowRight,
  Settings,
  RefreshCw,
  Info,
  UploadCloud,
  Copy,
  Check,
  Plus,
  Trash2,
  Tag,
  Globe,
  Clock,
  FileImage,
  ArrowLeft,
  MoreVertical,
  Search,
  Edit,
  Loader2,
  Download
} from "lucide-react";
import { aiApi } from "@/lib/api";
import { showToast } from "@/lib/toast";

const Label = ({ children }: { children: React.ReactNode }) => (
  <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground block mb-2">{children}</label>
);

const departmentsList = [
  { id: 1, key: "research", name: "Product Research AI", icon: Sparkles, desc: "Trend research, Competitor scanning, Demand validation.", assignee: "Sophia", role: "Lead Trend Analyst", avatar: "👩‍💻", focus: "Pinterest/Insta & Luxury Brands", metric: "Trend accuracy 94.8%" },
  { id: 2, key: "design", name: "Design Director AI", icon: Brain, desc: "Collection planning, Typography, Print placement blueprints.", assignee: "Marcus", role: "Head of Apparel Design", avatar: "👨‍🎨", focus: "Luxury layouts & cuts", metric: "Aesthetic index 9.8/10" },
  { id: 3, key: "identity", name: "Brand Identity AI", icon: Shield, desc: "Storytelling, Brand voice, Premium product names & philosophy.", assignee: "Aria", role: "Brand Storyteller", avatar: "👩‍🎨", focus: "Customer emotions & positioning", metric: "Positioning score 99%" },
  { id: 4, key: "inventory", name: "Inventory AI", icon: Folder, desc: "Production quantity planning, Restock forecast, Deadstock prevention.", assignee: "Kabir", role: "Logistics & Stock Manager", avatar: "👨&zwj;💼", focus: "Size ratio allocations", metric: "Waste reduction +24%" },
  { id: 5, key: "pricing", name: "Pricing AI", icon: DollarSignIcon, desc: "Margin calculation, Discount strategies, Launch markup analysis.", assignee: "Neha", role: "Financial Analyst", avatar: "👩&zwj;💼", focus: "Profit optimization", metric: "Gross margin 82.5%" },
  { id: 6, key: "marketing", name: "Marketing AI", icon: Zap, desc: "Campaign planning, Launch strategy, Whatsapp/Email viral funnels.", assignee: "Arjun", role: "D2C Launch Strategist", avatar: "👨&zwj;💻", focus: "Viral launch plans", metric: "Click rate +18.4%" },
  { id: 7, key: "social", name: "Social Media Manager AI", icon: Users, desc: "Caption copywriting, Instagram posting schedules, Community replies.", assignee: "Pooja", role: "Social Copywriter", avatar: "👩&zwj;💻", focus: "Visual aesthetics & storytelling", metric: "Engagement 5.2x" },
  { id: 8, key: "ads", name: "Performance Marketing AI", icon: Activity, desc: "Meta/Google Ads configuration, Pixel retargeting, Budget caps.", assignee: "Rohan", role: "Meta Ads Specialist", avatar: "👨&zwj;💻", focus: "ROAS scale strategy", metric: "ROAS target 4.2x" },
  { id: 9, key: "sales", name: "Sales AI", icon: TrendingUp, desc: "Conversion rate optimization, Cart upsells, Customer journeys.", assignee: "Zara", role: "Conversion Architect", avatar: "👩&zwj;💼", focus: "Web sales funnel optimization", metric: "Conv. rate +3.1%" },
];

function DollarSignIcon(props: any) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <line x1="12" x2="12" y1="2" y2="22" />
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  );
}



export default function AiSupportPage() {
  const [settings, setSettings] = useState<any>({
    KILL_CRITIC_MODE: false,
    EXPOSED_MODE: true,
    IQ_200: true,
    THINKING_10X: true,
    AUTOPSY_MODE: false,
    ZERO_ASSUMPTIONS: true,
    NO_SHORTCUTS: true,
    NO_PLACEHOLDER: true,
  });

  const [instruction, setInstruction] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeTask, setActiveTask] = useState<any>(null);
  const [taskHistory, setTaskHistory] = useState<any[]>([]);
  const [memories, setMemories] = useState<any[]>([]);
  const [selectedMemoryCategory, setSelectedMemoryCategory] = useState("All");
  const [simulatedStepIndex, setSimulatedStepIndex] = useState(-1);
  const [simulatedLogs, setSimulatedLogs] = useState<string[]>([]);

  const [selectedPlanTab, setSelectedPlanTab] = useState("research");
  const [rejectionFeedback, setRejectionFeedback] = useState("");
  const [showRejectionInput, setShowRejectionInput] = useState(false);
  const [submittingDecision, setSubmittingDecision] = useState(false);

  const [showAddMemoryForm, setShowAddMemoryForm] = useState(false);
  const [newMemoryCategory, setNewMemoryCategory] = useState("Brand Guidelines");
  const [newMemoryContent, setNewMemoryContent] = useState("");
  const [newMemoryTags, setNewMemoryTags] = useState("");

  const [selectedDeptDetail, setSelectedDeptDetail] = useState<any>(null);

  const [activeModule, setActiveModule] = useState("os");

  const logEndRef = useRef<HTMLDivElement>(null);

  // AI Tags Generator Module States
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [tagsLoading, setTagsLoading] = useState(false);
  const [tagsLogs, setTagsLogs] = useState<string[]>([]);
  const [generatedMetadata, setGeneratedMetadata] = useState<any>(null);
  const [savedTagsHistory, setSavedTagsHistory] = useState<any[]>([]);
  const [trendingTags, setTrendingTags] = useState<any[]>([]);
  const [selectedHashtags, setSelectedHashtags] = useState<string[]>([]);
  const tagsLogEndRef = useRef<HTMLDivElement>(null);

  // States for editing metadata
  const [editTitle, setEditTitle] = useState("");
  const [editCaption, setEditCaption] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editTags, setEditTags] = useState<string[]>([]);
  const [newTagInput, setNewTagInput] = useState("");
  const [isEditingExisting, setIsEditingExisting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"list" | "generate">("list");
  const [assetSearch, setAssetSearch] = useState("");

  // AI Image Generator states
  const [showImageGenModal, setShowImageGenModal] = useState(false);
  const [imageGenQuantity, setImageGenQuantity] = useState(4);
  const [isGeneratingImages, setIsGeneratingImages] = useState(false);
  const [generatedImagesList, setGeneratedImagesList] = useState<{ url: string; prompt: string }[]>([]);
  const [selectedAssetForImageGen, setSelectedAssetForImageGen] = useState<any>(null);
  const [notWearableWarning, setNotWearableWarning] = useState<{ detectedItem: string; reason: string } | null>(null);
  const [viewingAsset, setViewingAsset] = useState<any>(null);
  const [viewingImageIndex, setViewingImageIndex] = useState(0);
  const [deletingImageUrl, setDeletingImageUrl] = useState<string | null>(null);
  const [viewerImageLoading, setViewerImageLoading] = useState(false);

  // AI Settings Dialog Toggles
  const [showSettingsDialog, setShowSettingsDialog] = useState(false);
  const [settingAutopsy, setSettingAutopsy] = useState(true);
  const [setting200Iq, setSetting200Iq] = useState(true);
  const [settingExposedLogs, setSettingExposedLogs] = useState(true);
  const [settingKillCritical, setSettingKillCritical] = useState(true);
  const [setting10ThinkPoints, setSetting10ThinkPoints] = useState(true);
  const [settingCustomPrompt, setSettingCustomPrompt] = useState("");

  const filteredAssets = savedTagsHistory.filter(item =>
    (item.title || "").toLowerCase().includes(assetSearch.toLowerCase()) ||
    (item.tags || []).some((t: string) => t.toLowerCase().includes(assetSearch.toLowerCase())) ||
    (item.hashtags || []).some((h: string) => h.toLowerCase().includes(assetSearch.toLowerCase())) ||
    (item.description || "").toLowerCase().includes(assetSearch.toLowerCase())
  );

  // Freelance OS Module States
  const [freelanceProposals, setFreelanceProposals] = useState<any[]>([]);
  const [freelanceKnowledgeList, setFreelanceKnowledgeList] = useState<any[]>([]);
  const [freelanceLoading, setFreelanceLoading] = useState(false);
  const [freelanceJobDescription, setFreelanceJobDescription] = useState("");
  const [freelanceClientName, setFreelanceClientName] = useState("");
  const [freelanceBudget, setFreelanceBudget] = useState("");
  const [freelancePlatform, setFreelancePlatform] = useState("Upwork");
  const [freelanceAttachment, setFreelanceAttachment] = useState<File | null>(null);
  const [freelanceLogs, setFreelanceLogs] = useState<string[]>([]);
  const [freelanceResult, setFreelanceResult] = useState<any>(null);
  const [freelanceKbTitle, setFreelanceKbTitle] = useState("");
  const [freelanceKbContent, setFreelanceKbContent] = useState("");
  const [freelanceKbCategory, setFreelanceKbCategory] = useState("portfolio");
  const [freelanceSearchQuery, setFreelanceSearchQuery] = useState("");
  const [freelanceTabMode, setFreelanceTabMode] = useState<"generate" | "history" | "kb">("generate");
  const [freelanceEditingProposal, setFreelanceEditingProposal] = useState<any>(null);
  const freelanceLogEndRef = useRef<HTMLDivElement>(null);

  const fetchFreelanceProposals = async () => {
    try {
      const data = await aiApi.getFreelanceProposals();
      setFreelanceProposals(data);
    } catch (err) {
      console.error("Error fetching freelance proposals:", err);
    }
  };

  const fetchFreelanceKnowledge = async () => {
    try {
      const data = await aiApi.getFreelanceKnowledge();
      setFreelanceKnowledgeList(data);
    } catch (err) {
      console.error("Error fetching freelance knowledge base:", err);
    }
  };

  const handleGenerateProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!freelanceJobDescription.trim()) {
      showToast.error("Job description is required!");
      return;
    }
    
    try {
      setFreelanceLoading(true);
      setFreelanceResult(null);
      setFreelanceLogs(["[SYSTEM] Preparing bid parameters..."]);
      
      const formData = new FormData();
      formData.append("jobDescription", freelanceJobDescription);
      formData.append("clientName", freelanceClientName);
      formData.append("budget", freelanceBudget);
      formData.append("platform", freelancePlatform);
      if (freelanceAttachment) {
        formData.append("file", freelanceAttachment);
      }
      
      const response = await aiApi.generateFreelanceProposal(formData);
      
      // Simulate logs stream
      const responseLogs = response.logs || [];
      setFreelanceLogs([]);
      for (let i = 0; i < responseLogs.length; i++) {
        await new Promise((res) => setTimeout(res, 80));
        setFreelanceLogs((prev) => [...prev, responseLogs[i]]);
      }
      
      if (response.error) {
        showToast.error(response.error);
        return;
      }
      
      setFreelanceResult(response);
      showToast.success("Premium personalized bid generated!");
      fetchFreelanceProposals(); // reload history
    } catch (err: any) {
      console.error(err);
      const msg = err.response?.data?.error || err.message || "Failed to generate bid.";
      showToast.error(msg);
      setFreelanceLogs((prev) => [...prev, `❌ [FATAL ERROR] request failed: ${msg}`]);
    } finally {
      setFreelanceLoading(false);
    }
  };

  const handleUpdateProposal = async (updatedFields: any) => {
    try {
      const updated = await aiApi.updateFreelanceProposal(updatedFields);
      showToast.success("Proposal updated successfully!");
      fetchFreelanceProposals();
      if (freelanceResult && freelanceResult.proposal?.id === updated.id) {
        setFreelanceResult((prev: any) => ({
          ...prev,
          proposal: updated
        }));
      }
      setFreelanceEditingProposal(null);
    } catch (err: any) {
      console.error(err);
      showToast.error("Failed to update proposal.");
    }
  };

  const handleDeleteProposal = async (id: string) => {
    if (!confirm("Are you sure you want to delete this proposal from history?")) return;
    try {
      await aiApi.deleteFreelanceProposal(id);
      showToast.success("Proposal deleted from registry.");
      fetchFreelanceProposals();
      if (freelanceResult && freelanceResult.proposal?.id === id) {
        setFreelanceResult(null);
      }
    } catch (err: any) {
      console.error(err);
      showToast.error("Failed to delete proposal.");
    }
  };

  const handleToggleProposalSuccess = async (proposal: any) => {
    const updatedStatus = !proposal.isSuccessful;
    try {
      await aiApi.updateFreelanceProposal({ id: proposal.id, isSuccessful: updatedStatus });
      showToast.success(updatedStatus ? "Added to Knowledge Base as winning exemplar!" : "Removed from winning exemplars.");
      fetchFreelanceProposals();
    } catch (err: any) {
      console.error(err);
      showToast.error("Failed to toggle success status.");
    }
  };

  const handleSaveKnowledge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!freelanceKbTitle.trim() || !freelanceKbContent.trim()) {
      showToast.error("Title and Content are required!");
      return;
    }
    
    try {
      setFreelanceLoading(true);
      await aiApi.saveFreelanceKnowledge({
        title: freelanceKbTitle,
        content: freelanceKbContent,
        category: freelanceKbCategory
      });
      showToast.success("Knowledge card saved!");
      setFreelanceKbTitle("");
      setFreelanceKbContent("");
      fetchFreelanceKnowledge();
    } catch (err: any) {
      console.error(err);
      showToast.error("Failed to save knowledge base item.");
    } finally {
      setFreelanceLoading(false);
    }
  };

  const handleDeleteKnowledge = async (id: string) => {
    if (!confirm("Are you sure you want to delete this reference card?")) return;
    try {
      await aiApi.deleteFreelanceKnowledge(id);
      showToast.success("Reference card deleted.");
      fetchFreelanceKnowledge();
    } catch (err: any) {
      console.error(err);
      showToast.error("Failed to delete reference card.");
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      setSettingAutopsy(localStorage.getItem("ff_ai_autopsy") !== "false");
      setSetting200Iq(localStorage.getItem("ff_ai_200iq") !== "false");
      setSettingExposedLogs(localStorage.getItem("ff_ai_exposed") !== "false");
      setSettingKillCritical(localStorage.getItem("ff_ai_killcritical") !== "false");
      setSetting10ThinkPoints(localStorage.getItem("ff_ai_10think") !== "false");
      setSettingCustomPrompt(localStorage.getItem("ff_ai_customprompt") || "");
    }
  }, []);

  const handleSaveAiSettings = () => {
    localStorage.setItem("ff_ai_autopsy", String(settingAutopsy));
    localStorage.setItem("ff_ai_200iq", String(setting200Iq));
    localStorage.setItem("ff_ai_exposed", String(settingExposedLogs));
    localStorage.setItem("ff_ai_killcritical", String(settingKillCritical));
    localStorage.setItem("ff_ai_10think", String(setting10ThinkPoints));
    localStorage.setItem("ff_ai_customprompt", settingCustomPrompt);
    showToast.success("AI Generation tweaks saved successfully!");
    setShowSettingsDialog(false);
  };

  useEffect(() => {
    fetchSettings();
    fetchTasks();
    fetchMemory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (activeModule === "tags-generator") {
      fetchTagsHistory();
      fetchTrendingTags();

      // Auto-recover workspace state on load
      const savedState = localStorage.getItem("ff_ai_workspace");
      if (savedState) {
        try {
          const parsed = JSON.parse(savedState);
          // Only restore if the previewUrl is not a broken local blob: URL
          if (parsed.previewUrl && !parsed.previewUrl.startsWith("blob:")) {
            setPreviewUrl(parsed.previewUrl);
          }
          if (parsed.generatedMetadata) setGeneratedMetadata(parsed.generatedMetadata);
          if (parsed.editTitle) setEditTitle(parsed.editTitle);
          if (parsed.editCaption) setEditCaption(parsed.editCaption);
          if (parsed.editDescription) setEditDescription(parsed.editDescription);
          if (parsed.editTags) setEditTags(parsed.editTags);
          if (parsed.selectedHashtags) setSelectedHashtags(parsed.selectedHashtags);
          if (parsed.isEditingExisting !== undefined) setIsEditingExisting(parsed.isEditingExisting);
          if (parsed.editingId) setEditingId(parsed.editingId);
          if (parsed.viewMode) setViewMode(parsed.viewMode);
        } catch (e) {
          console.error("Workspace auto-recovery failed:", e);
        }
      }
    } else if (activeModule === "freelance-os") {
      fetchFreelanceProposals();
      fetchFreelanceKnowledge();
    }
  }, [activeModule]);

  // Persist workspace changes to localStorage for safety on refresh
  useEffect(() => {
    if (typeof window !== "undefined") {
      const stateToSave = {
        previewUrl: previewUrl?.startsWith("blob:") ? null : previewUrl,
        generatedMetadata,
        editTitle,
        editCaption,
        editDescription,
        editTags,
        selectedHashtags,
        isEditingExisting,
        editingId,
        viewMode
      };
      localStorage.setItem("ff_ai_workspace", JSON.stringify(stateToSave));
    }
  }, [
    previewUrl,
    generatedMetadata,
    editTitle,
    editCaption,
    editDescription,
    editTags,
    selectedHashtags,
    isEditingExisting,
    editingId,
    viewMode
  ]);


  // Reset image loading state when viewer image changes
  useEffect(() => {
    if (viewingAsset) setViewerImageLoading(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewingImageIndex, viewingAsset?.id]);

  useEffect(() => {
    if (tagsLogEndRef.current) {
      tagsLogEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [tagsLogs]);

  const fetchTagsHistory = async () => {
    try {
      const data = await aiApi.getSavedTagHistory();
      setSavedTagsHistory(data);
    } catch (err) {
      console.error("Error fetching tags history:", err);
    }
  };

  const fetchTrendingTags = async () => {
    try {
      const data = await aiApi.getTrendingHashtags();
      setTrendingTags(data);
    } catch (err) {
      console.error("Error fetching trending tags:", err);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setGeneratedMetadata(null);
      setNotWearableWarning(null);
      setTagsLogs([]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setGeneratedMetadata(null);
      setNotWearableWarning(null);
      setTagsLogs([]);
    }
  };

  const handleGenerateTags = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;

    try {
      setTagsLoading(true);
      setNotWearableWarning(null);
      setGeneratedMetadata(null);
      setTagsLogs(["[SYSTEM] Preparing file stream..."]);

      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("autopsy", String(settingAutopsy));
      formData.append("iq", String(setting200Iq));
      formData.append("exposedLogs", String(settingExposedLogs));
      formData.append("killCritical", String(settingKillCritical));
      formData.append("thinkPoints", String(setting10ThinkPoints));
      formData.append("customPrompt", settingCustomPrompt);

      const response = await aiApi.generateTags(formData);

      const responseLogs = response.logs || [];
      setTagsLogs([]);
      for (let i = 0; i < responseLogs.length; i++) {
        await new Promise((res) => setTimeout(res, 100));
        setTagsLogs((prev) => [...prev, responseLogs[i]]);
      }

      if (response.error) {
        showToast.error(response.error);
        return;
      }

      setGeneratedMetadata(response);
      if (response.imageUrl) {
        setPreviewUrl(response.imageUrl);
      }
      setEditTitle(response.title || "");
      setEditCaption(response.caption || "");
      setEditDescription(response.description || "");
      setEditTags(response.tags || []);
      setSelectedHashtags(response.hashtags || []);
      showToast.success("Aesthetic copy and tags generated!");
    } catch (err: any) {
      console.error(err);
      const serverData = err.response?.data || {};
      const serverError = serverData.error || err.message || String(err);
      const serverLogs = serverData.logs || [];

      // ── NOT_WEARABLE guard response ─────────────────────────────
      if (serverData.errorCode === "NOT_WEARABLE") {
        setNotWearableWarning({
          detectedItem: serverData.detectedItem || "Unknown",
          reason: serverData.reason || "Image does not contain wearable clothing."
        });
        // Stream rejection logs
        if (serverLogs.length > 0) {
          setTagsLogs([]);
          for (let i = 0; i < serverLogs.length; i++) {
            await new Promise((res) => setTimeout(res, 80));
            setTagsLogs((prev) => [...prev, serverLogs[i]]);
          }
        }
        return;
      }

      if (serverLogs.length > 0) {
        setTagsLogs([]);
        for (let i = 0; i < serverLogs.length; i++) {
          await new Promise((res) => setTimeout(res, 100));
          setTagsLogs((prev) => [...prev, serverLogs[i]]);
        }
      } else {
        setTagsLogs((prev) => [...prev, `❌ [FATAL ERROR] Client Request Failed: ${serverError}`]);
      }

      showToast.error(serverError);
    } finally {
      setTagsLoading(false);
    }
  };

  const handleTriggerImageGeneration = async () => {
    try {
      setIsGeneratingImages(true);
      setGeneratedImagesList([]);

      const quantity = Math.max(1, Math.min(10, imageGenQuantity));

      const response = await aiApi.generatePromptDesigns(
        quantity,
        selectedAssetForImageGen?.title,
        selectedAssetForImageGen?.tags,
        selectedAssetForImageGen?.id
      );

      // New response shape: { images: [...], updatedAsset: {...} }
      const images = response.images || response; // backward compat if array returned
      setGeneratedImagesList(Array.isArray(images) ? images : []);

      // Sync the updated asset (with new imageUrls[]) back into savedTagsHistory state
      if (response.updatedAsset) {
        setSavedTagsHistory((prev: any[]) =>
          prev.map((item) => item.id === response.updatedAsset.id ? response.updatedAsset : item)
        );
        // Also update selectedAssetForImageGen so its imageUrls reflect latest
        setSelectedAssetForImageGen(response.updatedAsset);
      }

      showToast.success(`✅ ${Array.isArray(images) ? images.length : 0} AI designs generated & auto-saved to item!`);
    } catch (err: any) {
      console.error(err);
      const serverMsg = err.response?.data?.error || err.message || "";
      showToast.error(`Failed to generate: ${serverMsg}`);
    } finally {
      setIsGeneratingImages(false);
    }
  };

  const handleDeleteFromGeneratorGallery = async (imgUrl: string) => {
    if (!selectedAssetForImageGen) return;
    try {
      showToast.info("Deleting image...");
      const updated = await aiApi.removeTagImage(selectedAssetForImageGen.id, imgUrl);
      setSelectedAssetForImageGen(updated);
      setSavedTagsHistory((prev: any[]) =>
        prev.map((item) => item.id === updated.id ? updated : item)
      );
      // Remove from generated list if present
      setGeneratedImagesList((prev) => prev.filter((img) => img.url !== imgUrl));
      showToast.success("Image deleted successfully!");
    } catch (err) {
      console.error(err);
      showToast.error("Failed to delete image.");
    }
  };

  const handleGenerateFromUrl = async (url: string) => {
    try {
      setViewMode("generate");
      setTagsLoading(true);

      if (selectedAssetForImageGen) {
        setIsEditingExisting(true);
        setEditingId(selectedAssetForImageGen.id);
      } else {
        setIsEditingExisting(false);
        setEditingId(null);
      }

      setGeneratedMetadata(null);
      setPreviewUrl(url);
      setSelectedFile(null);
      setTagsLogs(["[SYSTEM] Preparing URL processing stream...", `[SYSTEM] Target URL: "${url}"`]);
      setShowImageGenModal(false);

      let finalCustomPrompt = settingCustomPrompt || "";
      if (selectedAssetForImageGen) {
        const itemContext = `This is a new variation of the existing design: "${selectedAssetForImageGen.title}". Relate the generated title, tags, and hashtags directly to "${selectedAssetForImageGen.title}" so they are highly specific and unique. Reuse and incorporate these relevant brand tags if applicable: ${selectedAssetForImageGen.tags.join(", ")}, and hashtags: ${selectedAssetForImageGen.hashtags.map((h: string) => `#${h}`).join(", ")}.`;
        finalCustomPrompt = finalCustomPrompt.trim() ? `${finalCustomPrompt}\n\n${itemContext}` : itemContext;
      }

      const formData = new FormData();
      formData.append("imageUrl", url);
      formData.append("autopsy", String(settingAutopsy));
      formData.append("iq", String(setting200Iq));
      formData.append("exposedLogs", String(settingExposedLogs));
      formData.append("killCritical", String(settingKillCritical));
      formData.append("thinkPoints", String(setting10ThinkPoints));
      formData.append("customPrompt", finalCustomPrompt);

      const response = await aiApi.generateTags(formData);

      const responseLogs = response.logs || [];
      setTagsLogs([]);
      for (let i = 0; i < responseLogs.length; i++) {
        await new Promise((res) => setTimeout(res, 100));
        setTagsLogs((prev) => [...prev, responseLogs[i]]);
      }

      if (response.error) {
        showToast.error(response.error);
        return;
      }

      setGeneratedMetadata(response);
      setPreviewUrl(response.imageUrl);
      setEditTitle(response.title || "");
      setEditCaption(response.caption || "");
      setEditDescription(response.description || "");
      setEditTags(response.tags || []);
      setSelectedHashtags(response.hashtags || []);
      showToast.success("Aesthetic copy and tags generated from AI design!");
    } catch (err: any) {
      console.error(err);
      const serverData = err.response?.data || {};
      const serverError = serverData.error || err.message || String(err);
      const serverLogs = serverData.logs || [];

      // ── NOT_WEARABLE guard response ──────────────────────────────
      if (serverData.errorCode === "NOT_WEARABLE") {
        setNotWearableWarning({
          detectedItem: serverData.detectedItem || "Unknown",
          reason: serverData.reason || "Image does not contain wearable clothing."
        });
        if (serverLogs.length > 0) {
          setTagsLogs([]);
          for (let i = 0; i < serverLogs.length; i++) {
            await new Promise((res) => setTimeout(res, 80));
            setTagsLogs((prev) => [...prev, serverLogs[i]]);
          }
        }
        return;
      }

      if (serverLogs.length > 0) {
        setTagsLogs([]);
        for (let i = 0; i < serverLogs.length; i++) {
          await new Promise((res) => setTimeout(res, 100));
          setTagsLogs((prev) => [...prev, serverLogs[i]]);
        }
      } else {
        setTagsLogs((prev) => [...prev, `❌ [FATAL ERROR] Remote Request Failed: ${serverError}`]);
      }
      showToast.error(serverError);
    } finally {
      setTagsLoading(false);
    }
  };

  const handleSaveFinalized = async () => {
    if (!generatedMetadata) return;
    try {
      setTagsLoading(true);
      const payload = {
        imageUrl: previewUrl && !previewUrl.startsWith("blob:") ? previewUrl : (generatedMetadata.imageUrl || ""),
        title: editTitle,
        caption: editCaption,
        description: editDescription,
        tags: editTags,
        hashtags: selectedHashtags
      };

      if (isEditingExisting && editingId) {
        const updatedRecord = await aiApi.updateFinalizedTags({ id: editingId, ...payload });
        // Sync merged tags/hashtags/imageUrls returned from server back to workspace UI
        if (updatedRecord) {
          setEditTags(updatedRecord.tags || []);
          setSelectedHashtags(updatedRecord.hashtags || []);
          setGeneratedMetadata((prev: any) => ({
            ...prev,
            imageUrls: updatedRecord.imageUrls || [],
            imageUrl: updatedRecord.imageUrl || prev?.imageUrl
          }));
        }
        showToast.success(`✅ Variation saved! Tags merged (${updatedRecord?.tags?.length || 0} unique), Hashtags (${updatedRecord?.hashtags?.length || 0} unique)`);
      } else {
        await aiApi.saveFinalizedTags(payload);
        showToast.success("Tags & copy saved to Neon database!");
      }

      fetchTagsHistory();
      fetchTrendingTags();

      // Clear workspace state upon successful save
      setSelectedFile(null);
      setPreviewUrl(null);
      setGeneratedMetadata(null);
      setEditTitle("");
      setEditCaption("");
      setEditDescription("");
      setEditTags([]);
      setSelectedHashtags([]);
      setIsEditingExisting(false);
      setEditingId(null);
      setSelectedAssetForImageGen(null);
      setViewMode("list");
    } catch (err: any) {
      console.error(err);
      showToast.error(isEditingExisting ? "Failed to update record." : "Failed to save to database.");
    } finally {
      setTagsLoading(false);
    }
  };

  const handleDeleteAsset = async (id: string) => {
    if (!confirm("Are you sure you want to delete this asset record from the database?")) return;
    try {
      setTagsLoading(true);
      await aiApi.deleteFinalizedTags(id);
      showToast.success("Asset deleted successfully!");
      fetchTagsHistory();
      fetchTrendingTags();

      if (editingId === id) {
        setGeneratedMetadata(null);
        setSelectedFile(null);
        setPreviewUrl(null);
        setIsEditingExisting(false);
        setEditingId(null);
      }
    } catch (err: any) {
      console.error(err);
      showToast.error("Failed to delete asset.");
    } finally {
      setTagsLoading(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    showToast.success(`Copied ${label} to clipboard!`);
  };

  const copyFullDossier = () => {
    const text = `TITLE: ${editTitle}\n\nDESCRIPTION:\n${editDescription}\n\nCAPTION:\n${editCaption}\n\nTAGS:\n${editTags.join(", ")}\n\nHASHTAGS:\n${selectedHashtags.map(h => `#${h}`).join(" ")}`;
    navigator.clipboard.writeText(text);
    showToast.success("Copied complete D2C Copywriting Dossier!");
  };

  const toggleHashtagSelection = (tag: string) => {
    if (selectedHashtags.includes(tag)) {
      setSelectedHashtags(prev => prev.filter(t => t !== tag));
    } else {
      setSelectedHashtags(prev => [...prev, tag]);
    }
  };

  const handleAddCustomTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTagInput.trim()) return;
    const cleanTag = newTagInput.trim().toLowerCase();
    if (!editTags.includes(cleanTag)) {
      setEditTags(prev => [...prev, cleanTag]);
    }
    setNewTagInput("");
  };

  const handleRemoveTag = (tag: string) => {
    setEditTags(prev => prev.filter(t => t !== tag));
  };

  useEffect(() => {
    if (logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [simulatedLogs]);

  const fetchSettings = async () => {
    try {
      const data = await aiApi.getSettings();
      setSettings(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchTasks = async () => {
    try {
      const data = await aiApi.getTasks();
      setTaskHistory(data);
      if (data.length > 0 && !activeTask) {
        setActiveTask(data[0]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchMemory = async () => {
    try {
      const data = await aiApi.getMemory();
      setMemories(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggle = async (key: string) => {
    const updated = { ...settings, [key]: !settings[key] };
    setSettings(updated);
    try {
      await aiApi.saveSettings(updated);
      showToast.success(`${key.replace(/_/g, " ")} updated successfully`);
    } catch (err) {
      showToast.error("Failed to update AI settings", err);
    }
  };

  const executeSimulatedTask = async (task: any) => {
    setSimulatedStepIndex(0);
    setSimulatedLogs([]);

    const logs = task.logs || [];
    for (let i = 0; i < logs.length; i++) {
      await new Promise((res) => setTimeout(res, 500));
      setSimulatedStepIndex(i);
      setSimulatedLogs((prev) => [...prev, logs[i]]);
    }
    setSimulatedStepIndex(-1);
  };

  const handleSubmitInstruction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!instruction.trim()) return;

    try {
      setLoading(true);
      const task = await aiApi.createTask(instruction);
      setActiveTask(task);
      setInstruction("");
      await fetchTasks();
      await fetchMemory(); // Memory might be updated on completed tasks
      await executeSimulatedTask(task);
    } catch (err) {
      showToast.error("Failed to deploy task", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectTask = (task: any) => {
    setActiveTask(task);
    setSimulatedLogs(task.logs || []);
    setSimulatedStepIndex(-1);
  };

  const handleApprove = async () => {
    if (!activeTask) return;
    try {
      setSubmittingDecision(true);
      const updatedTask = await aiApi.approveTask(activeTask.id);
      setActiveTask(updatedTask);
      await fetchTasks();
      await fetchMemory();
      setSimulatedLogs(updatedTask.logs || []);
      showToast.success("Collection approved & executed successfully!");
    } catch (err) {
      showToast.error("Failed to approve task", err);
    } finally {
      setSubmittingDecision(false);
    }
  };

  const handleReject = async () => {
    if (!activeTask || !rejectionFeedback.trim()) return;
    try {
      setSubmittingDecision(true);
      const updatedTask = await aiApi.rejectTask(activeTask.id, rejectionFeedback);
      setActiveTask(updatedTask);
      await fetchTasks();
      setSimulatedLogs(updatedTask.logs || []);
      setShowRejectionInput(false);
      setRejectionFeedback("");
      showToast.success("Task rejected and revisions sent.");
    } catch (err) {
      showToast.error("Failed to reject task", err);
    } finally {
      setSubmittingDecision(false);
    }
  };

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemoryContent.trim()) return;

    try {
      const tags = newMemoryTags.split(",").map((t) => t.trim()).filter(Boolean);
      await aiApi.addMemory(newMemoryCategory, newMemoryContent, tags);
      setNewMemoryContent("");
      setNewMemoryTags("");
      setShowAddMemoryForm(false);
      await fetchMemory();
      showToast.success("Memory card logged successfully!");
    } catch (err) {
      showToast.error("Failed to save memory card", err);
    }
  };

  const categories = ["All", ...Array.from(new Set(memories.map((m) => m.category)))];
  const filteredMemories = selectedMemoryCategory === "All"
    ? memories
    : memories.filter((m) => m.category === selectedMemoryCategory);

  return (
    <div className="space-y-8 pb-12 text-foreground">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 border-b border-border/40 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="outline" className="border-orange-500/20 bg-orange-500/5 text-orange-500 text-[9px] font-black uppercase tracking-widest px-2.5 py-0.5">
              Knightos OS v2.1
            </Badge>
            <Badge variant="outline" className="border-green-500/20 bg-green-500/5 text-green-500 text-[9px] font-black uppercase tracking-widest px-2.5 py-0.5 animate-pulse">
              HR Controller Online
            </Badge>
          </div>
          <h1 className="text-4xl font-black tracking-tighter flex items-center gap-3">
            <Cpu className="w-8 h-8 text-primary" /> AI OPERATING SYSTEM
          </h1>
          <p className="text-muted-foreground mt-1">
            Master Controller Panel for HR, Operations, and AI-First Streetwear Departments.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="border-2 font-bold gap-2 text-xs uppercase" onClick={() => { fetchSettings(); fetchTasks(); fetchMemory(); }}>
            <RefreshCw className="w-3.5 h-3.5" /> Sync Engines
          </Button>
        </div>
      </div>

      {/* Premium Breadcrumb / Module Switcher */}
      <nav className="flex flex-wrap items-center gap-2 text-[10px] font-black uppercase tracking-wider text-muted-foreground bg-muted/10 px-4 py-3 rounded-xl border border-border/40 w-fit select-none">
        <span className="text-muted-foreground/60">Knightos OS</span>
        <span className="text-muted-foreground/30">/</span>
        {[
          { id: "os", label: "AI Operating System" },
          { id: "team", label: "AI Team (9 Departments)" },
          { id: "memory", label: "AI Memory System Database" },
          { id: "history", label: "CEO Task Execution History" },
          { id: "tags-generator", label: "AI Tags & Hashtags Generator" },
          { id: "freelance-os", label: "Freelance AI OS" },
        ].map((mod, idx) => (
          <React.Fragment key={mod.id}>
            {idx > 0 && <span className="text-muted-foreground/20">/</span>}
            <button
              type="button"
              onClick={() => setActiveModule(mod.id)}
              className={`transition-all hover:text-primary cursor-pointer ${activeModule === mod.id
                ? "text-primary border-b-2 border-primary pb-0.5"
                : "text-muted-foreground/80"
                }`}
            >
              {mod.label}
            </button>
          </React.Fragment>
        ))}
      </nav>

      {/* CEO Terminal & Realtime Pipeline (Full Width) */}
      {activeModule === "os" && (
        <div className="space-y-6">
          {/* Instruction Terminal */}
          <Card className="p-6 border-border/80 bg-black/40 relative">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-black flex items-center gap-2 text-sm uppercase tracking-wider">
                <Terminal className="w-4 h-4 text-primary" /> CEO Instruction Input
              </h3>
              <Badge variant="outline" className="border-primary/20 bg-primary/5 text-primary text-[9px] font-mono">
                Direct Command Mode
              </Badge>
            </div>

            <form onSubmit={handleSubmitInstruction} className="space-y-4">
              <div className="relative">
                <textarea
                  value={instruction}
                  onChange={(e) => setInstruction(e.target.value)}
                  placeholder="e.g. Launch a premium 380 GSM drop shoulder Rust hoodie collection named 'Falcon Reborn' with 200 items, price ₹9,999, target 3.8x ROAS"
                  className="w-full bg-black/60 border-2 border-border rounded-xl p-4 pr-14 font-bold text-sm min-h-[110px] focus:outline-none focus:ring-1 focus:ring-primary/40 focus:border-primary/50 text-foreground placeholder-muted-foreground/60 resize-y"
                  disabled={loading}
                  rows={3}
                />
                <button
                  type="submit"
                  disabled={loading || !instruction.trim()}
                  className="absolute right-4 bottom-4 p-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/95 transition-all disabled:opacity-50 active-scale shadow-lg hover:shadow-primary/25 cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[10px] text-muted-foreground bg-muted/20 p-3.5 rounded-xl border border-border/60">
                <span className="leading-relaxed">
                  <Info className="w-3.5 h-3.5 inline mr-1.5 text-primary align-middle" />
                  <strong>Execution Gate Warning:</strong> Fabric Details, Production Quantity, retail Price, and Target ROAS are mandatory variables. Missing elements will trigger an execution block.
                </span>
                <button
                  type="button"
                  onClick={() => setInstruction("Launch a premium 380 GSM drop shoulder Rust hoodie collection named 'Falcon Reborn' with 200 items, price ₹9,999, target 3.8x ROAS")}
                  className="text-primary hover:underline hover:text-primary/80 font-black uppercase tracking-wider text-[9px] bg-primary/10 border border-primary/20 px-2.5 py-1 rounded-md shrink-0 transition-all select-none self-end sm:self-auto cursor-pointer"
                >
                  ✨ Fill Example Input
                </button>
              </div>
            </form>
          </Card>

          {/* Simulated Workspace Flow Logs */}
          <Card className="p-6 border-border/80 bg-black/90 font-mono text-xs text-green-400 overflow-hidden min-h-[320px] flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center pb-4 border-b border-border/20 mb-4 text-muted-foreground">
                <span className="flex items-center gap-2"><Activity className="w-4 h-4 text-green-400" /> OS Pipeline Log Console</span>
                <span className="text-[10px] uppercase font-bold">
                  {simulatedStepIndex !== -1 ? "Running..." : "Idle"}
                </span>
              </div>

              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                {simulatedLogs.map((log, index) => {
                  const isError = log.includes("ERROR") || log.includes("blocked") || log.includes("❌");
                  const isSuccess = log.includes("SUCCESS") || log.includes("successfully") || log.includes("✅");
                  return (
                    <div
                      key={index}
                      className={`leading-relaxed border-l-2 pl-2 transition-all duration-300 ${isError ? "border-red-500 text-red-400" : isSuccess ? "border-emerald-500 text-emerald-400" : "border-primary/40 text-green-400"
                        }`}
                    >
                      {log}
                    </div>
                  );
                })}
                {simulatedStepIndex !== -1 && (
                  <div className="flex items-center gap-1 text-green-500/80 animate-pulse">
                    <span className="w-1.5 h-3.5 bg-green-400 inline-block animate-caret" /> Processing...
                  </div>
                )}
                {simulatedLogs.length === 0 && (
                  <div className="text-muted-foreground text-center py-16">
                    Enter an instruction above or select a past task from history to trace execution flow.
                  </div>
                )}
                <div ref={logEndRef} />
              </div>
            </div>

            {/* Execution Gate Response Alert for Blocked States */}
            {activeTask && activeTask.status === "BLOCKED" && (
              <div className="mt-4 p-4 border border-red-500/40 bg-red-950/20 rounded-xl space-y-3 font-sans text-sm text-foreground">
                <div className="flex items-center gap-2 text-red-500 font-black uppercase tracking-wider text-xs">
                  <AlertCircle className="w-5 h-5" /> Execution Blocked
                </div>
                <div className="space-y-2 text-xs">
                  <div>
                    <strong className="text-red-400">Missing Variables:</strong>
                    <ul className="list-disc pl-5 mt-1 text-muted-foreground space-y-1">
                      {activeTask.missingVariables?.map((v: string) => <li key={v}>{v}</li>)}
                    </ul>
                  </div>
                  <div>
                    <strong className="text-amber-400">Required Input From CEO:</strong>
                    <ul className="list-disc pl-5 mt-1 text-muted-foreground space-y-1">
                      {activeTask.requiredInputs?.map((inp: string) => <li key={inp}>{inp}</li>)}
                    </ul>
                  </div>
                  <div className="flex gap-4 pt-1 font-mono text-[10px] text-muted-foreground">
                    <span>Status: <strong className="text-red-500">WAITING FOR CEO INPUT</strong></span>
                    <span>Permission: <strong className="text-red-500">DENIED</strong></span>
                  </div>
                </div>
              </div>
            )}

            {/* PENDING APPROVAL BLOCK */}
            {activeTask && activeTask.status === "PENDING_APPROVAL" && simulatedStepIndex === -1 && (
              <div className="mt-4 p-5 border border-yellow-500/30 bg-yellow-950/5 rounded-xl space-y-5 font-sans text-foreground">
                <div className="flex justify-between items-center pb-2 border-b border-border/40">
                  <div className="flex items-center gap-2 text-yellow-500 font-black uppercase tracking-wider text-xs">
                    <Shield className="w-5 h-5 text-yellow-500 animate-pulse animate-duration-1000" /> CEO DECISION REQUIRED
                  </div>
                  <Badge className="bg-yellow-500/25 border-yellow-500/25 text-yellow-400 text-[10px] font-black uppercase px-2 py-0.5 animate-pulse">
                    Awaiting Approval
                  </Badge>
                </div>

                <div className="text-xs text-muted-foreground leading-relaxed">
                  Review the generated D2C department plans before confirming execution:
                </div>

                {/* Interactive Departments Plan Tabs */}
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-1.5 p-1 bg-muted/30 rounded-lg border border-border/40 max-h-[120px] overflow-y-auto">
                    {[
                      { key: "research", label: "Research" },
                      { key: "design", label: "Design" },
                      { key: "identity", label: "Identity" },
                      { key: "inventory", label: "Inventory" },
                      { key: "pricing", label: "Pricing" },
                      { key: "marketing", label: "Marketing" },
                      { key: "social", label: "Social Media" },
                      { key: "ads", label: "Ads" },
                      { key: "sales", label: "Sales UI" },
                    ].map((tab) => (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setSelectedPlanTab(tab.key)}
                        className={`px-3 py-1.5 rounded-md text-[10px] font-bold uppercase transition-all ${selectedPlanTab === tab.key
                          ? "bg-primary text-primary-foreground font-black scale-105"
                          : "bg-muted/10 text-muted-foreground hover:bg-muted/30"
                          }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="p-4 rounded-xl bg-black/60 border border-border/60 text-xs leading-relaxed min-h-[80px] font-mono text-zinc-300">
                    <strong className="text-primary uppercase tracking-wider text-[10px] block mb-1">
                      {selectedPlanTab} AI Output:
                    </strong>
                    {activeTask.pendingPlans?.departments?.[selectedPlanTab]?.deliverables || activeTask.pendingPlans?.[selectedPlanTab] || "No output generated."}
                  </div>
                </div>

                {/* Audit and Decision Actions */}
                <div className="pt-2 border-t border-border/40 space-y-4">
                  {showRejectionInput ? (
                    <div className="space-y-2">
                      <Label>Provide Critique / Revision Feedback</Label>
                      <textarea
                        value={rejectionFeedback}
                        onChange={(e) => setRejectionFeedback(e.target.value)}
                        placeholder="Explain what needs to be revised (e.g. increase pricing margin, adjust lookalike audience targeting, change color codes)..."
                        className="w-full bg-black/60 border border-border rounded-lg p-3 text-xs focus:outline-none focus:ring-1 focus:ring-red-500/40 text-foreground"
                        rows={2}
                      />
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={handleReject}
                          disabled={submittingDecision || !rejectionFeedback.trim()}
                          className="font-bold text-xs uppercase"
                        >
                          Confirm Rejection
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setShowRejectionInput(false)}
                          className="font-bold text-xs uppercase"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row gap-3">
                      <Button
                        onClick={handleApprove}
                        disabled={submittingDecision}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase flex-1 h-10 tracking-widest"
                      >
                        {submittingDecision ? "Executing..." : "✅ Approve & Execute Collection"}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setShowRejectionInput(true)}
                        disabled={submittingDecision}
                        className="border-red-500/30 text-red-400 hover:bg-red-950/20 font-bold text-xs uppercase h-10 tracking-widest shrink-0"
                      >
                        ❌ Reject & Revise
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* CEO Report Card for Completed State */}
            {activeTask && activeTask.status === "COMPLETED" && simulatedStepIndex === -1 && (
              <div className="mt-4 p-5 border border-primary/20 bg-primary/[0.01] rounded-xl space-y-4 font-sans text-foreground">
                <div className="flex justify-between items-center pb-2 border-b border-border/40">
                  <div className="flex items-center gap-2 text-primary font-black uppercase tracking-wider text-xs">
                    <CheckCircle className="w-5 h-5 text-emerald-500" /> CEO Executive Report
                  </div>
                  <Badge className="bg-emerald-500/25 border-emerald-500/25 text-emerald-400 text-[10px] font-black uppercase px-2 py-0.5">
                    Executed
                  </Badge>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Today's Mission</span>
                      <p className="font-bold mt-0.5">{activeTask.report?.mission}</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Revenue Impact</span>
                      <p className="font-bold text-emerald-500 mt-0.5">{activeTask.report?.revenueImpact}</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Department Status</span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {Object.entries(activeTask.report?.departments || {}).map(([dept, status]: any) => (
                          <Badge key={dept} variant="outline" className="text-[9px] uppercase border-emerald-500/10 text-emerald-400 bg-emerald-500/5 font-black">
                            {dept}: {status}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 border-t md:border-t-0 md:border-l border-border/40 md:pl-4">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Risk Analysis</span>
                      <p className="text-muted-foreground leading-normal mt-0.5">{activeTask.report?.riskAnalysis}</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Final Recommendation</span>
                      <p className="text-muted-foreground leading-normal mt-0.5 font-semibold text-primary">{activeTask.report?.recommendation}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Section: AI Departments */}
      {activeModule === "team" && (
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-black uppercase tracking-wider text-foreground">Knightos AI Team (9 Departments)</h2>
            <p className="text-xs text-muted-foreground">Review functional metrics and roles overseen by HR AI.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {departmentsList.map((dept) => {
              const IconComponent = dept.icon;

              let deptStatus = "Online";
              if (activeTask) {
                if (activeTask.status === "COMPLETED") deptStatus = "Executed";
                else if (activeTask.status === "PENDING_APPROVAL") deptStatus = "Ready to Review";
                else if (activeTask.status === "BLOCKED") deptStatus = "Awaiting Info";
              }

              const activePlanDept = activeTask?.pendingPlans?.departments?.[dept.key];
              const displayAvatar = activePlanDept?.assistantAvatar || dept.avatar;
              const displayAssigneeName = activePlanDept?.assistantName || dept.assignee;
              const displayAssigneeRole = activePlanDept?.assistantRole || dept.role;

              return (
                <Card
                  key={dept.id}
                  onClick={() => setSelectedDeptDetail(dept)}
                  className="p-5 border-border bg-card hover:border-primary/60 transition-all duration-300 group cursor-pointer hover:scale-[1.02] shadow-lg active-scale select-none"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="p-2 rounded-lg bg-primary/10 text-primary">
                      <IconComponent className="w-5 h-5" />
                    </div>
                    <Badge variant="outline" className={`text-[9px] font-black uppercase tracking-widest ${deptStatus === "Online" ? "border-emerald-500/20 text-emerald-500 bg-green-500/5" :
                      deptStatus === "Executed" ? "border-emerald-500 text-emerald-400 bg-emerald-500/10" :
                        deptStatus === "Ready to Review" ? "border-yellow-500 text-yellow-400 bg-yellow-500/10 animate-pulse" :
                          "border-red-500 text-red-400 bg-red-500/10"
                      }`}>
                      {deptStatus}
                    </Badge>
                  </div>
                  <h4 className="font-bold text-sm tracking-tight text-foreground uppercase">{dept.name}</h4>
                  <p className="text-xs text-muted-foreground mt-2 leading-relaxed">{dept.desc}</p>

                  <div className="mt-3 text-[10px] text-muted-foreground flex items-center gap-1.5 bg-muted/40 p-2 rounded-lg border border-border/40 w-fit">
                    <span>{displayAvatar} Assignee:</span>
                    <strong className="text-foreground">{displayAssigneeName} ({displayAssigneeRole.split(" ")[0]})</strong>
                  </div>

                  <div className="mt-4 pt-3 border-t border-border/40 flex justify-between items-center text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    <span>Focus: <strong className="text-foreground">{dept.focus}</strong></span>
                    <span className="text-primary font-black">{dept.metric}</span>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Section: AI Memory System Explorer */}
      {activeModule === "memory" && (
        <div className="space-y-4 pt-4">
          <div>
            <h2 className="text-xl font-black uppercase tracking-wider text-foreground">AI Memory System Database</h2>
            <p className="text-xs text-muted-foreground">Browse persistent brand guidelines, mistakes, color palettes, and assets to prevent repeating errors.</p>
          </div>

          <Card className="p-6 border-border bg-card">
            <div className="flex justify-between items-center pb-4 border-b border-border/40 mb-6">
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedMemoryCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all duration-300 ${selectedMemoryCategory === cat
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted/30 text-muted-foreground hover:text-foreground hover:bg-muted/60"
                      }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAddMemoryForm(!showAddMemoryForm)}
                className="text-[10px] font-black uppercase border-2 h-8"
              >
                {showAddMemoryForm ? "Cancel Form" : "✨ Create Memory Card"}
              </Button>
            </div>

            {showAddMemoryForm && (
              <form onSubmit={handleAddMemory} className="mb-6 p-4 rounded-xl bg-muted/20 border border-border/60 space-y-4 font-sans">
                <h4 className="font-bold text-xs uppercase tracking-wider text-primary">Add Brand Memory / Rule</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Category *</label>
                    <select
                      value={newMemoryCategory}
                      onChange={(e) => setNewMemoryCategory(e.target.value)}
                      className="w-full h-9 rounded-lg border border-border bg-black px-3 text-xs focus:outline-none text-foreground"
                    >
                      <option value="Brand Guidelines">Brand Guidelines</option>
                      <option value="Mistakes">Mistakes</option>
                      <option value="Lessons learned">Lessons learned</option>
                      <option value="Color palette">Color palette</option>
                      <option value="Typography">Typography</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Tags (comma separated)</label>
                    <Input
                      placeholder="e.g. design, aesthetics, logo"
                      value={newMemoryTags}
                      onChange={(e) => setNewMemoryTags(e.target.value)}
                      className="bg-black border-border h-9 text-xs"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Memory Content *</label>
                  <textarea
                    value={newMemoryContent}
                    onChange={(e) => setNewMemoryContent(e.target.value)}
                    placeholder="e.g. approved Falcon Typography weights are Black 900 for banners, and Inter 400 for subtext..."
                    className="w-full bg-black border border-border rounded-lg p-3 text-xs focus:outline-none text-foreground"
                    rows={3}
                    required
                  />
                </div>
                <Button type="submit" size="sm" className="font-bold text-xs uppercase h-8 px-4 bg-primary text-primary-foreground">
                  Save Memory Card
                </Button>
              </form>
            )}

            <div className="space-y-4">
              {filteredMemories.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-xs font-bold">
                  No memories logged for this category.
                </div>
              ) : (
                filteredMemories.map((mem) => (
                  <div
                    key={mem.id}
                    className="p-4 rounded-xl bg-muted/10 border border-border/60 hover:border-primary/20 transition-all duration-300 flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge className="bg-primary/10 border-primary/20 text-primary text-[9px] uppercase tracking-wider font-black">
                          {mem.category}
                        </Badge>
                        <span className="text-[10px] text-muted-foreground">{new Date(mem.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-xs text-foreground font-semibold leading-relaxed pt-1">{mem.content}</p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {mem.tags?.map((t: string) => (
                        <Badge key={t} variant="outline" className="text-[9px] font-bold uppercase tracking-wider border-border/80 text-muted-foreground">
                          #{t}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}

      {/* Task Execution History */}
      {activeModule === "history" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-4">
          <Card className="lg:col-span-3 p-6 border-border bg-card">
            <h3 className="font-black flex items-center gap-2 mb-6 text-sm uppercase tracking-wider">
              <FileText className="w-4 h-4 text-primary" /> CEO Task Execution History
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-border/60 text-muted-foreground uppercase font-black tracking-wider text-[10px]">
                    <th className="py-3 px-4">Task ID</th>
                    <th className="py-3 px-4">Instruction</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Created At</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {taskHistory.map((task) => (
                    <tr
                      key={task.id}
                      className={`border-b border-border/30 hover:bg-muted/20 transition-all ${activeTask?.id === task.id ? "bg-primary/[0.02]" : ""
                        }`}
                    >
                      <td className="py-4 px-4 font-mono font-bold text-muted-foreground">{task.id}</td>
                      <td className="py-4 px-4 font-semibold max-w-xs truncate">{task.instruction}</td>
                      <td className="py-4 px-4">
                        <Badge
                          variant="outline"
                          className={`text-[9px] font-black uppercase px-2.5 py-0.5 tracking-wider ${task.status === "COMPLETED"
                            ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-400"
                            : "border-red-500/20 bg-red-500/5 text-red-400"
                            }`}
                        >
                          {task.status}
                        </Badge>
                      </td>
                      <td className="py-4 px-4 text-muted-foreground font-mono text-[10px]">
                        {new Date(task.createdAt).toLocaleString()}
                      </td>
                      <td className="py-4 px-4 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-[10px] font-black uppercase border-2 h-8 active-scale"
                          onClick={() => handleSelectTask(task)}
                        >
                          Load Log
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {taskHistory.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-muted-foreground font-bold">
                        No tasks executed yet. Send your first instruction above.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* AI Tags & Hashtags Generator Module */}
      {activeModule === "tags-generator" && (
        <div className="space-y-8 animate-fade-in text-foreground">
          {viewMode === "list" ? (
            <div className="space-y-6">
              {/* Header inside switcher */}
              <div className="flex justify-between items-end">
                <div>
                  <h2 className="text-2xl font-black tracking-tighter uppercase">AI Assets Registry</h2>
                  <p className="text-xs text-muted-foreground mt-1">Manage, copy, audit, and trace generated aesthetic visual tags and social copywriting.</p>
                </div>
                <div className="flex gap-3">
                  <Button
                    onClick={() => setShowSettingsDialog(true)}
                    variant="outline"
                    className="border-2 font-black h-11 px-4 text-xs uppercase cursor-pointer flex items-center"
                  >
                    <Settings className="w-4 h-4 mr-2" /> AI Tweaks
                  </Button>
                  <Button
                    onClick={() => {
                      setSelectedAssetForImageGen(null);
                      setShowImageGenModal(true);
                    }}
                    variant="outline"
                    className="border-2 font-black h-11 px-4 text-xs uppercase cursor-pointer flex items-center bg-primary/5 border-primary/20 hover:bg-primary/10 transition-all text-foreground"
                  >
                    <Sparkles className="w-4 h-4 mr-2 text-primary animate-pulse" /> AI Image Generator
                  </Button>
                  <Button
                    onClick={() => {
                      setSelectedFile(null);
                      setPreviewUrl(null);
                      setGeneratedMetadata(null);
                      setTagsLogs([]);
                      setIsEditingExisting(false);
                      setEditingId(null);
                      setViewMode("generate");
                    }}
                    className="bg-primary hover:bg-primary/90 font-bold group h-11 px-5 text-xs uppercase cursor-pointer"
                  >
                    <Plus className="w-4 h-4 mr-2 group-hover:rotate-90 transition-transform" /> Generate New Asset
                  </Button>
                </div>
              </div>

              {/* Filter and Search */}
              <Card className="p-6 border-border bg-card">
                <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-6">
                  <div className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                    Directory Database: <span className="text-foreground">{savedTagsHistory.length} assets registered</span>
                  </div>
                  <div className="relative flex-1 max-w-md w-full md:w-auto">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search assets by title, tags, hashtags..."
                      className="pl-10 bg-muted/30 border-border text-xs text-foreground"
                      value={assetSearch}
                      onChange={(e) => setAssetSearch(e.target.value)}
                    />
                  </div>
                </div>

                {tagsLoading && savedTagsHistory.length === 0 ? (
                  <div className="py-20 flex flex-col items-center justify-center gap-4 text-muted-foreground">
                    <Loader2 className="w-10 h-10 animate-spin text-primary" />
                    <span className="font-bold">Syncing registry directory...</span>
                  </div>
                ) : filteredAssets.length === 0 ? (
                  <div className="py-20 text-center space-y-4">
                    <FileImage className="w-16 h-16 text-muted-foreground mx-auto animate-pulse" />
                    <p className="text-muted-foreground font-medium text-xs">
                      {assetSearch ? "No registered assets match your search." : "AI Assets registry is empty. Generate your first tagged asset above!"}
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-border/80 bg-black/20">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-border bg-muted/10 text-muted-foreground uppercase font-black tracking-wider text-[10px]">
                          <th className="py-3.5 px-4 w-[80px]">Image</th>
                          <th className="py-3.5 px-4">Asset Details</th>
                          <th className="py-3.5 px-4">Aesthetic Tags</th>
                          <th className="py-3.5 px-4">Social Hashtags</th>
                          <th className="py-3.5 px-4">Copywriting Preview</th>
                          <th className="py-3.5 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredAssets.map((item) => (
                          <tr key={item.id} className="border-b border-border/40 hover:bg-muted/10 transition-colors group">
                            <td className="py-3 px-4">
                              <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-border/60 bg-black group-hover:border-primary/40 transition-colors">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover animate-fade-in" />
                                {item.imageUrls && item.imageUrls.length > 1 && (
                                  <span className="absolute bottom-0.5 right-0.5 bg-black/85 text-primary border border-primary/20 text-[7px] font-black px-1 rounded scale-90 tracking-tighter">
                                    {item.imageUrls.length} imgs
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <div className="space-y-0.5">
                                <span className="font-bold text-foreground block text-sm">{item.title}</span>
                                <span className="text-[9px] text-muted-foreground block">{new Date(item.createdAt).toLocaleString()}</span>
                              </div>
                            </td>
                            <td className="py-3 px-4 max-w-[180px]">
                              <div className="flex flex-wrap gap-1">
                                {item.tags.slice(0, 3).map((tag: string) => (
                                  <Badge key={tag} variant="outline" className="text-[8px] font-bold uppercase tracking-wider text-muted-foreground border-border bg-muted/10 py-0 px-1.5">
                                    {tag}
                                  </Badge>
                                ))}
                                {item.tags.length > 3 && (
                                  <span className="text-[8px] text-muted-foreground font-bold align-middle pt-0.5">+{item.tags.length - 3}</span>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-4 max-w-[180px]">
                              <div className="flex flex-wrap gap-1">
                                {item.hashtags.slice(0, 3).map((tag: string) => (
                                  <span key={tag} className="text-[9px] font-black uppercase text-orange-500" style={{ textTransform: "none" }}>
                                    #{tag}
                                  </span>
                                ))}
                                {item.hashtags.length > 3 && (
                                  <span className="text-[9px] text-muted-foreground font-bold">+{item.hashtags.length - 3}</span>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-4 max-w-xs">
                              <div className="space-y-1">
                                <p className="text-[10px] text-zinc-300 line-clamp-1 leading-normal italic">"{item.description}"</p>
                                <p className="text-[9px] text-muted-foreground line-clamp-1 font-mono">{item.caption}</p>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-1">
                                {/* Quick View Button */}
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 hover:bg-primary/10 hover:text-primary"
                                  title="View Full Details"
                                  onClick={() => {
                                    setViewingAsset(item);
                                    setViewingImageIndex(0);
                                  }}
                                >
                                  <Eye className="w-4 h-4" />
                                </Button>
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-muted"><MoreVertical className="w-4 h-4 text-muted-foreground" /></Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="bg-background border-border font-sans">
                                    <DropdownMenuItem
                                      onClick={() => {
                                        setSelectedAssetForImageGen(item);
                                        setShowImageGenModal(true);
                                      }}
                                      className="font-bold cursor-pointer text-xs flex items-center text-foreground"
                                    >
                                      <Sparkles className="w-3.5 h-3.5 mr-2 text-primary animate-pulse" /> AI Image Generator
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => {
                                        setGeneratedMetadata(item);
                                        setEditTitle(item.title);
                                        setEditCaption(item.caption);
                                        setEditDescription(item.description);
                                        setEditTags(item.tags);
                                        setSelectedHashtags(item.hashtags);
                                        setPreviewUrl(item.imageUrl);
                                        setSelectedFile(null);
                                        setIsEditingExisting(true);
                                        setEditingId(item.id);
                                        setSelectedAssetForImageGen(item);
                                        setViewMode("generate");
                                        showToast.success("Loaded card parameters into workspace!");
                                      }}
                                      className="font-bold cursor-pointer text-xs flex items-center"
                                    >
                                      <Edit className="w-3.5 h-3.5 mr-2 text-primary" /> Reload & Edit
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => {
                                        const text = `TITLE: ${item.title}\n\nDESCRIPTION:\n${item.description}\n\nCAPTION:\n${item.caption}\n\nTAGS:\n${item.tags.join(", ")}\n\nHASHTAGS:\n${item.hashtags.map((h: string) => `#${h}`).join(" ")}`;
                                        navigator.clipboard.writeText(text);
                                        showToast.success("Copied dossier copy to clipboard!");
                                      }}
                                      className="font-bold cursor-pointer text-xs flex items-center"
                                    >
                                      <Copy className="w-3.5 h-3.5 mr-2" /> Copy Dossier Copy
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => handleDeleteAsset(item.id)}
                                      className="font-bold text-destructive cursor-pointer text-xs flex items-center"
                                    >
                                      <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete Asset
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Header with Back button */}
              <div className="flex items-center gap-4 border-b border-border/40 pb-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setViewMode("list");
                    setIsEditingExisting(false);
                    setEditingId(null);
                    setGeneratedMetadata(null);
                    setSelectedFile(null);
                    setPreviewUrl(null);
                  }}
                  className="border-2 font-black uppercase text-[10px] tracking-wider h-8 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to Registry
                </Button>
                <div>
                  <h2 className="text-xl font-black uppercase tracking-tight">
                    {isEditingExisting ? "Edit Saved Asset" : "Aesthetic Tag Generator Workspace"}
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {isEditingExisting ? `Modifying saved record metadata values.` : "Upload flat lay garments to analyze colors and retrieve social copy."}
                  </p>
                </div>
              </div>

              {/* Visual uploader and sandbox forms */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                {/* Uploader and Console Log Column (Left 1/3) */}
                <div className="lg:col-span-1 space-y-6">
                  <Card className="p-6 border-border bg-black/40 backdrop-blur-md">
                    <h3 className="font-black flex items-center gap-2 text-sm uppercase tracking-wider mb-4">
                      <UploadCloud className="w-4 h-4 text-primary" /> Image Source Uploader
                    </h3>

                    <div
                      onDragOver={handleDragOver}
                      onDrop={handleDrop}
                      className="border-2 border-dashed border-border/80 rounded-2xl p-6 text-center hover:border-primary/60 transition-all cursor-pointer relative bg-black/20 group"
                    >
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                        disabled={tagsLoading || isEditingExisting}
                      />
                      {previewUrl ? (
                        <div className="space-y-4">
                          <div className="relative aspect-square w-full max-w-[200px] mx-auto rounded-xl overflow-hidden border border-border shadow-lg bg-black">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={previewUrl} alt="Preview" className="object-cover w-full h-full" />
                          </div>

                          {/* Image Gallery Strip for One-to-Many Associated Images */}
                          {generatedMetadata && generatedMetadata.imageUrls && generatedMetadata.imageUrls.length > 1 && (
                            <div className="flex justify-center gap-1.5 flex-wrap pt-1">
                              {generatedMetadata.imageUrls.map((urlStr: string, index: number) => (
                                <button
                                  key={index}
                                  type="button"
                                  onClick={() => setPreviewUrl(urlStr)}
                                  className={`relative w-8 h-8 rounded border overflow-hidden cursor-pointer transition-all ${previewUrl === urlStr ? "border-primary scale-105 shadow-md" : "border-border hover:border-muted-foreground/60"
                                    }`}
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={urlStr} alt="thumbnail" className="w-full h-full object-cover" />
                                </button>
                              ))}
                            </div>
                          )}

                          <p className="text-[10px] text-muted-foreground font-mono truncate">{selectedFile?.name || "Loaded Asset Image Preview"}</p>
                          {!isEditingExisting && (
                            <Button variant="outline" size="sm" className="text-[9px] font-black uppercase tracking-wider h-7">
                              Change Image
                            </Button>
                          )}
                        </div>
                      ) : (
                        <div className="py-8 space-y-3">
                          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto text-primary group-hover:scale-110 transition-all duration-300">
                            <UploadCloud className="w-6 h-6" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-foreground">Drag & Drop product photo here</p>
                            <p className="text-[10px] text-muted-foreground mt-1">or click to browse local files</p>
                          </div>
                          <Badge variant="outline" className="border-border text-[8px] font-bold uppercase text-muted-foreground tracking-widest px-2 py-0.5">
                            JPEG, PNG, WEBP max 4.5MB
                          </Badge>
                        </div>
                      )}
                    </div>

                    {selectedFile && !generatedMetadata && (
                      <Button
                        onClick={handleGenerateTags}
                        disabled={tagsLoading}
                        className="w-full mt-4 bg-primary text-primary-foreground font-black text-xs uppercase tracking-widest h-10 active-scale"
                      >
                        {tagsLoading ? "Extracting Features..." : "✨ Run AI Tag Generation"}
                      </Button>
                    )}
                  </Card>

                  {/* ── NOT WEARABLE Warning Banner ─────────────────────── */}
                  {notWearableWarning && (
                    <div className="rounded-2xl border-2 border-yellow-500/60 bg-yellow-500/10 p-5 relative overflow-hidden animate-fade-in">
                      {/* Glow accent */}
                      <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/10 via-transparent to-orange-500/5 pointer-events-none rounded-2xl" />
                      <div className="relative z-10">
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-xl bg-yellow-500/20 flex items-center justify-center flex-shrink-0 mt-0.5 border border-yellow-500/30">
                            <span className="text-xl">⚠️</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-black text-yellow-400 text-sm uppercase tracking-wider mb-1">
                              Not a Wearable Clothing Item
                            </p>
                            <p className="text-yellow-200/80 text-xs leading-relaxed">
                              <span className="font-bold text-yellow-300">Detected:</span> {notWearableWarning.detectedItem}
                            </p>
                            <p className="text-yellow-200/60 text-[11px] leading-relaxed mt-1">
                              {notWearableWarning.reason}
                            </p>
                            <p className="text-yellow-200/50 text-[10px] mt-2 italic">
                              Please upload an image of a wearable garment: T-shirt, hoodie, jacket, cargo, cap, shoes, sneakers, etc.
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-2 mt-4">
                          <Button
                            size="sm"
                            className="h-7 text-[10px] font-black uppercase tracking-wider bg-yellow-500 hover:bg-yellow-400 text-black border-0"
                            onClick={() => {
                              setNotWearableWarning(null);
                              setPreviewUrl(null);
                              setSelectedFile(null);
                              setTagsLogs([]);
                            }}
                          >
                            🔄 Upload Different Image
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-[10px] font-black uppercase tracking-wider border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/10"
                            onClick={() => setNotWearableWarning(null)}
                          >
                            Dismiss
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Console Logs / Exposed Mode Terminal */}
                  <Card className="p-6 border-border bg-black/90 font-mono text-[11px] text-green-400 min-h-[220px] flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-center pb-2 border-b border-border/20 mb-3 text-muted-foreground text-[10px] font-bold uppercase">
                        <span className="flex items-center gap-1.5"><Terminal className="w-3.5 h-3.5 text-green-400" /> Pipeline Console</span>
                        <Badge variant="outline" className="border-green-500/20 bg-green-500/5 text-green-400 text-[8px] px-1.5 py-0">Exposed Mode</Badge>
                      </div>
                      <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1.5 custom-scrollbar">
                        {tagsLogs.map((log, index) => (
                          <div
                            key={index}
                            className={`leading-normal border-l-2 pl-1.5 ${log.includes("ERROR") || log.includes("❌") ? "border-red-500 text-red-400" :
                              log.includes("SUCCESS") || log.includes("✅") ? "border-emerald-500 text-emerald-400" : "border-primary/30 text-green-400"
                              }`}
                          >
                            {log}
                          </div>
                        ))}
                        {tagsLoading && (
                          <div className="text-green-500/80 animate-pulse flex items-center gap-1">
                            <span className="w-1.5 h-3 bg-green-400 inline-block animate-caret" /> Analyzing image pixels...
                          </div>
                        )}
                        {tagsLogs.length === 0 && (
                          <div className="text-muted-foreground text-center py-10">
                            {isEditingExisting ? "Loaded historical tags console logs." : "Upload an image and hit generate to trace execution logs."}
                          </div>
                        )}
                        <div ref={tagsLogEndRef} />
                      </div>
                    </div>
                  </Card>
                </div>

                {/* Generated Deliverables Workspace (Right 2/3) */}
                <div className="lg:col-span-2 space-y-6">
                  {generatedMetadata ? (
                    <div className="space-y-6 animate-fade-in">

                      {/* Copywriting & Title Card */}
                      <Card className="p-6 border-border bg-card font-sans">
                        <div className="flex justify-between items-center pb-3 border-b border-border/40 mb-4">
                          <h3 className="font-black text-sm uppercase tracking-wider flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-primary" /> Generated Marketing Copy
                          </h3>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={copyFullDossier}
                              className="text-[10px] font-black uppercase border-2 h-8 px-3 gap-1.5"
                            >
                              <Copy className="w-3.5 h-3.5" /> Copy Full Dossier
                            </Button>
                          </div>
                        </div>

                        <div className="space-y-4">
                          {/* Title */}
                          <div className="space-y-1">
                            <div className="flex justify-between items-center">
                              <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Product Title</label>
                              <button
                                onClick={() => copyToClipboard(editTitle, "Title")}
                                className="text-primary hover:underline text-[9px] font-bold uppercase"
                              >
                                Copy Title
                              </button>
                            </div>
                            <Input
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              className="bg-black/40 border-border text-sm font-bold text-foreground"
                            />
                          </div>

                          {/* Description */}
                          <div className="space-y-1">
                            <div className="flex justify-between items-center">
                              <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Product E-Commerce Description</label>
                              <button
                                onClick={() => copyToClipboard(editDescription, "Description")}
                                className="text-primary hover:underline text-[9px] font-bold uppercase"
                              >
                                Copy Desc
                              </button>
                            </div>
                            <textarea
                              value={editDescription}
                              onChange={(e) => setEditDescription(e.target.value)}
                              className="w-full bg-black/40 border border-border rounded-lg p-3 text-xs leading-relaxed text-foreground min-h-[70px] focus:outline-none focus:ring-1 focus:ring-primary/40"
                              rows={2}
                            />
                          </div>

                          {/* Caption */}
                          <div className="space-y-1">
                            <div className="flex justify-between items-center">
                              <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Instagram / TikTok Caption</label>
                              <button
                                onClick={() => copyToClipboard(editCaption, "Caption")}
                                className="text-primary hover:underline text-[9px] font-bold uppercase"
                              >
                                Copy Caption
                              </button>
                            </div>
                            <textarea
                              value={editCaption}
                              onChange={(e) => setEditCaption(e.target.value)}
                              className="w-full bg-black/40 border border-border rounded-lg p-3 text-xs font-mono leading-relaxed text-foreground min-h-[110px] focus:outline-none focus:ring-1 focus:ring-primary/40"
                              rows={4}
                            />
                          </div>
                        </div>
                      </Card>

                      {/* Aesthetic Tags & Trending Hashtags Dashboard */}
                      <Card className="p-6 border-border bg-card">
                        <h3 className="font-black text-sm uppercase tracking-wider flex items-center gap-2 mb-4 border-b border-border/40 pb-3">
                          <Tag className="w-4 h-4 text-primary" /> Image Tagging & Hashtag Dashboard
                        </h3>

                        <div className="space-y-5">
                          {/* Product Tags */}
                          <div className="space-y-2">
                            <div className="flex justify-between items-center">
                              <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">Product Design Tags ({editTags.length})</label>
                              <button
                                onClick={() => copyToClipboard(editTags.join(", "), "Tags")}
                                className="text-primary hover:underline text-[9px] font-bold uppercase"
                              >
                                Copy Tags CSV
                              </button>
                            </div>

                            <div className="flex flex-wrap gap-1.5 p-3 rounded-xl bg-black/40 border border-border min-h-[50px]">
                              {editTags.map((tag) => (
                                <Badge
                                  key={tag}
                                  variant="outline"
                                  className="text-[9px] font-bold uppercase tracking-wider border-border/80 text-foreground bg-muted/20 px-2 py-0.5 flex items-center gap-1.5"
                                >
                                  {tag}
                                  <button
                                    onClick={() => handleRemoveTag(tag)}
                                    className="text-muted-foreground hover:text-red-500 font-bold ml-0.5 text-[8px]"
                                  >
                                    ✕
                                  </button>
                                </Badge>
                              ))}
                              {editTags.length === 0 && (
                                <span className="text-[10px] text-muted-foreground italic">No tags added yet.</span>
                              )}
                            </div>

                            {/* Custom tag input form */}
                            <form onSubmit={handleAddCustomTag} className="flex gap-2 mt-2">
                              <Input
                                placeholder="Add custom design tag..."
                                value={newTagInput}
                                onChange={(e) => setNewTagInput(e.target.value)}
                                className="bg-black/30 border-border h-8 text-xs max-w-[200px] text-foreground"
                              />
                              <Button type="submit" size="sm" variant="outline" className="h-8 border-2 font-bold text-[10px] uppercase">
                                <Plus className="w-3.5 h-3.5 mr-1" /> Add
                              </Button>
                            </form>
                          </div>

                          {/* Hashtags Selection Mixer */}
                          <div className="space-y-2">
                            <div className="flex justify-between items-center">
                              <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">Active Output Hashtags ({selectedHashtags.length})</label>
                              <button
                                onClick={() => copyToClipboard(selectedHashtags.map(h => `#${h}`).join(" "), "Hashtags")}
                                className="text-primary hover:underline text-[9px] font-bold uppercase"
                              >
                                Copy Raw Hashtags
                              </button>
                            </div>

                            <div className="flex flex-wrap gap-1.5 p-3 rounded-xl bg-black/40 border border-border min-h-[50px]">
                              {selectedHashtags.map((ht) => (
                                <button
                                  key={ht}
                                  onClick={() => toggleHashtagSelection(ht)}
                                  className="text-[9px] font-black uppercase tracking-wider border border-orange-500/30 text-orange-500 bg-orange-500/5 px-2.5 py-0.5 rounded-lg flex items-center gap-1.5 hover:bg-orange-500/10 cursor-pointer select-none"
                                >
                                  #{ht}
                                  <span className="text-[8px] opacity-75 font-bold">✕</span>
                                </button>
                              ))}
                              {selectedHashtags.length === 0 && (
                                <span className="text-[10px] text-muted-foreground italic">Select tags below to populate output.</span>
                              )}
                            </div>
                          </div>

                          {/* Trending Streetwear Hashtags Bank */}
                          <div className="space-y-2 pt-2 border-t border-border/40">
                            <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">
                              <Globe className="w-3.5 h-3.5 text-primary inline mr-1" /> Hot Streetwear Hashtags (Click to toggle)
                            </label>
                            <div className="flex flex-wrap gap-1.5 p-1 max-h-[140px] overflow-y-auto custom-scrollbar">
                              {trendingTags.map((t) => {
                                const isSelected = selectedHashtags.includes(t.tag);
                                return (
                                  <button
                                    key={t.id || t.tag}
                                    onClick={() => toggleHashtagSelection(t.tag)}
                                    className={`text-[9px] font-bold uppercase tracking-wider px-2 py-1 rounded-md transition-all border flex items-center gap-1 cursor-pointer select-none ${isSelected
                                      ? "bg-primary border-primary text-primary-foreground font-black scale-105"
                                      : "bg-muted/10 border-border text-muted-foreground hover:bg-muted/30 hover:text-foreground"
                                      }`}
                                  >
                                    #{t.tag}
                                    <span className="text-[8px] opacity-60">({t.popularity})</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                        </div>

                        {/* Submit Actions */}
                        <div className="mt-6 pt-5 border-t border-border/40 flex flex-col sm:flex-row gap-3">
                          <Button
                            onClick={async () => {
                              await handleSaveFinalized();
                              setViewMode("list");
                            }}
                            disabled={tagsLoading}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-widest h-11 flex-1 active-scale shadow-lg hover:shadow-emerald-500/20"
                          >
                            {isEditingExisting ? "💾 Update Database Record" : "💾 Confirm & Save to Neon Database"}
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => {
                              setGeneratedMetadata(null);
                              setSelectedFile(null);
                              setPreviewUrl(null);
                              setIsEditingExisting(false);
                              setEditingId(null);
                              setViewMode("list");
                            }}
                            disabled={tagsLoading}
                            className="border-red-500/30 text-red-400 hover:bg-red-950/20 font-black text-xs uppercase tracking-widest h-11 px-6 active-scale cursor-pointer"
                          >
                            {isEditingExisting ? "Cancel Edit" : "Cancel & Return"}
                          </Button>
                        </div>

                      </Card>
                    </div>
                  ) : (
                    <Card className="p-12 border-border bg-card flex flex-col justify-center items-center text-center h-full min-h-[380px]">
                      <div className="w-16 h-16 rounded-full bg-muted/40 border border-border flex items-center justify-center text-muted-foreground/60 mb-4 animate-bounce">
                        <FileImage className="w-8 h-8" />
                      </div>
                      <h4 className="font-black text-sm uppercase tracking-wider">Aesthetic Metadata Builder Workspace</h4>
                      <p className="text-xs text-muted-foreground mt-2 max-w-sm leading-relaxed">
                        Upload a high-resolution flat lay or lookbook photo on the left. The Google Gemini model will extract details, build e-commerce copy, and fetch real-time hashtags.
                      </p>
                    </Card>
                  )}
                </div>

              </div>
            </div>
          )}
        </div>
      )}

      {activeModule === "freelance-os" && (
        <div className="space-y-8 animate-fade-in text-foreground">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 border-b border-border/40 pb-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="outline" className="border-orange-500/20 bg-orange-500/5 text-orange-500 text-[9px] font-black uppercase tracking-widest px-2.5 py-0.5">
                  Freelance OS v1.0
                </Badge>
                <Badge variant="outline" className="border-green-500/20 bg-green-500/5 text-green-500 text-[9px] font-black uppercase tracking-widest px-2.5 py-0.5 animate-pulse">
                  Bidding Optimizers Active
                </Badge>
              </div>
              <h1 className="text-4xl font-black tracking-tighter flex items-center gap-3">
                <Terminal className="w-8 h-8 text-primary" /> FREELANCE AI OPERATING SYSTEM
              </h1>
              <p className="text-muted-foreground mt-1">
                Learn from successful proposals, deeply analyze client descriptions, and output high-converting bids.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 p-1 bg-muted/30 rounded-lg border border-border/40 select-none">
              {[
                { id: "generate", label: "Proposal Workspace" },
                { id: "history", label: "Bid Registry (CRUD)" },
                { id: "kb", label: "Knowledge Base" }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFreelanceTabMode(tab.id as any)}
                  className={`px-3 py-1.5 rounded-md text-[10px] font-bold uppercase transition-all cursor-pointer ${freelanceTabMode === tab.id
                    ? "bg-primary text-primary-foreground font-black scale-105"
                    : "bg-muted/10 text-muted-foreground hover:bg-muted/30"
                    }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sub-view: Proposal Workspace */}
          {freelanceTabMode === "generate" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Left Column: Form & Logs */}
              <div className="space-y-6">
                <Card className="p-6 border-border bg-card">
                  <h3 className="text-sm font-black uppercase tracking-wider mb-4 flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-primary" /> Input Job Parameters
                  </h3>
                  <form onSubmit={handleGenerateProposal} className="space-y-4">
                    <div className="space-y-1">
                      <Label>Job Description *</Label>
                      <textarea
                        value={freelanceJobDescription}
                        onChange={(e) => setFreelanceJobDescription(e.target.value)}
                        placeholder="Paste the full client job description here..."
                        className="w-full bg-black/40 border border-border rounded-xl p-3 text-xs leading-relaxed text-foreground min-h-[140px] focus:outline-none focus:ring-1 focus:ring-primary/40 resize-y"
                        required
                        disabled={freelanceLoading}
                        rows={6}
                      />
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="space-y-1">
                        <Label>Client Name (Optional)</Label>
                        <Input
                          value={freelanceClientName}
                          onChange={(e) => setFreelanceClientName(e.target.value)}
                          placeholder="e.g. John Doe"
                          className="bg-black/40 border-border text-xs"
                          disabled={freelanceLoading}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>Project Budget</Label>
                        <Input
                          value={freelanceBudget}
                          onChange={(e) => setFreelanceBudget(e.target.value)}
                          placeholder="e.g. $500 or $30/hr"
                          className="bg-black/40 border-border text-xs"
                          disabled={freelanceLoading}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>Platform</Label>
                        <select
                          value={freelancePlatform}
                          onChange={(e) => setFreelancePlatform(e.target.value)}
                          className="w-full h-10 rounded-lg border border-border bg-black/40 px-3 text-xs focus:outline-none text-foreground cursor-pointer"
                          disabled={freelanceLoading}
                        >
                          <option value="Upwork">Upwork</option>
                          <option value="Freelancer.com">Freelancer.com</option>
                          <option value="Fiverr">Fiverr</option>
                          <option value="Toptal">Toptal</option>
                          <option value="LinkedIn">LinkedIn</option>
                          <option value="Custom">Custom / Direct</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label>Job Attachments (Text/PDF/Image)</Label>
                      <Input
                        type="file"
                        onChange={(e) => setFreelanceAttachment(e.target.files?.[0] || null)}
                        className="bg-black/40 border-border text-xs cursor-pointer"
                        disabled={freelanceLoading}
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={freelanceLoading}
                      className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-black text-xs uppercase tracking-widest h-11 cursor-pointer"
                    >
                      {freelanceLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Orchestrating Pipeline...
                        </>
                      ) : (
                        "🚀 Generate Personalized Bid"
                      )}
                    </Button>
                  </form>
                </Card>

                {/* Pipeline Logs */}
                <Card className="p-5 border-border/80 bg-black/90 font-mono text-xs text-green-400 min-h-[180px] flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-center pb-2 border-b border-border/20 mb-3 text-muted-foreground">
                      <span className="flex items-center gap-2"><Activity className="w-4 h-4 text-green-400" /> Pipeline Console Logs</span>
                      <span className="text-[9px] uppercase font-bold">{freelanceLoading ? "Running..." : "Idle"}</span>
                    </div>
                    <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-2 custom-scrollbar">
                      {freelanceLogs.map((log, index) => {
                        const isError = log.includes("ERROR") || log.includes("❌");
                        const isSuccess = log.includes("SUCCESS") || log.includes("✅");
                        return (
                          <div
                            key={index}
                            className={`border-l pl-1.5 leading-normal ${
                              isError ? "border-red-500 text-red-400" : isSuccess ? "border-emerald-500 text-emerald-400" : "border-primary/40 text-green-400"
                            }`}
                          >
                            {log}
                          </div>
                        );
                      })}
                      {freelanceLogs.length === 0 && (
                        <div className="text-muted-foreground text-center py-8">
                          Enter job parameters above to begin the Freelance AI OS Pipeline execution.
                        </div>
                      )}
                      <div ref={freelanceLogEndRef} />
                    </div>
                  </div>
                </Card>
              </div>

              {/* Right Column: Generated Output & Scorecard */}
              <div className="space-y-6">
                {freelanceResult ? (
                  <Card className="p-6 border-border bg-card space-y-6">
                    {/* Score Card Header */}
                    <div className="flex justify-between items-center pb-4 border-b border-border/40">
                      <div>
                        <h3 className="text-sm font-black uppercase tracking-wider text-foreground">Generated Bidding Proposal</h3>
                        <span className="text-[10px] text-muted-foreground">Platform: {freelanceResult.proposal?.platform} · Budget: {freelanceResult.proposal?.budget}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <span className="text-[9px] font-black uppercase text-muted-foreground block leading-none">AI Score</span>
                          <span className="text-lg font-black text-primary">{freelanceResult.proposal?.score}/100</span>
                        </div>
                        <Badge className="bg-primary/20 border-primary/20 text-primary text-[10px] font-black">
                          {freelanceResult.proposal?.score >= 85 ? "EXCELLENT" : "GOOD"}
                        </Badge>
                      </div>
                    </div>

                    {/* Proposal Bid Text Output */}
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Humanized Bidding Copy (~100 words)</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            navigator.clipboard.writeText(freelanceResult.proposal?.optimizedProposal);
                            showToast.success("Bid proposal copied!");
                          }}
                          className="h-7 text-[10px] font-bold text-primary hover:text-primary/80 uppercase cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5 mr-1" /> Copy Bid
                        </Button>
                      </div>
                      <textarea
                        value={freelanceResult.proposal?.optimizedProposal}
                        onChange={(e) => {
                          const updatedText = e.target.value;
                          setFreelanceResult((prev: any) => ({
                            ...prev,
                            proposal: { ...prev.proposal, optimizedProposal: updatedText }
                          }));
                        }}
                        className="w-full bg-black/30 border border-border rounded-xl p-4 text-xs font-medium leading-relaxed text-foreground min-h-[140px] focus:outline-none focus:ring-1 focus:ring-primary/40 resize-y"
                        rows={6}
                      />
                      <div className="flex justify-between text-[10px] text-muted-foreground">
                        <span>Feel free to edit the text box above before copying.</span>
                        <span className="font-bold text-primary">
                          Words: {freelanceResult.proposal?.optimizedProposal?.trim().split(/\s+/).length || 0}
                        </span>
                      </div>
                    </div>

                    {/* Feedback Breakdown */}
                    <div className="grid grid-cols-3 gap-3 pt-2">
                      {[
                        { label: "Relevance", val: freelanceResult.scoringBreakdown?.relevance },
                        { label: "Human Tone", val: freelanceResult.scoringBreakdown?.humanTone },
                        { label: "Hook Strength", val: freelanceResult.scoringBreakdown?.hookStrength }
                      ].map((item) => (
                        <div key={item.label} className="p-3 rounded-xl bg-muted/15 border border-border/40 text-center animate-fade-in">
                          <span className="text-[9px] font-bold uppercase text-muted-foreground block">{item.label}</span>
                          <strong className="text-sm font-black text-foreground mt-0.5 block">{item.val || 0}%</strong>
                        </div>
                      ))}
                    </div>

                    {/* Requirement Analysis Detail */}
                    <div className="space-y-4 pt-4 border-t border-border/40">
                      <h4 className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Requirement Analysis</h4>
                      
                      <div className="grid grid-cols-2 gap-4 text-xs">
                        <div className="space-y-2">
                          <strong className="text-primary block text-[10px] uppercase font-black">Key Requirements</strong>
                          <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                            {freelanceResult.analysis?.keyRequirements?.map((reqStr: string, idx: number) => (
                              <li key={idx}>{reqStr}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="space-y-2">
                          <strong className="text-orange-500 block text-[10px] uppercase font-black">Client Worries</strong>
                          <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                            {freelanceResult.analysis?.clientWorries?.map((worry: string, idx: number) => (
                              <li key={idx}>{worry}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                      
                      <div className="space-y-1">
                        <strong className="text-foreground block text-[10px] uppercase font-black">AI Opening Hook</strong>
                        <p className="p-3 bg-black/20 rounded-lg border border-border/30 text-xs italic text-zinc-300">
                          "{freelanceResult.analysis?.hook}"
                        </p>
                      </div>
                    </div>

                    {/* Save Tweak Button */}
                    <Button
                      onClick={() => handleUpdateProposal({
                        id: freelanceResult.proposal.id,
                        optimizedProposal: freelanceResult.proposal.optimizedProposal
                      })}
                      className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-widest h-10 cursor-pointer"
                    >
                      💾 Update Finalized Proposal
                    </Button>
                  </Card>
                ) : (
                  <Card className="p-12 border-border bg-card flex flex-col justify-center items-center text-center h-full min-h-[380px]">
                    <div className="w-14 h-14 rounded-full bg-muted/40 border border-border flex items-center justify-center text-muted-foreground/60 mb-4 animate-pulse">
                      <Terminal className="w-7 h-7" />
                    </div>
                    <h4 className="font-black text-sm uppercase tracking-wider">Freelance AI OS Bidding Workspace</h4>
                    <p className="text-xs text-muted-foreground mt-2 max-w-sm leading-relaxed">
                      Upload a job description and click generate. Our engine will analyze keywords, pull matching portfolio context from your local database, draft, humanize, and score the bid proposal for you.
                    </p>
                  </Card>
                )}
              </div>
            </div>
          )}

          {/* Sub-view: Bid Registry History (CRUD) */}
          {freelanceTabMode === "history" && (
            <Card className="p-6 border-border bg-card">
              {freelanceEditingProposal ? (
                // Edit Proposal sub-form
                <div className="space-y-4 max-w-2xl">
                  <h3 className="text-sm font-black uppercase tracking-wider text-primary">Edit Saved Proposal Details</h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <Label>Client Name</Label>
                      <Input
                        value={freelanceEditingProposal.clientName || ""}
                        onChange={(e) => setFreelanceEditingProposal({ ...freelanceEditingProposal, clientName: e.target.value })}
                        className="bg-black/40 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Budget</Label>
                      <Input
                        value={freelanceEditingProposal.budget || ""}
                        onChange={(e) => setFreelanceEditingProposal({ ...freelanceEditingProposal, budget: e.target.value })}
                        className="bg-black/40 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Platform</Label>
                      <Input
                        value={freelanceEditingProposal.platform || ""}
                        onChange={(e) => setFreelanceEditingProposal({ ...freelanceEditingProposal, platform: e.target.value })}
                        className="bg-black/40 text-xs"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label>Proposal Bid Text</Label>
                    <textarea
                      value={freelanceEditingProposal.optimizedProposal || ""}
                      onChange={(e) => setFreelanceEditingProposal({ ...freelanceEditingProposal, optimizedProposal: e.target.value })}
                      className="w-full bg-black/40 border border-border rounded-xl p-3 text-xs leading-relaxed text-foreground min-h-[140px] focus:outline-none"
                      rows={6}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => handleUpdateProposal({
                        id: freelanceEditingProposal.id,
                        clientName: freelanceEditingProposal.clientName,
                        budget: freelanceEditingProposal.budget,
                        platform: freelanceEditingProposal.platform,
                        optimizedProposal: freelanceEditingProposal.optimizedProposal
                      })}
                      className="bg-emerald-600 hover:bg-emerald-500 font-bold text-xs uppercase cursor-pointer"
                    >
                      Save Changes
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setFreelanceEditingProposal(null)}
                      className="font-bold text-xs uppercase cursor-pointer"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                // Past proposal table list
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-black uppercase text-muted-foreground">{freelanceProposals.length} saved proposals in database</span>
                    <div className="relative max-w-xs w-full">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                      <Input
                        placeholder="Search history..."
                        className="pl-9 bg-black/40 border-border text-xs h-8"
                        value={freelanceSearchQuery}
                        onChange={(e) => setFreelanceSearchQuery(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-border bg-black/20">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-border bg-muted/10 text-muted-foreground uppercase font-black tracking-wider text-[9px]">
                          <th className="py-3 px-4">Client/Platform</th>
                          <th className="py-3 px-4">Budget</th>
                          <th className="py-3 px-4">Proposal Bid Text</th>
                          <th className="py-3 px-4 text-center">Score</th>
                          <th className="py-3 px-4 text-center">Won / Successful (KB)</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {freelanceProposals
                          .filter((p) =>
                            (p.clientName || "").toLowerCase().includes(freelanceSearchQuery.toLowerCase()) ||
                            (p.platform || "").toLowerCase().includes(freelanceSearchQuery.toLowerCase()) ||
                            (p.optimizedProposal || "").toLowerCase().includes(freelanceSearchQuery.toLowerCase())
                          )
                          .map((prop) => (
                            <tr key={prop.id} className="border-b border-border/40 hover:bg-muted/10 transition-colors">
                              <td className="py-3.5 px-4">
                                <div className="space-y-0.5">
                                  <strong className="text-foreground block text-sm">{prop.clientName || "Client"}</strong>
                                  <span className="text-[9px] text-muted-foreground uppercase">{prop.platform}</span>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 font-mono font-semibold text-zinc-300">{prop.budget || "N/A"}</td>
                              <td className="py-3.5 px-4 max-w-sm truncate text-zinc-400 font-medium italic">
                                "{prop.optimizedProposal}"
                              </td>
                              <td className="py-3.5 px-4 text-center font-bold text-primary">{prop.score}/100</td>
                              <td className="py-3.5 px-4 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleToggleProposalSuccess(prop)}
                                  className={`px-2.5 py-1 rounded text-[8px] font-black uppercase border tracking-wider transition-all select-none cursor-pointer ${
                                    prop.isSuccessful
                                      ? "bg-green-600/10 border-green-500 text-green-400"
                                      : "bg-muted/20 border-border text-muted-foreground hover:border-muted-foreground/60"
                                  }`}
                                  title="Toggling this feeds this winning bid into future proposals!"
                                >
                                  {prop.isSuccessful ? "★ YES (WON)" : "☆ NO"}
                                </button>
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <div className="flex justify-end gap-1.5">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => {
                                      setFreelanceEditingProposal(prop);
                                    }}
                                    className="h-8 w-8 text-primary hover:bg-primary/10"
                                    title="Edit details"
                                  >
                                    <Edit className="w-3.5 h-3.5" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleDeleteProposal(prop.id)}
                                    className="h-8 w-8 text-red-400 hover:bg-red-950/20"
                                    title="Delete from history"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        {freelanceProposals.length === 0 && (
                          <tr>
                            <td colSpan={6} className="py-8 text-center text-muted-foreground font-bold">
                              No freelance proposal history logged. Run your first proposal above!
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </Card>
          )}

          {/* Sub-view: Knowledge Base Reference Manager */}
          {freelanceTabMode === "kb" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Add KB Item Form */}
              <div className="lg:col-span-1">
                <Card className="p-6 border-border bg-card">
                  <h3 className="text-sm font-black uppercase tracking-wider mb-4 text-primary">Add Reference Portfolio Card</h3>
                  <form onSubmit={handleSaveKnowledge} className="space-y-4">
                    <div className="space-y-1">
                      <Label>Reference Title *</Label>
                      <Input
                        value={freelanceKbTitle}
                        onChange={(e) => setFreelanceKbTitle(e.target.value)}
                        placeholder="e.g. Next.js D2C Storefront Overhaul"
                        className="bg-black/40 text-xs"
                        required
                        disabled={freelanceLoading}
                      />
                    </div>
                    
                    <div className="space-y-1">
                      <Label>Category</Label>
                      <select
                        value={freelanceKbCategory}
                        onChange={(e) => setFreelanceKbCategory(e.target.value)}
                        className="w-full h-10 rounded-lg border border-border bg-black/40 px-3 text-xs focus:outline-none text-foreground cursor-pointer"
                        disabled={freelanceLoading}
                      >
                        <option value="portfolio">Portfolio / Case Study</option>
                        <option value="proposal_template">Template Snippet</option>
                        <option value="niche_experience">Niche Industry Knowledge</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <Label>Details / Content *</Label>
                      <textarea
                        value={freelanceKbContent}
                        onChange={(e) => setFreelanceKbContent(e.target.value)}
                        placeholder="Enter the case study description, bullet points, metrics, and details that the AI should cite..."
                        className="w-full bg-black/40 border border-border rounded-xl p-3 text-xs leading-relaxed text-foreground min-h-[140px] focus:outline-none resize-y"
                        required
                        disabled={freelanceLoading}
                        rows={6}
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={freelanceLoading}
                      className="w-full bg-primary hover:bg-primary/95 text-primary-foreground font-black text-xs uppercase tracking-widest h-10 cursor-pointer"
                    >
                      Add to Knowledge Base
                    </Button>
                  </form>
                </Card>
              </div>

              {/* KB List */}
              <div className="lg:col-span-2 space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-black uppercase tracking-wider text-foreground">Reference Guidelines Directory</h3>
                  <span className="text-xs text-muted-foreground">{freelanceKnowledgeList.length} references saved</span>
                </div>

                <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                  {freelanceKnowledgeList.map((entry) => (
                    <Card key={entry.id} className="p-4 border-border bg-black/10 hover:border-primary/20 transition-all flex justify-between items-start gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Badge className="bg-primary/10 border-primary/20 text-primary text-[8px] uppercase tracking-wider font-black">
                            {entry.category.replace("_", " ")}
                          </Badge>
                          <strong className="text-sm font-bold text-foreground">{entry.title}</strong>
                        </div>
                        <p className="text-xs text-zinc-300 leading-relaxed font-mono whitespace-pre-wrap">{entry.content}</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteKnowledge(entry.id)}
                        className="h-8 w-8 text-red-400 hover:bg-red-950/20 shrink-0 cursor-pointer"
                        title="Delete reference"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </Card>
                  ))}
                  {freelanceKnowledgeList.length === 0 && (
                    <div className="text-center py-12 text-muted-foreground border-2 border-dashed border-border/40 rounded-2xl">
                      <Globe className="w-8 h-8 mx-auto text-muted-foreground/40 mb-2" />
                      <p className="text-xs font-bold">Knowledge Base is Empty</p>
                      <p className="text-[10px] text-muted-foreground/80 mt-0.5">Add reference case studies or project templates on the left.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Department Detail Modal */}
      <Dialog open={!!selectedDeptDetail} onOpenChange={(open) => !open && setSelectedDeptDetail(null)}>
        <DialogContent className="bg-background border-border sm:max-w-[550px] font-sans text-foreground">
          {selectedDeptDetail && (() => {
            const IconComp = selectedDeptDetail.icon;

            // Get active task's plans if available
            let deliverables = "";
            let taskStatusText = "No active task running.";

            const activePlanDept = activeTask?.pendingPlans?.departments?.[selectedDeptDetail.key];
            const displayAvatar = activePlanDept?.assistantAvatar || selectedDeptDetail.avatar;
            const displayAssigneeName = activePlanDept?.assistantName || selectedDeptDetail.assignee;
            const displayAssigneeRole = activePlanDept?.assistantRole || selectedDeptDetail.role;

            if (activeTask) {
              deliverables = activePlanDept?.deliverables || activeTask.pendingPlans?.[selectedDeptDetail.key] || "";
              taskStatusText = `Task: ${activeTask.extractedVariables?.name || 'Streetwear collection'} (${activeTask.status})`;
            }

            return (
              <>
                <DialogHeader className="border-b border-border/40 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
                      <IconComp className="w-6 h-6" />
                    </div>
                    <div>
                      <DialogTitle className="text-lg font-black uppercase tracking-wider">
                        {selectedDeptDetail.name} Dossier
                      </DialogTitle>
                      <DialogDescription className="text-xs text-muted-foreground">
                        {taskStatusText}
                      </DialogDescription>
                    </div>
                  </div>
                </DialogHeader>

                <div className="space-y-5 py-4">
                  {/* Assignee Profile Card */}
                  <div className="flex items-center gap-4 p-4 rounded-xl bg-muted/20 border border-border/60">
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-2xl select-none">
                      {displayAvatar}
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block leading-none">
                        Active Assignee
                      </span>
                      <strong className="text-sm font-black text-foreground block">
                        {displayAssigneeName}
                      </strong>
                      <span className="text-xs text-primary font-bold block">
                        {displayAssigneeRole}
                      </span>
                    </div>
                    <Badge className="ml-auto bg-green-500/20 text-green-400 border-none font-bold uppercase tracking-widest text-[9px]">
                      Online
                    </Badge>
                  </div>

                  {/* Deliverables / Research details */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-primary block">
                      📝 Live Research & Deliverables
                    </label>
                    <div className="p-4 rounded-xl bg-black/60 border border-border/60 text-xs font-mono leading-relaxed text-zinc-300 whitespace-pre-wrap min-h-[120px] max-h-[220px] overflow-y-auto custom-scrollbar">
                      {deliverables ? (
                        deliverables
                      ) : (
                        <div className="text-muted-foreground italic py-12 text-center text-xs">
                          Run a collection launch prompt above to see real-time {selectedDeptDetail.name} outputs.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Standard System Prompts / Focus Rules */}
                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div className="p-3.5 rounded-xl bg-muted/10 border border-border/40">
                      <span className="text-[9px] font-bold uppercase text-muted-foreground block">Core Focus</span>
                      <strong className="text-foreground mt-0.5 block">{selectedDeptDetail.focus}</strong>
                    </div>
                    <div className="p-3.5 rounded-xl bg-muted/10 border border-border/40">
                      <span className="text-[9px] font-bold uppercase text-muted-foreground block">Target Metric</span>
                      <strong className="text-primary mt-0.5 block">{selectedDeptDetail.metric}</strong>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t border-border/40">
                  <Button
                    onClick={() => setSelectedDeptDetail(null)}
                    className="font-bold text-xs uppercase bg-primary text-primary-foreground px-6 h-10 cursor-pointer"
                  >
                    Close Dossier
                  </Button>
                </div>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* AI Settings & Prompt Strengthener Modal */}
      <Dialog open={showSettingsDialog} onOpenChange={setShowSettingsDialog}>
        <DialogContent className="bg-background border-border sm:max-w-[550px] font-sans text-foreground">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black tracking-tighter uppercase flex items-center gap-2">
              <Settings className="w-5 h-5 text-primary" /> AI Tweaks & Prompt Strengthener
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-1">
              Fine-tune the generative parameters, logging detail, and forcefully inject custom instructions into the copywriting engine.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-4">
            {/* Autopsy & 200% IQ Toggles */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl border border-border bg-black/20 space-y-1.5 flex flex-col justify-between">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Autopsy Mode</label>
                  <input
                    type="checkbox"
                    checked={settingAutopsy}
                    onChange={(e) => setSettingAutopsy(e.target.checked)}
                    className="w-4 h-4 accent-primary cursor-pointer"
                  />
                </div>
                <p className="text-[9px] text-muted-foreground leading-normal">Runs structural analysis of textures, fabric weights, trim, and colors.</p>
              </div>

              <div className="p-3.5 rounded-xl border border-border bg-black/20 space-y-1.5 flex flex-col justify-between">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">200% IQ Mode</label>
                  <input
                    type="checkbox"
                    checked={setting200Iq}
                    onChange={(e) => setSetting200Iq(e.target.checked)}
                    className="w-4 h-4 accent-primary cursor-pointer"
                  />
                </div>
                <p className="text-[9px] text-muted-foreground leading-normal">Enhances vocabulary, density, and layout complexity for premium styling copy.</p>
              </div>
            </div>

            {/* Exposed Logs, Kill Critical, 10 Think Toggles */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-xl border border-border bg-black/20 space-y-1.5 flex flex-col justify-between">
                <div className="flex justify-between items-center">
                  <label className="text-[9px] font-black uppercase tracking-wider text-muted-foreground">Exposed Logs</label>
                  <input
                    type="checkbox"
                    checked={settingExposedLogs}
                    onChange={(e) => setSettingExposedLogs(e.target.checked)}
                    className="w-3.5 h-3.5 accent-primary cursor-pointer"
                  />
                </div>
                <p className="text-[8px] text-muted-foreground leading-tight">Streams backend logs step-by-step to the workspace console.</p>
              </div>

              <div className="p-3 rounded-xl border border-border bg-black/20 space-y-1.5 flex flex-col justify-between">
                <div className="flex justify-between items-center">
                  <label className="text-[9px] font-black uppercase tracking-wider text-muted-foreground">Kill Critical</label>
                  <input
                    type="checkbox"
                    checked={settingKillCritical}
                    onChange={(e) => setSettingKillCritical(e.target.checked)}
                    className="w-3.5 h-3.5 accent-primary cursor-pointer"
                  />
                </div>
                <p className="text-[8px] text-muted-foreground leading-tight">Enforces strict file size filters and format schema gates.</p>
              </div>

              <div className="p-3 rounded-xl border border-border bg-black/20 space-y-1.5 flex flex-col justify-between">
                <div className="flex justify-between items-center">
                  <label className="text-[9px] font-black uppercase tracking-wider text-muted-foreground">10 Think Pts</label>
                  <input
                    type="checkbox"
                    checked={setting10ThinkPoints}
                    onChange={(e) => setSetting10ThinkPoints(e.target.checked)}
                    className="w-3.5 h-3.5 accent-primary cursor-pointer"
                  />
                </div>
                <p className="text-[8px] text-muted-foreground leading-tight">Instructs model to run 10 checks on marketing design elements.</p>
              </div>
            </div>

            {/* Custom Prompt Directive */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Force Custom Prompt Directive</label>
              <textarea
                placeholder="e.g. Focus on organic heavy cotton, describe visual drop-shoulder cuts, enforce gothic vocabulary..."
                value={settingCustomPrompt}
                onChange={(e) => setSettingCustomPrompt(e.target.value)}
                className="w-full bg-black/40 border border-border rounded-xl p-3 text-xs leading-relaxed text-foreground min-h-[90px] focus:outline-none focus:ring-1 focus:ring-primary/40 placeholder:text-muted-foreground/50"
                rows={3}
              />
              <p className="text-[9px] text-muted-foreground">This guideline is forcefully appended directly to the AI's core generative prompt instruction.</p>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-border/40">
            <Button
              variant="outline"
              onClick={() => setShowSettingsDialog(false)}
              className="font-bold text-xs uppercase h-10 px-5 cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveAiSettings}
              className="font-bold text-xs uppercase bg-primary hover:bg-primary/90 text-primary-foreground h-10 px-6 cursor-pointer"
            >
              Save AI Tweaks
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* AI Image Generator Modal */}
      <Dialog open={showImageGenModal} onOpenChange={setShowImageGenModal}>
        <DialogContent className="bg-background border-border sm:max-w-[700px] font-sans text-foreground max-h-[90vh] overflow-y-auto custom-scrollbar">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black tracking-tighter uppercase flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary animate-pulse" /> AI Design Generator
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-1">
              {selectedAssetForImageGen ? (
                <span>Generating design variations based on saved asset: <strong className="text-primary">"{selectedAssetForImageGen.title}"</strong></span>
              ) : (
                "Select design quantity to generate random streetwear flat lays using 25 custom prompts."
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Selected Asset Source Preview */}
            {selectedAssetForImageGen && (
              <div className="flex items-center gap-4 p-4 rounded-xl border border-primary/20 bg-primary/5 animate-fade-in">
                <div className="relative w-16 h-16 rounded-lg overflow-hidden border border-border/80 bg-black shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selectedAssetForImageGen.imageUrl}
                    alt={selectedAssetForImageGen.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[8px] font-black uppercase tracking-widest text-primary block">Source Design Asset</span>
                  <h4 className="text-sm font-bold text-foreground line-clamp-1">{selectedAssetForImageGen.title}</h4>
                  <p className="text-[10px] text-muted-foreground line-clamp-1">{selectedAssetForImageGen.description}</p>
                </div>
              </div>
            )}

            {/* Input Quantity & Generate Trigger */}
            <div className="flex items-end gap-4 p-4 rounded-xl border border-border bg-black/20">
              <div className="space-y-1.5 flex-1">
                <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">
                  Quantity of Designs (1 - 10)
                </label>
                <Input
                  type="number"
                  min={1}
                  max={10}
                  value={imageGenQuantity}
                  onChange={(e) => setImageGenQuantity(Number(e.target.value))}
                  className="bg-black/40 border border-border font-bold text-sm h-10"
                  disabled={isGeneratingImages}
                />
              </div>
              <Button
                onClick={handleTriggerImageGeneration}
                disabled={isGeneratingImages}
                className="bg-primary hover:bg-primary/95 text-primary-foreground font-black text-xs uppercase tracking-widest h-10 px-6 active-scale shrink-0"
              >
                {isGeneratingImages ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" /> Generating...
                  </>
                ) : (
                  "✨ Generate Designs"
                )}
              </Button>
            </div>

            {/* Loading Indicator */}
            {isGeneratingImages && (
              <div className="py-16 text-center space-y-3">
                <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto" />
                <p className="text-xs font-bold text-muted-foreground animate-pulse">
                  Prompting model & rendering streetwear designs in full HD...
                </p>
                <p className="text-[10px] text-muted-foreground/50">Auto-saving to item gallery when complete</p>
              </div>
            )}

            {/* ── Previously Saved Image Gallery (per-item) ──────────────── */}
            {!isGeneratingImages && selectedAssetForImageGen && selectedAssetForImageGen.imageUrls && selectedAssetForImageGen.imageUrls.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-green-500 inline-block" />
                    Saved Designs Gallery ({selectedAssetForImageGen.imageUrls.length})
                  </h4>
                  <span className="text-[9px] text-muted-foreground/50 italic">Auto-saved · unique to this item</span>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar">
                  {selectedAssetForImageGen.imageUrls.map((imgUrl: string, idx: number) => (
                    <div
                      key={idx}
                      className="relative w-28 h-20 rounded-lg overflow-hidden border border-border/60 bg-black flex-shrink-0 group/thumb cursor-pointer hover:border-primary/50 transition-all"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={imgUrl} alt={`Saved ${idx + 1}`} className="w-full h-full object-cover group-hover/thumb:scale-105 transition-all" />

                      {/* Premium Floating Actions Overlay */}
                      <div className="absolute inset-0 bg-black/45 opacity-0 group-hover/thumb:opacity-100 transition-all flex flex-col justify-between p-1.5">
                        <div className="flex justify-between items-center w-full">
                          <span className="bg-black/80 text-[7px] text-white font-black px-1 rounded">#{idx + 1}</span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteFromGeneratorGallery(imgUrl);
                            }}
                            className="p-1 rounded bg-red-600/90 hover:bg-red-500 text-white transition-all shadow-md"
                            title="Delete Image"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        </div>
                        <div className="flex gap-1 justify-center w-full">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleGenerateFromUrl(imgUrl);
                            }}
                            className="flex-1 py-1 rounded bg-primary text-primary-foreground font-black text-[7px] uppercase tracking-wider text-center hover:bg-primary/95 transition-all"
                          >
                            Select
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              window.open(imgUrl, "_blank");
                            }}
                            className="px-1.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-white font-black text-[7px] transition-all flex items-center justify-center"
                            title="View Full Image"
                          >
                            <Eye className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="border-t border-border/20 pt-1" />
              </div>
            )}

            {/* Output Image Grid — Newly Generated */}
            {!isGeneratingImages && generatedImagesList.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-primary flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3" />
                    New Designs ({generatedImagesList.length})
                  </h4>
                  {selectedAssetForImageGen && (
                    <span className="text-[9px] text-green-400 font-bold">✅ Auto-saved to item</span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {generatedImagesList.map((img, idx) => (
                    <Card key={idx} className="border border-border/80 bg-black/40 overflow-hidden flex flex-col justify-between group">
                      <div className="relative aspect-[16/9] w-full overflow-hidden bg-zinc-950 border-b border-border/40 group/img">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img.url}
                          alt={`AI generated ${idx + 1}`}
                          className="object-cover w-full h-full group-hover:scale-105 transition-all duration-500"
                        />

                        {/* Floating Action Overlay on Generated Images */}
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 transition-all duration-300 flex items-start justify-end p-2.5 gap-2">
                          <button
                            onClick={() => window.open(img.url, "_blank")}
                            className="w-8 h-8 rounded-lg bg-zinc-900/90 border border-border/50 flex items-center justify-center text-white hover:bg-zinc-800 hover:scale-105 transition-all"
                            title="View Fullscreen"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteFromGeneratorGallery(img.url)}
                            className="w-8 h-8 rounded-lg bg-red-600/95 border border-red-500/30 flex items-center justify-center text-white hover:bg-red-500 hover:scale-105 transition-all"
                            title="Delete Image"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {selectedAssetForImageGen && (
                          <span className="absolute top-2 left-2 bg-green-500/90 text-black text-[8px] font-black uppercase px-1.5 py-0.5 rounded-full tracking-wider">
                            Saved
                          </span>
                        )}
                      </div>

                      <div className="p-3.5 space-y-3 flex-1 flex flex-col justify-between">
                        <div className="space-y-1">
                          <span className="text-[8px] font-black uppercase tracking-wider text-muted-foreground/60 block">Prompt Directive</span>
                          <p className="text-[10px] font-mono leading-relaxed text-zinc-300 line-clamp-3">
                            {img.prompt}
                          </p>
                        </div>

                        <Button
                          onClick={() => handleGenerateFromUrl(img.url)}
                          className="w-full bg-primary/10 border border-primary/20 text-primary hover:bg-primary hover:text-primary-foreground font-black text-[10px] uppercase tracking-wider h-8 transition-all"
                        >
                          🎨 Select & Generate Copy
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Empty State */}
            {!isGeneratingImages && generatedImagesList.length === 0 && !(selectedAssetForImageGen?.imageUrls?.length > 0) && (
              <div className="py-12 text-center text-muted-foreground border-2 border-dashed border-border/40 rounded-2xl">
                <FileImage className="w-10 h-10 text-muted-foreground/40 mx-auto mb-2" />
                <p className="text-xs font-bold">No generated designs yet</p>
                <p className="text-[10px] text-muted-foreground/80 mt-1">Set a quantity above and trigger generation to start.</p>
              </div>
            )}
          </div>

          <div className="flex justify-end pt-4 border-t border-border/40">
            <Button
              variant="outline"
              onClick={() => setShowImageGenModal(false)}
              className="font-bold text-xs uppercase h-10 px-5 cursor-pointer"
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ══════════════════════════════════════════════════════════════
          ASSET VIEWER DIALOG — Full detail view with copy paste
          ══════════════════════════════════════════════════════════════ */}
      <Dialog open={!!viewingAsset} onOpenChange={(open) => { if (!open) setViewingAsset(null); }}>
        <DialogContent className="bg-background border-border sm:max-w-[820px] max-h-[92vh] overflow-y-auto custom-scrollbar font-sans text-foreground p-0">
          {viewingAsset && (() => {
            const allImages: string[] = viewingAsset.imageUrls && viewingAsset.imageUrls.length > 0
              ? viewingAsset.imageUrls
              : [viewingAsset.imageUrl].filter(Boolean);
            const activeImg = allImages[viewingImageIndex] || viewingAsset.imageUrl;

            const copyText = (text: string, label: string) => {
              navigator.clipboard.writeText(text);
              showToast.success(`${label} copied!`);
            };

            const handleRemoveImage = async (urlToRemove: string) => {
              setDeletingImageUrl(urlToRemove);
              try {
                const updated = await aiApi.removeTagImage(viewingAsset.id, urlToRemove);
                // Update viewingAsset in-place with new imageUrls
                const newImages = (updated.imageUrls || []);
                setViewingAsset({ ...viewingAsset, imageUrl: updated.imageUrl, imageUrls: newImages });
                // Reset index if out of bounds
                setViewingImageIndex((prev) => Math.min(prev, Math.max(newImages.length - 1, 0)));
                // Sync the registry list row
                setSavedTagsHistory((prev: any[]) =>
                  prev.map((item) => item.id === updated.id ? updated : item)
                );
                showToast.success("Image removed from gallery!");
              } catch (err: any) {
                console.error(err);
                showToast.error("Failed to remove image.");
              } finally {
                setDeletingImageUrl(null);
              }
            };

            const handleDownloadImage = async (url: string) => {
              try {
                showToast.info("Preparing image download...");
                const response = await fetch(url);
                const blob = await response.blob();
                const blobUrl = window.URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = blobUrl;
                const filename = `design-${viewingAsset.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()}.png`;
                link.download = filename;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.URL.revokeObjectURL(blobUrl);
                showToast.success("Image downloaded successfully!");
              } catch (err) {
                console.error("Download failed, opening in new tab:", err);
                window.open(url, "_blank");
                showToast.success("Opened image in new tab!");
              }
            };

            return (
              <div className="flex flex-col">

                {/* ── Header ─────────────────────────────── */}
                <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-border/40">
                  <div>
                    <span className="text-[9px] font-black uppercase tracking-widest text-primary block mb-1">Asset Dossier</span>
                    <h2 className="text-xl font-black tracking-tight leading-tight text-foreground">{viewingAsset.title}</h2>
                    <p className="text-[10px] text-muted-foreground mt-1">{new Date(viewingAsset.createdAt).toLocaleString()} · {allImages.length} image{allImages.length !== 1 ? "s" : ""}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="shrink-0 h-8 text-[10px] font-black uppercase tracking-wider"
                    onClick={() => copyText(
                      `TITLE: ${viewingAsset.title}\n\nDESCRIPTION:\n${viewingAsset.description}\n\nCAPTION:\n${viewingAsset.caption}\n\nTAGS:\n${viewingAsset.tags.join(", ")}\n\nHASHTAGS:\n${viewingAsset.hashtags.map((h: string) => `#${h}`).join(" ")}`,
                      "Full dossier"
                    )}
                  >
                    <Copy className="w-3 h-3 mr-1.5" /> Copy All
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-0">

                  {/* ── Left: Image Carousel ───────────────────────────── */}
                  <div className="p-6 border-r border-border/30 space-y-3">
                    {/* Main Image with loading overlay when deleting */}
                    <div className="relative aspect-square w-full rounded-2xl overflow-hidden border border-border/60 bg-black/60 group">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={activeImg}
                        alt={viewingAsset.title}
                        onLoad={() => setViewerImageLoading(false)}
                        onError={() => setViewerImageLoading(false)}
                        className={`w-full h-full object-cover transition-all duration-700 ${deletingImageUrl === activeImg ? "opacity-40 scale-95 blur-[1px]" :
                          viewerImageLoading ? "opacity-0" : "opacity-100"
                          }`}
                      />
                      {/* Image network loading skeleton */}
                      {viewerImageLoading && !deletingImageUrl && (
                        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/40">
                          {/* Shimmer skeleton */}
                          <div className="w-full h-full absolute inset-0 overflow-hidden">
                            <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.4s_infinite] bg-gradient-to-r from-transparent via-white/5 to-transparent" />
                          </div>
                          <div className="relative z-10 flex flex-col items-center gap-3">
                            <div className="w-12 h-12 rounded-2xl border border-border/30 bg-muted/20 flex items-center justify-center">
                              <Loader2 className="w-6 h-6 text-primary/60 animate-spin" />
                            </div>
                            <span className="text-[9px] text-muted-foreground font-black uppercase tracking-widest animate-pulse">Loading image...</span>
                          </div>
                        </div>
                      )}
                      {/* Deleting loading overlay */}
                      {deletingImageUrl === activeImg && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 z-20">
                          <Loader2 className="w-8 h-8 text-red-400 animate-spin mb-2" />
                          <span className="text-[10px] text-red-300 font-black uppercase tracking-wider">Deleting...</span>
                        </div>
                      )}
                      {/* Delete & View overlay on hover (hidden while deleting) */}
                      {!deletingImageUrl && (
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/35 transition-all duration-300 flex items-start justify-end p-3 gap-2">
                          <button
                            onClick={() => window.open(activeImg, "_blank")}
                            className="w-8 h-8 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-border/40 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-lg"
                            title="View Full Resolution"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleRemoveImage(activeImg)}
                            className="w-8 h-8 rounded-lg bg-red-600/90 hover:bg-red-500 border border-red-400/30 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-lg"
                            title="Remove this image from gallery"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                      {/* Nav arrows if multiple */}
                      {allImages.length > 1 && (
                        <>
                          <button
                            onClick={() => setViewingImageIndex((i) => (i - 1 + allImages.length) % allImages.length)}
                            className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/70 border border-border/40 flex items-center justify-center text-white hover:bg-black/90 transition-all opacity-0 group-hover:opacity-100"
                          >
                            ‹
                          </button>
                          <button
                            onClick={() => setViewingImageIndex((i) => (i + 1) % allImages.length)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/70 border border-border/40 flex items-center justify-center text-white hover:bg-black/90 transition-all opacity-0 group-hover:opacity-100"
                          >
                            ›
                          </button>
                          <span className="absolute bottom-2 right-2 bg-black/80 text-white text-[9px] font-black px-2 py-0.5 rounded-full">
                            {viewingImageIndex + 1} / {allImages.length}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Thumbnails Strip */}
                    {allImages.length > 1 && (
                      <div className="flex gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
                        {allImages.map((imgUrl, idx) => {
                          const isThisDeleting = deletingImageUrl === imgUrl;
                          return (
                            <div key={idx} className="relative group/thumb flex-shrink-0">
                              <button
                                onClick={() => !deletingImageUrl && setViewingImageIndex(idx)}
                                disabled={!!deletingImageUrl}
                                className={`relative w-12 h-12 rounded-lg overflow-hidden border block transition-all ${idx === viewingImageIndex ? "border-primary scale-105 shadow-md shadow-primary/20" : "border-border/40 hover:border-border"
                                  } ${isThisDeleting ? "opacity-40" : ""}`}
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={imgUrl} alt={`img ${idx + 1}`} className="w-full h-full object-cover" />
                                {/* Spinner overlay on the thumbnail being deleted */}
                                {isThisDeleting && (
                                  <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                                    <Loader2 className="w-3.5 h-3.5 text-red-400 animate-spin" />
                                  </div>
                                )}
                              </button>
                              {/* Delete icon on thumbnail hover */}
                              <button
                                onClick={() => handleRemoveImage(imgUrl)}
                                disabled={!!deletingImageUrl}
                                className={`absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-red-600 border border-red-400/50 flex items-center justify-center text-white transition-all z-10 hover:bg-red-500 ${deletingImageUrl ? "opacity-30 cursor-not-allowed" : "opacity-0 group-hover/thumb:opacity-100"
                                  }`}
                                title="Remove this image"
                              >
                                {isThisDeleting
                                  ? <Loader2 className="w-2 h-2 animate-spin" />
                                  : <Trash2 className="w-2 h-2" />
                                }
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Copy Image URL + Download + Delete Current Image */}
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 h-7 text-[9px] font-black uppercase tracking-wider"
                        disabled={!!deletingImageUrl}
                        onClick={() => copyText(activeImg, "Image URL")}
                      >
                        <Copy className="w-3 h-3 mr-1.5" /> Copy URL
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 h-7 text-[9px] font-black uppercase tracking-wider text-green-400 hover:bg-green-500/10 border-green-500/30"
                        disabled={!!deletingImageUrl}
                        onClick={() => handleDownloadImage(activeImg)}
                      >
                        <Download className="w-3 h-3 mr-1.5" /> Download
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!!deletingImageUrl}
                        className="h-7 text-[9px] font-black uppercase tracking-wider border-red-500/30 text-red-400 hover:bg-red-500/10 hover:text-red-300 disabled:opacity-50 disabled:cursor-not-allowed"
                        onClick={() => handleRemoveImage(activeImg)}
                      >
                        {deletingImageUrl === activeImg
                          ? <><Loader2 className="w-3 h-3 mr-1 animate-spin" /> Deleting...</>
                          : <><Trash2 className="w-3 h-3 mr-1" /> Delete</>
                        }
                      </Button>
                    </div>
                  </div>

                  {/* ── Right: Content Fields ──────────────────────────── */}
                  <div className="p-6 space-y-5 overflow-y-auto">

                    {/* Title */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Title</span>
                        <button
                          onClick={() => copyText(viewingAsset.title, "Title")}
                          className="text-[9px] text-primary hover:text-primary/80 font-black uppercase tracking-wider flex items-center gap-1 transition-colors"
                        >
                          <Copy className="w-2.5 h-2.5" /> Copy
                        </button>
                      </div>
                      <p className="text-sm font-bold text-foreground leading-snug bg-black/20 rounded-lg px-3 py-2 border border-border/30">
                        {viewingAsset.title}
                      </p>
                    </div>

                    {/* Description */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Description</span>
                        <button
                          onClick={() => copyText(viewingAsset.description, "Description")}
                          className="text-[9px] text-primary hover:text-primary/80 font-black uppercase tracking-wider flex items-center gap-1 transition-colors"
                        >
                          <Copy className="w-2.5 h-2.5" /> Copy
                        </button>
                      </div>
                      <p className="text-[11px] text-zinc-300 leading-relaxed italic bg-black/20 rounded-lg px-3 py-2 border border-border/30">
                        "{viewingAsset.description}"
                      </p>
                    </div>

                    {/* Caption */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Caption</span>
                        <button
                          onClick={() => copyText(viewingAsset.caption, "Caption")}
                          className="text-[9px] text-primary hover:text-primary/80 font-black uppercase tracking-wider flex items-center gap-1 transition-colors"
                        >
                          <Copy className="w-2.5 h-2.5" /> Copy
                        </button>
                      </div>
                      <p className="text-[11px] text-zinc-400 leading-relaxed font-mono bg-black/20 rounded-lg px-3 py-2 border border-border/30 whitespace-pre-wrap">
                        {viewingAsset.caption}
                      </p>
                    </div>

                    {/* Tags */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">
                          Aesthetic Tags <span className="text-primary/70">({viewingAsset.tags.length})</span>
                        </span>
                        <button
                          onClick={() => copyText(viewingAsset.tags.join(", "), "Tags")}
                          className="text-[9px] text-primary hover:text-primary/80 font-black uppercase tracking-wider flex items-center gap-1 transition-colors"
                        >
                          <Copy className="w-2.5 h-2.5" /> Copy
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5 bg-black/20 rounded-lg px-3 py-2.5 border border-border/30">
                        {viewingAsset.tags.map((tag: string) => (
                          <Badge
                            key={tag}
                            variant="outline"
                            className="text-[9px] font-bold uppercase tracking-wider border-border bg-muted/10 cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-colors"
                            onClick={() => copyText(tag, `Tag "${tag}"`)}
                          >
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {/* Hashtags */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">
                          Social Hashtags <span className="text-orange-400/70">({viewingAsset.hashtags.length})</span>
                        </span>
                        <button
                          onClick={() => copyText(viewingAsset.hashtags.map((h: string) => `#${h}`).join(" "), "Hashtags")}
                          className="text-[9px] text-primary hover:text-primary/80 font-black uppercase tracking-wider flex items-center gap-1 transition-colors"
                        >
                          <Copy className="w-2.5 h-2.5" /> Copy All
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5 bg-black/20 rounded-lg px-3 py-2.5 border border-border/30">
                        {viewingAsset.hashtags.map((tag: string) => (
                          <span
                            key={tag}
                            className="text-[10px] font-black text-orange-400 cursor-pointer hover:text-orange-300 transition-colors"
                            style={{ textTransform: "none" }}
                            onClick={() => copyText(`#${tag}`, `#${tag}`)}
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── Footer Actions ─────────────────────────────────── */}
                <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-border/40 bg-black/20">
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-[10px] font-black uppercase tracking-wider"
                      onClick={() => {
                        setSelectedAssetForImageGen(viewingAsset);
                        setShowImageGenModal(true);
                        setViewingAsset(null);
                      }}
                    >
                      <Sparkles className="w-3 h-3 mr-1.5 text-primary" /> Generate Images
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-[10px] font-black uppercase tracking-wider"
                      onClick={() => {
                        setGeneratedMetadata(viewingAsset);
                        setEditTitle(viewingAsset.title);
                        setEditCaption(viewingAsset.caption);
                        setEditDescription(viewingAsset.description);
                        setEditTags(viewingAsset.tags);
                        setSelectedHashtags(viewingAsset.hashtags);
                        setPreviewUrl(viewingAsset.imageUrl);
                        setSelectedFile(null);
                        setIsEditingExisting(true);
                        setEditingId(viewingAsset.id);
                        setSelectedAssetForImageGen(viewingAsset);
                        setViewMode("generate");
                        setViewingAsset(null);
                        showToast.success("Loaded into workspace!");
                      }}
                    >
                      <Edit className="w-3 h-3 mr-1.5 text-primary" /> Edit in Workspace
                    </Button>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 text-[10px] font-black uppercase tracking-wider"
                    onClick={() => setViewingAsset(null)}
                  >
                    Close
                  </Button>
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

    </div>
  );
}
