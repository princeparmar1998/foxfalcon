'use client';

import React, { useState } from 'react';
import { virtualTryOnApi } from '@/lib/api';

interface VirtualTryOnProps {
  isOpen: boolean;
  onClose: () => void;
  product: {
    id: string;
    title: string;
    description?: string;
    imageUrl: string;
    price: number;
  };
}

const PRESET_MODELS = [
  { id: 'm1', name: 'Female Model (Asian)', url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400' },
  { id: 'm2', name: 'Female Model (Indian)', url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=400' },
  { id: 'm3', name: 'Male Model (Casual)', url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400' },
  { id: 'm4', name: 'Male Model (Formal)', url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=400' },
];

export default function VirtualTryOnModal({ isOpen, onClose, product }: VirtualTryOnProps) {
  const [modelType, setModelType] = useState<'preset' | 'upload'>('preset');
  const [selectedPreset, setSelectedPreset] = useState<string>(PRESET_MODELS[0].url);
  const [uploadedPhoto, setUploadedPhoto] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadedPhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerateTryOn = async () => {
    setLoading(true);
    setError(null);
    setResultImage(null);

    const activeHumanImage = modelType === 'upload' ? uploadedPhoto : selectedPreset;

    try {
      const data = await virtualTryOnApi.generate({
        humanImage: activeHumanImage,
        dressTitle: product.title,
        dressDescription: product.description || '',
        dressImage: product.imageUrl,
        modelType: modelType,
      });

      if (data.success && data.resultImageUrl) {
        setResultImage(data.resultImageUrl);
      } else {
        setError(data.error || 'Virtual Try-On generation failed.');
      }
    } catch (err: any) {
      setError(err?.response?.data?.error || err?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl w-full max-w-4xl p-6 shadow-2xl relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white text-2xl font-bold bg-slate-800 w-10 h-10 rounded-full flex items-center justify-center transition"
        >
          ✕
        </button>

        {/* Modal Header */}
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary/10 border border-primary/30 rounded-full text-primary text-xs font-semibold uppercase tracking-wider mb-2">
            ✨ Powered by Google AI Studio
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight">AI Virtual Dressing Room</h2>
          <p className="text-slate-400 text-sm mt-1">
            Try <span className="text-primary font-semibold">{product.title}</span> on a studio model or upload your own photo!
          </p>
        </div>

        {/* Grid Layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* Left Column: Model Selection & Inputs */}
          <div className="space-y-4">

            {/* Model Source Tabs */}
            <div className="flex bg-slate-800/80 p-1 rounded-xl border border-slate-700">
              <button
                onClick={() => setModelType('preset')}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold transition ${
                  modelType === 'preset'
                    ? 'bg-purple-600 text-white shadow-lg'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Studio Models
              </button>
              <button
                onClick={() => setModelType('upload')}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold transition ${
                  modelType === 'upload'
                    ? 'bg-purple-600 text-white shadow-lg'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                📸 Upload My Photo
              </button>
            </div>

            {/* Preset Selection View */}
            {modelType === 'preset' ? (
              <div>
                <label className="text-xs text-slate-400 mb-2 block font-medium">Select Studio Model:</label>
                <div className="grid grid-cols-4 gap-2">
                  {PRESET_MODELS.map((model) => (
                    <div
                      key={model.id}
                      onClick={() => setSelectedPreset(model.url)}
                      className={`cursor-pointer rounded-xl overflow-hidden border-2 transition relative ${
                        selectedPreset === model.url ? 'border-purple-500 scale-95 shadow-purple-500/30 shadow-lg' : 'border-slate-800 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img src={model.url} alt={model.name} className="w-full h-24 object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              /* File Upload View */
              <div className="border-2 border-dashed border-slate-700 hover:border-purple-500/50 rounded-xl p-4 text-center transition bg-slate-800/30">
                {uploadedPhoto ? (
                  <div className="relative group">
                    <img src={uploadedPhoto} alt="Uploaded photo" className="w-full h-44 object-cover rounded-lg" />
                    <button
                      onClick={() => setUploadedPhoto(null)}
                      className="absolute top-2 right-2 bg-red-600/90 text-white text-xs px-2 py-1 rounded"
                    >
                      Change
                    </button>
                  </div>
                ) : (
                  <div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      id="user-photo-upload"
                      className="hidden"
                    />
                    <label htmlFor="user-photo-upload" className="cursor-pointer block">
                      <div className="text-3xl mb-1">📷</div>
                      <span className="text-sm font-medium text-slate-300">Click to upload your full photo</span>
                      <p className="text-xs text-slate-500 mt-1">For best results, use good lighting & clear standing pose.</p>
                    </label>
                  </div>
                )}
              </div>
            )}

            {/* Product Being Tried On */}
            <div className="flex items-center gap-3 bg-slate-800/50 p-3 rounded-xl border border-slate-700/60">
              <img src={product.imageUrl} alt={product.title} className="w-14 h-14 object-cover rounded-lg" />
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-semibold truncate text-white">{product.title}</h4>
                <p className="text-xs text-purple-400 font-bold">₹{product.price}</p>
              </div>
            </div>

            {/* Error Display */}
            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs">
                ⚠️ {error}
              </div>
            )}

            {/* Try On Button */}
            <button
              onClick={handleGenerateTryOn}
              disabled={loading || (modelType === 'upload' && !uploadedPhoto)}
              className="w-full py-3.5 px-4 bg-gradient-to-r from-neutral-900 via-primary to-neutral-900 hover:brightness-110 text-white font-bold rounded-xl shadow-lg shadow-primary/20 border border-primary/30 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Fitting Dress with Google AI...</span>
                </>
              ) : (
                <>
                  <span>✨ Generate AI Virtual Try-On</span>
                </>
              )}
            </button>
          </div>

          {/* Right Column: AI Output Display */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col items-center justify-center min-h-[320px] relative overflow-hidden">
            {loading ? (
              <div className="text-center space-y-3">
                <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                <p className="text-sm font-medium text-purple-300">Creating your virtual try-on...</p>
                <p className="text-xs text-slate-500">Google Imagen 3 API is processing texture & lighting</p>
              </div>
            ) : resultImage ? (
              <div className="w-full h-full flex flex-col items-center">
                <img
                  src={resultImage}
                  alt="Virtual Try-On Result"
                  className="w-full max-h-[420px] object-contain rounded-lg shadow-xl border border-purple-500/30"
                />
                <div className="mt-4 flex gap-2 w-full">
                  <a
                    href={resultImage}
                    download="virtual-try-on.jpg"
                    className="flex-1 text-center py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 transition"
                  >
                    ⬇️ Save Image
                  </a>
                  <button
                    onClick={() => alert(`Added ${product.title} to Cart!`)}
                    className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg shadow transition"
                  >
                    🛒 Buy This Dress (₹{product.price})
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center p-6">
                <div className="text-4xl mb-2">💃</div>
                <h4 className="text-sm font-semibold text-slate-300">Virtual Fitting Preview</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-xs">
                  Select a model or upload your photo, then click "Generate AI Virtual Try-On" to see how this dress looks!
                </p>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
