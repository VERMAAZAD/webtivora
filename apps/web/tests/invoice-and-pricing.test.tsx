import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { InvoiceEditor, blankInvoice } from "@/features/admin/invoice-editor";
import { PricingGrid } from "@/components/pricing-grid";

describe("InvoiceEditor live preview", () => {
  const initial = () => ({ ...blankInvoice(), client: "c1", items: [{ description: "Audit", quantity: "2", unitPrice: "50" }, { description: "Report", quantity: "1", unitPrice: "25.00" }], discountType: "percent" as const, discountValue: "10", tax: "10" });
  it("shows the same totals the server will compute (discount first, then tax)", () => {
    render(<InvoiceEditor initial={initial()} clients={[{ _id: "c1", name: "Acme" }]} submitLabel="Create" onSubmit={vi.fn()} />);
    const t = within(screen.getByLabelText("Invoice totals preview")); expect(t.getByText("$125.00")).toBeInTheDocument(); expect(t.getByText("-$12.50")).toBeInTheDocument(); expect(t.getByText("$11.25")).toBeInTheDocument(); expect(t.getByText("$123.75")).toBeInTheDocument();
  });
  it("updates as the user types and handles rounding", async () => {
    const u = userEvent.setup(); render(<InvoiceEditor initial={{ ...blankInvoice(), client: "c1", items: [{ description: "Item", quantity: "3", unitPrice: "33.33" }] }} clients={[{ _id: "c1", name: "A" }]} submitLabel="Create" onSubmit={vi.fn()} />);
    expect(within(screen.getByLabelText("Invoice totals preview")).getAllByText("$99.99").length).toBeGreaterThan(0); await u.clear(screen.getByLabelText("Quantity 1")); await u.type(screen.getByLabelText("Quantity 1"), "1.5");
    expect(within(screen.getByLabelText("Invoice totals preview")).getAllByText("$50.00").length).toBeGreaterThan(0); // 1.5 x 33.33 = 49.995 -> 50.00 (half-up)
  });
  it("refuses to submit invalid money and explains why", async () => {
    const onSubmit = vi.fn(); const u = userEvent.setup(); render(<InvoiceEditor initial={{ ...blankInvoice(), client: "c1", items: [{ description: "Item", quantity: "1", unitPrice: "1.005" }] }} clients={[{ _id: "c1", name: "A" }]} submitLabel="Create" onSubmit={onSubmit} />);
    await u.click(screen.getByRole("button", { name: /create/i })); expect(await screen.findByRole("alert")).toHaveTextContent(/at most 2 decimals/i); expect(onSubmit).not.toHaveBeenCalled();
  });
  it("sends whole minor units to the API", async () => {
    const onSubmit = vi.fn().mockResolvedValue(true); const u = userEvent.setup(); render(<InvoiceEditor initial={initial()} clients={[{ _id: "c1", name: "Acme" }]} submitLabel="Create" onSubmit={onSubmit} />); await u.click(screen.getByRole("button", { name: /create/i }));
    const p = onSubmit.mock.calls[0][0]; expect(p.lineItems).toEqual([{ description: "Audit", quantity: 2, unitPriceMinor: 5000 }, { description: "Report", quantity: 1, unitPriceMinor: 2500 }]); expect(p.discount).toEqual({ type: "percent", value: 10 }); expect(p.taxRatePercent).toBe(10); expect(p).not.toHaveProperty("totalMinor");
  });
});
describe("PricingGrid", () => {
  const plans = [{ name: "Starter", period: "month" as const, features: ["A"], prices: { USD: 49900 } }, { name: "Growth", period: "month" as const, features: ["B"], featured: true, prices: { USD: 99900, GBP: 79900 } }, { name: "Advanced", period: "month" as const, features: ["C"] }];
  it("shows each price in its own currency, never converting, and 'Custom quote' where none is set", async () => {
    const u = userEvent.setup(); render(<PricingGrid plans={plans} defaultCurrency="USD" />);
    expect(screen.getByText("$499")).toBeInTheDocument(); expect(screen.getByText("$999")).toBeInTheDocument(); expect(screen.getAllByText("Custom quote")).toHaveLength(1);
    await u.click(screen.getByRole("button", { name: "GBP" })); expect(screen.getByText("£799")).toBeInTheDocument(); expect(screen.queryByText("$499")).toBeNull(); expect(screen.getAllByText("Custom quote")).toHaveLength(2); // Starter has no GBP price: not converted
  });
  it("hides the currency switcher when only one currency is priced, and when none is", () => {
    const { rerender } = render(<PricingGrid plans={[plans[0]]} defaultCurrency="USD" />); expect(screen.queryByRole("group", { name: /currency/i })).toBeNull();
    rerender(<PricingGrid plans={[plans[2]]} defaultCurrency="USD" />); expect(screen.getByText("Custom quote")).toBeInTheDocument();
  });
});
