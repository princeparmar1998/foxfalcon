"use client";

import { useState, useEffect } from "react";
import { Plus, Search, Edit, Trash2, Loader2, Ruler } from "lucide-react";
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

interface SizeStockRef {
  productId: string;
  quantity: number;
}

interface SizeItem {
  id: string;
  name: string;
  stocks?: SizeStockRef[];
  _count?: { stocks: number };
  createdAt?: string;
}

export default function MasterSizesPage() {
  const [sizes, setSizes] = useState<SizeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [editingSize, setEditingSize] = useState<SizeItem | null>(null);
  const [name, setName] = useState("");
  const [search, setSearch] = useState("");

  const fetchSizes = async () => {
    try {
      setLoading(true);
      const data = await adminApi.getSizes();
      setSizes(Array.isArray(data) ? data : []);
    } catch (err) {
      showToast.error("Failed to load sizes", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSizes();
  }, []);

  const resetForm = () => {
    setEditingSize(null);
    setName("");
  };

  const openCreateDialog = () => {
    resetForm();
    setShowDialog(true);
  };

  const openEditDialog = (size: SizeItem) => {
    setEditingSize(size);
    setName(size.name);
    setShowDialog(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      showToast.error("Validation Error", "Size name is required.");
      return;
    }

    try {
      setSubmitting(true);
      const payload = { name: trimmedName };

      if (editingSize) {
        await adminApi.updateSize(editingSize.id, payload);
        showToast.success("Size updated successfully!");
      } else {
        await adminApi.createSize(payload);
        showToast.success("Size created successfully!");
      }

      setShowDialog(false);
      resetForm();
      fetchSizes();
    } catch (err: any) {
      showToast.error(
        err?.response?.data || (editingSize ? "Failed to update size" : "Failed to create size"),
        err
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (size: SizeItem) => {
    if (!confirm(`Are you sure you want to delete size "${size.name}"?`)) return;
    try {
      await adminApi.deleteSize(size.id);
      showToast.success(`Size "${size.name}" deleted successfully`);
      fetchSizes();
    } catch (err: any) {
      showToast.error(err?.response?.data || "Failed to delete size", err);
    }
  };

  const filteredSizes = sizes.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <p className="text-xs font-black uppercase tracking-widest text-primary mb-1">Master Data</p>
          <h1 className="text-3xl font-black tracking-tighter">SIZE MANAGEMENT</h1>
          <p className="text-muted-foreground">
            Manage master sizes used across all products and stock variants.
          </p>
        </div>
        <Button onClick={openCreateDialog} className="bg-primary hover:bg-primary/90 font-bold h-12 px-6">
          <Plus className="w-5 h-5 mr-2" /> Add Size
        </Button>
      </div>

      <Card className="p-6 border-border bg-card">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6">
          <div className="relative flex-1 max-w-md w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search sizes (e.g. S, M, L, XL)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 bg-muted/30 border-border"
            />
          </div>
          <Badge variant="outline" className="text-xs font-bold px-3 py-1">
            Total Sizes: {sizes.length}
          </Badge>
        </div>

        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <span className="font-semibold">Loading master sizes...</span>
          </div>
        ) : filteredSizes.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <Ruler className="w-12 h-12 text-muted-foreground mx-auto" />
            <p className="text-muted-foreground font-medium">
              {search ? "No sizes match your search." : "No master sizes found. Add one to get started."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-border">
                  <TableHead className="font-bold">Size Name</TableHead>
                  <TableHead className="font-bold">Connected Products</TableHead>
                  <TableHead className="font-bold">Stock Entries</TableHead>
                  <TableHead className="font-bold text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSizes.map((size) => {
                  const stockCount = size._count?.stocks ?? size.stocks?.length ?? 0;
                  const productCount = new Set((size.stocks || []).map((s) => s.productId)).size;

                  return (
                    <TableRow key={size.id} className="border-border hover:bg-muted/50 transition-colors">
                      <TableCell>
                        <Badge variant="outline" className="font-black text-sm px-3 py-1">
                          {size.name}
                        </Badge>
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
                            onClick={() => openEditDialog(size)}
                            className="font-bold"
                          >
                            <Edit className="w-3.5 h-3.5 mr-1.5" /> Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDelete(size)}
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
              {editingSize ? "Edit Size" : "Add New Size"}
            </DialogTitle>
            <DialogDescription>
              {editingSize
                ? `Update master size "${editingSize.name}". Changes automatically reflect on linked products.`
                : "Create a new master size to use across products."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-5 pt-2">
            <div className="space-y-2">
              <Label htmlFor="size-name" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                Size Name *
              </Label>
              <Input
                id="size-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. S, M, L, XL, 42"
                required
                className="bg-muted/30 border-border"
              />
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
                {editingSize ? "Update Size" : "Create Size"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
