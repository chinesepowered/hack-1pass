// Two small, real websites the Bot can sign in to: Snowpost (a social account) and Elfmart
// Wholesale (a supplier portal). They have ordinary login forms with autocomplete hints, so in
// live mode the owner's real Grok Bot signs in with real 1Password autofill. No real accounts,
// no CAPTCHAs (unless you switch one on to demo the "needs a human" path).

import express, { type Request, type Response } from "express";
import { ELFMART_PRODUCTS } from "../sleighs.js";
import { escapeHtml, money, randomToken } from "../util.js";
import { parseCookies } from "../http/cookies.js";

export interface SiteCreds {
  snowpost: () => { username: string; password: string } | undefined;
  elfmart: () => { username: string; password: string } | undefined;
}

interface Post {
  id: number;
  text: string;
  at: string;
  likes: number;
}
interface Order {
  id: string;
  token: string;
  product: string;
  quantity: number;
  unit: number;
  total: number;
  at: string;
}

type Site = "snowpost" | "elfmart";

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

export class DemoSites {
  captcha: Record<Site, boolean> = { snowpost: false, elfmart: false };
  posts: Post[] = [];
  orders: Order[] = [];
  private sessions = new Map<string, Site>();
  private nextPost = 1;

  constructor(private readonly creds: SiteCreds) {
    this.reset();
  }

  reset(seedPosts: Array<{ text: string; at: string }> = []): void {
    this.captcha = { snowpost: false, elfmart: false };
    this.sessions.clear();
    this.posts = [];
    this.orders = [];
    this.nextPost = 1;
    const base = [
      { text: "The ovens are warm and the windows are frosted. Open 7am to 4pm, every day until Christmas Eve.", at: hoursAgo(50) },
      { text: "Our gingerbread house workshop sold out in two hours. Thank you! A second date is coming soon.", at: hoursAgo(26) },
      ...seedPosts,
    ].sort((a, b) => a.at.localeCompare(b.at));
    for (const p of base) this.posts.push({ id: this.nextPost++, text: p.text, at: p.at, likes: 40 + ((p.text.length * 7) % 180) });
    this.orders.push({
      id: "EM-2470",
      token: randomToken(10),
      product: "sugar",
      quantity: 30,
      unit: ELFMART_PRODUCTS.sugar!.price,
      total: 330,
      at: hoursAgo(72),
    });
  }

  private session(req: Request, site: Site): boolean {
    const sid = parseCookies(req.headers.cookie)[`${site}_sid`];
    return Boolean(sid && this.sessions.get(sid) === site);
  }

  private login(req: Request, res: Response, site: Site, next: string): void {
    if (this.captcha[site]) {
      res.status(403).send(this.layout(site, "Verify you're human", captchaBox()));
      return;
    }
    const want = this.creds[site]();
    const user = String(req.body?.username ?? "");
    const pass = String(req.body?.password ?? "");
    if (!want || user !== want.username || pass !== want.password) {
      res.status(401).send(this.layout(site, "Sign in", loginForm(site, "That username and password don't match.")));
      return;
    }
    const sid = randomToken(18);
    this.sessions.set(sid, site);
    res.append("Set-Cookie", `${site}_sid=${sid}; Path=/demo/${site}; HttpOnly; SameSite=Lax`);
    res.redirect(303, next);
  }

