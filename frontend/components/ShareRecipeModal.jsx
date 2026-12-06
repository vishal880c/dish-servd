"use client";

import React, { useState } from "react";
import {
  Share2,
  Copy,
  Check,
  MessageCircle,
  Twitter,
  Facebook,
  Mail,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";

export default function ShareRecipeModal({ recipe, trigger }) {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!recipe) return null;

  const currentUrl =
    typeof window !== "undefined"
      ? window.location.href
      : `https://dish-servd.com/recipe?cook=${encodeURIComponent(recipe.title || "")}`;

  const shareTitle = `🍳 Check out this delicious ${recipe.title} recipe on Dish-Servd!`;
  const shareText = `${shareTitle}\n\nCook it here: ${currentUrl}`;

  const handleNativeShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: recipe.title,
          text: shareTitle,
          url: currentUrl,
        });
        toast.success("Shared successfully!");
        return;
      } catch (err) {
        if (err.name !== "AbortError") {
          setIsOpen(true);
        }
      }
    } else {
      setIsOpen(true);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(currentUrl);
    setCopied(true);
    toast.success("Link copied to clipboard!");
    setTimeout(() => setCopied(false), 2500);
  };

  const shareToWhatsApp = () => {
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
    window.open(url, "_blank");
  };

  const shareToTwitter = () => {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareTitle)}&url=${encodeURIComponent(currentUrl)}`;
    window.open(url, "_blank");
  };

  const shareToFacebook = () => {
    const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(currentUrl)}`;
    window.open(url, "_blank");
  };

  const shareToEmail = () => {
    const subject = encodeURIComponent(`Recipe: ${recipe.title}`);
    const body = encodeURIComponent(shareText);
    window.open(`mailto:?subject=${subject}&body=${body}`);
  };

  return (
    <>
      <div onClick={handleNativeShare} className="inline-block">
        {trigger || (
          <Button
            variant="outline"
            className="border-2 border-stone-900 hover:bg-stone-100 gap-1.5 sm:gap-2 text-xs sm:text-sm px-3 sm:px-4"
          >
            <Share2 className="w-4 h-4" /> Share
          </Button>
        )}
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-md p-6 bg-white rounded-2xl border-2 border-stone-200 shadow-xl">
          <DialogTitle className="text-2xl font-bold text-stone-900 mb-1 flex items-center gap-2">
            <Share2 className="w-5 h-5 text-orange-600" /> Share Recipe
          </DialogTitle>
          <p className="text-stone-500 text-sm mb-6 font-light">
            Share &quot;{recipe.title}&quot; with friends and family
          </p>

          {/* Social Icons Grid */}
          <div className="grid grid-cols-4 gap-3 mb-6">
            <button
              onClick={shareToWhatsApp}
              className="flex flex-col items-center gap-2 p-3 rounded-xl border border-stone-200 hover:border-green-500 hover:bg-green-50/50 transition-colors group"
            >
              <div className="w-10 h-10 rounded-full bg-green-500 text-white flex items-center justify-center shadow-xs">
                <MessageCircle className="w-5 h-5 fill-white" />
              </div>
              <span className="text-xs font-medium text-stone-700">WhatsApp</span>
            </button>

            <button
              onClick={shareToTwitter}
              className="flex flex-col items-center gap-2 p-3 rounded-xl border border-stone-200 hover:border-stone-800 hover:bg-stone-50 transition-colors group"
            >
              <div className="w-10 h-10 rounded-full bg-stone-900 text-white flex items-center justify-center shadow-xs">
                <Twitter className="w-5 h-5 fill-white" />
              </div>
              <span className="text-xs font-medium text-stone-700">X / Twitter</span>
            </button>

            <button
              onClick={shareToFacebook}
              className="flex flex-col items-center gap-2 p-3 rounded-xl border border-stone-200 hover:border-blue-500 hover:bg-blue-50/50 transition-colors group"
            >
              <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-xs">
                <Facebook className="w-5 h-5 fill-white" />
              </div>
              <span className="text-xs font-medium text-stone-700">Facebook</span>
            </button>

            <button
              onClick={shareToEmail}
              className="flex flex-col items-center gap-2 p-3 rounded-xl border border-stone-200 hover:border-orange-500 hover:bg-orange-50/50 transition-colors group"
            >
              <div className="w-10 h-10 rounded-full bg-orange-600 text-white flex items-center justify-center shadow-xs">
                <Mail className="w-5 h-5" />
              </div>
              <span className="text-xs font-medium text-stone-700">Email</span>
            </button>
          </div>

          {/* Copy Link Input */}
          <div className="flex items-center gap-2 p-1.5 pl-3 border-2 border-stone-200 rounded-xl bg-stone-50">
            <span className="text-xs text-stone-500 truncate flex-1 font-mono">
              {currentUrl}
            </span>
            <Button
              size="sm"
              onClick={handleCopyLink}
              className={`shrink-0 gap-1.5 ${
                copied
                  ? "bg-green-600 text-white hover:bg-green-700"
                  : "bg-orange-600 text-white hover:bg-orange-700"
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" /> Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Copy Link
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
