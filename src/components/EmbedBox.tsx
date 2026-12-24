export default function EmbedBox({
  url,
  tipo,
  titulo,
}: {
  url: string | null;
  tipo: "spotify" | "video";
  titulo: string;
}) {
  if (!url) {
    return (
      <div className="flex items-center justify-center rounded-2xl bg-white/10 py-16">
        <p className="text-lg text-white/85">Próximamente</p>
      </div>
    );
  }

  if (tipo === "spotify") {
    return (
      <iframe
        src={url}
        title={titulo}
        className="h-[352px] w-full rounded-2xl"
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
      />
    );
  }

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl">
      <iframe
        src={url}
        title={titulo}
        className="absolute inset-0 h-full w-full"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    </div>
  );
}
