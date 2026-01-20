"use client";

import { useState } from "react";
import { MousePointerClick, ChevronUp, GripHorizontal } from "lucide-react";

interface FlippableKpiSectionProps {
    title: string;
    subtitle?: string;
    children: React.ReactNode;
    variant?: "dark" | "orange";
}

export default function FlippableKpiSection({
    title,
    subtitle = "(Click to reveal)",
    children,
    variant = "dark",
}: FlippableKpiSectionProps) {
    const [isFlipped, setIsFlipped] = useState(false);

    // Styles based on variant
    const styles = {
        dark: {
            card: "border-blue-600 bg-white text-blue-900 shadow-xl shadow-blue-600/20",
            text: "text-blue-900",
            sub: "text-blue-600",
            border: "border-blue-600",
            bg: "bg-blue-50/50",
        },
        orange: {
            card: "border-orange-500 bg-white text-orange-900 shadow-xl shadow-orange-500/20",
            text: "text-orange-900",
            sub: "text-orange-600",
            border: "border-orange-500",
            bg: "bg-orange-50/50",
        },
    };

    const currentStyle = styles[variant];

    // We use a fixed min-height to ensure the banner looks substantial
    // and approximates the height of the single-row KPI cards.
    // Adjusted to h-[120px] to accommodate slight sub-pixel variance in content height.
    const containerHeightClass = isFlipped ? "h-auto" : "h-[120px]";

    return (
        <div
            className={`relative w-full perspective-[2000px] group z-10 my-4 transition-all duration-500 ${containerHeightClass}`}
        >
            <div
                className={`
            relative w-full h-full transition-all duration-700
            transform-style-3d
        `}
                style={{
                    transformStyle: "preserve-3d",
                    transform: isFlipped ? "rotateX(180deg)" : "rotateX(0deg)",
                }}
            >
                {/* === FRONT FACE (Banner) === */}
                <div
                    onClick={() => setIsFlipped(true)}
                    className={`
            absolute inset-0 w-full h-[120px]
            cursor-pointer rounded-2xl border-2
            flex flex-col items-center justify-center gap-2
            backface-hidden hover:scale-[1.01] transition-transform
            ${currentStyle.card} ${currentStyle.border} ${currentStyle.bg}
          `}
                    style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}
                >
                    <div className="p-4 flex flex-col items-center">
                        <h3 className={`text-2xl font-bold ${currentStyle.text}`}>{title}</h3>
                        <p className={`text-sm font-medium ${currentStyle.sub} flex items-center gap-2 animate-pulse`}>
                            <MousePointerClick className="w-4 h-4" /> {subtitle}
                        </p>
                    </div>
                </div>

                {/* === BACK FACE (KPI Grid) === */}
                <div
                    className={`
            relative w-full
            rounded-2xl
            backface-hidden
            ${isFlipped ? "pointer-events-auto" : "pointer-events-none"}
          `}
                    style={{
                        backfaceVisibility: "hidden",
                        WebkitBackfaceVisibility: "hidden",
                        transform: "rotateX(180deg)",
                    }}
                >
                    {/* Content Wrapper */}
                    <div className="relative">
                        {children}

                        {/* Flip Back Button (Tiny centered button at bottom or top) */}
                        <div className="flex justify-center mt-2">
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setIsFlipped(false);
                                }}
                                className={`
                        flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider
                        border shadow-sm hover:shadow-md transition-all
                        ${variant === 'dark' ? 'bg-blue-100 text-blue-700 border-blue-200' : 'bg-orange-100 text-orange-700 border-orange-200'}
                    `}
                            >
                                <ChevronUp className="w-3 h-3" /> Hide Modules
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
