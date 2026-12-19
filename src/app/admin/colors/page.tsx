"use client";

import { useState, useEffect } from "react";
import { Plus, Search, Edit, Trash2, Loader2, Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { adminApi } from "@/lib/api";
import { showToast } from "@/lib/toast";

interface ColorStockRef {
  productId: string;
  quantity: number;
}

interface ColorItem {
  id: string;
  name: string;
  hexCode?: string | null;
  stocks?: ColorStockRef[];
  _count?: { stocks: number };
  createdAt?: string;
}

export default function MasterColorsPage() {
  const [colors, setColors] = useState<ColorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [editingColor, setEditingColor] = useState<ColorItem | null>(null);
  const [name, setName] = useState("");
  const [hexCode, setHexCode] = useState("#000000");
  const [search, setSearch] = useState("");

  const fetchColors = async () => {
    try {
      setLoading(true);
      const data = await adminApi.getColors();
      setColors(Array.isArray(data) ? data : []);
    } catch (err) {
      showToast.error("Failed to load colors", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchColors();
  }, []);

  const resetForm = () => {
    setEditingColor(null);
    setName("");
    setHexCode("#000000");
  };

  const openCreateDialog = () => {
    resetForm();
    setShowDialog(true);
  };

  const openEditDialog = (color: ColorItem) => {
    setEditingColor(color);
    setName(color.name);
    setHexCode(color.hexCode || "#000000");
    setShowDialog(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      showToast.error("Validation Error", "Color name is required.");
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        name: trimmedName,
        hexCode: hexCode.trim() || undefined,
      };

      if (editingColor) {
        await adminApi.updateColor(editingColor.id, payload);
        showToast.success("Color updated successfully!");
      } else {
        await adminApi.createColor(payload);
        showToast.success("Color created successfully!");
      }

      setShowDialog(false);
      resetForm();
      fetchColors();
    } catch (err: any) {
      showToast.error(
        err?.response?.data || (editingColor ? "Failed to update color" : "Failed to create color"),
        err
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (color: ColorItem) => {
    if (!confirm(`Are you sure you want to delete color "${color.name}"?`)) return;
    try {
      await adminApi.deleteColor(color.id);
      showToast.success(`Color "${color.name}" deleted successfully`);
      fetchColors();
    } catch (err: any) {
      showToast.error(err?.response?.data || "Failed to delete color", err);
    }
  };

  const filteredColors = colors.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.hexCode || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <p className="text-xs font-black uppercase tracking-widest text-primary mb-1">Master Data</p>
          <h1 className="text-3xl font-black tracking-tighter">COLOR MANAGEMENT</h1>
          <p className="text-muted-foreground">
            Manage master colors used across all products and stock variants.
          </p>
        </div>
        <Button onClick={openCreateDialog} className="bg-primary hover:bg-primary/90 font-bold h-12 px-6">
          <Plus className="w-5 h-5 mr-2" /> Add Color
        </Button>
      </div>

      <Card className="p-6 border-border bg-card">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6">
          <div className="relative flex-1 max-w-md w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search colors by name or hex..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 bg-muted/30 border-border"
            />
          </div>
          <Badge variant="outline" className="text-xs font-bold px-3 py-1">
            Total Colors: {colors.length}
          </Badge>
        </div>

        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <span className="font-semibold">Loading master colors...</span>
          </div>
        ) : filteredColors.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <Palette className="w-12 h-12 text-muted-foreground mx-auto" />
            <p className="text-muted-foreground font-medium">
              {search ? "No colors match your search." : "No master colors found. Add one to get started."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-border">
                  <TableHead className="font-bold">Color</TableHead>
                  <TableHead className="font-bold">Hex Code</TableHead>
                  <TableHead className="font-bold">Connected Products</TableHead>
                  <TableHead className="font-bold">Stock Entries</TableHead>
                  <TableHead className="font-bold text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredColors.map((color) => {
                  const stockCount = color._count?.stocks ?? color.stocks?.length ?? 0;
                  const productCount = new Set((color.stocks || []).map((s) => s.productId)).size;

                  return (
                    <TableRow key={color.id} className="border-border hover:bg-muted/50 transition-colors">
                      <TableCell className="font-bold">
                        <div className="flex items-center gap-3">
                          <span
                            className="w-6 h-6 rounded-full border border-border shadow-sm shrink-0"
                            style={{ backgroundColor: color.hexCode || "#000000" }}
                          />
                          <span>{color.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {color.hexCode || "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="font-bold text-xs">
                          {productCount} {productCount === 1 ? "Product" : "Products"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground font-medium">
                        {stockCount} {stockCount === 1 ? "variant" : "variants"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEditDialog(color)}
                            className="font-bold"
                          >
                            <Edit className="w-3.5 h-3.5 mr-1.5" /> Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDelete(color)}
                            className="font-bold"
                          >
                            <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Delete
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      <Dialog
        open={showDialog}
        onOpenChange={(open) => {
          setShowDialog(open);
          if (!open) resetForm();
        }}
      >
        <DialogContent className="sm:max-w-[420px] bg-background border-border">
          <DialogHeader>
            <DialogTitle className="text-xl font-black uppercase tracking-tight">
              {editingColor ? "Edit Color" : "Add New Color"}
            </DialogTitle>
            <DialogDescription>
              {editingColor
                ? `Update master color "${editingColor.name}". Changes automatically reflect on linked products.`
                : "Create a new master color to use across products."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-5 pt-2">
            <div className="space-y-2">
              <Label htmlFor="color-name" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                Color Name *
              </Label>
              <Input
                id="color-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Carbon Black"
                required
                className="bg-muted/30 border-border"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="color-hex" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                Hex Code
              </Label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  aria-label="Color Picker"
                  value={/^#[0-9A-Fa-f]{6}$/.test(hexCode) ? hexCode : "#000000"}
                  onChange={(e) => setHexCode(e.target.value.toUpperCase())}
                  className="w-11 h-10 rounded-lg border border-border bg-transparent cursor-pointer p-0.5 shrink-0"
                />
                <Input
                  id="color-hex"
                  type="text"
                  value={hexCode}
                  onChange={(e) => setHexCode(e.target.value)}
                  placeholder="#000000"
                  className="bg-muted/30 border-border font-mono"
                />
              </div>
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowDialog(false);
                  resetForm();
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="font-bold">
                {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {editingColor ? "Update Color" : "Create Color"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
