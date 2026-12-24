import {
  Image as ImageIcon,
  FileText,
  File,
  Archive,
  Video,
  Music,
  FileSpreadsheet,
  FileCode2,
} from "lucide-react";

const types = [
  [ImageIcon, "jpg jpeg png gif webp heic svg bmp tiff"],
  [FileText, "pdf doc docx txt rtf odt md"],
  [FileSpreadsheet, "xls xlsx csv ods"],
  [Archive, "zip rar 7z tar gz bz2"],
  [Video, "mp4 avi mov mkv wmv flv webm m4v"],
  [Music, "mp3 wav flac aac ogg wma m4a"],
  [
    FileCode2,
    "js ts jsx tsx html css scss json xml yaml yml py java cpp c php rb go rs swift",
  ],
] as const;

interface FileIconProps {
  fileName: string;
}

export default function FileIcon({ fileName }: FileIconProps) {
  const fileExtension = fileName.split(".").pop()?.toLowerCase() || "";
  const sizeClass = "size-[18px] shrink-0 text-charcoal";
  const Icon =
    types.find(([, extensions]) =>
      extensions.split(" ").includes(fileExtension),
    )?.[0] ?? File;
  return <Icon className={sizeClass} />;
}
