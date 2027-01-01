"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Boxes,
  Check,
  ChevronDown,
  ChevronUp,
  Edit2,
  ImagePlus,
  Loader2,
  Package,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { showToast } from "@/lib/toast";
import { cn } from "@/lib/utils";

interface MasterColor {
  id: string;
  name: string;
  hexCode?: string | null;
}

interface MasterSize {
  id: string;
  name: string;
}

interface StudioGarmentOption {
  id: string;
  name: string;
  slug: string;
  category: string;
  gender: string;
  modelUrl: string;
  thumbnailUrl?: string | null;
}

interface StockGroupItemRow {
  id: string;
  colorId: string;
  sizeId: string;
  quantity: number;
  restockAlert: number;
  color: MasterColor;
  size: MasterSize;
}

interface StockGroupRecord {
  id: string;
  name: string;
  category: string;
  notes?: string | null;
  images?: string[];
  studioGarmentIds: string[];
  items: StockGroupItemRow[];
  products: Array<{ id: string; name: string; images?: string[]; price?: number | string }>;
  totalQuantity: number;
  colorCount: number;
  sizeCount: number;
  createdAt: string;
}

const CATEGORIES = [
  "T-Shirts",
  "Oversized Tees",
  "Hoodies",
  "Sweatshirts",
  "Henley",
  "Pants",
  "Lowers",
  "Joggers",
  "Co-ords",
  "Accessories",
];

function matrixKey(colorId: string, sizeId: string) {
  return `${colorId}::${sizeId}`;
}

