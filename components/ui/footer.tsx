import Link from "next/link";

import { Brand } from "@/components/brand";
import { Globe, MessageCircle } from "lucide-react";
import { Github, Linkedin, XLogo } from "@/components/ui/brand-icons";

export default function FooterSection() {
  return (
    <footer
      id="about-section"
      className="page-width my-24 flex flex-wrap items-center justify-between gap-6"
    >
      <div className="flex items-center gap-4">
        <Brand href="/" />
        <span className="stamp text-muted-foreground">Built by Asim</span>
      </div>
      <div className="flex gap-2">
        {/* GitHub */}
        <Link
          href="https://github.com/asimar007/S3-Web-UI"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="GitHub"
          className="text-muted-foreground hover:text-foreground block transition-colors duration-200 p-2 rounded-md hover:bg-muted/50"
        >
          <Github className="size-4" />
        </Link>
        {/* LinkedIn */}
        <Link
          href="https://www.linkedin.com/in/asimar007"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="LinkedIn"
          className="text-muted-foreground hover:text-foreground block transition-colors duration-200 p-2 rounded-md hover:bg-muted/50"
        >
          <Linkedin className="size-4" />
        </Link>
        {/* Portfolio */}
        <Link
          href="https://www.asimsk.online/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Portfolio"
          className="text-muted-foreground hover:text-foreground block transition-colors duration-200 p-2 rounded-md hover:bg-muted/50"
        >
          <Globe className="size-4" />
        </Link>
        {/* X (Twitter) */}
        <Link
          href="https://x.com/asim_ar007"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="X (Twitter)"
          className="text-muted-foreground hover:text-foreground block transition-colors duration-200 p-2 rounded-md hover:bg-muted/50"
        >
          <XLogo className="size-4" />
        </Link>
        {/* WhatsApp */}
        <Link
          href="https://wa.me/919933672964"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp"
          className="text-muted-foreground hover:text-foreground block transition-colors duration-200 p-2 rounded-md hover:bg-muted/50"
        >
          <MessageCircle className="size-4" />
        </Link>
      </div>
    </footer>
  );
}
