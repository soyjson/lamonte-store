// @vitest-environment jsdom
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QuantityStepper } from "./QuantityStepper";

function StepperHarness({
  initial = 3,
  min = 3,
  max = 10,
  disabled = false,
}: {
  initial?: number;
  min?: number;
  max?: number;
  disabled?: boolean;
}) {
  const [value, setValue] = useState(initial);
  return (
    <QuantityStepper
      value={value}
      min={min}
      max={max}
      disabled={disabled}
      onChange={setValue}
      inputAriaLabel="Jumlah produk"
    />
  );
}

describe("QuantityStepper", () => {
  afterEach(() => {
    cleanup();
  });

  it("menaikkan dan menurunkan nilai dalam batas min dan max", () => {
    render(<StepperHarness initial={3} min={3} max={5} />);

    const decBtn = screen.getByRole("button", { name: "Kurangi jumlah" });
    const incBtn = screen.getByRole("button", { name: "Tambah jumlah" });
    const input = screen.getByRole("textbox", {
      name: "Jumlah produk",
    }) as HTMLInputElement;

    expect(decBtn).toBeDisabled();
    expect(incBtn).toBeEnabled();
    expect(input.value).toBe("3");

    fireEvent.click(incBtn);
    fireEvent.click(incBtn);
    expect(input.value).toBe("5");
    expect(incBtn).toBeDisabled();

    fireEvent.click(decBtn);
    expect(input.value).toBe("4");
    expect(decBtn).toBeEnabled();
  });

  it("menyaring karakter non-angka, mengizinkan ketik bertahap, dan membatasi nilai saat blur", () => {
    render(<StepperHarness initial={3} min={3} max={15} />);

    const input = screen.getByRole("textbox", {
      name: "Jumlah produk",
    }) as HTMLInputElement;

    // Input huruf/simbol dibuang, nilai valid langsung diterapkan
    fireEvent.change(input, { target: { value: "12abc!@" } });
    expect(input.value).toBe("12");

    // Ketik nilai di bawah min saat mengetik -> dikembalikan ke min saat blur
    fireEvent.change(input, { target: { value: "1" } });
    expect(input.value).toBe("1");
    fireEvent.blur(input);
    expect(input.value).toBe("3");

    // Input melebihi stok maks langsung dibatasi ke max
    fireEvent.change(input, { target: { value: "99" } });
    expect(input.value).toBe("15");
  });
});
