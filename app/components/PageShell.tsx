import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

export default function PageShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-sky-50">
      <div className="mx-auto flex max-w-7xl gap-0">
        <Sidebar />
        <div className="flex-1 overflow-hidden rounded-tl-3xl border-l border-slate-200 bg-white/60 backdrop-blur">
          <Topbar title={title} />
          <main className="p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
