(() => {
  const forms = document.querySelectorAll("form.waitlist");
  let n = 0;
  forms.forEach((form) => {
    const msg = form.querySelector(".waitlist-msg");
    if (!msg) return;
    const id = "waitlist-msg-" + (++n);
    msg.id = id;
    form.querySelectorAll('input[name="name"], input[name="email"]').forEach((input) => {
      input.setAttribute("aria-describedby", id);
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const fields = form.elements;
      const name = fields.name.value.trim().replace(/\s+/g, " ");
      const email = fields.email.value.trim();
      const emailOk = email.length > 0 && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      const nameBad = name === "" || name.length > 100;
      fields.name.setAttribute("aria-invalid", "false");
      fields.email.setAttribute("aria-invalid", "false");

      const tell = (text, ok) => {
        msg.textContent = text;
        msg.className = "waitlist-msg" + (text ? (ok ? " ok" : " err") : "");
      };

      if (nameBad) {
        fields.name.setAttribute("aria-invalid", "true");
        tell("Error: Enter your name.", false);
        fields.name.focus();
        return;
      }
      if (!emailOk) {
        fields.email.setAttribute("aria-invalid", "true");
        tell("Error: Enter a valid email address.", false);
        fields.email.focus();
        return;
      }

      const button = form.querySelector("button");
      button.disabled = true;
      tell("", true);
      let timeZone = "";
      try { timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}

      try {
        const response = await fetch(form.action, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            name,
            email,
            website: fields.website.value,
            product: "wiggle",
            page: location.pathname,
            time_zone: timeZone
          })
        });
        const answer = await response.json().catch(() => ({}));
        if (response.ok && answer.status === "ok") {
          form.classList.add("is-done");
          fields.name.setAttribute("aria-invalid", "false");
          fields.email.setAttribute("aria-invalid", "false");
          tell(answer.message || "You’re on the Wiggle waitlist. There’s no download yet.", true);
          msg.tabIndex = -1;
          msg.focus();
        } else {
          if (answer.field && fields[answer.field]) {
            fields[answer.field].setAttribute("aria-invalid", "true");
            fields[answer.field].focus();
          }
          tell("Error: " + (answer.message || "Couldn’t join the waitlist just now. Try again in a minute."), false);
          button.disabled = false;
        }
      } catch (e) {
        tell("Error: Couldn’t join the waitlist just now. Try again in a minute.", false);
        button.disabled = false;
      }
    });
  });
})();
