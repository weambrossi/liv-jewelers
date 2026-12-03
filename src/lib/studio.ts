// Studio details shown on Visit and Contact. Bracketed values are placeholders.
export const STUDIO = {
  email: { label: "[hello@houseoflivvy.com]", href: "mailto:hello@example.com" },
  phone: { label: "[Phone number]", href: "tel:" },
  instagram: { label: "@houseoflivylux", href: "https://www.instagram.com/houseoflivylux/" },
  address: ["[Studio address]", "[City, State ZIP]"],
  hours: [
    ["Monday – Friday", "[Hours]"],
    ["Saturday", "[Hours]"],
    ["Sunday", "Closed"],
  ],
  replyTime: "within two business days",
};

export const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  STUDIO.address.join(", "),
)}`;

// Contact form topics. Lives here (not in the client form) so the server page can read it.
export const TOPICS = [
  { id: "order", label: "An existing order" },
  { id: "repair", label: "Repair or resizing" },
  { id: "visit", label: "Book a visit" },
  { id: "other", label: "Something else" },
] as const;
export type Topic = (typeof TOPICS)[number]["id"];
