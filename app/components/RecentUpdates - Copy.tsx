import StatusPill from "./StatusPill";

type Update = { asset: string; location: string; status: string };

export default function RecentUpdates({ updates }: { updates: Update[] }) {
  return (
    <div className="card h-full p-4">
      <h3 className="text-sm font-semibold text-slate-700">Recent Asset Updates</h3>
      <div className="mt-3 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left text-slate-500">
              <th className="pb-2">Asset</th>
              <th className="pb-2">Location</th>
              <th className="pb-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {updates.map((item, idx) => (
              <tr key={`${item.asset}-${idx}`} className="text-slate-800">
                <td className="py-2 font-semibold">{item.asset}</td>
                <td className="py-2 text-slate-600">{item.location}</td>
                <td className="py-2">
                  <StatusPill status={item.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
