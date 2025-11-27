import AssetTable from "../components/AssetTable";
import PageShell from "../components/PageShell";

export default function AssetsPage() {
  return (
    <PageShell title="Assets">
      <div className="mb-4 text-sm text-slate-600">
        Filter by district, category, status, and criticality to quickly locate assets.
      </div>
      <AssetTable />
    </PageShell>
  );
}
