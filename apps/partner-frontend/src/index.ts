import {brandLogoImage} from '../../../packages/ui/src/brand-logo-image.ts';
const favicon=document.createElement('link');favicon.rel='icon';favicon.href=brandLogoImage;document.head.append(favicon);
import { createApp } from "vue";
import { VueQueryPlugin } from "@tanstack/vue-query";
import { PartnerApp, partnerQueryClient } from "./app.ts";
import "./style.css";
import "./earnings.css";
import "../../../packages/ui/src/theme.css";
import "../../../packages/ui/src/theme-system.css";
createApp(PartnerApp)
  .use(VueQueryPlugin, { queryClient: partnerQueryClient })
  .mount("#app");
