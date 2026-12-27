export const STUDENT_NAME = "Muhammad Abubakar";
export const REG_NO = "FA23-BCS-054";

export default function Footer() {
  return (
    <footer className="border-t border-ink/10 bg-white/60">
      <div className="mx-auto flex max-w-5xl flex-col gap-1 px-5 py-5 text-sm text-ink/70 sm:flex-row sm:justify-between">
        <p>
          <span className="font-semibold text-ink">{STUDENT_NAME}</span> · {REG_NO}
        </p>
        <p>CSC337 Advanced Web Technologies · Lab Final · Variant 0 (Lab equipment / Loans)</p>
      </div>
    </footer>
  );
}
