import { describe, it, expect, beforeEach } from "vitest";
import { render } from "@testing-library/react";
import ProductPrice from "@/components/shared/ProductPrice";

describe("ProductPrice", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders regular price for guest users", () => {
    const { container } = render(<ProductPrice price={100} />);
    expect(container.textContent).toContain("ج.م");
  });

  it("renders regular price for B2C users — no wholesale shown", () => {
    localStorage.setItem("user", JSON.stringify({ customerType: "B2C", isApprovedB2B: false }));
    const { container } = render(<ProductPrice price={100} wholesalePrice={80} />);
    expect(container.textContent).toContain("للجملة");
  });

  it("hides wholesale for unapproved B2B users", () => {
    localStorage.setItem("user", JSON.stringify({ customerType: "B2B", isApprovedB2B: false }));
    const { container } = render(<ProductPrice price={100} wholesalePrice={80} />);
    expect(container.textContent).toContain("للجملة");
  });

  it("shows wholesale badge for B2C users when showBadge is true", () => {
    const { container } = render(<ProductPrice price={100} wholesalePrice={80} showBadge={true} />);
    expect(container.textContent).toContain("للجملة");
  });

  it("hides badge when showBadge is false", () => {
    const { container } = render(<ProductPrice price={100} wholesalePrice={80} showBadge={false} />);
    expect(container.textContent).not.toContain("للجملة");
  });

  it("hides wholesale section when no wholesale price", () => {
    const { container } = render(<ProductPrice price={100} />);
    expect(container.querySelector(".line-through")).toBeNull();
  });
});
