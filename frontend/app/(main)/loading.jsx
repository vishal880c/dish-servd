export default function MainLoading() {
  return (
    <div className="min-h-screen bg-[#F3F7F4] py-16 px-4">
      <div className="max-w-6xl mx-auto space-y-8 animate-pulse">
        <div className="space-y-3">
          <div className="h-4 w-32 rounded-full bg-emerald-900/10" />
          <div className="h-12 w-3/4 max-w-lg rounded-2xl bg-emerald-900/10" />
          <div className="h-5 w-2/3 max-w-md rounded-xl bg-emerald-900/5" />
        </div>

        <div className="h-72 rounded-[2rem] bg-white border border-emerald-950/10" />

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className="h-32 rounded-3xl bg-white border border-emerald-950/10"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
