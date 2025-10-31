import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { limit = 20 } = await req.json();

    const itchResponse = await fetch(
      `https://itch.io/games/tag-horror?format=json`
    );

    if (!itchResponse.ok) {
      throw new Error("Failed to fetch from itch.io");
    }

    const itchData = await itchResponse.json();
    const games = itchData.games || [];

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const imported = [];
    const skipped = [];

    for (const game of games.slice(0, limit)) {
      const sourceId = game.id?.toString() || game.url;

      const { data: existing } = await supabase
        .from("games")
        .select("id")
        .eq("source", "itch")
        .eq("source_id", sourceId)
        .maybeSingle();

      if (existing) {
        skipped.push(game.title);
        continue;
      }

      const { error } = await supabase.from("games").insert({
        title: game.title,
        thumbnail_url: game.cover_url || game.still_cover_url || null,
        description: game.short_text || "",
        genres: ["Horror", "Indie"],
        itch_url: game.url,
        is_demo: false,
        source: "itch",
        source_id: sourceId,
      });

      if (!error) {
        imported.push(game.title);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        imported: imported.length,
        skipped: skipped.length,
        details: { imported, skipped },
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});