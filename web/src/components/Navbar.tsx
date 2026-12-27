import Link from "next/link";
import UserMenu from "./UserMenu";

export default function Navbar() {
  return (
    <header className="border-b border-ink/10 bg-white/70 backdrop-blur">
      <nav className="mx-auto flex max-w-5xl items-center gap-6 px-5 py-4">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-accent text-xs font-bold text-white">CUI</span>
          Lab Loans
        </Link>
        <div className="flex gap-5 text-sm">
          <Link href="/resources" className="hover:text-accent">Equipment</Link>
          <Link href="/dashboard" className="hover:text-accent">My loans</Link>
          <Link href="/staff" className="hover:text-accent">Staff</Link>
        </div>
        <div className="ml-auto">
          <UserMenu />
        </div>
      </nav>
    </header>
  );
}
