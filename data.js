/*
 * Portfolio data.
 *
 * Everything on the page comes from this file. To add an entry, copy one block below,
 * change the values and paste it where it belongs. The page shows each section in the
 * order the entries appear here, so put the strongest first.
 *
 * Shape of one entry:
 *
 *   {
 *     kind:       "lab",                          // "lab" for machines and rooms, "report" for reports and engagements
 *     name:       "Kioptrix: Level 1",            // the machine, room or engagement name
 *     source:     "Machines",                      // TryHackMe, Machines, HackTheBox, CyberDefenders, Internship project, ...
 *     difficulty: "Easy",                         // labs only: Easy, Medium, Hard, or "" to leave it out
 *     meta:       "Team of three",                // reports only: anything that should sit next to the date
 *     status:     "Solved",                       // "Solved" or "In Progress" for a lab, "Completed" or "In Progress" for a report
 *     date:       "2025",                         // "2025", "Aug - Oct 2026", anything readable
 *     summary:    "One or two sentences.",        // what the work actually involved
 *     tags:       ["Nmap", "Burp Suite"],         // tools and techniques, shown as chips
 *     severity:   [{level: "Critical", count: 1}],// reports only: the findings breakdown
 *     links:      [{label: "Writeup", url: "https://..."}], // optional: one or more links; the first is the main one
 *     link:       "https://...",                  // optional shorthand when there is only one link
 *     linkLabel:  "Writeup"                       // optional: text for that single link
 *   }
 *
 * Trailing commas are fine, but keep it plain JavaScript: no comments inside an entry.
 */
