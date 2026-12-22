"use client";

import { useState, type FormEvent } from "react";

type State = "idle" | "sending" | "done" | "error";

export function EarlyAccessForm({ id }: { id: string }) {
  const [state, setState] = useState<State>("idle");
  const [message, setMessage] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setState("sending");
    try {
      const res = await fetch("/api/early-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), company: form.get("company") }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error);
      setState("done");
      setMessage("You're on the list. We'll email you when early access opens.");
    } catch (err) {
      setState("error");
      setMessage((err instanceof Error && err.message) || "That didn't go through. Please try again.");
    }
  }

  if (state === "done") return <p className="joined" role="status">{message}</p>;

  return (
    <form className="join" onSubmit={submit}>
      <label htmlFor={id}>Work email</label>
      <div>
        <input id={id} name="email" type="email" required maxLength={254} autoComplete="email" placeholder="you@yourbusiness.in" />
        <button type="submit" disabled={state === "sending"}>{state === "sending" ? "Joining…" : "Get early access"}</button>
      </div>
      <input className="trap" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <p role={state === "error" ? "alert" : undefined}>
        {state === "error" ? message : "We're still building. Your email is used only for early access news."}
      </p>
    </form>
  );
}
