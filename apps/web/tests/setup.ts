import "@testing-library/jest-dom/vitest";
import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import React from "react";
afterEach(() => cleanup());
// next/link needs the App Router at runtime; in unit tests a plain anchor is equivalent.
vi.mock("next/link", () => ({ default: ({ href, children, ...p }: any) => React.createElement("a", { href, ...p }, children) }));
