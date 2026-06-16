"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PageHeader from "@/app/components/PageHeader";
import { Card } from "@/app/components/Card";
import { Badge } from "@/app/components/Badge";
import {
  Video,
  Calendar,
  Users,
  FileAudio,
  Plus,
  Search,
  ChevronRight,
  Loader2,
  Trash2,
  Clock
} from "lucide-react";

type Meeting = {
  id: string;
  title: string;
  conductedAt: string;
  participants: string[];
  audioFileName: string;
  status: "uploaded" | "transcribing" | "transcribed" | "summarized";
  createdAt?: string;
  updatedAt?: string;
};

export default function MeetingsPage() {
  const base = (process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000/api").replace(/\/+$/g, "");
  const router = useRouter();
  
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  
  // Form modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [conductedAt, setConductedAt] = useState("");
  const [participantInput, setParticipantInput] = useState("");
  const [participants, setParticipants] = useState<string[]>([]);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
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

  const loadMeetings = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${base}/meetings`, {
        headers: getHeaders()
      });
      if (!res.ok) throw new Error("Failed to fetch meetings");
      const data = await res.json();
      setMeetings(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMeetings();
  }, []);

  const handleAddParticipant = () => {
    if (participantInput.trim() && !participants.includes(participantInput.trim())) {
      setParticipants([...participants, participantInput.trim()]);
      setParticipantInput("");
    }
  };

  const handleRemoveParticipant = (p: string) => {
    setParticipants(participants.filter(item => item !== p));
  };

  const handleDelete = async (meetId: string) => {
    if (!confirm("Are you sure you want to delete this meeting? This action cannot be undone.")) return;
    try {
      const res = await fetch(`${base}/meetings/${meetId}`, {
        method: "DELETE",
        headers: getHeaders()
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to delete meeting");
      }
      loadMeetings();
    } catch (err: any) {
      alert(err.message || "An error occurred");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !conductedAt) {
      setError("Please fill in Title and Date Conducted.");
      return;
    }
    setError("");
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("conductedAt", conductedAt);
      formData.append("participants", JSON.stringify(participants));
      if (audioFile) {
        formData.append("audioFile", audioFile);
      }

      const res = await fetch(`${base}/meetings`, {
        method: "POST",
        headers: {
          "ngrok-skip-browser-warning": "true",
          ...(sessionStorage.getItem("userRole") || localStorage.getItem("userRole")
            ? { "x-user-role": sessionStorage.getItem("userRole") || localStorage.getItem("userRole") || "" }
            : {}),
          ...(sessionStorage.getItem("token") || localStorage.getItem("token")
            ? { "Authorization": `Bearer ${sessionStorage.getItem("token") || localStorage.getItem("token")}` }
            : {}),
          ...(sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail")
            ? { "x-user-email": sessionStorage.getItem("userEmail") || localStorage.getItem("userEmail") || "" }
            : {})
        },
        body: formData
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to create meeting");
      }

      const newMeeting = await res.json();

      // Reset form states
      setTitle("");
      setConductedAt("");
      setParticipants([]);
      setAudioFile(null);
      setIsModalOpen(false);

      // Redirect immediately to the new details modal/page
      router.push(`/admin/meetings/${newMeeting.id}`);
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredMeetings = meetings.filter(meet =>
    meet.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    meet.participants.some(p => p.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const getStatusBadgeType = (status: string) => {
    switch (status) {
      case "uploaded":
        return "neutral";
      case "transcribing":
        return "warning";
      case "transcribed":
        return "info";
      case "summarized":
        return "success";
      default:
        return "neutral";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader
          title="Meeting Transcriber & Summarizer"
          subtitle="Log meetings, perform speaker diarization (who spoke when), and auto-generate summaries and MOM."
        />
        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 transition duration-150 ease-in-out"
        >
          <Plus className="h-5 w-5" />
          Add Meeting
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative flex-1 max-w-md">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
          <Search className="h-5 w-5 text-slate-400" />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search meetings by title or participants..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
        />
      </div>

      {/* Main List */}
      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-500 gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
            <p className="text-sm font-medium">Loading meeting logs...</p>
          </div>
        ) : filteredMeetings.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-500 gap-3">
            <Video className="h-12 w-12 text-slate-300" />
            <p className="text-sm font-medium">No meetings found. Add one to get started.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="px-6 py-4">Title</th>
                  <th className="px-6 py-4">Conducted At</th>
                  <th className="px-6 py-4">Participants</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Date Added</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                {filteredMeetings.map((meet) => (
                  <tr key={meet.id} className="hover:bg-slate-50/50 transition">
                    <td className="px-6 py-4 font-semibold text-slate-900">
                      <div className="flex items-center gap-3">
                        <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                          <Video className="h-4 w-4" />
                        </div>
                        {meet.title}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-slate-400" />
                        {new Date(meet.conductedAt).toLocaleString()}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-slate-400" />
                        {meet.participants.length > 0 ? (
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {meet.participants.slice(0, 3).map((p, idx) => (
                              <span
                                key={idx}
                                className="inline-block px-2 py-0.5 text-xs bg-slate-100 text-slate-600 rounded-md font-medium"
                              >
                                {p}
                              </span>
                            ))}
                            {meet.participants.length > 3 && (
                              <span className="text-xs text-slate-400 font-medium">
                                +{meet.participants.length - 3} more
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">None</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge label={meet.status} tone={getStatusBadgeType(meet.status)} />
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {meet.createdAt ? new Date(meet.createdAt).toLocaleDateString() : "-"}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right flex items-center justify-end gap-2">
                      <Link
                        href={`/admin/meetings/${meet.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700 transition"
                      >
                        Details
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>

                      {(() => {
                        const role = (sessionStorage.getItem("userRole") || localStorage.getItem("userRole") || "").toLowerCase();
                        if (role === "admin" || role === "super-admin" || role === "superadmin") {
                          return (
                            <button
                              onClick={() => handleDelete(meet.id)}
                              className="inline-flex items-center justify-center p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition"
                              title="Delete Meeting"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          );
                        }
                        return null;
                      })()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Creation Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
          <Card className="w-full max-w-lg p-6 shadow-2xl relative animate-in fade-in zoom-in duration-200">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Video className="h-5 w-5 text-indigo-600" />
              Add/Process Meeting
            </h2>

            {error && (
              <div className="mb-4 rounded-lg bg-rose-50 p-3 text-sm font-medium text-rose-600">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Meeting Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Weekly Procurement Alignment"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              {/* Conducted At */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Date-Time Conducted *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={conductedAt}
                  onChange={(e) => setConductedAt(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              {/* Participants */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Participants
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={participantInput}
                    onChange={(e) => setParticipantInput(e.target.value)}
                    placeholder="Enter name"
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddParticipant();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleAddParticipant}
                    className="rounded-lg bg-slate-100 hover:bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition"
                  >
                    Add
                  </button>
                </div>
                {participants.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 p-2 bg-slate-50 rounded-lg border border-slate-100">
                    {participants.map((p, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 bg-white border border-slate-200 pl-2.5 pr-1.5 py-1 rounded-full text-xs font-semibold text-slate-700 shadow-sm"
                      >
                        {p}
                        <button
                          type="button"
                          onClick={() => handleRemoveParticipant(p)}
                          className="text-slate-400 hover:text-slate-600 p-0.5 rounded-full"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* File Upload */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Audio or Video Recording
                </label>
                <div className="flex items-center justify-center w-full">
                  <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-200 rounded-xl cursor-pointer bg-slate-50 hover:bg-slate-100/70 transition">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <FileAudio className="w-8 h-8 text-slate-400 mb-2" />
                      <p className="text-xs text-slate-500 font-medium">
                        {audioFile ? audioFile.name : "Upload audio (MP3, WAV, M4A) or video (MP4, MKV, MOV) (max 500MB)"}
                      </p>
                    </div>
                    <input
                      type="file"
                      accept="audio/*,video/*"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setAudioFile(e.target.files[0]);
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={submitting}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 shadow-md shadow-indigo-600/10 disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? "Processing..." : "Create Meeting"}
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
