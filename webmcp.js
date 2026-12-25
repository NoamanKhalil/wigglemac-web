(() => {
  if (window.__wiggleWebMcpRegistered) return;
  window.__wiggleWebMcpRegistered = true;

  const ctx =
    (typeof navigator !== "undefined" && navigator.modelContext) ||
    (typeof document !== "undefined" && document.modelContext);
  if (!ctx || typeof ctx.registerTool !== "function") return;

  const registered = window.__wiggleWebMcpTools || (window.__wiggleWebMcpTools = new Set());

  const textResult = (text) => ({
    content: [{ type: "text", text }],
  });

  const tools = [
    {
      name: "get_wiggle_overview",
      description:
        "Return public facts about Wiggle, the early-access Mac assistant on wigglemac.com.",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      annotations: { readOnlyHint: true },
      execute: async () =>
        textResult(
          "Wiggle is an early-access Mac app from Jabble Super Intelligence Inc. Shake your mouse and it appears at the cursor to chat, screenshot, ask out loud, or replay clicks and typing. Modes: Chat (C), Screenshot (S), Voice (V), Workflow (W). Models: Apple Intelligence, a local model through Ollama, or your own Claude or OpenAI key. No account. No analytics. No price on this site. Early access: email hello@jabble.si."
        ),
    },
    {
      name: "get_wiggle_contact",
      description:
        "Return the public contact details published on wigglemac.com. There is no telephone number or street address.",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      annotations: { readOnlyHint: true },
      execute: async () =>
        textResult(
          "Email: hello@jabble.si. About: https://wigglemac.com/about. Contact: https://wigglemac.com/contact. Company: Jabble Super Intelligence Inc. (https://jabble.si/). This site does not publish a telephone number or a street address."
        ),
    },
    {
      name: "list_wiggle_pages",
      description: "List the main public pages on wigglemac.com.",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      annotations: { readOnlyHint: true },
      execute: async () =>
        textResult(
          [
            "https://wigglemac.com/",
            "https://wigglemac.com/about",
            "https://wigglemac.com/contact",
            "https://wigglemac.com/blog/",
            "https://wigglemac.com/privacy.html",
            "https://wigglemac.com/terms.html",
            "https://wigglemac.com/license.html",
            "https://wigglemac.com/refunds.html",
            "https://wigglemac.com/your-data.html",
            "https://wigglemac.com/llms.txt",
            "https://wigglemac.com/index.md",
          ].join("\n")
        ),
    },
  ];

  tools.forEach((tool) => {
    if (registered.has(tool.name)) return;
    registered.add(tool.name);
    try {
      const result = ctx.registerTool(tool);
      if (result && typeof result.catch === "function") {
        result.catch(() => {
          registered.delete(tool.name);
        });
      }
    } catch (error) {
      registered.delete(tool.name);
    }
  });
})();
