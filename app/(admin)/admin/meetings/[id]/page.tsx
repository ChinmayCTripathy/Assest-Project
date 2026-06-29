"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import PageHeader from "@/app/components/PageHeader";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import ReactMarkdown from "react-markdown";
import jsPDF from "jspdf";
import {
  Video,
  Calendar,
  Users,
  MessageSquare,
  FileText,
  Download,
  Loader2,
  RefreshCw,
  ArrowLeft,
  ChevronRight,
  UserCheck,
  Trash2
} from "lucide-react";

type Segment = {
  start: number;
  end: number;
  speaker: string;
  speakerName?: string;
  text: string;
};

type Meeting = {
  id: string;
  title: string;
  conductedAt: string;
  participants: string[];
  audioFileName: string;
  transcriptSegments: Segment[];
  speakerMap: Record<string, string>;
  summary: string;
  mom: string;
  status: "uploaded" | "transcribing" | "transcribed" | "summarized";
  createdAt?: string;
  updatedAt?: string;
};

export default function MeetingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params);

  const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");

  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [speakerMapping, setSpeakerMapping] = useState<Record<string, string>>({});
  const [error, setError] = useState("");

  const getHeaders = () => {
    const role = sessionStorage.getItem("userRole") || localStorage.getItem("userRole");
    const token = sessionStorage.getItem("token") || localStorage.getItem("token");
    const email = sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail") || "";
    return {
      "ngrok-skip-browser-warning": "true",
      ...(role ? { "x-user-role": role } : {}),
      ...(token ? { "Authorization": `Bearer ${token}` } : {}),
      ...(email ? { "x-user-email": email } : {})
    };
  };

  const loadMeeting = async () => {
    try {
      const res = await fetch(`${base}/meetings/${id}`, {
        headers: getHeaders()
      });
      if (!res.ok) throw new Error("Failed to load meeting details");
      const data = await res.json();
      setMeeting(data);
      if (data.speakerMap) {
        setSpeakerMapping(data.speakerMap);
      }
    } catch (err: any) {
      setError(err.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMeeting();
  }, [id]);

  const handleTranscribe = async () => {
    setActionLoading(true);
    setError("");
    try {
      const res = await fetch(`${base}/meetings/${id}/transcribe`, {
        method: "POST",
        headers: getHeaders()
      });
      if (!res.ok) throw new Error("Failed to start transcription");
      const data = await res.json();
      setMeeting(data);
    } catch (err: any) {
      setError(err.message || "Failed to transcribe");
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveSpeakers = async () => {
    setActionLoading(true);
    setError("");
    try {
      const res = await fetch(`${base}/meetings/${id}/speakers`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getHeaders()
        },
        body: JSON.stringify({ speakerMap: speakerMapping })
      });
      if (!res.ok) throw new Error("Failed to update speaker mapping");
      const data = await res.json();
      setMeeting(data);
    } catch (err: any) {
      setError(err.message || "Failed to save speakers");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this meeting? This action cannot be undone.")) return;
    try {
      const res = await fetch(`${base}/meetings/${id}`, {
        method: "DELETE",
        headers: getHeaders()
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to delete meeting");
      }
      router.push("/admin/meetings");
    } catch (err: any) {
      setError(err.message || "Failed to delete meeting");
    }
  };

  const handleSummarize = async () => {
    setActionLoading(true);
    setError("");
    try {
      const res = await fetch(`${base}/meetings/${id}/summarize`, {
        method: "POST",
        headers: getHeaders()
      });
      if (!res.ok) throw new Error("Failed to generate summary and MOM");
      const data = await res.json();
      setMeeting(data);
    } catch (err: any) {
      setError(err.message || "Failed to summarize");
    } finally {
      setActionLoading(false);
    }
  };

  const downloadPDF = () => {
    if (!meeting) return;
    const doc = new jsPDF();
    
    const pageHeight = doc.internal.pageSize.getHeight();
    const marginX = 14;
    const maxY = pageHeight - 15;
    let nextY = 20;

    const checkPageOverflow = (neededHeight: number) => {
      if (nextY + neededHeight > maxY) {
        doc.addPage();
        nextY = 20;
      }
    };

    // Title
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(20);
    doc.text(meeting.title, marginX, nextY);
    nextY += 8;
    
    // Conducted At
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(11);
    doc.text(`Date Conducted: ${new Date(meeting.conductedAt).toLocaleString()}`, marginX, nextY);
    nextY += 6;

    // Participants
    doc.text(`Participants: ${meeting.participants.join(", ")}`, marginX, nextY);
    nextY += 6;
    
    // Separator line
    doc.setLineWidth(0.5);
    doc.line(marginX, nextY, 196, nextY);
    nextY += 8;
    
    // Executive Summary Header
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(14);
    doc.text("Executive Summary", marginX, nextY);
    nextY += 6;
    
    // Executive Summary Content
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(11);
    const splitSummary = doc.splitTextToSize(meeting.summary, 182);
    for (let j = 0; j < splitSummary.length; j++) {
      checkPageOverflow(6);
      doc.text(splitSummary[j], marginX, nextY);
      nextY += 6;
    }
    
    nextY += 6; // Space before MOM
    
    // MOM Header
    checkPageOverflow(10);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(14);
    doc.text("Minutes of Meeting (MOM)", marginX, nextY);
    nextY += 8;

    // MOM Content (Parsed from Markdown)
    const lines = meeting.mom.split("\n");
    for (let i = 0; i < lines.length; i++) {
      let line = lines[i].trim();
      if (!line) {
        nextY += 4; // empty line spacing
        continue;
      }

      if (line.startsWith("###")) {
        const text = line.replace(/^###\s*/, "").replace(/\*\*/g, "");
        checkPageOverflow(10);
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(12);
        doc.text(text, marginX, nextY);
        nextY += 7;
      } else if (line.startsWith("##")) {
        const text = line.replace(/^##\s*/, "").replace(/\*\*/g, "");
        checkPageOverflow(12);
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(13);
        doc.text(text, marginX, nextY);
        nextY += 8;
      } else if (line.startsWith("#")) {
        const text = line.replace(/^#\s*/, "").replace(/\*\*/g, "");
        checkPageOverflow(14);
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(14);
        doc.text(text, marginX, nextY);
        nextY += 9;
      } else if (line.startsWith("-") || line.startsWith("*")) {
        // Bullet point
        let text = line.replace(/^[-*]\s*/, "");
        
        // Handle inline bolding like **bold text**: remaining text
        const boldMatch = text.match(/^\*\*(.*?)\*\*(.*)/);
        if (boldMatch) {
          const boldPart = boldMatch[1].replace(/\*\*/g, "");
          const normalPart = boldMatch[2].replace(/\*\*/g, "");
          
          checkPageOverflow(8);
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(10);
          doc.text("• ", marginX + 4, nextY);
          
          const bulletWidth = doc.getTextWidth("• ");
          doc.text(boldPart, marginX + 4 + bulletWidth, nextY);
          
          const boldWidth = doc.getTextWidth(boldPart);
          
          doc.setFont("Helvetica", "normal");
          const availableWidth = 182 - 4 - bulletWidth - boldWidth;
          const splitNormal = doc.splitTextToSize(normalPart, availableWidth);
          
          if (splitNormal.length > 0) {
            doc.text(splitNormal[0], marginX + 4 + bulletWidth + boldWidth, nextY);
            nextY += 6;
            
            for (let j = 1; j < splitNormal.length; j++) {
              checkPageOverflow(6);
              doc.text(splitNormal[j], marginX + 4 + bulletWidth + boldWidth, nextY);
              nextY += 6;
            }
          } else {
            nextY += 6;
          }
        } else {
          // Standard bullet point
          checkPageOverflow(8);
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(10);
          doc.text("• ", marginX + 4, nextY);
          
          const bulletWidth = doc.getTextWidth("• ");
          const cleanText = text.replace(/\*\*/g, "");
          const splitText = doc.splitTextToSize(cleanText, 182 - 4 - bulletWidth);
          
          for (let j = 0; j < splitText.length; j++) {
            if (j > 0) checkPageOverflow(6);
            doc.text(splitText[j], marginX + 4 + bulletWidth, nextY);
            nextY += 6;
          }
        }
      } else {
        // Standard text line
        let text = line;
        const boldMatch = text.match(/^\*\*(.*?)\*\*(.*)/);
        if (boldMatch) {
          const boldPart = boldMatch[1].replace(/\*\*/g, "");
          const normalPart = boldMatch[2].replace(/\*\*/g, "");
          
          checkPageOverflow(8);
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(10);
          doc.text(boldPart, marginX, nextY);
          
          const boldWidth = doc.getTextWidth(boldPart);
          doc.setFont("Helvetica", "normal");
          const splitNormal = doc.splitTextToSize(normalPart, 182 - boldWidth);
          
          if (splitNormal.length > 0) {
            doc.text(splitNormal[0], marginX + boldWidth, nextY);
            nextY += 6;
            for (let j = 1; j < splitNormal.length; j++) {
              checkPageOverflow(6);
              doc.text(splitNormal[j], marginX, nextY);
              nextY += 6;
            }
          } else {
            nextY += 6;
          }
        } else {
          checkPageOverflow(8);
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(10);
          const cleanText = text.replace(/\*\*/g, "");
          const splitText = doc.splitTextToSize(cleanText, 182);
          for (let j = 0; j < splitText.length; j++) {
            if (j > 0) checkPageOverflow(6);
            doc.text(splitText[j], marginX, nextY);
            nextY += 6;
          }
        }
      }
    }
    
    doc.save(`${meeting.id}-MOM.pdf`);
  };

  const getUniqueSpeakers = () => {
    if (!meeting || !meeting.transcriptSegments) return [];
    const speakers = meeting.transcriptSegments.map(s => s.speaker);
    return Array.from(new Set(speakers));
  };

  const getSpeakerColor = (speaker: string) => {
    const hash = speaker.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const colors = [
      "bg-indigo-100 text-indigo-700 border-indigo-200",
      "bg-emerald-100 text-emerald-700 border-emerald-200",
      "bg-sky-100 text-sky-700 border-sky-200",
      "bg-purple-100 text-purple-700 border-purple-200",
      "bg-amber-100 text-amber-700 border-amber-200"
    ];
    return colors[hash % colors.length];
  };

  const getSpeakerAvatarLabel = (name: string) => {
    if (!name) return "";
    if (name.startsWith("SPEAKER_")) {
      const num = name.split("_")[1] || "";
      return `SPK ${num}`;
    }
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) {
      return parts[0].length <= 5 ? parts[0] : parts[0].substring(0, 3).toUpperCase();
    }
    return parts.map(p => p[0]).join("").toUpperCase();
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-40 text-slate-500 gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
        <p className="text-sm font-medium">Loading meeting details...</p>
      </div>
    );
  }

  if (!meeting) {
    return (
      <div className="space-y-4">
        <button onClick={() => router.back()} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
          <ArrowLeft className="h-4 w-4" /> Back to meetings
        </button>
        <Card className="p-6 text-center text-slate-500">
          Meeting details not found.
        </Card>
      </div>
    );
  }

  const uniqueSpeakers = getUniqueSpeakers();
  const hasSpeakersMapped = uniqueSpeakers.length === 0 || (
    meeting &&
    meeting.speakerMap &&
    Object.keys(meeting.speakerMap).length > 0 &&
    uniqueSpeakers.every(spk => meeting.speakerMap && meeting.speakerMap[spk] && meeting.speakerMap[spk] !== "")
  );

  return (
    <div className="space-y-6">
      {/* Header and Back Button */}
      <div className="flex flex-col gap-4">
        <button
          onClick={() => router.push("/admin/meetings")}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-700 transition w-fit"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Meetings
        </button>

        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <PageHeader
            title={meeting.title}
            subtitle={`Conducted: ${new Date(meeting.conductedAt).toLocaleString()}`}
          />
          <div className="flex flex-wrap gap-2 items-center">
            <Badge label={meeting.status} tone={meeting.status === "summarized" ? "success" : meeting.status === "transcribed" ? "info" : "neutral"} />
            {(() => {
              const role = (sessionStorage.getItem("userRole") || localStorage.getItem("userRole") || "").toLowerCase();
              if (role === "admin" || role === "super-admin" || role === "superadmin") {
                return (
                  <button
                    onClick={handleDelete}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 text-rose-600 bg-rose-50/20 hover:bg-rose-50 px-3 py-2 text-xs font-semibold shadow-sm transition"
                    title="Delete Meeting"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete Meeting
                  </button>
                );
              }
              return null;
            })()}
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 p-4 text-sm font-medium text-rose-600 shadow-sm">
          {error}
        </div>
      )}

      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Side: Transcript & Speaker Mapping */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Speaker Mapping Card */}
          {meeting.status !== "uploaded" && meeting.status !== "transcribing" && uniqueSpeakers.length > 0 && (
            <Card className="p-5 border border-slate-100 bg-gradient-to-r from-slate-50 to-indigo-50/20">
              <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-indigo-600" />
                Speaker Mapping & Identification
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                {uniqueSpeakers.map((speaker) => (
                  <div key={speaker} className="flex items-center justify-between gap-3 bg-white p-2.5 rounded-lg border border-slate-200/60 shadow-sm">
                    <span className={`px-2 py-0.5 rounded-md text-xs font-bold border ${getSpeakerColor(speaker)}`}>
                      {speaker}
                    </span>
                    <select
                      value={speakerMapping[speaker] || ""}
                      onChange={(e) => setSpeakerMapping({
                        ...speakerMapping,
                        [speaker]: e.target.value
                      })}
                      className="text-xs font-medium bg-transparent border border-slate-200 rounded px-2 py-1 outline-none focus:border-indigo-500"
                    >
                      <option value="">Identify speaker...</option>
                      {(meeting.participants || []).map((p, idx) => (
                        <option key={idx} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
              <button
                onClick={handleSaveSpeakers}
                disabled={actionLoading}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 transition"
              >
                {actionLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Confirm Speakers
              </button>
            </Card>
          )}

          {/* Transcript Panel */}
          <Card className="p-6 h-[600px] flex flex-col">
            <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-indigo-600" />
              Conversation Transcript
            </h3>

            <div className="flex-1 overflow-y-auto pr-2 space-y-4">
              {meeting.status === "uploaded" ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-4">
                  <div className="rounded-full bg-slate-100 p-4">
                    <RefreshCw className="h-8 w-8 text-slate-400" />
                  </div>
                  <div className="text-center max-w-xs">
                    <p className="text-sm font-semibold text-slate-700">Audio uploaded successfully</p>
                    <p className="text-xs text-slate-400 mt-1">Click Transcribe on the right panel to kick off the AI transcription and diarization pipeline.</p>
                  </div>
                </div>
              ) : meeting.status === "transcribing" || actionLoading ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-4">
                  <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                  <div className="text-center max-w-xs">
                    <p className="text-sm font-semibold text-slate-700">AI Transcribing...</p>
                    <p className="text-xs text-slate-400 mt-1">Parsing conversation segments and mapping unique voices. This might take a few moments.</p>
                  </div>
                </div>
              ) : (!meeting.transcriptSegments || meeting.transcriptSegments.length === 0) ? (
                <div className="h-full flex items-center justify-center text-slate-400 italic text-sm">
                  Transcript is empty.
                </div>
              ) : (
                <div className="space-y-4 relative before:absolute before:inset-y-0 before:left-7 before:w-0.5 before:bg-slate-100">
                  {(meeting.transcriptSegments || []).map((seg, idx) => {
                    const speakerLabel = seg.speakerName || seg.speaker;
                    const speakerBadgeColor = getSpeakerColor(seg.speaker);
                    return (
                      <div key={idx} className="flex gap-4 relative group">
                        {/* Speaker Initials Icon */}
                        <div className={`z-10 h-14 w-14 rounded-full flex flex-col items-center justify-center text-[10px] font-bold border shadow-sm shrink-0 bg-white ${speakerBadgeColor}`}>
                          <span>{getSpeakerAvatarLabel(speakerLabel)}</span>
                          <span className="text-[8px] font-normal opacity-70">
                            {Number(seg.start).toFixed(1)}s
                          </span>
                        </div>

                        {/* Speech Bubble */}
                        <div className="flex-1 bg-slate-50 hover:bg-slate-100/70 border border-slate-100 p-3 rounded-2xl relative transition duration-150">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-extrabold text-slate-900">
                              {speakerLabel}
                            </span>
                            <span className="text-[10px] text-slate-400 font-semibold bg-white px-2 py-0.5 rounded-full border border-slate-100">
                              {Number(seg.start).toFixed(1)}s – {Number(seg.end).toFixed(1)}s
                            </span>
                          </div>
                          <p className="text-sm text-slate-700 leading-relaxed font-normal">
                            {seg.text}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Right Side: AI Actions & Results */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Steps Control Card */}
          <Card className="p-6">
            <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <RefreshCw className="h-4 w-4 text-indigo-600" />
              AI Controls
            </h3>
            
            <div className="space-y-4">
              {/* Step 1: Transcribe */}
              <div className="flex items-start gap-4">
                <div className={`rounded-full p-2 ${meeting.status !== "uploaded" ? "bg-indigo-100 text-indigo-600" : "bg-slate-100 text-slate-400"}`}>
                  <MessageSquare className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-semibold text-slate-900">Diarize & Transcribe</h4>
                  <p className="text-xs text-slate-500 mt-0.5">Parse voice signatures and extract text logs.</p>
                  {meeting.status === "uploaded" && (
                    <button
                      onClick={handleTranscribe}
                      disabled={actionLoading}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-xs font-semibold shadow-sm transition"
                    >
                      {actionLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Start Transcription
                    </button>
                  )}
                </div>
              </div>

              {/* Step 2: Summarize */}
              <div className="flex items-start gap-4 border-t border-slate-100 pt-4">
                <div className={`rounded-full p-2 ${meeting.status === "summarized" ? "bg-indigo-100 text-indigo-600" : "bg-slate-100 text-slate-400"}`}>
                  <FileText className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-semibold text-slate-900">MOM & Summary Generation</h4>
                  <p className="text-xs text-slate-500 mt-0.5">Extract action items, decisions, and overview.</p>
                  {(meeting.status === "transcribed" || meeting.status === "summarized") && (
                    hasSpeakersMapped ? (
                      <button
                        onClick={handleSummarize}
                        disabled={actionLoading}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-xs font-semibold shadow-sm transition"
                      >
                        {actionLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        Generate Summary & MOM
                      </button>
                    ) : (
                      <p className="text-xs text-amber-600 font-semibold mt-3 bg-amber-50/50 border border-amber-200/60 p-2.5 rounded-lg">
                        ⚠️ Please select and "Confirm Speakers" to enable Summary & MOM generation.
                      </p>
                    )
                  )}
                </div>
              </div>
            </div>
          </Card>

          {/* AI Output Summary & MOM */}
          {meeting.status === "summarized" && (
            <div className="space-y-6">
              
              {/* Executive Summary */}
              <Card className="p-6 border-l-4 border-indigo-500 bg-indigo-50/10">
                <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-indigo-600" />
                  Executive Summary
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed font-normal">
                  {meeting.summary}
                </p>
              </Card>

              {/* MOM Card */}
              <Card className="p-6">
                <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Users className="h-4 w-4 text-indigo-600" />
                    Minutes of Meeting (MOM)
                  </h3>
                  <button
                    onClick={downloadPDF}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export PDF
                  </button>
                </div>
                <div className="prose prose-slate max-w-none text-sm leading-relaxed text-slate-700 font-normal">
                  <ReactMarkdown>{meeting.mom}</ReactMarkdown>
                </div>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
