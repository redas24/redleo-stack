import { useMemo } from "react";
import { encode } from "uqr";

/** Black on white with a quiet border, because phone cameras struggle with inverted codes. */
export default function QrCode({ text, label }: { text: string; label: string }) {
  const { size, path } = useMemo(() => {
    const qr = encode(text, { ecc: "M", border: 4 });
    let d = "";
    qr.data.forEach((row, y) => row.forEach((dark, x) => dark && (d += `M${x} ${y}h1v1h-1z`)));
    return { size: qr.size, path: d };
  }, [text]);

  return (
    <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges" className="h-64 w-64 max-w-full rounded-md bg-white">
      <path d={path} fill="#000" />
    </svg>
  );
}
