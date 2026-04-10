'use client';

import { ChevronLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function PageHeader({
  title,
  subtitle,
  backHref,
  onBack,
  actions,
}: {
  title: string;
  subtitle?: string;
  backHref?: string;
  onBack?: () => void;
  actions?: React.ReactNode;
}) {
  const router = useRouter();
  const [canGoBack, setCanGoBack] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setCanGoBack(window.history.length > 1);
  }, []);

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (canGoBack) {
      router.back();
    } else if (backHref) {
      router.push(backHref);
    }
  };

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        {(backHref || onBack) && (
          <button
            onClick={handleBack}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
            aria-label="Back"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}
        <div>
          <h1 className="text-2xl font-semibold text-[#FF9933]">{title}</h1>
          {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
