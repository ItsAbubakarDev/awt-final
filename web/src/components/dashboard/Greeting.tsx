"use client";

import { useSession } from "next-auth/react";

export default function Greeting() {
  const { data } = useSession();
  return (
    <p className="mt-2 min-h-6 text-muted">
      {data ? `Signed in as ${data.user.name}. Request equipment and follow each loan from request to return.` : ""}
    </p>
  );
}
