// Deployed as the Supabase edge function "poker". The import is pinned to one commit of this repo,
// so what runs on the server only changes when this function is redeployed.
import { makeServer } from "https://raw.githubusercontent.com/garrettnicholson-glitch/glowroom-arcade/9fb99d426f15f10710518308f1d549603e4c8340/poker/server/serve.js";
Deno.serve(makeServer(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!));
