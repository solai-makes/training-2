import { test } from "node:test";
import assert from "node:assert/strict";
import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";
import { VueQueryPlugin, QueryClient } from "@tanstack/vue-query";
let current = "";
globalThis.sessionStorage = {
  getItem: () => current,
  setItem() {},
  removeItem() {},
};
const { PartnerApp } = await import("./app.ts");
const render = async (data) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  if (data) client.setQueryData(["partner", current], data);
  try {
    return await renderToString(
      createSSRApp(PartnerApp).use(VueQueryPlugin, { queryClient: client }),
    );
  } finally {
    client.clear();
  }
};
test("partner login renders account selection, password visibility and local credential explanation", async () => {
  current = "";
  const html = await render();
  assert.match(html, /Driver name/);
  assert.match(html, /Choose a driver/);
  assert.match(html, /Show password/);
  assert.match(html, /your full driver name/);
});
test("signed-in dashboard renders own assignment, timeline and real totals without exposing session", async () => {
  current = "test-session-not-for-html";
  const html = await render({
    id: "driver",
    name: "QA Driver",
    code: "DP-QA",
    onDuty: true,
    zones: [],
    experienceYears: 4,
    rating: 5,
    vehicleType: "Van",
    completedOrders: 7,
    tickets: [],
    orders: [
      {
        id: "12345678-qa",
        active: true,
        stage: "out_for_delivery",
        canComplete: true,
        recipient: {
          name: "QA recipient",
          address: "Test address",
          city: "Tokyo",
          postalCode: "000",
        },
        history: [],
        status: "confirmed",
      },
    ],
  });
  assert.match(html, /QA Driver/);
  assert.match(html, /QA recipient/);
  assert.match(html, /Mark delivered/);
 assert.match(html, /class="duty on"[^>]*disabled/);
 assert.match(html, /finish your delivery before going off duty/);
  assert.match(html, /Automatic progress stays on/);
  assert.match(html, /Completed deliveries/);
  assert.doesNotMatch(html, /test-session-not-for-html/);
});
