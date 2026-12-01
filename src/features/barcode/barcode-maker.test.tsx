// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MockInstance } from "vitest";
import { format } from "@/i18n/config";
import { en } from "@/i18n/messages/en";
import { ApiError, publicApi } from "@/lib/api";
import { BarcodeMaker } from "./barcode-maker";

vi.mock("@/lib/browser/download", () => ({ saveBlob: vi.fn() }));

const t = en.generator;
const b = en.barcode;

let blob: MockInstance<typeof publicApi.requestBlob>;

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  blob = vi.spyOn(publicApi, "requestBlob").mockResolvedValue(new Blob(["png"], { type: "image/png" }));
  vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: vi.fn(() => "blob:preview"), revokeObjectURL: vi.fn() }));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function settle() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(500);
  });
}

/** A field's label as a pattern (the label is followed by the required mark). */
const label = (text: string) => new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
const maker = () => render(<BarcodeMaker t={t} b={b} />);
const pick = (name: string) => fireEvent.click(screen.getByRole("radio", { name }));
const type = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const lastPath = () => String(blob.mock.calls.at(-1)?.[0]);

describe("BarcodeMaker", () => {
  it("shows the number field for EAN-13 and UPC-A, and the GS1 fields for GS1-128", () => {
    maker();
    expect(screen.getByRole("group", { name: b.symbology })).toBeTruthy();
    expect(screen.getByLabelText(label(t.fields.ean13.data.label))).toBeTruthy();
    expect(screen.queryByLabelText(label(t.fields.gs1.gtin.label))).toBeNull();

    pick(b.symbologies.upca);
    expect(screen.getByLabelText(label(t.fields.upca.data.label))).toBeTruthy();

    pick(b.symbologies["gs1-128"]);
    expect(screen.getByLabelText(label(t.fields.gs1.gtin.label))).toBeTruthy();
    expect(screen.getByLabelText(label(t.fields.gs1.batch.label))).toBeTruthy();
    expect(screen.getByLabelText(label(t.fields.gs1.serial.label))).toBeTruthy();
    expect(screen.getByLabelText(label(t.fields.gs1.expiry.label))).toBeTruthy();
    expect(screen.queryByLabelText(label(t.fields.ean13.data.label))).toBeNull();
  });

  it("renders each symbology through GET /v1/barcode/render with its own parameters", async () => {
    maker();
    type(label(t.fields.ean13.data.label), "590123412345");
    await settle();
    expect(lastPath()).toBe("/v1/barcode/render?type=ean13&format=png&data=590123412345");

    pick(b.symbologies.upca);
    type(label(t.fields.upca.data.label), "03600029145");
    await settle();
    expect(lastPath()).toBe("/v1/barcode/render?type=upca&format=png&data=03600029145");

    pick(b.symbologies["gs1-128"]);
    type(label(t.fields.gs1.gtin.label), "09506000134352");
    type(label(t.fields.gs1.batch.label), "AB12");
    type(label(t.fields.gs1.expiry.label), "2027-03-31");
    await settle();
    expect(lastPath()).toBe("/v1/barcode/render?type=gs1-128&format=png&gtin=09506000134352&batch=AB12&expiry=2027-03-31");
  });

  it("names the symbology and the number in the preview's alt text", async () => {
    maker();
    type(label(t.fields.ean13.data.label), "590123412345");
    await settle();
    expect(screen.getByRole("img", { name: format(b.alt, { symbology: "EAN-13", number: "590123412345" }) })).toBeTruthy();
  });

  it("holds back a number with letters or the wrong length, without calling the API", async () => {
    maker();
    const input = screen.getByLabelText(label(t.fields.ean13.data.label));
    fireEvent.change(input, { target: { value: "12345" } });
    fireEvent.blur(input);
    await settle();
    expect(blob).not.toHaveBeenCalled();
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText(b.errors.data)).toBeTruthy();
  });

  it("puts the API's field error next to that field", async () => {
    blob.mockRejectedValue(new ApiError(422, "validation_error", "gtin has a wrong check digit (expected 2)", "gtin"));
    maker();
    pick(b.symbologies["gs1-128"]);
    type(label(t.fields.gs1.gtin.label), "09506000134353");
    await settle();
    const gtin = screen.getByLabelText(label(t.fields.gs1.gtin.label));
    expect(gtin.getAttribute("aria-invalid")).toBe("true");
    const describedBy = gtin.getAttribute("aria-describedby") ?? "";
    const error = screen.getByText(b.errors.gtin);
    expect(describedBy.split(" ")).toContain(error.id);
    expect(screen.getByLabelText(label(t.fields.gs1.batch.label)).getAttribute("aria-invalid")).toBeNull();
  });

  it("offers PNG and SVG only, and downloads at the chosen size", async () => {
    maker();
    type(label(t.fields.ean13.data.label), "590123412345");
    await settle();
    expect(screen.getAllByRole("radio", { name: /^(png|svg|jpg|pdf|eps)$/ }).map((r) => r.getAttribute("value"))).toEqual(["png", "svg"]);
    fireEvent.click(screen.getByRole("radio", { name: "svg" }));
    fireEvent.change(screen.getByLabelText(t.download.size), { target: { value: "600" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: format(t.download.button, { format: "SVG" }) }));
    });
    expect(lastPath()).toBe("/v1/barcode/render?type=ean13&format=svg&data=590123412345&size=600");
  });

  it("refuses a size below the EAN/UPC minimum before calling the API", async () => {
    maker();
    type(label(t.fields.ean13.data.label), "590123412345");
    await settle();
    fireEvent.change(screen.getByLabelText(t.download.size), { target: { value: "200" } });
    expect(screen.getByText(format(t.download.sizeHelp, { min: 226, max: 2048 }))).toBeTruthy();
    expect(screen.getByRole("button", { name: format(t.download.button, { format: "PNG" }) })).toHaveProperty("disabled", true);
  });

  it("raises the size minimum to what the API asks for a long GS1-128 symbol", async () => {
    maker();
    pick(b.symbologies["gs1-128"]);
    type(label(t.fields.gs1.gtin.label), "09506000134352");
    await settle();
    fireEvent.change(screen.getByLabelText(t.download.size), { target: { value: "300" } });
    blob.mockRejectedValueOnce(new ApiError(422, "validation_error", "size must be between 528 and 2048", "size"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: format(t.download.button, { format: "PNG" }) }));
    });
    expect(screen.getByLabelText(t.download.size).getAttribute("aria-invalid")).toBe("true");
    expect(screen.getAllByText(format(t.download.sizeHelp, { min: 528, max: 2048 })).length).toBeGreaterThan(0);
  });

  it("keeps the size as it is when the API's size message names no higher minimum", async () => {
    maker();
    pick(b.symbologies["gs1-128"]);
    type(label(t.fields.gs1.gtin.label), "09506000134352");
    await settle();
    fireEvent.change(screen.getByLabelText(t.download.size), { target: { value: "600" } });
    // A changed wording, or a minimum below the chosen size, must not lock the control.
    blob.mockRejectedValueOnce(new ApiError(422, "validation_error", "size must be between 528 and 2048", "size"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: format(t.download.button, { format: "PNG" }) }));
    });
    expect(screen.getByLabelText(t.download.size).getAttribute("aria-invalid")).not.toBe("true");
    blob.mockRejectedValueOnce(new ApiError(422, "validation_error", "size is not allowed", "size"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: format(t.download.button, { format: "PNG" }) }));
    });
    expect(screen.getByLabelText(t.download.size).getAttribute("aria-invalid")).not.toBe("true");
    expect(screen.getByRole("alert").textContent).not.toBe("");
  });
});
