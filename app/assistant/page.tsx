import AssistantChat from "../components/AssistantChat";
import PageShell from "../components/PageShell";

export default function AssistantPage() {
  return (
    <PageShell title="AI Assistant">
      <p className="mb-4 text-sm text-slate-600">
        Ask asset, inventory, and maintenance questions. Responses are grounded in project docs and the CSV dataset via RAG.
      </p>
      <AssistantChat />
    </PageShell>
  );
}