export default function AdminStockPage() {
  const [groups, setGroups] = useState<StockGroupRecord[]>([]);
  const [colors, setColors] = useState<MasterColor[]>([]);
  const [sizes, setSizes] = useState<MasterSize[]>([]);
  const [studioGarments, setStudioGarments] = useState<StudioGarmentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [expandedGroupId, setExpandedGroupId] = useState<string | null>(null);
  const [savingItemId, setSavingItemId] = useState<string | null>(null);
  const [inlineDraft, setInlineDraft] = useState<Record<string, string>>({});

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<StockGroupRecord | null>(null);
  const [formName, setFormName] = useState("");
  const [formCategory, setFormCategory] = useState("T-Shirts");
  const [formNotes, setFormNotes] = useState("");
  const [selectedColorIds, setSelectedColorIds] = useState<string[]>([]);
  const [selectedSizeIds, setSelectedSizeIds] = useState<string[]>([]);
  const [formImages, setFormImages] = useState<string[]>([]);
  const [matrixQty, setMatrixQty] = useState<Record<string, string>>({});
  const [matrixAlert, setMatrixAlert] = useState("1");
  const [totalToDistribute, setTotalToDistribute] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/stock-groups", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load stock inventory");
      const data = await res.json();
      setGroups(data.groups || []);
      setColors(data.colors || []);
      setSizes(data.sizes || []);
      setStudioGarments(data.studioGarments || []);
    } catch (err) {
      showToast.error("Could not load stock batches", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingGroup(null);
    setFormName("");
    setFormCategory("T-Shirts");
    setFormNotes("");
    setSelectedColorIds([]);
    setSelectedSizeIds([]);
    setFormImages([]);
    setMatrixQty({});
    setMatrixAlert("1");
    setTotalToDistribute("");
    setModalOpen(true);
  };

  const openEditModal = (group: StockGroupRecord) => {
    setEditingGroup(group);
    setFormName(group.name);
    setFormCategory(group.category || "T-Shirts");
    setFormNotes(group.notes || "");
    const cIds = Array.from(new Set(group.items.map((i) => i.colorId)));
    const sIds = Array.from(new Set(group.items.map((i) => i.sizeId)));
    setSelectedColorIds(cIds);
    setSelectedSizeIds(sIds);
    setFormImages(Array.isArray(group.images) ? group.images : []);
    const qMap: Record<string, string> = {};
    for (const item of group.items) {
      qMap[matrixKey(item.colorId, item.sizeId)] = String(item.quantity);
    }
    setMatrixQty(qMap);
    setMatrixAlert(String(group.items[0]?.restockAlert ?? 1));
    setTotalToDistribute(String(group.totalQuantity || ""));
    setModalOpen(true);
  };

  const toggleId = (list: string[], id: string, setter: (next: string[]) => void) => {
    if (list.includes(id)) setter(list.filter((x) => x !== id));
    else setter([...list, id]);
  };

  const comboCount = selectedColorIds.length * selectedSizeIds.length;

  const matrixTotal = useMemo(() => {
    let total = 0;
    for (const cid of selectedColorIds) {
      for (const sid of selectedSizeIds) {
        total += Math.max(0, Math.floor(Number(matrixQty[matrixKey(cid, sid)] || 0)));
      }
    }
    return total;
  }, [selectedColorIds, selectedSizeIds, matrixQty]);

  const handleAutoDistribute = () => {
    if (comboCount === 0) {
      showToast.error("Select at least 1 color and 1 size first.");
      return;
    }
    const target = Math.max(0, Math.floor(Number(totalToDistribute) || 0));
    const base = Math.floor(target / comboCount);
    let rem = target % comboCount;
    const next: Record<string, string> = {};
    for (const cid of selectedColorIds) {
      for (const sid of selectedSizeIds) {
        const qty = base + (rem > 0 ? 1 : 0);
        if (rem > 0) rem--;
        next[matrixKey(cid, sid)] = String(qty);
      }
    }
    setMatrixQty(next);
    showToast.success(`Distributed ${target} pieces across ${comboCount} Color × Size variants.`);
  };

  const handleUploadStockImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingImages(true);
    try {
      const uploaded: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const fd = new FormData();
        fd.append("file", files[i]);
        const res = await fetch("/api/admin/products/upload", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok || !data.url) {
          throw new Error(data.error || `Failed to upload ${files[i].name}`);
        }
        uploaded.push(data.url);
      }
      setFormImages((prev) => Array.from(new Set([...prev, ...uploaded])));
      showToast.success(`Uploaded ${uploaded.length} image(s)`);
    } catch (err: any) {
      showToast.error(err?.message || "Image upload failed");
    } finally {
      setUploadingImages(false);
      if (imageInputRef.current) imageInputRef.current.value = "";
    }
  };

  const handleSaveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      showToast.error("Please enter a stock batch name.");
      return;
    }
    if (selectedColorIds.length === 0 || selectedSizeIds.length === 0) {
      showToast.error("Select at least 1 color and 1 size.");
      return;
    }

    const alertNum = Math.max(0, Math.floor(Number(matrixAlert) || 0));
    const items = selectedColorIds.flatMap((colorId) =>
      selectedSizeIds.map((sizeId) => ({
        colorId,
        sizeId,
        quantity: Math.max(0, Math.floor(Number(matrixQty[matrixKey(colorId, sizeId)] || 0))),
        restockAlert: alertNum,
      }))
    );

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/stock-groups", {
        method: editingGroup ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingGroup ? { id: editingGroup.id } : {}),
          name: formName.trim(),
          category: formCategory,
          notes: formNotes.trim(),
          images: formImages,
          items,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save stock batch");
      showToast.success(editingGroup ? "Stock batch updated" : "Stock batch created");
      setModalOpen(false);
      await loadData();
    } catch (err: any) {
      showToast.error(err?.message || "Failed to save stock batch");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteGroup = async (group: StockGroupRecord) => {
    if (!window.confirm(`Delete stock batch "${group.name}"?`)) return;
    try {
      const res = await fetch(`/api/admin/stock-groups?id=${encodeURIComponent(group.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete");
      showToast.success("Stock batch deleted");
      await loadData();
    } catch (err: any) {
      showToast.error(err?.message || "Delete failed");
    }
  };

  const handleInlineQtySave = async (item: StockGroupItemRow) => {
    const raw = inlineDraft[item.id];
    const nextQty = Math.max(0, Math.floor(Number(raw ?? item.quantity) || 0));
    setSavingItemId(item.id);
    try {
      const res = await fetch("/api/admin/stock-groups", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: item.id, quantity: nextQty }),
      });
      if (!res.ok) throw new Error("Update failed");
      showToast.success(`${item.color.name} / ${item.size.name} updated to ${nextQty}`);
      await loadData();
    } catch (err) {
      showToast.error("Could not update variant qty", err);
    } finally {
      setSavingItemId(null);
    }
  };

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.products.some((p) => p.name.toLowerCase().includes(q))
    );
  }, [groups, search]);

  const totalPiecesAll = groups.reduce((s, g) => s + g.totalQuantity, 0);
  const lowStockVariants = groups.reduce(
    (s, g) => s + g.items.filter((i) => i.quantity > 0 && i.quantity <= i.restockAlert).length,
    0
  );
  const soldOutVariants = groups.reduce(
    (s, g) => s + g.items.filter((i) => i.quantity === 0).length,
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
            <Boxes className="w-8 h-8 text-primary" />
            Stock Inventory
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Pehle blank garment stock create karo (any colors × sizes × quantity + linked 3D Studio models), phir Create Product me dropdown se select karo.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadData} disabled={loading}>
            <RefreshCw className={cn("w-4 h-4 mr-2", loading && "animate-spin")} />
            Refresh
          </Button>
          <Button onClick={openCreateModal}>
            <Plus className="w-4 h-4 mr-2" />
            Create Stock Batch
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Stock Batches</p>
          <p className="text-2xl font-black mt-1">{groups.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Total Pieces</p>
          <p className="text-2xl font-black mt-1">{totalPiecesAll}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-500">Low Stock Variants</p>
          <p className="text-2xl font-black mt-1 text-amber-500">{lowStockVariants}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-red-500">Sold Out Variants</p>
          <p className="text-2xl font-black mt-1 text-red-500">{soldOutVariants}</p>
        </Card>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search stock batch, category, or linked product..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Stock Batches List */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading stock batches...
        </div>
      ) : filteredGroups.length === 0 ? (
        <Card className="p-12 text-center space-y-3">
          <Boxes className="w-10 h-10 mx-auto text-muted-foreground" />
          <p className="font-bold text-lg">No stock batches yet</p>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Create your first dynamic stock batch (e.g. Oversized Tee, Lower, Pant, or Hoodie) with any number of colors, sizes, pieces, and Studio 3D models.
          </p>
          <Button onClick={openCreateModal}>
            <Plus className="w-4 h-4 mr-2" /> Create Stock Batch
          </Button>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredGroups.map((group) => {
            const isExpanded = expandedGroupId === group.id;
            const linkedGarments = studioGarments.filter((sg) =>
              (group.studioGarmentIds || []).includes(sg.id)
            );
            return (
              <Card key={group.id} className="overflow-hidden">
                <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-start gap-4 min-w-0">
                    {Array.isArray(group.images) && group.images.length > 0 ? (
                      <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-border shrink-0 bg-muted">
                        <img
                          src={group.images[0]}
                          alt={group.name}
                          className="w-full h-full object-cover"
                        />
                        {group.images.length > 1 && (
                          <span className="absolute bottom-1 right-1 bg-black/75 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                            +{group.images.length - 1}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="w-16 h-16 rounded-xl border border-dashed border-border shrink-0 bg-muted/40 flex items-center justify-center text-muted-foreground">
                        <ImagePlus className="w-5 h-5" />
                      </div>
                    )}
                    <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-black text-lg truncate">{group.name}</h3>
                      <Badge variant="secondary">{group.category}</Badge>
                      <Badge variant={group.totalQuantity > 0 ? "default" : "destructive"}>
                        {group.totalQuantity} pcs left
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {group.colorCount} Colors × {group.sizeCount} Sizes ({group.items.length} variants) •{" "}
                      {group.products.length} linked product(s) • {(group.images || []).length} image(s)
                    </p>
                    {group.products.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {group.products.map((p) => (
                          <Badge key={p.id} variant="outline" className="text-[11px] gap-1 border-primary/40 text-primary">
                            <Package className="w-3 h-3" /> {p.name}
                          </Badge>
                        ))}
                      </div>
                    )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {linkedGarments.length > 0 && (
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/admin/studio?stockGroupId=${group.id}`}>
                          <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                          Open in Studio
                        </Link>
                      </Button>
                    )}
                    <Button variant="outline" size="sm" onClick={() => openEditModal(group)}>
                      <Edit2 className="w-3.5 h-3.5 mr-1.5" /> Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setExpandedGroupId(isExpanded ? null : group.id)}
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className="w-4 h-4 mr-1" /> Hide Variants
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-4 h-4 mr-1" /> Manage Qty
                        </>
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-red-500 hover:text-red-600"
                      onClick={() => handleDeleteGroup(group)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-border bg-muted/20 p-4 overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-xs uppercase text-muted-foreground border-b border-border">
                          <th className="py-2 pr-4">Color</th>
                          <th className="py-2 pr-4">Size</th>
                          <th className="py-2 pr-4">Status</th>
                          <th className="py-2 pr-4">Quantity</th>
                          <th className="py-2 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {group.items.map((item) => {
                          const draftVal = inlineDraft[item.id] ?? String(item.quantity);
                          const isOut = item.quantity === 0;
                          const isLow = item.quantity > 0 && item.quantity <= item.restockAlert;
                          return (
                            <tr key={item.id} className="border-b border-border/50 last:border-0">
                              <td className="py-2 pr-4">
                                <span className="inline-flex items-center gap-2 font-medium">
                                  <span
                                    className="w-3.5 h-3.5 rounded-full border border-border"
                                    style={{ backgroundColor: item.color.hexCode || "#888" }}
                                  />
                                  {item.color.name}
                                </span>
                              </td>
                              <td className="py-2 pr-4 font-bold">{item.size.name}</td>
                              <td className="py-2 pr-4">
                                {isOut ? (
                                  <Badge variant="destructive" className="text-[10px]">Sold Out</Badge>
                                ) : isLow ? (
                                  <Badge className="bg-amber-500 text-black text-[10px]">Low</Badge>
                                ) : (
                                  <Badge variant="secondary" className="text-[10px]">In Stock</Badge>
                                )}
                              </td>
                              <td className="py-2 pr-4">
                                <Input
                                  type="number"
                                  min={0}
                                  value={draftVal}
                                  onChange={(e) =>
                                    setInlineDraft((prev) => ({
                                      ...prev,
                                      [item.id]: e.target.value,
                                    }))
                                  }
                                  className="w-24 h-8"
                                />
                              </td>
                              <td className="py-2 text-right">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8"
                                  disabled={savingItemId === item.id || draftVal === String(item.quantity)}
                                  onClick={() => handleInlineQtySave(item)}
                                >
                                  {savingItemId === item.id ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    "Save"
                                  )}
                                </Button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Stock Batch Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingGroup ? "Edit Stock Batch" : "Create Stock Batch"}</DialogTitle>
            <DialogDescription>
              Select any number of colors, sizes, and quantities, and upload stock reference images.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveGroup} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Batch Name *</Label>
                <Input
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Heavyweight Oversized Tee Lot 01"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Notes (Optional)</Label>
              <Input
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
                placeholder="e.g. 240 GSM French Terry, vendor ref, batch date"
              />
            </div>

            {/* Colors Multi-select */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Colors ({selectedColorIds.length} selected)</Label>
                <Link href="/admin/colors" className="text-xs text-primary hover:underline">
                  Manage Colors →
                </Link>
              </div>
              <div className="flex flex-wrap gap-2">
                {colors.map((c) => {
                  const active = selectedColorIds.includes(c.id);
                  return (
                    <button
                      type="button"
                      key={c.id}
                      onClick={() => toggleId(selectedColorIds, c.id, setSelectedColorIds)}
                      className={cn(
                        "inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all",
                        active
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background hover:bg-muted border-border"
                      )}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-black/20"
                        style={{ backgroundColor: c.hexCode || "#888" }}
                      />
                      {c.name}
                      {active && <Check className="w-3 h-3" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sizes Multi-select */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Sizes ({selectedSizeIds.length} selected)</Label>
                <Link href="/admin/sizes" className="text-xs text-primary hover:underline">
                  Manage Sizes →
                </Link>
              </div>
              <div className="flex flex-wrap gap-2">
                {sizes.map((s) => {
                  const active = selectedSizeIds.includes(s.id);
                  return (
                    <button
                      type="button"
                      key={s.id}
                      onClick={() => toggleId(selectedSizeIds, s.id, setSelectedSizeIds)}
                      className={cn(
                        "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all",
                        active
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background hover:bg-muted border-border"
                      )}
                    >
                      {s.name}
                      {active && <Check className="w-3 h-3" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dynamic Color x Size Matrix */}
            {comboCount > 0 && (
              <div className="space-y-3 rounded-xl border border-border p-4 bg-muted/20">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <p className="font-bold text-sm">
                      Quantity Matrix ({selectedColorIds.length} Colors × {selectedSizeIds.length} Sizes = {comboCount} variants)
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Current total: <span className="font-bold text-foreground">{matrixTotal} pcs</span>
                    </p>
                  </div>
                  <div className="flex items-end gap-2">
                    <div className="space-y-1">
                      <Label className="text-[11px]">Auto-distribute total</Label>
                      <Input
                        type="number"
                        min={0}
                        placeholder="e.g. 20"
                        value={totalToDistribute}
                        onChange={(e) => setTotalToDistribute(e.target.value)}
                        className="w-28 h-8"
                      />
                    </div>
                    <Button type="button" size="sm" variant="secondary" className="h-8" onClick={handleAutoDistribute}>
                      Split Equally
                    </Button>
                    <div className="space-y-1">
                      <Label className="text-[11px]">Low alert</Label>
                      <Input
                        type="number"
                        min={0}
                        value={matrixAlert}
                        onChange={(e) => setMatrixAlert(e.target.value)}
                        className="w-16 h-8"
                      />
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr>
                        <th className="text-left py-1.5 pr-3 text-muted-foreground">Color \ Size</th>
                        {selectedSizeIds.map((sid) => {
                          const s = sizes.find((x) => x.id === sid);
                          return (
                            <th key={sid} className="px-1.5 py-1.5 text-center font-bold">
                              {s?.name}
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {selectedColorIds.map((cid) => {
                        const c = colors.find((x) => x.id === cid);
                        return (
                          <tr key={cid} className="border-t border-border/50">
                            <td className="py-1.5 pr-3 font-medium whitespace-nowrap">
                              <span className="inline-flex items-center gap-1.5">
                                <span
                                  className="w-2.5 h-2.5 rounded-full border border-black/20"
                                  style={{ backgroundColor: c?.hexCode || "#888" }}
                                />
                                {c?.name}
                              </span>
                            </td>
                            {selectedSizeIds.map((sid) => {
                              const k = matrixKey(cid, sid);
                              return (
                                <td key={sid} className="px-1 py-1">
                                  <Input
                                    type="number"
                                    min={0}
                                    value={matrixQty[k] ?? "0"}
                                    onChange={(e) =>
                                      setMatrixQty((prev) => ({ ...prev, [k]: e.target.value }))
                                    }
                                    className="w-16 h-8 text-center mx-auto"
                                  />
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Stock Images Uploader */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label>Stock Images ({formImages.length} uploaded)</Label>
                <div>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleUploadStockImages}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={uploadingImages}
                    onClick={() => imageInputRef.current?.click()}
                  >
                    {uploadingImages ? (
                      <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5 mr-1.5" />
                    )}
                    Upload Images
                  </Button>
                </div>
              </div>

              <div
                onClick={() => !uploadingImages && imageInputRef.current?.click()}
                className="cursor-pointer rounded-xl border-2 border-dashed border-border hover:border-primary/60 bg-muted/20 p-5 text-center transition-colors"
              >
                {uploadingImages ? (
                  <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin text-primary" /> Uploading images...
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1.5 text-muted-foreground">
                    <ImagePlus className="w-6 h-6 text-primary" />
                    <p className="text-xs font-semibold text-foreground">Click to upload stock garment images</p>
                    <p className="text-[11px]">PNG, JPG, WebP — multiple files supported</p>
                  </div>
                )}
              </div>

              {formImages.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 pt-1">
                  {formImages.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="relative group aspect-square rounded-lg overflow-hidden border border-border bg-muted"
                    >
                      <img src={url} alt={`Stock ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setFormImages((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/75 text-white flex items-center justify-center opacity-90 hover:bg-red-600 transition-colors"
                        aria-label="Remove image"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {editingGroup ? "Save Changes" : "Create Stock Batch"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
