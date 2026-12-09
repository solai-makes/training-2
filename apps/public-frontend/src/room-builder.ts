import type {RoomSetInfo} from './room-cart.ts';
import {RoomBundle} from './room-bundle.ts';
import type {RoomBundleLine} from './room-bundle-data.ts';
import {sectorDetails,type RoomSector} from './room-sectors-data.ts';
import { localCartToast } from "../../../packages/ui/src/local-cart-toast.ts";
import "../../../packages/ui/src/local-cart-toast.css";
import {
  defineComponent,
  ref,
  computed,
  onMounted,
  onBeforeUnmount,
  watch,
  type PropType,
} from "vue";
import { h } from "../../../packages/ui/src/language.ts";
import {
  money,
  artSvg,
  type Product,
} from "../../../packages/ui/src/storefront.ts";
import {
  ROOM_SLOTS,
  roomChoices,
  recommendRoom,
  roomQuote,
  parseRoomSave,
  type RoomPlan,
} from "./room-builder-data.ts";
import "./room-builder.css";
export const RoomBuilder = defineComponent({
  props: {
    sector:{type:String as PropType<RoomSector>,default:"general"},
    onBack:{type:Function as PropType<()=>void>,required:false},
    products: { type: Array as PropType<Product[]>, required: true },
    onAddRoom: {
      type: Function as PropType<(products:Product[], room?:RoomSetInfo)=>boolean>,
      required: true,
    },
  },
  setup(props) {
    const sector=sectorDetails(props.sector),storageKey=sector?.storageKey??"solaistore.room-builder.v1";
    type Snapshot={budget:number;plan:RoomPlan;night:boolean;image:string|null};const compare=ref(false),snapshots=ref<Array<Snapshot|null>>([null,null]);
    function capture(index:number){let image:string|null=null;try{image=room?.capture()??null;}catch{}snapshots.value[index]={budget:budget.value,plan:{...plan.value},night:night.value,image};compare.value=true;}
    function applySnapshot(snapshot:Snapshot){clearTimeout(budgetTimer);budgetText.value=String(snapshot.budget);plan.value={...snapshot.plan};night.value=snapshot.night;sync();message.value="Compared setup restored. Current prices and stock apply.";}
    const host = ref<HTMLElement | null>(null),
      budgetText = ref(String(sector?.budget??30000)),
      plan = ref<RoomPlan>({}),
      selected = ref<string>(sector?.priority[0]??"lamp"),
      night = ref(sector?.night??false),
      rotation = ref(false),
      message = ref(""),
      modelError = ref(""),
      query = ref(""),
      loading = ref(true);
    let budgetTimer: ReturnType<typeof setTimeout> | undefined;
    let toast: ReturnType<typeof localCartToast> | undefined;
    let room: ReturnType<typeof import("./room3d.ts").mountRoom3D> | undefined,
      disposed = false,
      seeded = false;
    const budget = computed(() => Number(budgetText.value)),
      validBudget = computed(
        () =>
          budgetText.value.trim() !== "" &&
          Number.isSafeInteger(budget.value) &&
          budget.value >= 0 &&
          budget.value <= 3000000,
      ),
      quote = computed(() => roomQuote(props.products, plan.value)),
      remaining = computed(() => budget.value - quote.value.total),
      slot = computed(() => ROOM_SLOTS.find((s) => s.key === selected.value)!),
      choices = computed(() =>
        roomChoices(props.products, selected.value).filter((p) =>
          p.name.toLowerCase().includes(query.value.toLowerCase()),
        ),
      ),
      current = computed(() =>
        props.products.find((p) => p.id === plan.value[selected.value]),
      );
    function updateBundle(lines:RoomBundleLine[]){if(lines.reduce((n,l)=>n+l.quantity,0)>1000)return;const next:RoomPlan={},counts=new Map<string,number>();for(const line of lines){const slot=ROOM_SLOTS.find(s=>roomChoices(props.products,s.key).some(p=>p.id===line.productId));if(!slot)continue;for(let n=0;n<line.quantity;n++){const count=counts.get(slot.key)??0;next[slot.key+(count?':'+count:'')]=line.productId;counts.set(slot.key,count+1);}}plan.value=next;sync();}
    function sync() {
      room?.setIncluded([
        ...new Set(
          Object.keys(plan.value)
            .filter((key) => !!plan.value[key])
            .map((key) => key.split(":")[0]),
        ),
      ]);
      if (plan.value[selected.value]) room?.setSelected(selected.value);
      room?.setMood(night.value);
    }
    function choose(key: string) {
      selected.value = key.split(":")[0];
      query.value = "";
      sync();
    }
    function recommend() {
      clearTimeout(budgetTimer);
      if (!validBudget.value) return;
      plan.value = recommendRoom(props.products, budget.value,sector?{priority:sector.priority,preferredWords:sector.preferredWords}:undefined);
      message.value = Object.keys(plan.value).length
        ? "Suggested in-stock pieces within your budget. Swap any piece to make it yours."
        : "No matching pieces fit this budget. Try a larger amount.";
      sync();
    }
    function pick(product: Product) {
      plan.value = { ...plan.value, [selected.value]: product.id };
      message.value = product.name + " selected.";
      sync();
    }
    function remove() {
      const next = { ...plan.value };
      for(const key of Object.keys(next))if(key.split(':')[0]===selected.value)delete next[key];
      plan.value = next;
      message.value = "Piece removed from this setup.";
      sync();
    }
    function save() {
      if (!validBudget.value) return;
      try {
        localStorage.setItem(
          storageKey,
          JSON.stringify({ budget: budget.value, plan: plan.value }),
        );
        message.value = "Setup saved in this browser.";
      } catch {
        message.value = "This browser could not save the setup.";
      }
    }
    function load() {
      clearTimeout(budgetTimer);
      try {
        const saved = parseRoomSave(
          localStorage.getItem(storageKey) ?? "",
        );
        if (!saved) {
          message.value = "No valid saved setup in this browser yet.";
          return;
        }
        budgetText.value = String(saved.budget);
        plan.value = saved.plan;
        message.value =
          "Saved setup loaded. Current catalog prices and stock apply.";
        sync();
      } catch {
        message.value = "Saved setup is unavailable in this browser.";
      }
    }
    function cheaper() {
      const first = roomChoices(props.products, selected.value).find(
        (p) => !current.value || p.price < current.value.price,
      );
      if (first) pick(first);
      else
        message.value = "This is already the lowest-priced available option.";
    }
    const button = (
      label: string,
      action: () => void,
      disabled = false,
      extra = "",
    ) =>
      h(
        "button",
        {
          type: "button",
          class: "rb-button " + extra,
          disabled,
          onClick: action,
        },
        label,
      );
    onMounted(async () => {
      toast = localCartToast(host.value!);
      try {
        const { mountRoom3D } = await import("./room3d.ts");
        if (disposed) return;
        room = mountRoom3D(host.value!, choose);
        room.setSector(props.sector);
        sync();
      } catch {
        modelError.value =
          "3D preview is unavailable here. You can still build your setup using the product list.";
      } finally {
        loading.value = false;
      }
    });
    watch(
      () => props.products,
      () => {
        if (!seeded && props.products.length) {
          seeded = true;
          recommend();
        }
        sync();
      },
      { immediate: true, deep: true },
    );
    watch(night, sync);
    onBeforeUnmount(() => {
      disposed = true;
      clearTimeout(budgetTimer);
      toast?.dispose();
      room?.dispose();
    });
    return () =>
      h("section", { class: "room-builder rb-sector-"+props.sector }, [
        h("header", { class: "rb-heading" }, [
          h("div", [
            h("span", { class: "rb-eyebrow" }, sector?.title??"YOUR SPACE. YOUR BUDGET."),
            h("h1", sector?.tagline??"Build a room that feels like you."),
            h("p",sector?.description??"Swap the pieces. Watch your budget. Make it your own."),
 props.onBack?button("← Explore 3D spaces",()=>props.onBack?.()):null,
          ]),
          h("span", { class: "rb-badge" }, "Interactive room planner"),
        ]),
        h(
          "form",
          {
            class: "rb-budget",
            onSubmit: (e: Event) => {
              e.preventDefault();
              recommend();
            },
          },
          [
            h("label", [
              "Your budget · JPY",
              h("input", {
                type: "number",
                min: 0,
                max: 3000000,
                step: 1,
                required: true,
                value: budgetText.value,
                onInput: (e: Event) => {
                  budgetText.value = (e.target as HTMLInputElement).value;
                  clearTimeout(budgetTimer);
                  if (validBudget.value)
                    budgetTimer = setTimeout(recommend, 450);
                },
              }),
            ]),
            h(
              "button",
              {
                type: "submit",
                class: "rb-button primary",
                disabled: !validBudget.value,
              },
              "Suggest my setup",
            ),
            button("Save setup", save, !validBudget.value),
            button("Load saved", load),
            h(
              "small",
              "Budget up to ¥3,000,000. Larger setups include available quantities across up to 50 different products. Subtotal excludes tax/delivery.",
            ),
          ],
        ),
        h(RoomBundle,{roomKey:'planner-'+props.sector,title:sector?.title??'Your room preview',products:props.products,choices:[...new Map(ROOM_SLOTS.flatMap(slot=>roomChoices(props.products,slot.key)).map(p=>[p.id,p])).values()],initialItems:quote.value.selected.filter(i=>i.product).map(i=>({productId:i.product!.id,quantity:i.quantity})),ready:seeded,canBuy:validBudget.value&&remaining.value>=0,onAddRoom:props.onAddRoom,onChange:updateBundle}),
        message.value
          ? h("p", { class: "rb-notice", role: "status" }, message.value)
          : null,
        sector?h("section",{class:"rb-compare"},[h("div",{class:"rb-compare-heading"},[h("div",[h("h2","Compare two setups"),h("p","Capture A and B, then compare their appearance, current cost and stock.")]),button(compare.value?"Hide comparison":"Show comparison",()=>compare.value=!compare.value)]),h("div",{class:"rb-actions"},[button("Capture setup A",()=>capture(0),!quote.value.selected.length||!validBudget.value),button("Capture setup B",()=>capture(1),!quote.value.selected.length||!validBudget.value)]),compare.value?h("div",{class:"rb-compare-grid"},snapshots.value.map((snapshot,index)=>{const q=snapshot?roomQuote(props.products,snapshot.plan):null;return h("article",{class:"rb-compare-card"},[h("h3",index===0?"Setup A":"Setup B"),snapshot&&q?[snapshot.image?h("img",{src:snapshot.image,alt:index===0?"Setup A preview":"Setup B preview"}):h("p","No preview image available."),h("strong",money(q.total)),h("p",q.pieces+" pieces selected"),h("p",q.unavailable?"Some items are unavailable.":"All selected items are in stock."),h("ul",q.selected.slice(0,3).map(item=>h("li",{translate:"no"},item.product?.name??"—"))),button("Use this setup",()=>applySnapshot(snapshot))]:h("p","Capture this setup to compare it.")]);})):null]):null,
 h("div", { class: "rb-layout" }, [
          h("div", { class: "rb-preview" }, [
            h("div", { class: "rb-toolbar" }, [
              h("b", "Your room preview"),
              button(
                night.value ? "☀ Day" : "☾ Night",
                () => (night.value = !night.value),
              ),
              button(rotation.value ? "Stop rotation" : "Rotate room", () => {
                rotation.value = !rotation.value;
                room?.setRotation(rotation.value);
              }),
              button("Reset view", () => room?.reset()),
            ]),
            h("div", { class: "rb-canvas", ref: host }),
            loading.value
              ? h("p", { class: "rb-preview-note" }, "Loading your room…")
              : null,
            modelError.value
              ? h(
                  "p",
                  { class: "rb-preview-note", role: "status" },
                  modelError.value,
                )
              : null,
            h(
              "p",
              { class: "rb-preview-note" },
              "Drag to rotate · select a marker. The preview shows one item per category; extra pieces are listed in your setup. Sizes and finishes may differ.",
            ),
            h(
              "div",
              { class: "rb-slots", "aria-label": "Choose a room piece" },
              ROOM_SLOTS.map((s, i) =>
                h(
                  "button",
                  {
                    type: "button",
                    class: selected.value === s.key ? "selected" : "",
                    "aria-pressed": selected.value === s.key,
                    onClick: () => choose(s.key),
                  },
                  [
                    i + 1 + " · " + s.label,
                    h("small", plan.value[s.key] ? "Included" : "Not included"),
                  ],
                ),
              ),
            ),
          ]),
          h("aside", { class: "rb-summary" }, [
            h("span", { class: "rb-eyebrow" }, "YOUR ROOM, SO FAR"),
            h("strong", { class: "rb-total" }, money(quote.value.total)),
            h("small", quote.value.pieces + " pieces selected"),
            h(
              "p",
              { class: remaining.value < 0 ? "rb-over" : "rb-remaining" },
              validBudget.value
                ? remaining.value >= 0
                  ? money(remaining.value) + " remaining"
                  : money(-remaining.value) + " over budget"
                : "Enter a valid whole-yen budget.",
            ),
            h("div", { class: "rb-budget-track", "aria-hidden": "true" }, [
              h("i", {
                style: {
                  width:
                    Math.min(
                      100,
                      budget.value > 0
                        ? (quote.value.total / budget.value) * 100
                        : quote.value.total
                          ? 100
                          : 0,
                    ) + "%",
                  background: remaining.value < 0 ? "#c46558" : "#397de0",
                },
              }),
            ]),
            h("div",{class:"rb-summary-list"},quote.value.selected.map((item) =>
              h("div", { class: "rb-summary-item" }, [
                h(
                  "button",
                  { type: "button", onClick: () => choose(item.key) },
                  item.label,
                ),
                h("span", [
                  h("small", item.product?.name ?? "Product unavailable"),
                  h("small",item.quantity+" units"),h("b", item.product ? money(item.product.price*item.quantity) : "—"),
                  !item.available
                    ? h(
                        "small",
                        { class: "rb-over" },
                        "Unavailable · replace this piece",
                      )
                    : null,
                ]),
              ]),
            )),
            !quote.value.selected.length
              ? h("p", "Choose a piece below or suggest a setup.")
              : null,
            button(
              "Add this setup to cart",
              () => {
                const items = quote.value.selected.flatMap((i) =>
                  i.product ? Array.from({length:i.quantity},()=>i.product!) : [],
                );
                const added = props.onAddRoom(items,{key:'planner-'+props.sector,name:sector?.title??'Your room preview'});
                message.value = added
                  ? "Your selected setup was added to the cart."
                  : "Cart was not changed. Check available quantities and try again.";
                if (added) toast?.show();
              },
              !validBudget.value ||
                remaining.value < 0 ||
                !quote.value.selected.length ||
                !!quote.value.unavailable,
              "primary",
            ),
            h(
              "small",
              "Quantities are shown per product. Stock and prices are checked again at checkout.",
            ),
          ]),
        ]),
        h("section", { class: "rb-catalog" }, [
          h("div", { class: "rb-catalog-heading" }, [
            h("div", [
              h("span", { class: "rb-eyebrow" }, "MAKE A LITTLE CHANGE"),
              h("h2", "Choose your " + slot.value.label),
            ]),
            h("div", { class: "rb-actions" }, [
              button("Find cheaper", cheaper),
              button("Remove this piece", remove, !plan.value[selected.value]),
            ]),
          ]),
          h("label", { class: "rb-search" }, [
            "Search matching products",
            h("input", {
              type: "search",
              value: query.value,
              placeholder: "Search " + slot.value.label.toLowerCase() + "…",
              onInput: (e: Event) =>
                (query.value = (e.target as HTMLInputElement).value),
            }),
          ]),
          h(
            "div",
            { class: "rb-products" },
            choices.value
              .slice(0, 24)
              .map((p) =>
                h(
                  "article",
                  {
                    class:
                      "rb-product " +
                      (p.id === plan.value[selected.value] ? "selected" : ""),
                  },
                  [
                    p.imageUrl
                      ? h("img", {
                          src: p.imageUrl,
                          alt: p.name,
                          loading: "lazy",
                        })
                      : h("div", { class: "rb-art", innerHTML: artSvg(p) }),
                    h("h3", p.name),
                    h("small", p.stock + " in stock"),
                    h("strong", money(p.price)),
                    h(
                      "button",
                      {
                        type: "button",
                        class:
                          "rb-button " +
                          (p.id === plan.value[selected.value]
                            ? ""
                            : "primary"),
                        "aria-pressed": p.id === plan.value[selected.value],
                        onClick: () => pick(p),
                      },
                      p.id === plan.value[selected.value]
                        ? "Selected"
                        : "Use in my room",
                    ),
                  ],
                ),
              ),
          ),
          !choices.value.length
            ? h(
                "p",
                "No matching in-stock products. Try another piece or search.",
              )
            : null,
          choices.value.length > 24
            ? h(
                "small",
                "Showing the 24 lowest-priced matches. Search to narrow the list.",
              )
            : null,
        ]),
      ]);
  },
});
