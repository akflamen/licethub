export default function Loading() {
  return (
    <div className="mx-auto max-w-4xl animate-pulse space-y-4">
      <div className="h-7 w-40 rounded-lg bg-panel2" />
      <div className="h-4 w-64 rounded bg-panel2" />
      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-28 rounded-xl bg-panel2" />
        <div className="h-28 rounded-xl bg-panel2" />
        <div className="h-28 rounded-xl bg-panel2" />
      </div>
    </div>
  );
}
