"use client";
import { useActionState } from "react";
import { login } from "../actions";
export default function Login() {
  const [err, action, pending] = useActionState(login, null);
  return (
    <div className="mx-auto max-w-sm px-4 py-24">
      <form action={action} className="card space-y-4 p-6">
        <h1 className="font-display text-2xl font-bold text-forest">Admin sign in</h1>
        <div><label className="label" htmlFor="u">Username</label><input id="u" name="username" required autoComplete="username" className="input" /></div>
        <div><label className="label" htmlFor="p">Password</label><input id="p" name="password" type="password" required autoComplete="current-password" className="input" /></div>
        {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
        <button className="btn btn-primary w-full" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      </form>
    </div>
  );
}
