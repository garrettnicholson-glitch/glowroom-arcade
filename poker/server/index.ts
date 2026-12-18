// Deployed as the Supabase edge function "poker". The import is pinned to one commit of this repo,
// so what runs on the server only changes when this function is redeployed.
import { makeServer } from "https://raw.githubusercontent.com/garrettnicholson-glitch/glowroom-arcade/7a69ae6914fcaabbc4fec8099b6813c1dc30a419/poker/server/serve.js";
Deno.serve(makeServer(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!));
