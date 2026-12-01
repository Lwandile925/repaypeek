
import { supabase } from "./supabaseClient.js";

export async function saveCalculation({ title, tool, inputs, results }) {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) throw userError;
  if (!user) throw new Error("Please sign in before saving.");

  const { data, error } = await supabase
    .from("saved_calculations")
    .insert({
      user_id: user.id,
      title,
      tool,
      inputs,
      results,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getSavedCalculations() {
  const { data, error } = await supabase
    .from("saved_calculations")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data;
}

export async function deleteSavedCalculation(id) {
  const { error } = await supabase
    .from("saved_calculations")
    .delete()
    .eq("id", id);

  if (error) throw error;
}
