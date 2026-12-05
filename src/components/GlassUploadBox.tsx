import React, { useRef, useState } from 'react';
import { UploadCloud, FileVideo } from 'lucide-react';

export interface GlassUploadBoxProps {
  onFileSelect?: (file: File) => void;
  accept?: string;
  className?: string;
}

export const GlassUploadBox: React.FC<GlassUploadBoxProps> = ({
  onFileSelect,
  accept = 'video/*,audio/*',
  className = '',
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);

  const handleFile = (file?: File) => {
    if (!file) return;
    setSelectedFile(file.name);
    onFileSelect?.(file);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFile(e.dataTransfer.files?.[0]);
      }}
      className={[
        'glass relative flex flex-col items-center justify-center p-8 sm:p-10 text-center cursor-pointer',
        'border-2 border-dashed transition-all duration-300',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400',
        isDragging
          ? 'border-pink-400/80 bg-white/[0.14] shadow-[0_0_40px_rgba(236,72,153,0.35),inset_0_1px_0_rgba(255,255,255,0.4)] scale-[1.01]'
          : 'border-white/[0.24] hover:border-white/[0.4] hover:bg-white/[0.11]',
        className,
      ].join(' ')}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      <div className="glass-subtle glass-pill mb-4 flex h-14 w-14 items-center justify-center text-pink-300">
        {selectedFile ? <FileVideo className="h-7 w-7" /> : <UploadCloud className="h-7 w-7" />}
      </div>

      <p className="text-base font-semibold text-glass">
        {selectedFile ? selectedFile : 'Drop your video or audio here'}
      </p>
      <p className="mt-1.5 text-sm text-glass-muted">
        {selectedFile
          ? 'Click or drop another file to replace'
          : 'MP4, MOV, MP3, WAV up to 2 GB • Instant AI captions'}
      </p>
    </div>
  );
};
