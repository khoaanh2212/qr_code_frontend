import type { LegalContent } from ".";

export const legal: LegalContent = {
  privacy: {
    title: "Privacy Policy",
    description: "What ProofQR collects about account holders and about people who scan a code, why, for how long, and how to use your rights.",
    intro:
      "ProofQR makes QR codes. This policy explains what we collect, why, how long we keep it, who processes it for us and how to use your rights. It covers two groups of people: account holders, and people who scan a code someone made with ProofQR.",
    sections: [
      {
        id: "accounts",
        heading: "If you have an account",
        paragraphs: [
          "We keep your email address, your display name, your password (only as a one-way hash), your Google account's email and identifier if you sign in with Google, your two-step verification settings and your sign-in sessions.",
          "We keep what you create: your codes, where they lead and where they led before, your hosted pages and the files you upload, your designs, folders and campaign details, and a log of security-relevant actions on your account.",
          "We use this to run the service, keep your account secure and answer you. We do not sell it and we do not use it for advertising.",
        ],
      },
      {
        id: "scans",
        heading: "If you scan a code",
        paragraphs: [
          "When a dynamic code is scanned we record the time (to the minute), the country and city our network provider infers from the connection, and the type of device, operating system and browser, read from a shortened user agent.",
          "We never store your IP address, your precise location or the page you came from. To count unique scans we keep a keyed hash of your network address; the key changes every day and is deleted after two days, so the hash cannot be traced back to you afterwards.",
          "If you send a form on a hosted page (feedback or a rating), we keep what you write, with your name and email if you choose to leave them, for the code's owner, and a keyed hash of your network address for 30 days to limit abuse.",
        ],
      },
      {
        id: "visits",
        heading: "If you visit our website",
        paragraphs: [
          "Our public pages (the home page, pricing, the policies and the like) count visits as anonymous daily totals per page. Only the page's address is sent, without its query; no cookie is set, no IP address or device identifier is stored, and bots are ignored. If your browser sends Do Not Track or Global Privacy Control, nothing is counted.",
        ],
      },
      {
        id: "retention",
        heading: "How long we keep it",
        paragraphs: [
          "Individual scans are deleted after 13 months; daily totals and city counts stay as long as the code exists.",
          "Form submissions are deleted after 24 months. Abuse reports keep the reporter's network hash until 30 days after the report is resolved.",
          "When you delete your account, your sessions end at once, your codes stop working and your personal data is erased after 30 days.",
        ],
      },
      {
        id: "processors",
        heading: "Who processes data for us",
        paragraphs: [
          "Cloudflare carries our traffic, stores uploaded files, checks forms against bots (Turnstile) and protects our admin tools. An email provider sends our emails. Google provides sign-in with Google and checks destinations against Safe Browsing. When paid plans launch, Stripe will handle payments; we never see full card numbers.",
          "Our servers and these providers may store and process data outside Vietnam. We choose providers that protect it to a standard comparable to ours.",
        ],
      },
      {
        id: "cookies",
        heading: "Cookies and browser storage",
        paragraphs: [
          "We only set cookies the site needs to work: one that keeps you signed in, short-lived ones for two-step verification and for signing in with Google, and the ones our security provider sets to protect forms. There are no advertising or tracking cookies.",
          "Your browser also remembers that you have seen our cookie notice, the email you last signed in with if you choose, and work in progress while you create a code. This stays on your device.",
        ],
      },
      {
        id: "rights",
        heading: "Your rights",
        paragraphs: [
          "You can see and correct your data in your account, delete your account at any time from its settings, and ask us for a copy of your data, a correction, a deletion or a restriction of processing.",
          "Write to {email}. You may also complain to the data protection authority where you live.",
        ],
      },
      {
        id: "changes",
        heading: "Changes",
        paragraphs: [
          "The date at the top shows the version in force. When a change matters, we tell account holders before it applies.",
        ],
      },
    ],
  },
  terms: {
    title: "Terms of Service",
    description: "The rules for using ProofQR: what you may link to, what we may do about abuse, and the limits of our responsibility.",
    intro:
      "These terms apply when you use ProofQR, with or without an account. By creating an account or continuing with Google you accept them.",
    sections: [
      {
        id: "service",
        heading: "The service",
        paragraphs: [
          "ProofQR makes static QR codes, which work without us, and dynamic codes and hosted pages, which go through our servers so you can change them after printing and see their scans.",
        ],
      },
      {
        id: "account",
        heading: "Your account",
        paragraphs: [
          "Give a real email address and keep your sign-in details safe. You are responsible for what happens under your account. Tell us at once if you think someone else has access to it.",
        ],
      },
      {
        id: "use",
        heading: "What you may not do",
        paragraphs: [
          "Do not use ProofQR for anything illegal, deceptive or harmful: no phishing, malware, scams, fake login or payment pages, content that infringes someone else's rights, or content that is illegal in Vietnam or where it is shown.",
          "Do not try to break, overload or get around the limits and protections of the service.",
        ],
      },
      {
        id: "enforcement",
        heading: "What we may do",
        paragraphs: [
          "We check destinations against Google Safe Browsing and anyone can report a code. We may lock a code or a page, without notice, when it breaks these terms or puts people at risk; a locked code shows a notice instead of its destination.",
          "When a competent authority asks us to remove illegal content, we act on it, usually within 24 hours. We may close accounts that break these terms repeatedly or seriously.",
        ],
      },
      {
        id: "content",
        heading: "Your content",
        paragraphs: [
          "What you upload and write stays yours. You allow us to store it, show it to the people who scan your codes and process it as needed to run the service. You confirm that you have the right to use it.",
        ],
      },
      {
        id: "warranty",
        heading: "No warranty, limited liability",
        paragraphs: [
          "We work to keep ProofQR available and your codes working, but we provide the service as it is, without guarantees. Check every code before you print it.",
          "As far as the law allows, we are not liable for indirect losses, lost profits or printing costs, and our total liability is limited to what you paid us in the last twelve months.",
        ],
      },
      {
        id: "changes",
        heading: "Changes and law",
        paragraphs: [
          "We may change these terms; when a change matters, we tell account holders before it applies. These terms are governed by the law of Vietnam.",
        ],
      },
      {
        id: "trademark",
        heading: "Trademark",
        paragraphs: ["QR Code is a registered trademark of DENSO WAVE INCORPORATED."],
      },
    ],
  },
};
