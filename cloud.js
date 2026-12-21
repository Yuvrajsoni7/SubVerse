// The publishable key is intended for browser use. Database access is protected by RLS.
(() => {
  const url = "https://esrmozvewpuyniprsigg.supabase.co";
  const key = "sb_publishable_UYI04QX1Uz9g5pRxcMyGLw_Pc87hlFd";
  const query = new URLSearchParams(location.search);
  const fragment = new URLSearchParams(location.hash.slice(1));
  const oauthReturn = query.has("code") || query.has("error") || fragment.has("error");
  const guideKey = "subverse.oauth-guide";
  function setGuideIntent(value) {
    try {
      if (value) sessionStorage.setItem(guideKey, "1");
      else sessionStorage.removeItem(guideKey);
    } catch { /* Sign-in can continue when session storage is unavailable. */ }
  }
  let client;
  try {
    client = window.supabase?.createClient(url, key, {
      auth: { flowType: "pkce", detectSessionInUrl: true }
    });
  } catch { /* The UI reports unavailable cloud services. */ }
  function requireClient() {
    if (!client) throw new Error("Cloud services could not load. Check your connection.");
    return client;
  }
  function webOrigin() {
    if (!["http:", "https:"].includes(location.protocol)) {
      throw new Error("Open SubVerse through localhost or a hosted site to sign in.");
    }
    return new URL(".", location.href);
  }
  window.SubverseCloud = {
    available: Boolean(client),
    async session() {
      const { data, error } = await requireClient().auth.getSession();
      if (error) throw error;
      return data.session;
    },
    takeGuideReturn() {
      if (!oauthReturn) return false;
      let wanted = false;
      try { wanted = sessionStorage.getItem(guideKey) === "1"; } catch { wanted = true; }
      setGuideIntent(false);
      return wanted;
    },
    async signIn({ guide = false } = {}) {
      const redirectTo = new URL("workspace.html", webOrigin()).href;
      const auth = requireClient().auth;
      setGuideIntent(guide);
      try {
        const { error } = await auth.signInWithOAuth({
          provider: "google", options: { redirectTo }
        });
        if (error) throw error;
      } catch (error) {
        setGuideIntent(false);
        throw error;
      }
    },
    async signOut() {
      const { error } = await requireClient().auth.signOut();
      if (error) throw error;
    },
    async load(userId) {
      const { data, error } = await requireClient().from("subverse_workspaces")
        .select("state,revision").eq("user_id", userId).maybeSingle();
      if (error) throw error;
      return data;
    },
    async save(userId, state, revision) {
      const db = requireClient().from("subverse_workspaces");
      const result = revision === null
        ? await db.insert({ user_id: userId, state, revision: 1 }).select("revision").single()
        : await db.update({ state, revision: revision + 1 })
          .eq("user_id", userId).eq("revision", revision).select("revision").maybeSingle();
      if (result.error) throw result.error;
      if (!result.data) throw new Error("This workspace changed in another tab or device.");
      return result.data.revision;
    }
  };
})();
