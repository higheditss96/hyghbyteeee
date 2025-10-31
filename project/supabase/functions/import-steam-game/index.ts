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
    const { appId } = await req.json();

    if (!appId) {
      return new Response(
        JSON.stringify({ error: "App ID is required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const steamResponse = await fetch(
      `https://store.steampowered.com/api/appdetails?appids=${appId}`
    );

    const steamData = await steamResponse.json();
    const gameData = steamData[appId];

    if (!gameData || !gameData.success) {
      return new Response(
        JSON.stringify({ error: "Game not found on Steam" }),
        {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const details = gameData.data;
    const genres = details.genres?.map((g: any) => g.description) || [];

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: existingGame } = await supabase
      .from("games")
      .select("id")
      .eq("source", "steam")
      .eq("source_id", appId)
      .maybeSingle();

    if (existingGame) {
      return new Response(
        JSON.stringify({ error: "Game already imported" }),
        {
          status: 409,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const { data: newGame, error } = await supabase
      .from("games")
      .insert({
        title: details.name,
        thumbnail_url: details.header_image,
        description: details.short_description || "",
        genres: genres,
        steam_url: `https://store.steampowered.com/app/${appId}`,
        is_demo: details.type === "demo",
        source: "steam",
        source_id: appId.toString(),
      })
      .select()
      .single();

    if (error) {
      throw error;
    }

    return new Response(
      JSON.stringify({ success: true, game: newGame }),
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