window.PORTFOLIO = {
  owner: {
    name: "Alaa Hassan Melouk",
    github: "https://github.com/alaaMelook",
    linkedin: "https://www.linkedin.com/in/alaa-melouk",
    email: "alaamelook101@gmail.com"
  },

  entries: [
    /* ---------------- machines and rooms ---------------- */
    {
      kind: "lab",
      name: "Kioptrix: Level 1",
      source: "Machines",
      difficulty: "Easy",
      status: "Solved",
      date: "2025",
      summary: "Team capstone for DEPI against one boot2root box: arp-scan discovery, Nmap service and OS enumeration, Samba and mod_ssl exploits to shells, then a hardening pass with UFW, SSH restrictions and a verification rescan.",
      tags: ["Nmap", "arp-scan", "Searchsploit", "Samba", "mod_ssl", "Lynis", "UFW", "Linux"],
      links: [
        { label: "Writeup", url: "https://medium.com/@alaamelook101/kioptrix-level-1-from-remote-code-execution-to-root-4509fb142590" },
        { label: "Samba trans2open", url: "https://medium.com/@alaamelook101/kioptrix-level-1-samba-trans2open-remote-root-cve-2003-0201-bb6d44adbccf" },
        { label: "Report and slides", url: "https://github.com/alaaMelook/Vulnerability-Assessment-and-Remediation-Plan" }
      ]
    },
    {
      kind: "lab",
      name: "EternalBlue (MS17-010)",
      source: "Machines",
      difficulty: "",
      status: "Solved",
      date: "2026",
      summary: "Running MS17-010 end to end in my own VMware lab: arp-scan and nmap find an open 445 on a Windows 7 SP1 x64 box, the EternalBlue Metasploit module opens a Meterpreter session as SYSTEM with no credentials, and the work after it is reading meterpreter's help as a map of what the session can do, from hashdump and migrate to screenshot and screenshare.",
      tags: ["EternalBlue", "MS17-010", "SMB", "arp-scan", "Nmap", "Metasploit", "Meterpreter"],
      links: [
        { label: "Writeup", url: "https://medium.com/@alaamelook101/eternalblue-ms17-010-from-an-open-smb-port-to-a-meterpreter-session-1ee9026147ed" }
      ]
    },
    {
      kind: "lab",
      name: "Wazuh",
      source: "TryHackMe",
      difficulty: "Medium",
      status: "Solved",
      date: "2026",
      summary: "Deploying a Wazuh SIEM and reading it the way a SOC analyst meets it: the manager and agent model, agents and their status, vulnerability detection against a CVE database, security events scored by rules, Sysmon on Windows and auditd on Linux for command visibility, then the API and report generation.",
      tags: ["Wazuh", "SIEM", "vulnerability detection", "rules", "Sysmon", "auditd", "API", "reporting"],
      links: [
        { label: "Writeup", url: "https://medium.com/@alaamelook101/tryhackme-wazuh-walkthrough-82304f54be57" }
      ]
    },
    {
      kind: "lab",
      name: "Metasploitable2",
      source: "Machines",
      difficulty: "",
      status: "Solved",
      date: "2026",
      summary: "Lab against Metasploitable2 in VMware: arp-scan for host discovery, Nmap enumeration, then the backdoored vsftpd 2.3.4 through Metasploit, which opened a Meterpreter session running as root and gave access to the whole filesystem.",
      tags: ["arp-scan", "Nmap", "vsftpd 2.3.4", "Metasploit", "Meterpreter"],
      links: [
        { label: "Writeup", url: "https://medium.com/@alaamelook101/metasploitable2-writeup-exploiting-the-ftp-service-vsftpd-2-3-4-backdoor-9cf4055fae10" }
      ]
    },
    {
      kind: "lab",
      name: "Passive Reconnaissance",
      source: "TryHackMe",
      difficulty: "Easy",
      status: "Solved",
      date: "2026",
      summary: "Domain and DNS intelligence without touching the target: whois, nslookup and dig, subdomain discovery through DNSDumpster and certificate transparency logs, and exposed-service lookups on Shodan. This is the room I walk students through in the reconnaissance session I teach.",
      tags: ["whois", "dig", "nslookup", "DNSDumpster", "crt.sh", "Shodan"],
      links: [
        { label: "Writeup", url: "https://medium.com/@alaamelook101/tryhackme-passive-reconnaissance-walkthrough-de03a5cd0d85" }
      ]
    },
    {
      kind: "lab",
      name: "Active Reconnaissance",
      source: "TryHackMe",
      difficulty: "Easy",
      status: "Solved",
      date: "2026",
      summary: "Direct interaction with the target: ping and traceroute for reachability and path, telnet and netcat for banner grabbing and service probing, and browser developer tools for reading a web application before touching it.",
      tags: ["ping", "traceroute", "telnet", "netcat", "DevTools", "service probing"],
      links: [
        { label: "Writeup", url: "https://medium.com/@alaamelook101/tryhackme-active-reconnaissance-walkthrough-a8bd1ec3ef7d" }
      ]
    },
    {
      kind: "lab",
      name: "PacketDetective",
      source: "CyberDefenders",
      difficulty: "Easy",
      status: "Solved",
      date: "2025",
      summary: "PCAP analysis in Wireshark to pull out indicators of compromise and rebuild the attacker's authentication and remote execution activity from the traffic alone.",
      tags: ["Wireshark", "PCAP", "IOC extraction", "MITRE ATT&CK"],
      link: "https://cyberdefenders.org/blueteam-ctf-challenges/packetdetective/",
      linkLabel: "Lab"
    },
    {
      kind: "lab",
      name: "Tomcat Takeover",
      source: "CyberDefenders",
      difficulty: "Easy",
      status: "Solved",
      date: "2025",
      summary: "Wireshark custom columns, filters and statistics used to spot suspicious web server administration access and the compromise that followed it.",
      tags: ["Wireshark", "NetworkMiner", "HTTP analysis", "statistics"],
      link: "https://cyberdefenders.org/blueteam-ctf-challenges/tomcat-takeover/",
      linkLabel: "Lab"
    },
    {
      kind: "lab",
      name: "Web Investigation",
      source: "CyberDefenders",
      difficulty: "Easy",
      status: "Solved",
      date: "2025",
      summary: "Investigating a web server compromise in the traffic: the SQL injection that opened it, the credentials the attacker used, and the payload that was uploaded.",
      tags: ["Wireshark", "NetworkMiner", "SQL injection", "malware upload"],
      link: "https://cyberdefenders.org/blueteam-ctf-challenges/web-investigation/",
      linkLabel: "Lab"
    },
    {
      kind: "lab",
      name: "WebStrike",
      source: "CyberDefenders",
      difficulty: "Easy",
      status: "Solved",
      date: "2025",
      summary: "Following a web server compromise through the capture: web shell deployment, reverse shell traffic and the exfiltration that closed it out.",
      tags: ["Wireshark", "web shell", "reverse shell", "exfiltration"],
      link: "https://cyberdefenders.org/blueteam-ctf-challenges/webstrike/",
      linkLabel: "Lab"
    },

    /* ---------------- reports and engagements ---------------- */
    {
      kind: "report",
      name: "NileCare Web Application Penetration Test",
      source: "Internship project",
      meta: "Team of three",
      status: "Completed",
      date: "Aug - Oct 2026",
      summary: "Manual penetration test of the NileCare healthcare web application, the final project of my penetration testing internship at Tips Hindawi (Edrak for AI). Authentication, authorization, session management, input validation and file handling, tested by hand with Burp Suite, then written up with a remediation for every finding.",
      tags: ["Burp Suite", "IDOR", "CSRF", "stored XSS", "session management", "price tampering", "file upload", "remediation"],
      severity: [
        { level: "Critical", count: 1 },
        { level: "High", count: 8 },
        { level: "Medium", count: 2 }
      ]
    }
  ]
};
