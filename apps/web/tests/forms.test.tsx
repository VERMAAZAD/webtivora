import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

// Only the network is mocked. The app's real api() code runs, so a 429 response becomes a real ApiRequestError.
const fetchMock = vi.fn();
const reply = (status: number, body: unknown) => fetchMock.mockImplementation(async () => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));
beforeEach(() => { fetchMock.mockReset(); vi.stubGlobal("fetch", fetchMock); });
import { LeadForm } from "@/features/lead-form";
import { AuthForm } from "@/features/auth-form";
import { loginSchema } from "@webtivora/shared";

const fill = async (u: ReturnType<typeof userEvent.setup>, o: Partial<Record<"name" | "email", string>> = {}) => {
  await u.type(screen.getByLabelText(/full name/i), o.name ?? "Jane Buyer"); await u.type(screen.getByLabelText(/business email/i), o.email ?? "jane@acme-corp.com");
  await u.selectOptions(screen.getByLabelText(/country/i), "Canada"); await u.selectOptions(screen.getByLabelText(/main service required/i), "technical-seo");
};

describe("LeadForm validation", () => {
  it("shows an error for every required field when submitted empty, and sends nothing", async () => {
    const u = userEvent.setup(); render(<LeadForm source="free_seo_audit" showChallenge />); await u.click(screen.getByRole("button", { name: /send request/i }));
    expect(await screen.findByText(/enter your full name/i)).toBeInTheDocument(); expect(screen.getByText(/valid email/i)).toBeInTheDocument(); expect(screen.getByText(/select your country/i)).toBeInTheDocument(); expect(screen.getByText(/select a service/i)).toBeInTheDocument(); expect(screen.getByText(/agree to be contacted/i)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("rejects an invalid email and an invalid website", async () => {
    const u = userEvent.setup(); render(<LeadForm source="contact" />); await fill(u, { email: "not-an-email" }); await u.type(screen.getByLabelText(/website url/i), "not a url"); await u.click(screen.getByLabelText(/i agree/i)); await u.click(screen.getByRole("button", { name: /send request/i }));
    expect(await screen.findByText(/valid email/i)).toBeInTheDocument(); expect(screen.getByText(/valid website/i)).toBeInTheDocument(); expect(fetchMock).not.toHaveBeenCalled();
  });
  it("submits a valid form with consent, source and tracking, then shows the reference", async () => {
    reply(201, { success: true, data: { reference: "WV-2026-ABC123" } }); const u = userEvent.setup(); render(<LeadForm source="free_seo_audit" showChallenge />);
    await fill(u); await u.click(screen.getByLabelText(/i agree/i)); await u.click(screen.getByRole("button", { name: /send request/i }));
    expect(await screen.findByText("WV-2026-ABC123")).toBeInTheDocument(); const [url, init] = fetchMock.mock.calls[0]; const body = JSON.parse(init.body);
    expect(String(url)).toMatch(/\/leads\/public$/); expect(init.method).toBe("POST"); expect(init.credentials).toBe("include"); expect(body).toMatchObject({ fullName: "Jane Buyer", email: "jane@acme-corp.com", country: "Canada", service: "technical-seo", consent: true, source: "free_seo_audit" }); expect(body.tracking.submittedAt).toBeTruthy();
  });
  it("includes a hidden honeypot field that real users never see", () => { render(<LeadForm source="contact" />); const hp = document.querySelector('input[tabindex="-1"]'); expect(hp).not.toBeNull(); expect(hp!.closest("[aria-hidden]")).not.toBeNull(); });
  it("shows a friendly error (and keeps the data) when the server refuses", async () => {
    reply(429, { success: false, error: { code: "RATE_LIMITED", message: "Too many submissions. Please try again later." } }); const u = userEvent.setup(); render(<LeadForm source="contact" />);
    await fill(u); await u.click(screen.getByLabelText(/i agree/i)); await u.click(screen.getByRole("button", { name: /send request/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/too many submissions/i); expect(screen.getByLabelText(/full name/i)).toHaveValue("Jane Buyer");
  });
});
describe("AuthForm", () => {
  it("validates with the shared schema and surfaces server errors", async () => {
    const onSubmit = vi.fn(async () => { throw new Error("Invalid email or password"); }); const u = userEvent.setup();
    render(<AuthForm schema={loginSchema} submitLabel="Sign in" fields={[{ name: "email", label: "Email", type: "email" }, { name: "password", label: "Password", type: "password" }]} onSubmit={onSubmit} />);
    await u.click(screen.getByRole("button", { name: /sign in/i })); expect(await screen.findByText(/valid email/i)).toBeInTheDocument(); expect(onSubmit).not.toHaveBeenCalled();
    await u.type(screen.getByLabelText("Email"), "a@b.com"); await u.type(screen.getByLabelText("Password"), "whatever1234"); await u.click(screen.getByRole("button", { name: /sign in/i }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled()); expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
  });
});
