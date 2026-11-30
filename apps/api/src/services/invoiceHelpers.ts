import { env } from "../config/env";
import { buildInvoicePdf } from "./invoicePdf";
export const businessProfile = () => ({ name: env.BUSINESS_NAME, address: env.BUSINESS_ADDRESS, taxId: env.BUSINESS_TAX_ID, paymentInstructions: env.PAYMENT_INSTRUCTIONS });
export const invoicePdf = (invoice: unknown, clientName: string) => buildInvoicePdf({ invoice: invoice as never, clientName, business: businessProfile() });
export const invoiceFilename = (number?: string | null) => `${(number ?? "draft-invoice").toLowerCase().replace(/[^a-z0-9-]+/g, "-")}.pdf`;