  router(): express.Router {
    const r = express.Router();
    const sp = "/demo/snowpost";
    const em = "/demo/elfmart";

    // ───── Snowpost ─────
    r.get(sp, (_req, res) => res.redirect(`${sp}/@northpolebakery`));
    r.get(`${sp}/@northpolebakery`, (_req, res) => {
      const posts = [...this.posts].reverse().map((p) => postCard(p)).join("");
      res.send(this.layout("snowpost", "North Pole Bakery", profileHeader(this.posts.length) + `<div class="feed">${posts}</div>`));
    });
    r.get(`${sp}/p/:id`, (req, res) => {
      const p = this.posts.find((x) => x.id === Number(req.params.id));
      if (!p) {
        res.status(404).send(this.layout("snowpost", "Not found", `<p class="muted">That post doesn't exist.</p>`));
        return;
      }
      res.send(this.layout("snowpost", "Post", profileHeader(this.posts.length) + `<div class="feed">${postCard(p, true)}</div>`));
    });
    r.get(`${sp}/login`, (_req, res) =>
      res.send(this.layout("snowpost", "Sign in", this.captcha.snowpost ? captchaBox() : loginForm("snowpost"))),
    );
    r.post(`${sp}/login`, (req, res) => this.login(req, res, "snowpost", `${sp}/compose`));
    r.get(`${sp}/compose`, (req, res) => {
      if (!this.session(req, "snowpost")) return res.redirect(`${sp}/login`);
      res.send(
        this.layout(
          "snowpost",
          "New post",
          `<form class="card compose" method="post" action="${sp}/compose">
            <label for="text">What's new at the bakery?</label>
            <textarea id="text" name="text" maxlength="280" rows="4" required placeholder="Share an update"></textarea>
            <div class="row"><span class="muted">Posting as @northpolebakery</span><button type="submit">Publish</button></div>
          </form>`,
        ),
      );
    });
    r.post(`${sp}/compose`, (req, res) => {
      if (!this.session(req, "snowpost")) return res.redirect(`${sp}/login`);
      const text = String(req.body?.text ?? "").trim().slice(0, 280);
      if (!text) return res.redirect(`${sp}/compose`);
      const post = { id: this.nextPost++, text, at: new Date().toISOString(), likes: 0 };
      this.posts.push(post);
      res.redirect(303, `${sp}/p/${post.id}`);
    });
    r.get(`${sp}/settings`, (req, res) => {
      if (!this.session(req, "snowpost")) return res.redirect(`${sp}/login`);
      res.send(
        this.layout(
          "snowpost",
          "Settings",
          `<div class="card"><h3>Account security</h3><p class="muted">Password and login email changes are disabled on this demo site.</p></div>`,
        ),
      );
    });

    // ───── Elfmart Wholesale ─────
    r.get(em, (_req, res) => {
      const rows = Object.entries(ELFMART_PRODUCTS)
        .map(([id, p]) => `<tr><td>${escapeHtml(p.name)}</td><td class="num">${money(p.price)}</td><td class="muted">${id}</td></tr>`)
        .join("");
      res.send(
        this.layout(
          "elfmart",
          "Wholesale catalog",
          `<div class="card"><h3>Baking supplies, delivered to the North Pole</h3>
           <table><thead><tr><th>Product</th><th class="num">Price</th><th>Code</th></tr></thead><tbody>${rows}</tbody></table>
           <p><a class="button" href="${em}/login">Sign in to order</a></p></div>`,
        ),
      );
    });
    r.get(`${em}/login`, (_req, res) => res.send(this.layout("elfmart", "Sign in", this.captcha.elfmart ? captchaBox() : loginForm("elfmart"))));
    r.post(`${em}/login`, (req, res) => this.login(req, res, "elfmart", `${em}/order`));
    r.get(`${em}/order`, (req, res) => {
      if (!this.session(req, "elfmart")) return res.redirect(`${em}/login`);
      const opts = Object.entries(ELFMART_PRODUCTS)
        .map(([id, p]) => `<option value="${id}" data-price="${p.price}">${escapeHtml(p.name)} (${money(p.price)})</option>`)
        .join("");
      res.send(
        this.layout(
          "elfmart",
          "New order",
          `<form class="card" method="post" action="${em}/order" id="order">
            <label for="product">Product</label><select id="product" name="product">${opts}</select>
            <label for="quantity">Quantity</label><input id="quantity" name="quantity" type="number" min="1" max="500" value="1" required>
            <p class="total">Total: <strong id="total">${money(ELFMART_PRODUCTS.flour!.price)}</strong></p>
            <button type="submit">Place order</button>
          </form>
          <script>
            const f = document.getElementById('order');
            const upd = () => { const o = f.product.selectedOptions[0]; const t = Number(o.dataset.price) * Number(f.quantity.value || 0);
              document.getElementById('total').textContent = t.toLocaleString('en-US', { style: 'currency', currency: 'USD' }); };
            f.addEventListener('input', upd); upd();
          </script>`,
        ),
      );
    });
    r.post(`${em}/order`, (req, res) => {
      if (!this.session(req, "elfmart")) return res.redirect(`${em}/login`);
      const product = String(req.body?.product ?? "");
      const quantity = Math.floor(Number(req.body?.quantity ?? 0));
      const p = ELFMART_PRODUCTS[product];
      if (!p || !(quantity >= 1 && quantity <= 500)) return res.status(400).send(this.layout("elfmart", "Order", `<p>That order isn't valid.</p>`));
      const order: Order = {
        id: `EM-${2470 + this.orders.length + 11}`,
        token: randomToken(10),
        product,
        quantity,
        unit: p.price,
        total: Math.round(p.price * quantity * 100) / 100,
        at: new Date().toISOString(),
      };
      this.orders.push(order);
      res.redirect(303, `${em}/r/${order.token}`);
    });
    r.get(`${em}/r/:token`, (req, res) => {
      const o = this.orders.find((x) => x.token === req.params.token);
      if (!o) return res.status(404).send(this.layout("elfmart", "Receipt", `<p class="muted">No such receipt.</p>`));
      res.send(this.layout("elfmart", `Receipt ${o.id}`, receipt(o)));
    });
    r.get(`${em}/invoices/latest`, (req, res) => {
      if (!this.session(req, "elfmart")) return res.redirect(`${em}/login`);
      const o = this.orders[this.orders.length - 1]!;
      const inv = `INV-${o.id.slice(3)}`;
      res.send(
        this.layout(
          "elfmart",
          `Invoice ${inv}`,
          `<div class="card" data-invoice="${inv}" data-total="${o.total}" data-receipt="${em}/r/${o.token}">
            <h3>Invoice ${inv}</h3><p>Order ${o.id}: ${o.quantity} × ${escapeHtml(ELFMART_PRODUCTS[o.product]!.name)}</p>
            <p class="total">Total due: <strong>${money(o.total)}</strong></p>
            <p><a href="${em}/r/${o.token}">View receipt</a></p></div>`,
        ),
      );
    });
    r.get(`${em}/account`, (req, res) => {
      if (!this.session(req, "elfmart")) return res.redirect(`${em}/login`);
      res.send(this.layout("elfmart", "Account", `<div class="card"><h3>Billing</h3><p>Payment method: card ending 4242</p><p class="muted">Changes are disabled on this demo site.</p></div>`));
    });
    return r;
  }

