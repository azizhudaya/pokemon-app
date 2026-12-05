import { initialRegulation } from "./use-regulation-data";

/** During Reg M-D, when M-D is the default. */
const DURING_MD = new Date(2026, 11, 5, 12);

describe("initialRegulation", () => {
  it("defaults to the regulation running today", () => {
    expect(initialRegulation("", null, DURING_MD).id).toBe("m-d");
  });

  it("opens the regulation a link names", () => {
    expect(initialRegulation("?reg=m-c", null, DURING_MD).id).toBe("m-c");
    expect(initialRegulation("?reg=m-c", { id: "m-d", defaultId: "m-d" }, DURING_MD).id).toBe("m-c");
  });

  it("ignores a link naming a regulation without data", () => {
    expect(initialRegulation("?reg=nope", null, DURING_MD).id).toBe("m-d");
  });

  it("remembers a pick made against today's default", () => {
    expect(initialRegulation("", { id: "m-c", defaultId: "m-d" }, DURING_MD).id).toBe("m-c");
  });

  it("drops a pick once a newer regulation becomes the default", () => {
    expect(initialRegulation("", { id: "m-b", defaultId: "m-c" }, DURING_MD).id).toBe("m-d");
  });
});
