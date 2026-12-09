import {EarningsDashboard} from './earnings-dashboard.ts';
import {earningsLabel} from './earnings-labels.ts';
import type {PartnerEarnings} from '../../../packages/api-contracts/src/delivery-earnings.ts';
import {themeToggle} from "../../../packages/ui/src/theme.ts";
import {
  h,
  languageSelect,
  locale,
} from "../../../packages/ui/src/language.ts";
const courierAvatar = new URL("./assets/delivery-courier.png", import.meta.url)
  .href;
import { completedDeliverySummary } from "../../../packages/api-contracts/src/delivery-summary.ts";
import { brandLogoImage } from "../../../packages/ui/src/brand-logo-image.ts";
import { createApp, defineComponent, ref, computed } from "vue";
import {
  VueQueryPlugin,
  QueryClient,
  useQuery,
  useMutation,
} from "@tanstack/vue-query";
type Person = { id: string; name: string; code: string };
type Order = {
  id: string;
  active: boolean;
  status: string;
  stage: string;
  canComplete: boolean;
  assignedAt: string;
  itemCount?: number;
  releasedAt?: string;
  expectedDeliveryAt?: string;
  recipient: null | {
    name: string;
    address: string;
    city: string;
    postalCode: string;
    deliveryPhone?: string;
    deliveryInstructions?: string;
    deliveryPreference?: string;
  };
  history: Array<{ stage: string; at: string }>;
};
type Ticket = {
  id: string;
  subject: string;
  status: string;
  orderId: string | null;
  updatedAt: string;
  messages: Array<{ sender: string; message: string; createdAt: string }>;
};
type Profile = Person & {
  onDuty: boolean;
  zones: string[];
  experienceYears: number | null;
  rating: number | null;
  vehicleType: string;
  profileDetails?: Record<string, any>;
  completedOrders: number;
  orders: Order[];
  tickets: Ticket[];
};
export const partnerQueryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, refetchOnWindowFocus: true },
    mutations: { retry: false },
  },
});
const stamp = (date?: string) =>
  date
    ? new Date(date).toLocaleString(locale(), {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Awaiting update";
const stage = (value: string) =>
  ({
    confirmed: "Confirmed",
    shipped: "Reserved · shipped",
    out_for_delivery: "Out for delivery",
    delivered: "Delivered",
    cancelled: "Cancelled",
  })[value] ?? value;
const short = (id: string) => "#" + id.slice(0, 8).toUpperCase();
export const PartnerApp = defineComponent({
  setup() {
    const token = ref(sessionStorage.getItem("solaistore.partner") ?? ""),
      tab = ref("deliveries"),
      identity = ref(""),
      selected = ref(""),
      password = ref(""),
      show = ref(false),
      error = ref(""),
      notice = ref(""),
      subject = ref("Delivery assistance"),
      message = ref(""),
      supportOrder = ref(""),
      ticket = ref(""),
      reply = ref(""),
      vehicle = ref("");
    function clearSession() {
      token.value = "";
      sessionStorage.removeItem("solaistore.partner");
      partnerQueryClient.clear();
      password.value = "";
      tab.value = "deliveries";
      ticket.value = "";
      reply.value = "";
      message.value = "";
      notice.value = "";
    }
    async function api(path: string, body?: unknown, signal?: AbortSignal) {
      const current = token.value;
      const result = await fetch("/api/partner" + path, {
        method: body === undefined ? "GET" : "POST",
        headers: {
          "Content-Type": "application/json",
          ...(current ? { Authorization: "Bearer " + current } : {}),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        signal: signal ?? AbortSignal.timeout(20000),
      });
      const data = await result.json();
      if (!result.ok) {
        if (
          result.status === 401 &&
          path != "/login" &&
          token.value === current
        )
          clearSession();
        throw Error(data.message ?? "Request failed.");
      }
      return data;
    }
    const directoryRequest = useQuery({
      queryKey: ["partner-directory"],
      enabled: computed(() => !token.value),
      queryFn: async ({ signal }) => (await api("/directory", undefined, signal)).items as Person[],
      retry: 2,
      retryDelay: 1000,
      // The web container can start before the API. Recover without a page refresh.
      refetchInterval: query => query.state.data === undefined ? 3000 : false,
    });
    const directory = computed(() => directoryRequest.data.value ?? []);
    function loadDirectory() {
      error.value = "";
      void directoryRequest.refetch();
    }
    const profile = useQuery({
      queryKey: computed(() => ["partner", token.value]),
      enabled: computed(() => !!token.value),
      queryFn: ({ signal }) =>
        api("/me", undefined, signal) as Promise<Profile>,
      refetchInterval: 1000,
    });
    const earnings = useQuery({
      queryKey: computed(() => ["partner-earnings", token.value]),
      enabled: computed(() => !!token.value && tab.value === "earnings"),
      queryFn: ({signal}) => api("/earnings", undefined, signal) as Promise<PartnerEarnings>,
      refetchInterval: 5000,
    });
    const operation = useMutation({
      mutationFn: async (task: () => Promise<void>) => task(),
      onError: (e: Error) => {
        error.value = e.message;
      },
      onSuccess: () => {
        void partnerQueryClient.invalidateQueries({ queryKey: ["partner"] });
        void partnerQueryClient.invalidateQueries({ queryKey: ["partner-earnings"] });
      },
    });
    function run(task: () => Promise<void>) {
      if (operation.isPending.value) return;
      error.value = "";
      notice.value = "";
      operation.mutate(task);
    }
    const button = (
      text: string,
      click: () => void,
      kind = "primary",
      disabled = false,
    ) =>
      h(
        "button",
        {
          type: "button",
          class: kind,
          disabled: operation.isPending.value || disabled,
          onClick: click,
        },
        text,
      );
    const pill = (text: string, kind = "") =>
      h("span", { class: "pill " + kind }, text);
    const currentTicket = computed(() =>
      profile.data.value?.tickets.find((t) => t.id === ticket.value),
    );
    function login() {
      run(async () => {
        const data = await api("/login", {
          identity: selected.value || identity.value,
          password: password.value,
        });
        password.value = "";
        token.value = data.token;
        sessionStorage.setItem("solaistore.partner", data.token);
        notice.value = "Welcome back.";
      });
    }
    function orderCard(order: Order) {
      const steps = ["confirmed", "shipped", "out_for_delivery", "delivered"];
      return h("article", { class: "card order" }, [
        h("div", { class: "row" }, [
          h("div", [
            h("span", { class: "eyebrow" }, "YOUR CURRENT DELIVERY"),
            h("h2", short(order.id)),
          ]),
          pill(stage(order.stage), "blue"),
        ]),
        h(
          "ol",
          { class: "timeline" },
          steps.map((s, i) =>
            h("li", { class: i <= steps.indexOf(order.stage) ? "done" : "" }, [
              h("span", String(i + 1)),
              h("div", [
                h("b", stage(s)),
                h("small", stamp(order.history.find((e) => e.stage === s)?.at)),
              ]),
            ]),
          ),
        ),
        order.recipient
          ? h("section", { class: "destination" }, [
 h("div",{class:"destination-heading"},[h("h3","Delivery details"),languageSelect()]),
              h("h3",{translate:"no"},order.recipient.name),
              h(
                "p",{translate:"no"},
                [
                  order.recipient.address,
                  order.recipient.city,
                  order.recipient.postalCode,
                ]
                  .filter(Boolean)
                  .join(", "),
              ),
              order.recipient.deliveryPhone
                ? h(
                    "a",
                    {
                      href:
                        "tel:" +
                        order.recipient.deliveryPhone.replace(/[^+0-9]/g, ""),
                    },
                    order.recipient.deliveryPhone,
                  )
                : null,
              h(
                "small",
                "Preference: " +
                  (order.recipient.deliveryPreference ?? "standard"),
              ),
              order.recipient.deliveryInstructions
                ? h(
                    "p",
                    { class: "instructions" },
                    order.recipient.deliveryInstructions,
                  )
                : null,
            ])
          : null,
        h(
          "p",
          { class: "muted" },
          "Expected delivery · " + stamp(order.expectedDeliveryAt),
        ),
        h("div", { class: "actions" }, [
          button(
            "Mark delivered",
            () => {
              if (
                !window.confirm("Confirm that you have delivered this parcel?")
              )
                return;
              run(async () => {
                await api("/orders/" + order.id + "/complete", {});
                notice.value =
                  "Delivery completed. Your availability will update automatically.";
              });
            },
            "primary",
            !order.canComplete,
          ),
          button(
            "Need help?",
            () => {
              tab.value = "support";
              supportOrder.value = order.id;
            },
            "secondary",
          ),
        ]),
        !order.canComplete
          ? h(
              "small",
              { class: "muted" },
              "You can confirm delivery once this parcel is out for delivery.",
            )
          : null,
      ]);
    }
    function deliveries(p: Profile) {
      const active = p.orders.filter((o) => o.active),
        history = p.orders.filter((o) => !o.active);
      return [
        h("div", { class: "section-heading" }, [
          h("div", [
            h("span", { class: "eyebrow" }, "YOUR ROUTE, AT A GLANCE"),
            h(
              "h1",
              active.length
                ? "Your next stop awaits."
                : p.onDuty
                  ? "Ready when you are."
                  : "Take a well-earned break.",
            ),
          ]),
          pill(p.onDuty ? "On duty" : "Off duty", p.onDuty ? "blue" : ""),
        ]),
        h("div", { class: "metrics" }, [
          h("div", [
            h("small", "Completed deliveries · training total"),
            h(
              "strong",
              completedDeliverySummary(p.completedOrders, p.profileDetails)
                .total,
            ),
            h(
              "small",
              p.completedOrders +
                " recorded + " +
                completedDeliverySummary(p.completedOrders, p.profileDetails)
                  .example +
                " sample history",
            ),
          ]),
          h("div", [
            h("small", "Current assignments"),
            h("strong", active.length),
          ]),
          h("div", [
            h("small", "Vehicle"),
            h("strong", { class: "vehicle" }, p.vehicleType),
          ]),
        ]),
        ...active.map(orderCard),
        !active.length
          ? h("section", { class: "card empty" }, [
              h("div", { class: "empty-icon" }, "↗"),
              h(
                "h2",
                p.onDuty
                  ? "Waiting for your next assignment"
                  : "You’re currently off duty",
              ),
              h(
                "p",
                p.onDuty
                  ? "Matching shipped orders are assigned automatically. You don’t need to accept them manually."
                  : "Turn on duty when you’re ready to receive deliveries.",
              ),
              !p.onDuty
                ? button("Go on duty", () =>
                    run(async () => {
                      await api("/duty", { onDuty: true });
                      notice.value = "You’re on duty.";
                    }),
                  )
                : null,
            ])
          : null,
        h("section", { class: "schedule" }, [
          h("b", "Automatic progress stays on"),
          h(
            "p",
            "Confirmed immediately → shipped at 1 hour → out for delivery at 5 hours → delivered at 15 hours. Timings start at order confirmation. An available matching partner is required.",
          ),
        ]),
        h("section", { class: "card" }, [
          h("h2", "Recent delivery history"),
          h(
            "p",
            { class: "muted" },
            "Saved assignments only · last 30 records",
          ),
          history.length
            ? h(
                "div",
                { class: "history" },
                history.map((o) =>
                  h("div", { class: "row history-row" }, [
                    h("div", [
                      h("b", short(o.id)),
                      h("small", "Assigned · " + stamp(o.assignedAt)),
                      h(
                        "small",
                        (o.itemCount ?? 0) +
                          " items · " +
                          (o.releasedAt
                            ? "Closed · " + stamp(o.releasedAt)
                            : "Active"),
                      ),
                    ]),
                    pill(
                      o.status === "cancelled"
                        ? "Cancelled"
                        : o.stage === "delivered"
                          ? "Delivered"
                          : "Released",
                      o.stage === "delivered" ? "blue" : "",
                    ),
                  ]),
                ),
              )
            : h(
                "p",
                { class: "muted" },
                "Your completed deliveries will appear here.",
              ),
        ]),
      ];
    }
    function support(p: Profile) {
      const thread = currentTicket.value;
      return [
        h("div", { class: "section-heading" }, [
          h("div", [
            h("span", { class: "eyebrow" }, "STAY CONNECTED"),
            h("h1", "A little help, on the road."),
          ]),
        ]),
        h(
          "p",
          { class: "muted" },
          "Send delivery or customer-related issues to the staff support team. Their replies appear here.",
        ),
        h("div", { class: "support-grid" }, [
          h("section", { class: "card" }, [
            h("h2", "Contact staff"),
            h(
              "form",
              {
                onSubmit: (e: Event) => {
                  e.preventDefault();
                  run(async () => {
                    await api("/support", {
                      subject: subject.value,
                      message: message.value,
                      ...(supportOrder.value
                        ? { orderId: supportOrder.value }
                        : {}),
                    });
                    message.value = "";
                    notice.value = "Request sent to the staff support inbox.";
                  });
                },
              },
              [
                h("label", [
                  "Topic",
                  h(
                    "select",
                    {
                      value: subject.value,
                      onChange: (e: Event) =>
                        (subject.value = (e.target as HTMLSelectElement).value),
                    },
                    [
                      "Delivery assistance",
                      "Customer unavailable",
                      "Address problem",
                      "Vehicle issue",
                      "Other",
                    ].map((s) => h("option", { value: s }, s)),
                  ),
                ]),
                h("label", [
                  "Related order",
                  h(
                    "select",
                    {
                      value: supportOrder.value,
                      onChange: (e: Event) =>
                        (supportOrder.value = (
                          e.target as HTMLSelectElement
                        ).value),
                    },
                    [
                      h("option", { value: "" }, "General request"),
                      ...p.orders.map((o) =>
                        h("option", { value: o.id }, short(o.id)),
                      ),
                    ],
                  ),
                ]),
                h("label", [
                  "Message",
                  h("textarea", {
                    rows: 4,
                    required: true,
                    maxlength: 2000,
                    value: message.value,
                    placeholder: "Tell the team what you need help with…",
                    onInput: (e: Event) =>
                      (message.value = (e.target as HTMLTextAreaElement).value),
                  }),
                ]),
                h(
                  "button",
                  {
                    type: "submit",
                    disabled:
                      operation.isPending.value || !message.value.trim(),
                  },
                  "Send request",
                ),
              ],
            ),
            h("h3", "Your requests"),
            ...p.tickets.map((t) =>
              h(
                "button",
                {
                  class: "ticket " + (ticket.value === t.id ? "selected" : ""),
                  onClick: () => {
                    ticket.value = t.id;
                    reply.value = "";
                  },
                },
                [
                  h("b", t.subject.replace(/^\[Delivery · .*?\] /, "")),
                  h(
                    "small",
                    t.status.replaceAll("_", " ") + " · " + stamp(t.updatedAt),
                  ),
                ],
              ),
            ),
            !p.tickets.length
              ? h("p", { class: "muted" }, "No requests yet.")
              : null,
          ]),
          h(
            "section",
            { class: "card conversation" },
            thread
              ? [
                  h("h2", thread.subject.replace(/^\[Delivery · .*?\] /, "")),
                  pill(thread.status.replaceAll("_", " ")),
                  h(
                    "div",
                    { class: "messages" },
                    thread.messages.map((m) =>
                      h(
                        "div",
                        {
                          class:
                            "bubble " +
                            (m.sender === "staff" ? "received" : "sent"),
                        },
                        [
                          h(
                            "small",
                            (m.sender === "staff" ? "Staff" : "You") +
                              " · " +
                              stamp(m.createdAt),
                          ),
                          h("p", { translate: "no" }, m.message),
                        ],
                      ),
                    ),
                  ),
                  h(
                    "form",
                    {
                      onSubmit: (e: Event) => {
                        e.preventDefault();
                        run(async () => {
                          await api("/support/" + thread.id + "/reply", {
                            message: reply.value,
                          });
                          reply.value = "";
                          notice.value = "Reply sent.";
                        });
                      },
                    },
                    [
                      h("label", [
                        "Reply",
                        h("textarea", {
                          rows: 3,
                          required: true,
                          maxlength: 2000,
                          value: reply.value,
                          onInput: (e: Event) =>
                            (reply.value = (
                              e.target as HTMLTextAreaElement
                            ).value),
                        }),
                      ]),
                      h(
                        "button",
                        {
                          type: "submit",
                          disabled:
                            operation.isPending.value || !reply.value.trim(),
                        },
                        "Send reply",
                      ),
                    ],
                  ),
                ]
              : [
                  h("h2", "Your conversation"),
                  h(
                    "p",
                    { class: "muted" },
                    "Select a request to read staff replies.",
                  ),
                ],
          ),
        ]),
      ];
    }
    function account(p: Profile) {
      return [
        h("div", { class: "section-heading" }, [
          h("div", [
            h("span", { class: "eyebrow" }, "YOUR PARTNER PROFILE"),
            h("h1", "Good to have you on board."),
          ]),
        ]),
        h("section", { class: "card profile-card" }, [
          h("img", {
            class: "avatar courier-avatar large",
            src: courierAvatar,
            alt: "Delivery partner avatar",
            width: 76,
            height: 76,
          }),
          h("h2", { translate: "no" }, p.name),
          h("p", { class: "muted" }, p.code),
          h("section", { class: "practice-history" }, [
            h("h3", "Practice delivery history"),
            h(
              "p",
              { class: "muted" },
              "Illustrative records for training. These are separate from your actual orders and completed total.",
            ),
            ...(Array.isArray(p.profileDetails?.practiceOrders)
              ? p.profileDetails.practiceOrders
              : []
            ).map((o: any) =>
              h("div", { class: "row history-row" }, [
                h("div", [
                  h("b", o.reference),
                  h(
                    "small",
                    o.day + " · " + o.city + " · " + o.items + " items",
                  ),
                ]),
                pill(o.result, o.result === "Delivered" ? "blue" : ""),
              ]),
            ),
          ]),
          h(
            "dl",
            { class: "driver-details" },
            Object.entries(p.profileDetails ?? {})
              .filter(([, value]) => typeof value === "string")
              .flatMap(([key, value]) => [
                h("dt", key.replace(/([A-Z])/g, " $1")),
                h("dd", value),
              ]),
          ),
          h("div", { class: "metrics" }, [
            h("div", [
              h("small", "Experience"),
              h(
                "strong",
                p.experienceYears == null
                  ? "Not set"
                  : p.experienceYears + " years",
              ),
            ]),
            h("div", [
              h("small", "Staff rating"),
              h("strong", p.rating ? "★ " + p.rating + "/5" : "Not rated"),
            ]),
            h("div", [
              h("small", "Orders completed · training total"),
              h(
                "strong",
                completedDeliverySummary(p.completedOrders, p.profileDetails)
                  .total,
              ),
              h(
                "small",
                p.completedOrders +
                  " recorded + " +
                  completedDeliverySummary(p.completedOrders, p.profileDetails)
                    .example +
                  " sample history",
              ),
            ]),
          ]),
          h(
            "p",
            "Delivery areas: " +
              (p.zones.length ? p.zones.join(" · ") : "All areas"),
          ),
          h(
            "p",
            { class: "muted" },
            "Experience, rating and delivery areas are maintained by staff. Completed orders come from your delivery history.",
          ),
          h(
            "form",
            {
              class: "vehicle-form",
              onSubmit: (e: Event) => {
                e.preventDefault();
                run(async () => {
                  await api("/vehicle", {
                    vehicleType: vehicle.value || p.vehicleType,
                  });
                  notice.value = "Vehicle updated on the staff site.";
                  vehicle.value = "";
                });
              },
            },
            [
              h("label", [
                "Your vehicle",
                h(
                  "select",
                  {
                    value: vehicle.value || p.vehicleType,
                    onChange: (e: Event) =>
                      (vehicle.value = (e.target as HTMLSelectElement).value),
                  },
                  ["Bicycle", "Motorcycle", "Car", "Van", "Walking"].map((s) =>
                    h("option", { value: s }, s),
                  ),
                ),
              ]),
              h(
                "button",
                { type: "submit", disabled: operation.isPending.value },
                "Save vehicle",
              ),
            ],
          ),
        ]),
      ];
    }
    return () => {
      const p = profile.data.value;
      return h("div", { class: "shell partner-app" }, [
        h("header", [
          languageSelect(),
          themeToggle(),
          h("a", { class: "brand", href: "#", translate: "no" }, [
            h("img", {
              class: "partner-logo",
              src: brandLogoImage,
              alt: "Solaistore",
              width: 52,
              height: 52,
            }),
            h("span", ["Solaistore", h("small", "DELIVERY PARTNER")]),
          ]),
          token.value
            ? button(
                "Sign out",
                () =>
                  run(async () => {
                    await api("/logout", {});
                    clearSession();
                    void loadDirectory();
                  }),
                "quiet",
              )
            : pill("Local training app"),
        ]),
        h(
          "main",
          token.value
            ? [
                p
                  ? h("div", { class: "partner-bar" }, [
                      h("div", { class: "row" }, [
                        h("img", {
                          class: "avatar courier-avatar",
                          src: courierAvatar,
                          alt: "Delivery partner avatar",
                          width: 48,
                          height: 48,
                        }),
                        h("div", [
                          h("b", { translate: "no" }, p.name),
                          h(
                            "small",
                            p.onDuty
                              ? p.orders.some((o) => o.active)
                                ? "On duty · finish your delivery before going off duty"
                                : "Accepting matching deliveries"
                              : "Not accepting new assignments",
                          ),
                        ]),
                      ]),
                      h(
                        "button",
                        {
                          class: "duty " + (p.onDuty ? "on" : ""),
                          "aria-pressed": p.onDuty,
                          disabled:
                            operation.isPending.value ||
                            (p.onDuty && p.orders.some((o) => o.active)),
                          title:
                            p.onDuty && p.orders.some((o) => o.active)
                              ? "Finish the current delivery before going off duty."
                              : "Change duty status",
                          onClick: () =>
                            run(async () => {
                              await api("/duty", { onDuty: !p.onDuty });
                              notice.value = p.onDuty
                                ? "You’re off duty."
                                : "You’re on duty and available for matching orders.";
                            }),
                        },
                        [
                          h("span", { class: "switch" }),
                          p.onDuty ? "On duty" : "Off duty",
                        ],
                      ),
                    ])
                  : null,
                h(
                  "nav",
                  { "aria-label": "Partner pages" },
                  ["deliveries", "earnings", "support", "profile"].map((s) =>
                    h(
                      "button",
                      {
                        class: tab.value === s ? "active" : "",
                        "aria-current": tab.value === s ? "page" : undefined,
                        onClick: () => (tab.value = s),
                      },
                      s === "deliveries"
                        ? "My deliveries"
                        : s === "earnings"
                          ? earningsLabel("nav")
                        : s === "support"
                          ? "Support"
                          : "My profile",
                    ),
                  ),
                ),
                error.value || profile.error.value
                  ? h("div", { class: "alert error", role: "alert" }, [
                      error.value || (profile.error.value as Error).message,
                      button(
                        "Retry",
                        () => {
                          error.value = "";
                          void profile.refetch();
                        },
                        "quiet",
                      ),
                    ])
                  : null,
                notice.value
                  ? h("p", { class: "alert", role: "status" }, notice.value)
                  : null,
                ...(p
                  ? tab.value === "support"
                    ? support(p)
                    : tab.value === "profile"
                      ? account(p)
                      : tab.value === "earnings"
                        ? [h(EarningsDashboard, {
                            driverId: p.id, data: earnings.data.value, rating: p.rating,
                            completedOrders: p.completedOrders, failed: !!earnings.error.value,
                            fetching: earnings.isFetching.value, onRetry: () => void earnings.refetch(),
                          })]
                        : deliveries(p)
                  : [
                      h("section", { class: "card empty", "aria-busy": true }, [
                        h("div", { class: "loader" }),
                        h("p", "Loading your deliveries…"),
                      ]),
                    ]),
              ]
            : [
                h("div", { class: "login-grid" }, [
                  h("section", { class: "welcome" }, [
                    h("span", { class: "eyebrow" }, "THE LAST MILE, TOGETHER"),
                    h("h1", ["Every delivery.", h("br"), "A little closer."]),
                    h(
                      "p",
                      "Your deliveries, your availability, your team. All in one small workspace.",
                    ),
                    h("div", { class: "route-art", "aria-hidden": true }, [
                      h("span", "●"),
                      h("i"),
                      h("span", "↗"),
                    ]),
                    h(
                      "small",
                      "Connected to Solaistore staff · updates every second",
                    ),
                  ]),
                  h("section", { class: "card login" }, [
                    h("h2", "Welcome, partner."),
                    h(
                      "p",
                      { class: "muted" },
                      "Choose your name to get started.",
                    ),
                    error.value || directoryRequest.error.value
                      ? h("p", { class: "alert error", role: "alert" },
                          error.value || "Delivery service is reconnecting. Retrying automatically…")
                      : null,
                    !directory.value.length && directoryRequest.isFetching.value
                      ? h("p", { class: "muted", role: "status" }, "Connecting to delivery service…")
                      : null,
                    h(
                      "form",
                      {
                        onSubmit: (e: Event) => {
                          e.preventDefault();
                          login();
                        },
                      },
                      [
                        h("label", [
                          "Driver name",
                          h("input", {
                            required: true,
                            list: "drivers",
                            autocomplete: "username",
                            value: identity.value,
                            placeholder: "Type your name",
                            onInput: (e: Event) => {
                              identity.value = (
                                e.target as HTMLInputElement
                              ).value;
                              selected.value = "";
                            },
                          }),
                        ]),
                        h(
                          "datalist",
                          { id: "drivers" },
                          directory.value.map((d) =>
                            h("option", { value: d.name }, d.code),
                          ),
                        ),
                        h("label", [
                          "Or select your driver account",
                          h(
                            "select",
                            {
                              value: selected.value,
                              onChange: (e: Event) => {
                                selected.value = (
                                  e.target as HTMLSelectElement
                                ).value;
                                identity.value =
                                  directory.value.find(
                                    (d) => d.id === selected.value,
                                  )?.name ?? "";
                              },
                            },
                            [
                              h("option", { value: "" }, "Choose a driver"),
                              ...directory.value.map((d) =>
                                h(
                                  "option",
                                  { value: d.id },
                                  d.name + " · " + d.code,
                                ),
                              ),
                            ],
                          ),
                        ]),
                        h("label", [
                          "Password",
                          h("span", { class: "password-field" }, [
                            h("input", {
                              type: show.value ? "text" : "password",
                              required: true,
                              autocomplete: "current-password",
                              value: password.value,
                              onInput: (e: Event) =>
                                (password.value = (
                                  e.target as HTMLInputElement
                                ).value),
                            }),
                            h(
                              "button",
                              {
                                type: "button",
                                class: "quiet",
                                onClick: () => (show.value = !show.value),
                                "aria-label": show.value
                                  ? "Hide password"
                                  : "Show password",
                              },
                              show.value ? "Hide" : "Show",
                            ),
                          ]),
                        ]),
                        h(
                          "small",
                          { class: "muted" },
                          "For this local training app, your password is your full driver name.",
                        ),
                        h(
                          "button",
                          {
                            type: "submit",
                            disabled: operation.isPending.value,
                          },
                          operation.isPending.value
                            ? "Signing in…"
                            : "Sign in →",
                        ),
                      ],
                    ),
                    !directory.value.length
                      ? button(
                          "Reload driver list",
                          () => void loadDirectory(),
                          "quiet",
                        )
                      : null,
                  ]),
                ]),
              ],
        ),
        h("footer", [
          h("span", "© " + new Date().getFullYear() + " Solaistore"),
          h(
            "span",
            "Partner workspace · Automatic training timeline, no live GPS",
          ),
        ]),
      ]);
    };
  },
});