  private layout(site: Site, title: string, body: string): string {
    const brand =
      site === "snowpost"
        ? `<a class="brand" href="/demo/snowpost/@northpolebakery">❄ Snowpost</a>`
        : `<a class="brand" href="/demo/elfmart">🛒 Elfmart Wholesale</a>`;
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} · ${site === "snowpost" ? "Snowpost" : "Elfmart Wholesale"}</title>
<link rel="stylesheet" href="/assets/css/demo-sites.css"></head>
<body class="${site}"><header>${brand}<span class="demo-tag">demo site for Secret Santa</span></header>
<main><h1 class="sr">${escapeHtml(title)}</h1>${body}</main></body></html>`;
  }
}

function loginForm(site: Site, error?: string): string {
  const userLabel = site === "snowpost" ? "Username" : "Email";
  return `<form class="card login" method="post" action="/demo/${site}/login" data-captcha="off">
    <h2>Sign in to ${site === "snowpost" ? "Snowpost" : "Elfmart Wholesale"}</h2>
    ${error ? `<p class="error">${escapeHtml(error)}</p>` : ""}
    <label for="username">${userLabel}</label>
    <input id="username" name="username" type="${site === "snowpost" ? "text" : "email"}" autocomplete="username" required>
    <label for="password">Password</label>
    <input id="password" name="password" type="password" autocomplete="current-password" required>
    <button type="submit">Sign in</button>
  </form>`;
}

function captchaBox(): string {
  return `<div class="card login" data-captcha="on"><h2>Verify you're human</h2>
    <p>Unusual sign-in. Pick every picture with a reindeer to continue.</p>
    <div class="captcha-grid">${"<span></span>".repeat(9)}</div>
    <p class="muted">Bots can't get past this step. A person has to.</p></div>`;
}

function profileHeader(count: number): string {
  return `<section class="profile card"><div class="avatar">🥨</div><div><h2>North Pole Bakery</h2>
    <p class="muted">@northpolebakery · Fresh bakes from the top of the world</p>
    <p class="stats"><strong>${(12400 + count * 3).toLocaleString("en-US")}</strong> followers · <strong>${count}</strong> posts</p></div></section>`;
}

function postCard(p: Post, focus = false): string {
  const when = new Date(p.at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  return `<article class="post card${focus ? " focus" : ""}" id="post-${p.id}" data-post-id="${p.id}">
    <div class="post-head"><span class="avatar sm">🥨</span><strong>North Pole Bakery</strong><span class="muted">@northpolebakery · ${when}</span></div>
    <p class="post-text">${escapeHtml(p.text)}</p><div class="post-foot muted">♥ ${p.likes}</div></article>`;
}

function receipt(o: Order): string {
  return `<div class="card receipt" data-order="${o.id}" data-total="${o.total}">
    <h3>Thank you! Order ${o.id} is confirmed.</h3>
    <table><tbody>
      <tr><td>${o.quantity} × ${escapeHtml(ELFMART_PRODUCTS[o.product]!.name)}</td><td class="num">${money(o.total)}</td></tr>
      <tr><td>Delivery to North Pole Bakery</td><td class="num">Free</td></tr>
      <tr class="sum"><td>Total charged</td><td class="num">${money(o.total)}</td></tr>
    </tbody></table>
    <p class="muted">Placed ${new Date(o.at).toLocaleString("en-US")}</p></div>`;
}
