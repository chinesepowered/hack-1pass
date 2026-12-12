// The shared accounts ("sleighs") Secret Santa knows about, with the actions elves may request.
// Each one points at a 1Password Login item by title; syncCatalog() fills in the vault/item IDs
// from 1Password (metadata only). The two included sleighs are the demo sites served by this app,
// so a live demo with a real Grok Bot never touches anyone's real accounts.

import type { Sleigh } from "./types.js";

export const ELFMART_PRODUCTS: Record<string, { name: string; price: number }> = {
  flour: { name: "Flour, 25 kg bag", price: 8.5 },
  sugar: { name: "Sugar, 25 kg bag", price: 11 },
  butter: { name: "Butter, 20 kg case", price: 64 },
  spice: { name: "Gingerbread spice, 1 kg tin", price: 14 },
  canes: { name: "Candy canes, box of 144", price: 22 },
};

const signIn = "Open {site_url}/login and sign in through your 1Password connection with the login named in sign_in.";

export function defaultSleighs(publicUrl: string): Sleigh[] {
  const choices = Object.fromEntries(
    Object.entries(ELFMART_PRODUCTS).map(([id, p]) => [id, `${p.name} ($${p.price.toFixed(2)})`]),
  );
  return [
    {
      id: "snowpost",
      name: "Snowpost",
      handle: "@northpolebakery",
      kind: "Social account",
      icon: "❄️",
      siteUrl: `${publicUrl}/demo/snowpost`,
      login: { vaultId: "", itemId: "", title: "Snowpost", vaultName: "Private", vaultIsPersonal: true },
      actions: [
        {
          id: "post_update",
          label: "Post an update",
          description: "Publish a short post on the bakery's Snowpost account.",
          botSteps: [
            signIn,
            "Open {site_url}/compose.",
            "Type the text from data.text into the post box exactly as given, character for character. Don't add, fix or remove anything.",
            "Click Publish, then copy the URL of the new post.",
          ],
          params: [
            {
              name: "text",
              label: "Post text",
              kind: "longtext",
              required: true,
              maxLength: 280,
              placeholder: "Gingerbread drop this Saturday at 10am! 🍪",
            },
          ],
          approval: { kind: "auto" },
        },
      ],
      neverAllowed: [
        "Change the account password or login email",
        "Delete posts or the account",
        "Send direct messages",
      ],
      status: "active",
    },
    {
      id: "elfmart",
      name: "Elfmart Wholesale",
      handle: "Supplier account",
      kind: "Supplier portal",
      icon: "🛒",
      siteUrl: `${publicUrl}/demo/elfmart`,
      login: { vaultId: "", itemId: "", title: "Elfmart Wholesale", vaultName: "Private", vaultIsPersonal: true },
      actions: [
        {
          id: "place_order",
          label: "Place an order",
          description: "Order baking supplies on the bakery's account. Orders over $200 need the owner's approval.",
          botSteps: [
            signIn,
            "Open {site_url}/order.",
            "Choose the product whose code is data.product and set the quantity to data.quantity.",
            "Check that the order total equals data.estimated_total. If it doesn't, stop and report failed.",
            "Click Place order, then copy the URL of the receipt page.",
          ],
          params: [
            { name: "product", label: "Product", kind: "choice", required: true, choices },
            { name: "quantity", label: "Quantity", kind: "number", required: true, min: 1, max: 100 },
          ],
          approval: { kind: "ownerAbove", amount: 200, currency: "USD" },
          pricing: {
            choiceParam: "product",
            qtyParam: "quantity",
            prices: Object.fromEntries(Object.entries(ELFMART_PRODUCTS).map(([id, p]) => [id, p.price])),
            currency: "USD",
          },
        },
        {
          id: "download_invoice",
          label: "Get the latest invoice",
          description: "Fetch the most recent invoice so it can be filed.",
          botSteps: [
            signIn,
            "Open {site_url}/invoices/latest.",
            "Note the invoice number, the total and the receipt link on the page. Don't email or forward the invoice anywhere.",
          ],
          params: [],
          approval: { kind: "auto" },
        },
      ],
      neverAllowed: [
        "Change the payment method or billing address",
        "Change the account password or login email",
        "Add users to the account",
      ],
      status: "active",
    },
  ];
}
