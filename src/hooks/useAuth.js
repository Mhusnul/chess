import { useCallback, useEffect, useState } from "react";
import { supabase } from "../utils/supabase";
import { isAdmin } from "../utils/adminAuth";

async function loadUserContext(sessionUser) {
  if (!sessionUser) {
    return { user: null, profile: null, isAdminUser: false };
  }

  const [{ data: profileData }, adminFlag] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .eq("user_id", sessionUser.id)
      .maybeSingle(),
    isAdmin(sessionUser.id),
  ]);

  let resolvedProfile = profileData;
  if (!resolvedProfile) {
    const fallback = {
      user_id: sessionUser.id,
      full_name: sessionUser.user_metadata?.full_name || "",
      email: sessionUser.email || "",
      phone: sessionUser.user_metadata?.phone || "",
    };
    const { data: inserted } = await supabase
      .from("profiles")
      .upsert(fallback, { onConflict: "user_id" })
      .select()
      .maybeSingle();
    resolvedProfile = inserted || fallback;
  }

  return {
    user: sessionUser,
    profile: resolvedProfile,
    isAdminUser: adminFlag,
  };
}

export function useAuth() {
  const [state, setState] = useState({
    user: null,
    profile: null,
    isAdminUser: false,
    loading: true,
  });

  const syncSession = useCallback(async (sessionUser) => {
    const next = await loadUserContext(sessionUser);
    setState({ ...next, loading: false });
    return next;
  }, []);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      const next = await loadUserContext(data.session?.user ?? null);
      if (active) setState({ ...next, loading: false });
    });

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!active) return;
        loadUserContext(session?.user ?? null).then((next) => {
          if (active) setState({ ...next, loading: false });
        });
      },
    );

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const refreshProfile = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    return syncSession(data.session?.user ?? null);
  }, [syncSession]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setState({
      user: null,
      profile: null,
      isAdminUser: false,
      loading: false,
    });
  }, []);

  return {
    user: state.user,
    profile: state.profile,
    isAdminUser: state.isAdminUser,
    loading: state.loading,
    refreshProfile,
    signOut,
  };
}

export default useAuth;
