import {
  ArrowRight,
  ArrowUpDown,
  FolderTree,
  KeyRound,
  Plus,
} from "lucide-react";
import { Github } from "@/components/ui/brand-icons";
import Link from "next/link";
import { authRoutes } from "@/lib/routes";
import { Button } from "@/components/ui/button";
import NavBar from "@/components/nav";
import { BucketDiagram } from "./bucket-diagram";
import { ExplorerDemo } from "./explorer-demo";

const features = [
  {
    icon: FolderTree,
    title: "Browse folders",
    description:
      "Expand folders in place to see their files, sizes, and modification dates without losing your place.",
  },
  {
    icon: ArrowUpDown,
    title: "Transfer files",
    description:
      "Upload several files at once or download a file directly from S3 through a temporary link.",
  },
  {
    icon: KeyRound,
    title: "Unlock with a PIN",
    description:
      "Save your AWS keys in an encrypted vault. Enter your four-digit PIN to unlock them in a new tab.",
  },
];

const questions = [
  [
    "Do I need an AWS account?",
    "Yes. You’ll need an existing S3 bucket, its region, and an AWS access key pair with permission to use the bucket.",
  ],
  [
    "Where do my files go?",
    "Your files stay in your own S3 bucket. Your browser transfers them directly to and from Amazon S3. Your usual AWS storage and transfer charges apply.",
  ],
  [
    "How does S3 Buddy use my keys?",
    "Your browser encrypts your keys with your PIN before saving them. When you use the explorer, your browser sends the unlocked keys to the S3 Buddy server to make requests to AWS.",
  ],
  [
    "Can I switch buckets?",
    "You can connect one bucket at a time. Choose Edit credentials in the explorer to replace the saved connection.",
  ],
];

export function HeroSection() {
  return (
    <>
      <NavBar landing />
      <main className="page-width">
        <section className="grid items-center gap-6 pt-14 pb-10 md:grid-cols-2 md:py-16 lg:py-20">
          <div>
            <p className="stamp mb-5 flex items-center gap-2 text-muted-foreground">
              <span className="size-2 bg-foreground [clip-path:polygon(50%_0,100%_100%,0_100%)]" />
              Open source S3 file manager
            </p>
            <h1 className="text-[clamp(42px,5.5vw,64px)] leading-none font-[450] tracking-[-.06em]">
              Your S3 bucket,
              <br />
              simplified.
            </h1>
            <p className="mt-6 max-w-[420px] text-base leading-6 text-charcoal">
              Browse, upload, and organize files in your Amazon S3 bucket
              without opening the AWS Console.
            </p>
            <div className="mt-8 flex flex-wrap gap-2 sm:gap-3">
              <Button asChild size="lg" className="px-2.5 sm:px-5">
                <Link href={authRoutes.signUpUrl}>
                  Get started <ArrowRight size={16} />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="px-2.5 sm:px-5"
              >
                <a
                  href="https://github.com/asimar007/S3-Web-UI"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Github size={16} /> View on GitHub
                </a>
              </Button>
            </div>
          </div>
          <div className="mx-auto w-full max-w-80 md:max-w-none">
            <BucketDiagram />
          </div>
        </section>

        <ExplorerDemo />

        <section id="features-section" className="mt-24 lg:mt-32">
          <h2 className="stamp mb-5 text-muted-foreground">Features</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {features.map(({ icon: Icon, title, description }) => (
              <article key={title} className="panel p-6">
                <Icon size={24} strokeWidth={1.5} className="mb-10" />
                <h3 className="heading">{title}</h3>
                <p className="mt-3 text-sm leading-5 text-charcoal">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section
          id="how-it-works"
          className="mt-24 grid gap-8 md:grid-cols-2 lg:mt-32"
        >
          <div>
            <p className="stamp mb-3 text-muted-foreground">How it works</p>
            <h2 className="heading">Connect your bucket</h2>
            <Button asChild className="mt-6">
              <Link href={authRoutes.signUpUrl}>
                Get started <ArrowRight size={16} />
              </Link>
            </Button>
          </div>
          <ol className="space-y-6">
            {[
              "Sign in to S3 Buddy and enter your AWS access key ID and secret access key.",
              "Enter your bucket name and the AWS region where it’s hosted.",
              "Choose a four-digit vault PIN. Save your settings to open the file explorer.",
            ].map((step, i) => (
              <li key={step} className="flex gap-5 text-charcoal">
                <span className="stamp pt-1 text-muted-foreground">
                  0{i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </section>

        <section id="faq" className="mt-24 grid gap-8 md:grid-cols-2 lg:mt-32">
          <h2 className="heading">Frequently asked questions</h2>
          <div className="divide-y border-y">
            {questions.map(([question, answer]) => (
              <details key={question} className="group">
                <summary className="flex list-none items-center justify-between gap-3 py-5 [&::-webkit-details-marker]:hidden">
                  {question}
                  <Plus size={16} className="shrink-0 group-open:rotate-45" />
                </summary>
                <p className="pb-5 text-sm leading-6 text-charcoal">{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
