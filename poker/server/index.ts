// Deployed as the Supabase edge function "poker". The import is pinned to one commit of this repo,
// so what runs on the server only changes when this function is redeployed.
import { makeServer } from "https://raw.githubusercontent.com/garrettnicholson-glitch/glowroom-arcade/d38aaa09e9c8a4f278717df03e152e4d36991e1a/poker/server/serve.js";
Deno.serve(makeServer(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!));
