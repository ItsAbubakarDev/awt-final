import Link from "next/link";

export const STUDENT_NAME = "Muhammad Abubakar";
export const REG_NO = "FA23-BCS-054";

export default function Footer() {
  return (
    <footer className="mt-10 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 text-sm sm:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-semibold">CUI Lab Loans</p>
          <p className="mt-2 max-w-xs text-muted">
            The equipment loan desk for COMSATS University Islamabad labs. Built for CSC337 Advanced Web Technologies.
          </p>
        </div>
        <div>
          <p className="font-semibold">Browse</p>
          <ul className="mt-2 space-y-1.5 text-muted">
            <li><Link href="/resources" className="hover:text-ink hover:underline">All equipment</Link></li>
            <li><Link href="/resources?available=1" className="hover:text-ink hover:underline">Available now</Link></li>
            <li><Link href="/register" className="hover:text-ink hover:underline">Create a student account</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-semibold">Built by</p>
          <p className="mt-2" data-testid="student-credit">
            <span className="block font-medium">{STUDENT_NAME}</span>
            <span className="block font-mono text-muted">{REG_NO}</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
