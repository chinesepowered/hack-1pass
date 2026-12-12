"""Draws public/img/architecture.svg in the app's post office style.

Barlow and Barlow Condensed are embedded (SIL OFL) so the diagram renders the same in the
README, in the video and anywhere else an <img> can't load web fonts. Every label is at least
22px so it survives 1080p video compression.

    python3 tools/diagram.py
"""

import base64
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FONTS = ROOT / "public" / "fonts"
OUT = ROOT / "public" / "img" / "architecture.svg"

RED, NAVY, NAVY2, INK2, INK3 = "#c8102e", "#14213d", "#22355e", "#4a5878", "#5f6b88"
GOLD, PINE, BLUE = "#d99a1e", "#1e6b4a", "#2457c5"


def font(family: str, weight: int, file: str) -> str:
    data = base64.b64encode((FONTS / file).read_bytes()).decode()
    return f'@font-face{{font-family:"{family}";font-weight:{weight};src:url(data:font/woff2;base64,{data}) format("woff2")}}'


def box(x, y, w, h, stroke, title, lines, width=3):
    out = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="16" fill="#fff" stroke="{stroke}" stroke-width="{width}"/>']
    out.append(f'<text class="t" x="{x + 26}" y="{y + 46}">{title.upper()}</text>')
    for i, line in enumerate(lines):
        out.append(f'<text class="s" x="{x + 26}" y="{y + 84 + i * 30}">{line}</text>')
    return "\n  ".join(out)


def arrow(d, color=RED):
    return f'<path d="{d}" fill="none" stroke="{color}" stroke-width="3" marker-end="url(#a)"/>'


def badge(cx, cy, n, color):
    return (f'<circle cx="{cx}" cy="{cy}" r="17" fill="{color}"/>'
            f'<text class="n" x="{cx}" y="{cy + 7}" text-anchor="middle">{n}</text>')


def module(x, y, name, detail):
    return (f'<rect x="{x}" y="{y - 15}" width="10" height="10" fill="{RED}"/>'
            f'<text class="m" x="{x + 20}" y="{y}">{name}</text>'
            f'<text class="s" x="{x + 20}" y="{y + 29}">{detail}</text>')


def main() -> None:
    css = "".join([
        font("Barlow", 500, "barlow-500-latin.woff2"),
        font("Barlow", 700, "barlow-700-latin.woff2"),
        font("Barlow Condensed", 800, "barlow-condensed-800-latin.woff2"),
        f'.t{{font:800 30px "Barlow Condensed",sans-serif;letter-spacing:.06em;fill:{NAVY}}}',
        f'.s{{font:500 22px Barlow,sans-serif;fill:{INK2}}}',
        f'.m{{font:700 23px Barlow,sans-serif;fill:{NAVY}}}',
        f'.l{{font:700 22px Barlow,sans-serif;fill:{NAVY}}}',
        '.n{font:700 20px Barlow,sans-serif;fill:#fff}',
    ])
    parts = [
        # people
        box(20, 200, 300, 170, RED, "Elves", ["ask from their phone", "for one action, and", "never get a password"]),
        box(20, 430, 300, 200, GOLD, "Owner", ["approves in Grok Bot", "or on the dashboard,", "removes elves, hands", "out a spare key"]),
        # the server and its modules, as a list (no boxes inside boxes)
        f'<rect x="410" y="170" width="560" height="450" rx="18" fill="#fff" stroke="{NAVY}" stroke-width="3.5"/>',
        f'<text class="t" x="440" y="218">SECRET SANTA SERVER</text>',
        f'<text class="s" x="440" y="252">no passwords stored, ever</text>',
        f'<path d="M440 276H940" stroke="#c9d0e2" stroke-width="3" stroke-dasharray="0" />',
        f'<path d="M440 281H940" stroke="#c9d0e2" stroke-width="1"/>',
        module(440, 322, "Policy engine", "grants, expiry, limits"),
        module(722, 322, "Screening", "rules + Grok API"),
        module(440, 396, "Approvals", "Grok Bot or dashboard"),
        module(722, 396, "Dispatcher", "wakes Grok Bot"),
        module(440, 470, "MCP server", "8 tools, in-chat board"),
        module(722, 470, "The List", "hash-chained log"),
        module(440, 544, "1Password SDK", "catalog without secrets, spare keys, op://"),
        # outside services
        box(410, 674, 560, 106, NAVY2, "Grok API", ["screens member text for prompt injection"]),
        box(1080, 14, 500, 150, BLUE, "1Password", ["fills the login into Santa's browser;", "Santa never sees the password"]),
        box(1080, 240, 290, 240, PINE, "Grok Bot “Santa”", ["the owner's own Bot", "routine + webhook", "MCP connector", "computer + browser", "approval cards"]),
        box(1420, 290, 160, 160, INK3, "Websites", ["Snowpost", "Elfmart", "any login"]),
        # one request's route
        arrow("M322 262H404"), badge(363, 236, 1, RED),
        arrow("M406 312H326"), badge(363, 338, 6, PINE),
        arrow("M406 500H326"), arrow("M322 550H404"),
        arrow("M972 290H1074"), badge(1024, 262, 2, RED), '<text class="l" x="1024" y="324" text-anchor="middle">webhook</text>',
        arrow("M1076 400H976"), arrow("M972 432H1074"), badge(1024, 372, 3, RED), '<text class="l" x="1024" y="470" text-anchor="middle">MCP</text>',
        arrow("M1225 166V234"), badge(1258, 200, 4, BLUE), '<text class="l" x="1284" y="208">fills login</text>',
        arrow("M1372 365H1414"), badge(1394, 334, 5, PINE),
        arrow("M1078 90H700V164"), '<text class="l" x="716" y="132">SDK: tagged logins, no secrets</text>',
        arrow("M690 672V626"),
    ]
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 790" role="img" aria-label="Secret Santa architecture: elves and the owner, the Secret Santa server, Grok Bot, 1Password, websites and the Grok API">
  <defs>
    <style>{css}</style>
    <marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="{RED}"/></marker>
  </defs>
  <rect width="1600" height="790" rx="24" fill="#fff"/>
  {chr(10).join("  " + p for p in parts).strip()}
</svg>
'''
    OUT.write_text(svg)
    print(f"wrote {OUT.relative_to(ROOT)} ({len(svg) // 1024} KB)")


if __name__ == "__main__":
    main()
