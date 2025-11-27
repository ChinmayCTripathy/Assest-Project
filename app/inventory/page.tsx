import PageShell from "../components/PageShell";
import KpiCard from "../components/KpiCard";

export default function InventoryPage() {
  return (
    <PageShell title="Inventory">
      <div className="grid gap-4 lg:grid-cols-3">
        <KpiCard label="FEFO Compliance" value=">95%" subtext="First-expiry-first-out across medicines" />
        <KpiCard label="Batches Near Expiry" value={8} subtext="Monitor and reallocate stock" />
        <KpiCard label="Reorder Alerts" value={5} subtext="Items nearing threshold" />
      </div>
      <p className="mt-4 text-sm text-slate-600">
        This section can be expanded with live inventory audits, batch traceability, and redistribution workflows.
      </p>
    </PageShell>
  );
}
