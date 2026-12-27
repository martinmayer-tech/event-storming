import { useEffect, useRef, useState } from "react";
import { AppHeader } from "./AppHeader";

export interface BlockEmailChangePageProps {
  /** The token from the link in the message to the old address, or null when the link has none. */
  token: string | null;
  block: (token: string) => Promise<"blocked" | "gone">;
}

type Outcome = "working" | "blocked" | "gone" | "failed";

const TEXT: Record<Outcome, string> = {
  working: "Blocking the change.",
  blocked: "The change is blocked. Your email address stays the same.",
  gone: "This link no longer works.",
  failed: "Something went wrong. Try the link again later.",
};

/** The page behind the block link. It works signed out, and posts the token once (0000161). */
export function BlockEmailChangePage({ token, block }: BlockEmailChangePageProps) {
  const [outcome, setOutcome] = useState<Outcome>(token ? "working" : "gone");
  // A used token answers 404, so a second post would turn a block into "no longer works".
  // The ref keeps one request when React runs the effect twice.
  const request = useRef<Promise<"blocked" | "gone"> | null>(null);

  useEffect(() => {
    if (!token) return;
    let live = true;
    request.current ??= block(token);
    request.current.then(
      (result) => {
        if (live) setOutcome(result);
      },
      () => {
        if (live) setOutcome("failed");
      },
    );
    return () => {
      live = false;
    };
  }, [token, block]);

  // The page works signed out, so its header carries no account controls (ADR-0179).
  return (
    <div className="app-shell">
      <AppHeader />
      <main className="app-main">
        <div className="block-card">
          <h1>Email change</h1>
          <p role={outcome === "working" ? "status" : "alert"}>{TEXT[outcome]}</p>
        </div>
      </main>
    </div>
  );
}
