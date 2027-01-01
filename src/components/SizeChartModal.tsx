"use client";

import { useEffect } from "react";
import { X, Ruler } from "lucide-react";

interface SizeChartModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SizeChartModal({ isOpen, onClose }: SizeChartModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Size Guide"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150"
    >
      <div className="bg-background rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-auto">
        {/* Header */}
        <div className="sticky top-0 bg-background border-b border-border/40 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Ruler className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-bold">Size Guide</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-full transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Disclaimer */}
          <div className="bg-primary/10 border border-primary/20 rounded-xl p-4">
            <p className="text-sm text-primary font-semibold">
              💡 Indian Body Type Reference
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Measurements are in inches. Choose based on your chest size for best fit.
            </p>
          </div>

          {/* Tops Size Chart */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider mb-3">Tops (T-Shirts, Hoodies, Crewnecks)</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-muted/50">
                    <th className="border border-border/40 px-3 py-2 text-left font-semibold">Size</th>
                    <th className="border border-border/40 px-3 py-2 text-center font-semibold">Chest (inches)</th>
                    <th className="border border-border/40 px-3 py-2 text-center font-semibold">Length (inches)</th>
                    <th className="border border-border/40 px-3 py-2 text-center font-semibold">Body Type</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-border/40 px-3 py-2 font-bold">S</td>
                    <td className="border border-border/40 px-3 py-2 text-center">36-38</td>
                    <td className="border border-border/40 px-3 py-2 text-center">26</td>
                    <td className="border border-border/40 px-3 py-2 text-center text-xs">Slim / 5'5"-5'7"</td>
                  </tr>
                  <tr className="bg-muted/30">
                    <td className="border border-border/40 px-3 py-2 font-bold">M</td>
                    <td className="border border-border/40 px-3 py-2 text-center">38-40</td>
                    <td className="border border-border/40 px-3 py-2 text-center">27</td>
                    <td className="border border-border/40 px-3 py-2 text-center text-xs">Regular / 5'7"-5'9"</td>
                  </tr>
                  <tr>
                    <td className="border border-border/40 px-3 py-2 font-bold">L</td>
                    <td className="border border-border/40 px-3 py-2 text-center">40-42</td>
                    <td className="border border-border/40 px-3 py-2 text-center">28</td>
                    <td className="border border-border/40 px-3 py-2 text-center text-xs">Regular / 5'9"-5'11"</td>
                  </tr>
                  <tr className="bg-muted/30">
                    <td className="border border-border/40 px-3 py-2 font-bold">XL</td>
                    <td className="border border-border/40 px-3 py-2 text-center">42-44</td>
                    <td className="border border-border/40 px-3 py-2 text-center">29</td>
                    <td className="border border-border/40 px-3 py-2 text-center text-xs">Athletic / 5'11"-6'1"</td>
                  </tr>
                  <tr>
                    <td className="border border-border/40 px-3 py-2 font-bold">XXL</td>
                    <td className="border border-border/40 px-3 py-2 text-center">44-46</td>
                    <td className="border border-border/40 px-3 py-2 text-center">30</td>
                    <td className="border border-border/40 px-3 py-2 text-center text-xs">Broad / 6'1"-6'3"</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* How to Measure */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider mb-3">How to Measure</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="bg-muted/50 rounded-lg p-3">
                <p className="font-semibold mb-1">Chest:</p>
                <p className="text-muted-foreground">Measure around the fullest part of your chest, keeping the tape parallel to the ground.</p>
              </div>
              <div className="bg-muted/50 rounded-lg p-3">
                <p className="font-semibold mb-1">Length:</p>
                <p className="text-muted-foreground">Measure from the highest point of your shoulder down to your desired length.</p>
              </div>
            </div>
          </div>

          {/* Bottoms Size Chart */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider mb-3">Bottoms (Pants, Shorts)</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-muted/50">
                    <th className="border border-border/40 px-3 py-2 text-left font-semibold">Size</th>
                    <th className="border border-border/40 px-3 py-2 text-center font-semibold">Waist (inches)</th>
                    <th className="border border-border/40 px-3 py-2 text-center font-semibold">Body Type</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-border/40 px-3 py-2 font-bold">28</td>
                    <td className="border border-border/40 px-3 py-2 text-center">28-29</td>
                    <td className="border border-border/40 px-3 py-2 text-center text-xs">Slim / 5'5"-5'7"</td>
                  </tr>
                  <tr className="bg-muted/30">
                    <td className="border border-border/40 px-3 py-2 font-bold">30</td>
                    <td className="border border-border/40 px-3 py-2 text-center">30-31</td>
                    <td className="border border-border/40 px-3 py-2 text-center text-xs">Regular / 5'7"-5'9"</td>
                  </tr>
                  <tr>
                    <td className="border border-border/40 px-3 py-2 font-bold">32</td>
                    <td className="border border-border/40 px-3 py-2 text-center">32-33</td>
                    <td className="border border-border/40 px-3 py-2 text-center text-xs">Regular / 5'9"-5'11"</td>
                  </tr>
                  <tr className="bg-muted/30">
                    <td className="border border-border/40 px-3 py-2 font-bold">34</td>
                    <td className="border border-border/40 px-3 py-2 text-center">34-35</td>
                    <td className="border border-border/40 px-3 py-2 text-center text-xs">Athletic / 5'11"-6'1"</td>
                  </tr>
                  <tr>
                    <td className="border border-border/40 px-3 py-2 font-bold">36</td>
                    <td className="border border-border/40 px-3 py-2 text-center">36-37</td>
                    <td className="border border-border/40 px-3 py-2 text-center text-xs">Broad / 6'1"-6'3"</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Note */}
          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4">
            <p className="text-xs text-yellow-600 dark:text-yellow-500 font-semibold">
              ⚠️ Note: Our garments are designed with a relaxed, dropped-shoulder fit. If you prefer a tighter fit, consider sizing down.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-background border-t border-border/40 px-6 py-4">
          <button
            onClick={onClose}
            className="w-full py-2.5 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 transition-colors"
          >
            Got it, thanks!
          </button>
        </div>
      </div>
    </div>
  );
}
