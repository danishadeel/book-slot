"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, Form, Spinner } from "react-bootstrap";
import { authClient } from "@/lib/auth-client";

const DEMO_ACCOUNTS = [
  { label: "Player", email: "ali.raza@padel.test" },
  { label: "Front desk", email: "desk@padel.test" },
  { label: "Admin", email: "admin@padel.test" },
];
const DEMO_PASSWORD = "padel-demo-123";

/** Only follow same-site relative paths after login (avoid open redirects). */
const safeNext = (next: string | null, fallback = "/") =>
  next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : fallback;

export function LoginForm({ showDemo }: { showDemo: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"), "/home");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function signIn(e?: FormEvent, creds = { email, password }) {
    e?.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await authClient.signIn.email(creds);
    if (error) {
      setError(error.status === 401 ? "Wrong email or password." : (error.message ?? "Sign-in failed."));
      setLoading(false);
      return;
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <>
      <h2 className="h3 mb-1">Welcome back</h2>
      <p className="text-muted-pc mb-4">Sign in to book and manage your courts.</p>
      <Form className="d-flex flex-column gap-3" onSubmit={signIn}>
        {error && <Alert variant="danger" className="py-2 mb-0">{error}</Alert>}
        <Form.Group controlId="email">
          <Form.Label className="fw-semibold small">Email</Form.Label>
          <Form.Control
            type="email"
            required
            autoComplete="email"
            className="bg-light border-0"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Form.Group>
        <Form.Group controlId="password">
          <Form.Label className="fw-semibold small">Password</Form.Label>
          <Form.Control
            type="password"
            required
            autoComplete="current-password"
            className="bg-light border-0"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Form.Group>
        <button type="submit" className="btn btn-primary rounded-pill py-3 mt-2" disabled={loading}>
          {loading ? <Spinner size="sm" /> : "Sign in"}
        </button>
      </Form>

      {showDemo && (
        <div className="mt-4 p-3 rounded-4 bg-light">
          <div className="small fw-semibold text-muted-pc mb-2">Demo accounts</div>
          <div className="d-flex gap-2 flex-wrap">
            {DEMO_ACCOUNTS.map((a) => (
              <button
                key={a.email}
                type="button"
                className="chip py-1 px-3"
                disabled={loading}
                onClick={() => signIn(undefined, { email: a.email, password: DEMO_PASSWORD })}
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <p className="text-center small text-muted-pc mt-4 mb-0">
        New here?{" "}
        <Link href={params.get("next") ? `/register?next=${encodeURIComponent(next)}` : "/register"} className="fw-semibold text-decoration-none">
          Create an account
        </Link>
      </p>
    </>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"), "/book");
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function register(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await authClient.signUp.email({
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
      phone: form.phone.trim(),
    });
    if (error) {
      setError(error.code === "USER_ALREADY_EXISTS" ? "An account with this email already exists." : (error.message ?? "Sign-up failed."));
      setLoading(false);
      return;
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <>
      <h2 className="h3 mb-1">Create your account</h2>
      <p className="text-muted-pc mb-4">Book courts online and keep track of your games.</p>
      <Form className="d-flex flex-column gap-3" onSubmit={register}>
        {error && <Alert variant="danger" className="py-2 mb-0">{error}</Alert>}
        <Form.Group controlId="name">
          <Form.Label className="fw-semibold small">Full name</Form.Label>
          <Form.Control required maxLength={80} autoComplete="name" className="bg-light border-0" value={form.name} onChange={set("name")} />
        </Form.Group>
        <Form.Group controlId="email">
          <Form.Label className="fw-semibold small">Email</Form.Label>
          <Form.Control type="email" required autoComplete="email" className="bg-light border-0" value={form.email} onChange={set("email")} />
        </Form.Group>
        <Form.Group controlId="phone">
          <Form.Label className="fw-semibold small">Mobile number</Form.Label>
          <Form.Control
            type="tel"
            required
            maxLength={20}
            autoComplete="tel"
            placeholder="03xx xxxxxxx"
            className="bg-light border-0"
            value={form.phone}
            onChange={set("phone")}
          />
          <Form.Text className="text-muted-pc">The club uses it if your booking changes.</Form.Text>
        </Form.Group>
        <Form.Group controlId="password">
          <Form.Label className="fw-semibold small">Password</Form.Label>
          <Form.Control
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className="bg-light border-0"
            value={form.password}
            onChange={set("password")}
          />
          <Form.Text className="text-muted-pc">At least 8 characters.</Form.Text>
        </Form.Group>
        <button type="submit" className="btn btn-primary rounded-pill py-3 mt-2" disabled={loading}>
          {loading ? <Spinner size="sm" /> : "Create account"}
        </button>
      </Form>
      <p className="text-center small text-muted-pc mt-4 mb-0">
        Already have an account?{" "}
        <Link href="/login" className="fw-semibold text-decoration-none">
          Sign in
        </Link>
      </p>
    </>
  );
}
