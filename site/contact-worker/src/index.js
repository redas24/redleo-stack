// Contact form handler for redas23.com.
//
// This Worker runs ONLY on the route redas23.com/api/contact (see wrangler.jsonc).
// Every other page is still served by Caddy on the VPS, through the Cloudflare Tunnel.
//
// What it does, in order:
//   1. Accepts only POST requests from our own site (Origin check).
//   2. Ignores a "honeypot" field that humans never see but bots often fill in.
//   3. Checks the name, email and message lengths and format.
//   4. Verifies the Cloudflare Turnstile token (proves a real browser solved the check).
//   5. Sends the message by email to the owner, with the visitor's address as Reply-To.
//   6. Sends the visitor back to /contact/ with a status message.
//
// Secrets and settings (set in the Cloudflare dashboard or with wrangler, never in this file):
//   TURNSTILE_SECRET   secret key of the Turnstile widget (secret)
//   CONTACT_TO         the address that receives messages, e.g. your Gmail (secret)
//   CONTACT_FROM       sender address on redas23.com, e.g. noreply@redas23.com (var)
//   SITE_ORIGIN        https://redas23.com (var)
//   TURNSTILE_HOSTNAMES  redas23.com (var, comma separated, production hostnames only)

const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const TURNSTILE_ACTION = "contact"; // must match data-action in site/html/contact/index.html
const LIMITS = { name: 100, email: 254, message: 5000, token: 2048 };
// Deliberately simple check. Real validation happens when the email is delivered.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Send the visitor back to the contact page with a status code the page understands.
function backTo(status) {
  return new Response(null, {
    status: 303, // "See Other": the browser follows with GET, so refreshing will not resend the form
    headers: { Location: `/contact/?status=${status}` },
  });
}

// Remove line breaks, so user input can never add extra email headers.
function oneLine(value) {
  return value.replace(/[\r\n]+/g, " ").trim();
}

// Ask Cloudflare whether the Turnstile token is valid. Fails closed: any problem means "no".
async function turnstilePasses(token, clientIp, env) {
  const allowedHostnames = (env.TURNSTILE_HOSTNAMES || "")
    .split(",")
    .map((host) => host.trim())
    .filter(Boolean);

  try {
    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET,
        response: token,
        remoteip: clientIp,
      }),
    });
    if (!response.ok) return false;
    const result = await response.json();
    return (
      result.success === true &&
      result.action === TURNSTILE_ACTION &&
      allowedHostnames.includes(result.hostname)
    );
  } catch (error) {
    console.error("Turnstile check failed:", error);
    return false;
  }
}

export default {
  async fetch(request, env) {
    // A visitor who opens /api/contact in the browser (GET) just goes to the form.
    if (request.method !== "POST") {
      return new Response(null, { status: 303, headers: { Location: "/contact/" } });
    }

    // Only accept the form when it was submitted from our own site.
    const origin = request.headers.get("Origin");
    if (origin && origin !== env.SITE_ORIGIN) {
      return new Response("Forbidden", { status: 403 });
    }

    if (!env.TURNSTILE_SECRET || !env.CONTACT_TO || !env.CONTACT_FROM) {
      console.error("Missing secret or variable: TURNSTILE_SECRET, CONTACT_TO or CONTACT_FROM");
      return backTo("error");
    }

    let form;
    try {
      form = await request.formData();
    } catch {
      return backTo("invalid");
    }

    const field = (key) => String(form.get(key) ?? "");

    // Honeypot: the "website" input is hidden from people. If it has a value, it was a bot.
    // We pretend it worked, so the bot learns nothing.
    if (field("website") !== "") {
      return backTo("sent");
    }

    const name = oneLine(field("name"));
    const email = oneLine(field("email"));
    const message = field("message").trim();

    if (
      !name ||
      name.length > LIMITS.name ||
      email.length > LIMITS.email ||
      !EMAIL_PATTERN.test(email) ||
      !message ||
      message.length > LIMITS.message
    ) {
      return backTo("invalid");
    }

    const token = field("cf-turnstile-response");
    if (!token || token.length > LIMITS.token) {
      return backTo("captcha");
    }

    const clientIp = request.headers.get("CF-Connecting-IP") || "";
    if (!(await turnstilePasses(token, clientIp, env))) {
      return backTo("captcha");
    }

    try {
      await env.SEND_EMAIL.send({
        from: { email: env.CONTACT_FROM, name: "redas23.com contact form" },
        to: env.CONTACT_TO,
        replyTo: { email, name },
        subject: `Contact form: ${name}`,
        text: `Name: ${name}\nEmail: ${email}\n\n${message}\n`,
      });
    } catch (error) {
      console.error("Sending the contact email failed:", error);
      return backTo("error");
    }

    return backTo("sent");
  },
};
