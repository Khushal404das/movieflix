// The Worker's entry point: the page cache in front of the OpenNext build.
import openNext from "../.open-next/worker.js";
import { withPageCache } from "./page-cache.mjs";

export * from "../.open-next/worker.js";

export default {
  fetch(request, env, ctx) {
    return withPageCache(request, ctx, env.CF_VERSION_METADATA?.id, (req) => openNext.fetch(req, env, ctx));
  },
};
