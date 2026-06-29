"use client";

import { useState } from "react";
import { Line } from "react-chartjs-2";
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
} from "chart.js";
import { Maximize2, X } from "lucide-react";

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend
);

interface EnlargeableLineChartProps {
    data: {
        labels: string[];
        datasets: {
            label: string;
            data: number[];
            borderColor: string;
            backgroundColor: string;
            tension: number;
            pointRadius: number;
        }[];
    };
    onPointClick?: (index: number, label: string, datasetIndex?: number) => void;
    extraTooltipData?: any[][];
    title: string;
    heightClass?: string;
}

export default function EnlargeableLineChart({ data, title, extraTooltipData, heightClass = "h-[380px]", onPointClick }: EnlargeableLineChartProps) {
    const [isModalOpen, setIsModalOpen] = useState(false);

    const toggleModal = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsModalOpen(!isModalOpen);
    };

    const maxValue = Math.max(...(data.datasets.flatMap(d => d.data).filter(n => typeof n === 'number')));
    const suggestedMax = maxValue + 2;

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        onClick: onPointClick ? (event: any, elements: any[]) => {
            if (elements.length === 0) return;
            const index = elements[0].index;
            const datasetIndex = elements[0].datasetIndex;
            const label = data.labels[index];
            onPointClick(index, label, datasetIndex);
        } : undefined,
        plugins: {
            legend: { position: "bottom" as const },
            tooltip: {
                callbacks: {
                    afterLabel: function (context: any) {
                        if (!extraTooltipData || !extraTooltipData[context.dataIndex]) return [];
                        const items = extraTooltipData[context.dataIndex];
                        if (items.length === 0) return [];

                        const datasetLabel = (context.dataset.label || "").toLowerCase();

                        // Filter items that match the current dataset status
                        const filteredNames = items.map((item: any) => {
                            if (!item) return null;
                            if (typeof item === "string") {
                                return item;
                            }
                            const itemStatus = (item.status || "").toLowerCase();
                            if (datasetLabel === "in storage") {
                                if (itemStatus === "in storage" || itemStatus === "storage") {
                                    return item.name;
                                }
                            } else if (itemStatus === datasetLabel) {
                                return item.name;
                            }
                            return null;
                        }).filter((name): name is string => name !== null);

                        if (filteredNames.length === 0) return [];

                        const limit = 5;
                        const displayNames = filteredNames.slice(0, limit);
                        const remainder = filteredNames.length - limit;

                        const lines = displayNames.map((name: string) => `• ${name}`);
                        if (remainder > 0) {
                            lines.push(`...and ${remainder} more`);
                        }
                        return lines;
                    }
                }
            }
        },
        scales: {
            y: {
                beginAtZero: true,
                suggestedMax: suggestedMax,
                ticks: {
                    stepSize: 1,
                    precision: 0
                }
            },
        },
    };

    const content = (
        <div className="relative h-full w-full flex flex-col">
            <div className="flex items-center justify-between mb-2">
                <div className="flex-1 text-center">
                    {!isModalOpen && <h3 className="text-lg font-semibold text-slate-900">{title}</h3>}
                </div>
                <div className="flex gap-2 z-10">
                    <button
                        onClick={toggleModal}
                        className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition"
                        title={isModalOpen ? "Close" : "Enlarge"}
                    >
                        {isModalOpen ? <X className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                    </button>
                </div>
            </div>

            <div className={`relative ${isModalOpen ? "flex-1 min-h-0" : heightClass}`}>
                <Line data={data} options={options} />
            </div>
        </div>
    );

    if (isModalOpen) {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-6">
                <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl h-[80vh] p-6 flex flex-col">
                    <h2 className="text-xl font-bold text-slate-900 mb-4">{title} Detail</h2>
                    {content}
                </div>
            </div>
        );
    }

    return <div className="h-full">{content}</div>;
}
