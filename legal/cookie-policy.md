# EmbedXIDE Cookie Policy

**Effective Date:** [DATE]  
**Last Updated:** [DATE]  

This Cookie Policy explains how **Naina Sharma / ChipCraftLab** ("EmbedXIDE", "we", "us", or "our") uses cookies and similar tracking technologies (such as local storage, session storage, and web beacons) when you access or use our website, web-based integrated development environment, desktop client, and online documentation (collectively, the "Services").

This policy should be read alongside our [Privacy Policy](./privacy-policy.md) and [Terms of Use](./terms-of-use.md).

---

## 1. What Are Cookies and Local Storage?

### 1.1 Cookies
A cookie is a small text file stored on your browser or device by a web server. It allows the website to remember your actions and preferences over a period of time.

### 1.2 Web Storage (LocalStorage & SessionStorage)
Modern web applications, including EmbedXIDE's browser-based IDE, make extensive use of HTML5 Web Storage (`localStorage` and `sessionStorage`). This enables storing settings (such as active editor tabs, theme choice, and project workspace states) locally on your device without sending them on every HTTP request.

---

## 2. Categories of Cookies We Use

EmbedXIDE categorizes cookies and client storage mechanisms into the following groups:

### 2.1 Strictly Necessary (Essential) Cookies
These cookies and storage items are fundamental to the operation and security of the Services. Without them, core functions such as authentication, role enforcement, and session routing cannot function.

| Identifier / Key | Purpose | Duration | Type |
| :--- | :--- | :--- | :--- |
| `embedx_session_token` / `auth_token` | Authenticates your active session and verifies API authorization. | 7 days / Session | Essential |
| `csrf_token` | Protects your account against Cross-Site Request Forgery (CSRF) attacks. | Session | Security |
| `embedx_user` | Caches basic user profile state (username, role, permissions) for responsive UI rendering. | LocalStorage | Essential |

### 2.2 Functional and Preference Cookies
These items allow EmbedXIDE to remember your customized development environment preferences and state across browser sessions.

| Identifier / Key | Purpose | Duration | Type |
| :--- | :--- | :--- | :--- |
| `embedx_theme` | Stores your selected editor and UI theme (`dark`, `tokyo-night`, `cyberpunk`, `light`, `high-contrast`). | Persistent (LocalStorage) | Functional |
| `embedx_active_project` | Remembers your currently open embedded project directory. | Persistent (LocalStorage) | Functional |
| `embedx_editor_settings` | Stores editor configurations (e.g., font size, tab spacing, minimap display, word wrap). | Persistent (LocalStorage) | Functional |
| `embedx_panel_layout` | Remembers pane sizing, bottom panel height, and drawer collapse states. | Persistent (LocalStorage) | Functional |

### 2.3 Analytics and Performance Cookies
If enabled, these technologies collect aggregated, anonymous data regarding how users interact with EmbedXIDE (e.g., compile error frequencies, toolchain latency, and page performance). We use this information solely to optimize build speeds and stability.

We do not use advertising or third-party behavioural ad-tracking cookies.

---

## 3. Third-Party Integrations

When you use certain integrated features within EmbedXIDE, third-party services may set cookies or storage items on their respective domains:

- **Google Sign-In**: If you authenticate via Google OAuth, Google may set cookies to verify identity and maintain single sign-on state.
- **GitHub**: When connecting your Git repositories or authenticating with GitHub, GitHub may store authentication session data according to GitHub's privacy policy.

---

## 4. How to Manage and Control Cookies

You have the right to decide whether to accept or reject cookies.

### 4.1 Browser Settings
Most web browsers automatically accept cookies, but you can usually modify your browser settings to decline cookies or notify you when a cookie is placed.
- [Chrome Cookie Settings](https://support.google.com/chrome/answer/95647)
- [Firefox Cookie Settings](https://support.mozilla.org/en-US/kb/enhanced-tracking-protection-firefox-desktop)
- [Safari Cookie Settings](https://support.apple.com/guide/safari/manage-cookies-sfri11471/mac)
- [Edge Cookie Settings](https://support.microsoft.com/en-us/microsoft-edge/delete-cookies-in-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09)

*Note: If you choose to disable essential cookies or block LocalStorage, certain core IDE features—including staying logged in, saving open files, and preserving workspace layouts—will not function properly.*

---

## 5. Updates to This Cookie Policy

We may update this Cookie Policy from time to time to reflect changes in the cookies we use or for operational, legal, or regulatory reasons. Please re-visit this page periodically to stay informed.

---

## 6. Contact Us

If you have questions about our use of cookies or other technologies, please contact us:

**Privacy Office:** [PRIVACY EMAIL]  
**Grievance Officer:** [GRIEVANCE EMAIL]  
**Address:** [ADDRESS]  
**Website:** [DOMAIN]  

---

Copyright &copy; 2026 Naina Sharma / ChipCraftLab. All rights reserved.
