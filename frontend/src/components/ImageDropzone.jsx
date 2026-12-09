import { useEffect, useState } from "react";
import { ImagePlus, UploadCloud } from "lucide-react";

const ImageDropzone = ({ id, label = "Choose image", file, onFile, accept = "image/jpeg,image/png,image/gif", currentUrl }) => {
  const [preview, setPreview] = useState("");
  const [dragging, setDragging] = useState(false);
  useEffect(() => { if (!file) { setPreview(""); return undefined; } const url = URL.createObjectURL(file); setPreview(url); return () => URL.revokeObjectURL(url); }, [file]);
  const select = (candidate) => { if (candidate && candidate.type.startsWith("image/")) onFile(candidate); };
  return <div onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); select(event.dataTransfer.files?.[0]); }} className={`rounded-xl border border-dashed p-4 transition-colors ${dragging ? "border-[#f39419] bg-[#fff7ed]" : "border-[rgba(29,26,28,0.2)] bg-white/85"}`}>
    <input id={id} type="file" accept={accept} className="sr-only" onChange={(event) => select(event.target.files?.[0])} />
    <label htmlFor={id} className="flex min-h-14 cursor-pointer items-center gap-3 rounded-lg focus-within:ring-2 focus-within:ring-ring">
      {preview || currentUrl ? <img src={preview || currentUrl} alt="Selected image preview" className="size-14 rounded-lg border border-border object-cover" /> : <span className="grid size-12 place-items-center rounded-lg border border-border bg-[#fdf0e7] text-[#b45309]"><ImagePlus size={20} /></span>}
      <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-[#1d1a1c]">{file?.name || label}</span><span className="mt-1 block text-xs text-[#5c5156]">Drop an image here or browse · JPG, PNG, GIF · 5 MB max</span></span>
      <UploadCloud size={17} className="text-[#5c5156]" aria-hidden="true" />
    </label>
  </div>;
};

export default ImageDropzone;
