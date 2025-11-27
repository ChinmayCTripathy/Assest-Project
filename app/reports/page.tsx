import PageShell from "../components/PageShell";

export default function ReportsPage() {
  return (
    <PageShell title="Reports">
      <div className="card p-4">
        <p className="text-sm text-slate-700">
          Export-ready reports for audits, warranty planning, and district performance can be wired here. Integrate with the
          API layer or BI tools to produce PDF/Excel outputs.
        </p>
      </div>
    </PageShell>
  );
}
