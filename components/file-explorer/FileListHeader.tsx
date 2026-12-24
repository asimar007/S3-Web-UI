export default function FileListHeader() {
  return (
    <div className="file-row stamp border-y bg-background text-muted-foreground">
      <span>Name</span>
      <span className="hidden sm:block">Size</span>
      <span className="hidden sm:block">Last modified</span>
      <span className="text-right">Actions</span>
    </div>
  );
}
