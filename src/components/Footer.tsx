export function Footer() {
  return (
    <footer className="border-t-2 border-zinc-900 bg-zinc-950/90 mt-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-500">
        <div>
          <span className="font-pixel text-[11px] text-red-500">
            IMPERIAL HARDCORE
          </span>{" "}
          — Player Statistics &amp; Advancements Inspector
        </div>
        <div>
          Data ditampilkan langsung dari file JSON asli server Minecraft.
        </div>
      </div>
    </footer>
  );
}
