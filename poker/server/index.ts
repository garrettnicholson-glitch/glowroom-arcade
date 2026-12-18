// Deployed as the Supabase edge function "poker". The import is pinned to one commit of this repo,
// so what runs on the server only changes when this function is redeployed.
import { makeServer } from "https://raw.githubusercontent.com/garrettnicholson-glitch/glowroom-arcade/5900d1015b2cdf4750d1287efb3a603adb62e781/poker/server/serve.js";
Deno.serve(makeServer(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!));
