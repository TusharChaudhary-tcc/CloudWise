import CloudWiseMark from "@/components/CloudWiseMark";

export default function WorkspaceLoading({ status }: { status: string }) {
  return (
    <main className="workspace-loading" role="status" aria-live="polite">
      <div className="loading-brand">
        <span className="brand-mark"><CloudWiseMark /></span>
        <span>CloudWise</span>
      </div>
      <div className="loading-indicator" aria-hidden="true" />
      <h1>Preparing your cloud workspace...</h1>
      <p>{status}</p>
      <div className="loading-skeleton" aria-hidden="true">
        <span /><span /><span />
      </div>
    </main>
  );
}
