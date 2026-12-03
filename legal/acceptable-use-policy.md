# EmbedXIDE Acceptable Use Policy (AUP)

**Effective Date:** [DATE]  
**Last Updated:** [DATE]  

This Acceptable Use Policy ("AUP") defines the rules and guidelines governing your access to and use of EmbedXIDE, including our websites, web applications, desktop clients, cloud build servers, compilers, package repositories, APIs, hardware interfaces, and AI tools (collectively, the "Services").

This policy protects EmbedXIDE, our infrastructure, our users, and the wider embedded systems engineering community. By using the Services, you agree to comply with this AUP.

---

## 1. Prohibited Malicious Activities

You may not use EmbedXIDE to create, compile, host, distribute, or facilitate any software, firmware, or hardware design intended to cause harm, compromise systems, or violate security. Specifically, you may not:

- **Malware & Exploits**: Author, compile, or distribute firmware backdoors, trojans, ransomware, rootkits, keyloggers, botnet agents (such as Mirai or IoT DDoS bots), or unauthorized payload droppers.
- **Hardware Weaponization**: Develop firmware designed to physically destroy, overheat, or bypass safety interlocks of electrical, vehicular, industrial, or power systems without authorization.
- **Cryptojacking**: Use EmbedXIDE cloud compilers or server resources for cryptocurrency mining or non-development computational hoarding.
- **Unauthorized Interception**: Build firmware or tools specifically designed to eavesdrop on private communication channels (e.g., unauthorized RF jamming, CAN bus spoofing on production networks, or rogue Wi-Fi/Bluetooth access points).

---

## 2. Platform & Infrastructure Abuse

You must not disrupt, degrade, or compromise the integrity, availability, or performance of EmbedXIDE services:

- **Denial of Service (DoS)**: Do not launch denial of service attacks, flood build APIs, or initiate infinite recursive compile loops intended to exhaust CPU/memory resources.
- **Rate Limit Evasion**: Do not circumvent rate limits, quota systems, sliding windows, or authentication controls using automated scripts or rotating proxies.
- **Compiler Sandbox Escapes**: Do not attempt to break out of compiler execution containers, virtual environments, or file system chroots to access host node resources or other tenants' data.
- **Reverse Engineering & Scraping**: Do not scrape proprietary components, decompilation services, or private package registries without authorization.

---

## 3. Account and Access Security

- **Credential Sharing**: Do not share account credentials, session tokens, or API keys outside your designated team or authorized seat allocation.
- **Unauthorized Probing**: Do not probe, scan, or test the vulnerability of EmbedXIDE servers or networks without our explicit prior written consent.
- **Impersonation**: Do not impersonate any person, developer, enterprise, or entity, or falsely state your affiliation with EmbedXIDE or a hardware vendor.

---

## 4. Intellectual Property and Open Source Compliance

- **Infringing Code**: Do not upload, compile, or distribute source code, proprietary SDK headers, or board schematics that infringe the copyright, patent, trademark, or trade secret of any third party.
- **License Integrity**: Do not strip, alter, or obscure open-source license headers (e.g., GPL, Apache, BSD, MIT) or copyright notices present in embedded repositories or libraries.

---

## 5. Export Control and Regulatory Compliance

Embedded firmware, cryptographic libraries, and hardware definitions may be subject to national and international export control laws (including EAR and ITAR). You agree to comply with all applicable import, export, and re-export control laws and trade sanctions. You may not use EmbedXIDE if you are located in a sanctioned country or listed on any restricted party list.

---

## 6. Safety-Critical Application Notice

EmbedXIDE is designed as a software and firmware development environment. You may not deploy unverified firmware compiled on EmbedXIDE directly into life-support equipment, commercial aircraft flight control, nuclear power facilities, or high-hazard automated equipment without independent rigorous verification, static analysis, formal proofing, and hardware-in-the-loop (HIL) qualification as required by industry standards (e.g., ISO 26262, DO-178C, IEC 61508).

---

## 7. Monitoring, Enforcement, and Reporting

### 7.1 Monitoring
We reserve the right, but do not assume the obligation, to monitor usage, system logs, build failure metrics, and resource utilization to ensure compliance with this AUP and to protect our infrastructure.

### 7.2 Consequences of Violation
Violations of this AUP may result in one or more of the following actions:
- Immediate suspension or termination of your account and project workspaces;
- Cancellation or termination of running compilation jobs;
- Reporting of illegal or harmful conduct to law enforcement or relevant regulatory authorities;
- Legal action to seek damages or injunctive relief.

### 7.3 Reporting Abuse
To report any violation of this Acceptable Use Policy, please contact:

**Abuse & Security:** [SECURITY EMAIL]  
**Grievance Desk:** [GRIEVANCE EMAIL]  
**Address:** [ADDRESS]  

---

Copyright &copy; 2026 Naina Sharma / ChipCraftLab. All rights reserved.
