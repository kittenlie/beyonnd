import { describe, expect, it } from "vitest";

import { translate } from "@/lib/i18n/I18nProvider";
import { ar, en } from "@/lib/i18n/dictionary";
import { activeRoles, pickActiveRole, requestedRole, roleAccess, SIGNUP_CHOICES, type RoleRow } from "@/lib/roles";

const visitor: RoleRow = { role: "visitor", status: "active" };

describe("roles", () => {
  it("never offers admin at signup", () => {
    expect(SIGNUP_CHOICES).toEqual(["visitor", "business", "staff"]);
    expect(SIGNUP_CHOICES).not.toContain("admin");
  });

  it("makes business and staff a request, and visiting no request", () => {
    expect(requestedRole("visitor")).toBeNull();
    expect(requestedRole("business")).toBe("business");
    expect(requestedRole("staff")).toBe("staff");
  });

  it("turns a non-admin away from the admin area", () => {
    expect(roleAccess([visitor], "admin")).toBe("none");
    expect(roleAccess([visitor, { role: "admin", status: "pending" }], "admin")).not.toBe("active");
    expect(roleAccess([visitor, { role: "admin", status: "rejected" }], "admin")).toBe("none");
    expect(roleAccess([visitor, { role: "admin", status: "active" }], "admin")).toBe("active");
  });

  it("keeps a pending business or staff request out until approved", () => {
    const rows: RoleRow[] = [visitor, { role: "business", status: "pending" }];
    expect(roleAccess(rows, "business")).toBe("pending");
    expect(activeRoles(rows)).toEqual(["visitor"]);
  });

  it("only switches to a role that is active", () => {
    const rows: RoleRow[] = [visitor, { role: "staff", status: "active" }, { role: "business", status: "pending" }];
    expect(pickActiveRole(rows, "staff")).toBe("staff");
    expect(pickActiveRole(rows, "business")).toBe("visitor");
    expect(pickActiveRole(rows, "admin")).toBe("visitor");
  });
});

describe("i18n", () => {
  it("has an Arabic string for every English one", () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort());
  });

  it("fills in values", () => {
    expect(translate("en", "introStep", { n: 2 })).toBe("Card 2 of 3");
  });
});
