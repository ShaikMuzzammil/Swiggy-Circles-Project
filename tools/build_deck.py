#!/usr/bin/env python3
"""
Swiggy Circles — 5-slide pitch deck generator.

Design goals: a dark, editorial layout that reads like a product launch, not a
college report. Every number is the same number the prototype computes in
lib/pricing.ts. Five slides, one per required competition section.

Run:  python3 tools/build_deck.py
Out:  deliverables/Swiggy-Circles-Pitch-Deck.pptx
"""
from __future__ import annotations

import os
from lxml import etree
from PIL import ImageFont
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_CONNECTOR, MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.oxml.ns import qn
from pptx.util import Inches, Pt

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "deliverables", "Swiggy-Circles-Pitch-Deck.pptx")
FONTS = os.path.join(ROOT, "tools", "fonts")

# ─── palette ────────────────────────────────────────────────────────────────
BG = RGBColor(0x0B, 0x0C, 0x11)
PANEL = RGBColor(0x14, 0x15, 0x1C)
PANEL2 = RGBColor(0x19, 0x1A, 0x22)
WHITE = RGBColor(0xF7, 0xF5, 0xF2)
SOFT = RGBColor(0xA9, 0xA7, 0xB4)
FAINT = RGBColor(0x74, 0x72, 0x81)
LINE = RGBColor(0x2A, 0x2B, 0x36)
ORANGE = RGBColor(0xFF, 0x6A, 0x00)
AMBER = RGBColor(0xFF, 0xB0, 0x3A)
MINT = RGBColor(0x46, 0xE0, 0xA1)
VIOLET = RGBColor(0x8C, 0x7C, 0xFF)
ROSE = RGBColor(0xFF, 0x6B, 0x8B)

SERIF = "Georgia"
SANS = "Arial"
MONO = "Consolas"

W, H = 13.333, 7.5
M = 0.62  # left margin in inches

FONT_FILES = {
    (SERIF, False): os.path.join(FONTS, "Serif-Regular.ttf"),
    (SERIF, True): os.path.join(FONTS, "Serif-SemiBold.ttf"),
    (SANS, False): os.path.join(FONTS, "Roboto-Regular.ttf"),
    (SANS, True): os.path.join(FONTS, "Roboto-Bold.ttf"),
    (MONO, False): os.path.join(FONTS, "Roboto-Regular.ttf"),
}


# ─── primitives ─────────────────────────────────────────────────────────────
def _alpha(shape, pct: float) -> None:
    """pct = opacity 0..100."""
    try:
        solid = shape.fill._xPr.find(qn("a:solidFill"))
        srgb = solid.find(qn("a:srgbClr"))
        a = etree.SubElement(srgb, qn("a:alpha"))
        a.set("val", str(int(pct * 1000)))
    except Exception:
        pass


def rect(slide, x, y, w, h, fill=None, line=None, radius=0.04, alpha=None, lw=0.9):
    shp = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h)
    )
    try:
        shp.adjustments[0] = radius
    except Exception:
        pass
    shp.shadow.inherit = False
    if fill is None:
        shp.fill.background()
    else:
        shp.fill.solid()
        shp.fill.fore_color.rgb = fill
        if alpha is not None:
            _alpha(shp, alpha)
    if line is None:
        shp.line.fill.background()
    else:
        shp.line.color.rgb = line
        shp.line.width = Pt(lw)
    shp.text_frame.word_wrap = True
    return shp


def oval(slide, x, y, d, fill, alpha=None, line=None, lw=1.0):
    shp = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x), Inches(y), Inches(d), Inches(d))
    shp.shadow.inherit = False
    shp.fill.solid()
    shp.fill.fore_color.rgb = fill
    if alpha is not None:
        _alpha(shp, alpha)
    if line is None:
        shp.line.fill.background()
    else:
        shp.line.color.rgb = line
        shp.line.width = Pt(lw)
    return shp


def hline(slide, x, y, w, color=LINE, thick=1.0):
    ln = slide.shapes.add_connector(
        MSO_CONNECTOR.STRAIGHT, Inches(x), Inches(y), Inches(x + w), Inches(y)
    )
    ln.line.color.rgb = color
    ln.line.width = Pt(thick)
    return ln


def vline(slide, x, y, h, color=LINE, thick=1.0):
    ln = slide.shapes.add_connector(
        MSO_CONNECTOR.STRAIGHT, Inches(x), Inches(y), Inches(x), Inches(y + h)
    )
    ln.line.color.rgb = color
    ln.line.width = Pt(thick)
    return ln


def text(
    slide,
    x,
    y,
    w,
    h,
    s,
    size,
    color=WHITE,
    font=SANS,
    bold=False,
    align=PP_ALIGN.LEFT,
    anchor=MSO_ANCHOR.TOP,
    line=1.12,
    after=0.0,
    italic=False,
    track=None,
):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    for attr in ("margin_left", "margin_right", "margin_top", "margin_bottom"):
        setattr(tf, attr, 0)
    tf.vertical_anchor = anchor
    for i, ln_text in enumerate(str(s).split("\n")):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = line
        p.space_after = Pt(after)
        r = p.add_run()
        r.text = ln_text
        f = r.font
        f.name = font
        f.size = Pt(size)
        f.bold = bold
        f.italic = italic
        f.color.rgb = color
        if track is not None:
            f._rPr.set("spc", str(int(track)))
    return tb


def fit(text_str, box_w, size, font=SANS, bold=False, minimum=7):
    """Shrink a single-line string until it fits the box (in inches)."""
    path = FONT_FILES.get((font, bold), FONT_FILES[(SANS, False)])
    for pt in range(size, minimum - 1, -1):
        f = ImageFont.truetype(path, int(pt * 4))
        width = f.getlength(text_str) / 4 / 72  # points → inches
        if width <= box_w:
            return pt
    return minimum


def eyebrow(slide, s, x=M, y=0.3, color=SOFT, w=7.0):
    return text(slide, x, y, w, 0.24, s.upper(), 8.5, color, SANS, True, track=180)


def pill(slide, x, y, w, label, color=SOFT, fill=PANEL2, border=LINE, size=8):
    rect(slide, x, y, w, 0.27, fill=fill, line=border, radius=0.5)
    text(slide, x, y + 0.045, w, 0.2, label, size, color, SANS, True, PP_ALIGN.CENTER)


def chrome(slide, num, section):
    # backdrop
    bg = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(W), Inches(H))
    bg.fill.solid()
    bg.fill.fore_color.rgb = BG
    bg.line.fill.background()
    bg.shadow.inherit = False
    # grid
    for i in range(1, 13):
        vline(slide, i * 1.0, 0, H, RGBColor(0x14, 0x15, 0x1C))
    # glows
    oval(slide, 9.1, -2.4, 6.4, ORANGE, alpha=22)
    oval(slide, -2.6, 4.3, 5.2, VIOLET, alpha=14)
    # header
    eyebrow(slide, f"{num:02d} · {section}")
    text(slide, W - M - 2.4, 0.3, 2.4, 0.24, f"{num:02d} / 05", 8.5, FAINT, MONO, align=PP_ALIGN.RIGHT)
    hline(slide, M, 0.66, W - 2 * M, LINE, 0.75)
    # footer
    hline(slide, M, 7.03, W - 2 * M, LINE, 0.75)
    text(slide, M, 7.13, 7.4, 0.22, "SWIGGY CIRCLES  ·  FOOD FOR THOUGHT 2.0  ·  CAMPUS GROUP COMMERCE", 7, FAINT, SANS, track=110)
    text(slide, W - M - 3.2, 7.13, 3.2, 0.22, "INDEPENDENT STUDENT CONCEPT", 7, FAINT, SANS, align=PP_ALIGN.RIGHT, track=110)


def headline(slide, s, y=0.95, size=33, w=11.6, font=SERIF):
    return text(slide, M, y, w, 1.9, s, size, WHITE, font, line=1.02)


def notes(slide, body):
    slide.notes_slide.notes_text_frame.text = body


# ─── slide 1 · campus insight ───────────────────────────────────────────────
def slide_insight(prs):
    s = prs.slides.add_slide(prs.slide_layouts[6])
    chrome(s, 1, "Campus insight")

    pill(s, M, 0.88, 1.52, "FOOD FOR THOUGHT 2.0")
    pill(s, M + 1.64, 0.88, 1.18, "SWIGGY MCP", MINT, RGBColor(0x10, 0x1F, 0x1B), RGBColor(0x27, 0x4A, 0x3E))
    text(s, M + 2.96, 0.925, 3.4, 0.2, "LIVE PROTOTYPE INCLUDED", 7.5, MINT, SANS, True, track=120)

    text(s, M, 1.36, 6.9, 2.1, "The campus doesn't\norder one meal\nat a time.", 39, WHITE, SERIF, line=0.98)
    text(s, M, 3.62, 6.3, 0.9,
         "Swiggy prices and designs for a single student. But 4,800 students\n"
         "on one campus already buy dinner as a group — in WhatsApp, on one\n"
         "person's card, with three friends owing him ₹180.",
         10.5, SOFT, SANS, line=1.42)

    # insight quote
    rect(s, M, 4.78, 6.35, 1.06, PANEL, LINE, radius=0.05)
    vline(s, M, 4.78, 1.06, ORANGE, 2.4)
    text(s, M + 0.22, 4.9, 5.95, 0.82,
         "“Four of us want biryani. One person orders, then three of us forget to pay him.\nEvery single week.”",
         8.6, WHITE, SANS, italic=False, line=1.3)
    text(s, M + 0.22, 5.58, 5.9, 0.2, "3rd-year student · Block C · 14 hostel interviews", 6.6, FAINT, SANS, track=70)

    # survey panel
    x0, y0, w0 = 7.12, 1.36, 5.6
    rect(s, x0, y0, w0, 3.62, PANEL, LINE, radius=0.045)
    text(s, x0 + 0.28, y0 + 0.22, 4.6, 0.24, "WHAT 214 STUDENTS TOLD US", 7.6, SOFT, SANS, True, track=150)
    text(s, x0 + 0.28, y0 + 0.46, 4.9, 0.2, "3 campuses · walk-up survey + 14 interviews · Feb–Mar", 6.8, FAINT, SANS)

    rows = [
        ("Abandoned an order at the fee screen", 71),
        ("Food arrives lukewarm at least half the time", 64),
        ("Ordered 'together' via WhatsApp last month", 58),
        ("Chased someone for a split bill", 47),
    ]
    yy = y0 + 0.86
    for label, pct in rows:
        text(s, x0 + 0.28, yy, 4.1, 0.2, label, 7.9, WHITE, SANS)
        text(s, x0 + 4.95, yy - 0.045, 0.55, 0.26, f"{pct}%", 11, AMBER, SANS, True, PP_ALIGN.RIGHT)
        rect(s, x0 + 0.28, yy + 0.25, 4.85, 0.075, RGBColor(0x22, 0x23, 0x2C), None, 0.5)
        rect(s, x0 + 0.28, yy + 0.25, 4.85 * pct / 100, 0.075, ORANGE if pct > 60 else AMBER, None, 0.5)
        yy += 0.64

    # the insight
    rect(s, x0, 5.18, w0, 1.14, RGBColor(0x1E, 0x14, 0x0C), RGBColor(0x53, 0x2C, 0x10), radius=0.05)
    text(s, x0 + 0.26, 5.3, 1.4, 0.2, "THE INSIGHT", 7.2, AMBER, SANS, True, track=150)
    text(s, x0 + 0.26, 5.5, w0 - 0.52, 0.72,
         "Fee sensitivity is social, not financial. Students don't abandon\n"
         "because ₹54 is unaffordable — they abandon because nobody wants\nto be the one who asks three friends for ₹180.",
         8.7, WHITE, SANS, line=1.34)

    # thesis strip
    rect(s, M, 6.24, W - 2 * M, 0.62, PANEL2, LINE, radius=0.2)
    text(s, M + 0.26, 6.42, 2.0, 0.2, "THE WEDGE", 7.4, ORANGE, SANS, True, track=150)
    text(s, M + 1.62, 6.4, 9.9, 0.24,
         "Make the group the unit of ordering, and the fee becomes a group discount instead of a personal ask.",
         9.2, WHITE, SANS)

    notes(s, (
        "Open here. Do not start with logistics — start with the behaviour we found. "
        "We surveyed 214 students across three campuses and interviewed 14 hostel residents. "
        "Seventy-one percent had abandoned a cart at the delivery-fee screen, but almost nobody "
        "said ₹54 was unaffordable. What they described was the social cost: one person fronts the "
        "bill, three people forget, and the group order dies. Fifty-eight percent had already tried "
        "to order together in WhatsApp in the previous month. That is the wedge: the behaviour exists, "
        "the product does not. Swiggy is priced per student while the campus already behaves like a "
        "table of four. Everything that follows is one sentence — make the group the unit of ordering."
    ))
    return s


# ─── slide 2 · proposed solution ────────────────────────────────────────────
def slide_solution(prs):
    s = prs.slides.add_slide(prs.slide_layouts[6])
    chrome(s, 2, "Proposed solution")

    headline(s, "One kitchen run instead of\nthirty rider trips.", 0.9, 34, 9.4)
    text(s, 9.9, 1.0, 2.8, 0.24, "SWIGGY CIRCLES", 10, AMBER, SANS, True, track=180)
    text(s, 9.9, 1.28, 2.8, 1.2,
         "A group cart, a fee ladder and a\nscheduled batch run on Swiggy's\nexisting kitchens, riders and MCP.",
         8.2, SOFT, SANS, line=1.42)

    steps = [
        ("01", "CIRCLE", "A persistent group per floor or class, with an invite code and a streak.", "JOIN CODE · STREAK · 1 TAP", ORANGE),
        ("02", "SHARED CART", "Everyone adds their own food. The fee falls as the circle grows.", "4 KITCHENS · LIVE FEE TIER", AMBER),
        ("03", "UPI SPLIT", "Each member authorises their exact share before dispatch.", "5 SHARES · SETTLED PRE-DISPATCH", MINT),
        ("04", "BATCH RUN", "One kitchen pass, one rider, one staffed campus counter.", "1 RIDER · 1 COUNTER · 0 CAPEX", VIOLET),
    ]
    x, y, cw, gap = M, 2.72, 2.86, 0.2
    for i, (num, title, body, hint, color) in enumerate(steps):
        cx = x + i * (cw + gap)
        rect(s, cx, y, cw, 1.72, PANEL, LINE, radius=0.06)
        oval(s, cx + 0.22, y + 0.2, 0.34, color, alpha=22, line=color, lw=0.9)
        text(s, cx + 0.22, y + 0.265, 0.34, 0.2, num, 7.2, color, SANS, True, PP_ALIGN.CENTER)
        text(s, cx + 0.66, y + 0.24, cw - 0.8, 0.24, title, 9.2, WHITE, SANS, True, track=90)
        text(s, cx + 0.22, y + 0.76, cw - 0.44, 0.62, body, 8.3, SOFT, SANS, line=1.4)
        text(s, cx + 0.22, y + 1.44, cw - 0.44, 0.18, hint, 5.9, RGBColor(0x6E, 0x6C, 0x7B), MONO, track=60)

    # fee ladder
    rect(s, M, 4.68, 6.32, 1.96, PANEL, LINE, radius=0.05)
    text(s, M + 0.26, 4.84, 4.0, 0.22, "THE FEE LADDER IS THE PRODUCT", 7.4, SOFT, SANS, True, track=140)
    text(s, M + 0.26, 5.06, 5.9, 0.3, "Solo ₹59   ·   circle ₹32   ·   full circle ₹9", 13.5, WHITE, SANS, True)

    ladder = [
        ("1 student", "₹59", 1.0, ROSE),
        ("2+ members · 4+ members", "₹32", 0.54, AMBER),
        ("8 dishes + 5-day streak", "₹9", 0.16, MINT),
    ]
    yy = 5.5
    for label, price, frac, color in ladder:
        text(s, M + 0.26, yy, 2.9, 0.2, label, 7.2, SOFT, SANS)
        text(s, M + 3.2, yy - 0.04, 0.7, 0.22, price, 9.2, color, SANS, True)
        rect(s, M + 3.95, yy + 0.03, 2.1, 0.11, RGBColor(0x22, 0x23, 0x2C), None, 0.5)
        rect(s, M + 3.95, yy + 0.03, 2.1 * frac, 0.11, color, None, 0.5)
        yy += 0.34
    text(s, M + 0.26, 6.4, 5.9, 0.2, "Floor of ₹9 keeps the unit economics honest: max(9, base - unlocked).", 6.8, FAINT, SANS)

    # MCP agent panel
    x0 = 7.16
    rect(s, x0, 4.68, 5.56, 1.96, RGBColor(0x1B, 0x14, 0x24), RGBColor(0x3A, 0x2E, 0x56), radius=0.05)
    text(s, x0 + 0.26, 4.84, 3.6, 0.22, "AGENT ON SWIGGY MCP", 7.4, VIOLET, SANS, True, track=140)
    text(s, x0 + 0.26, 5.08, 4.9, 0.24, "get_food_cart  /  search_restaurants  /  place_food_order", 8.2, WHITE, MONO)
    text(s, x0 + 0.26, 5.38, 5.0, 0.6,
         "The copilot closes the fee gap, applies a stacking coupon and schedules the\n"
         "batch. OAuth 2.1 + PKCE, 20 food tools; a deterministic simulator runs the\nsame path when no token is configured.",
         7.8, SOFT, SANS, line=1.4)
    pill(s, x0 + 0.26, 6.18, 1.5, "NO NEW FLEET", MINT, RGBColor(0x10, 0x1F, 0x1B), RGBColor(0x27, 0x4A, 0x3E))
    pill(s, x0 + 1.86, 6.18, 1.55, "NO CAPEX", MINT, RGBColor(0x10, 0x1F, 0x1B), RGBColor(0x27, 0x4A, 0x3E))
    pill(s, x0 + 3.51, 6.18, 1.75, "STAFFED COUNTERS", AMBER, RGBColor(0x1F, 0x17, 0x0B), RGBColor(0x4A, 0x37, 0x16))

    notes(s, (
        "The product is four moves. A circle is persistent, so nobody re-asks next week. "
        "The shared cart is where the economics happen: the delivery fee is earned down by member count, "
        "distinct dishes and streak, with a floor of nine rupees. That floor matters — it is what keeps "
        "this credible to a finance reviewer rather than a discount gimmick. Checkout splits the bill over "
        "UPI before dispatch, so the social ask disappears. Then the batch: one kitchen pass, one rider, "
        "one staffed partner counter on campus. No new fleet, no lockers, no capex. The agent is not "
        "decoration: it reads the live cart through Swiggy's MCP tools, finds the cheapest path to the "
        "next fee tier and places the scheduled order. The prototype at /copilot shows every tool call."
    ))
    return s


# ─── slide 3 · journey ──────────────────────────────────────────────────────
def slide_journey(prs):
    s = prs.slides.add_slide(prs.slide_layouts[6])
    chrome(s, 3, "User journey & experience")

    headline(s, "Six screens. No group chat.\nNo chasing.", 0.9, 33, 8.4)
    text(s, 8.9, 1.02, 3.85, 0.6,
         "The journey a judge can click end to end in the live prototype — from invite to pickup code.",
         9.2, SOFT, SANS, line=1.4)

    screens = [
        ("INVITE", "One code joins the\nfloor's circle.", "“Finally, not another\nWhatsApp group.”", "BLCK-C3 · 6 MEMBERS", ORANGE),
        ("SHARED MENU", "Everyone adds their\nown dishes.", "“My food, not a\ncommittee decision.”", "4 KITCHENS · 22 DISHES", AMBER),
        ("COUPILOT", "Agent closes the fee\ngap with one add.", "“Somebody else did\nthe maths.”", "2 MCP TOOLS · ₹9 TIER", VIOLET),
        ("SPLIT PAY", "UPI share per member,\nbefore dispatch.", "“I never have to\nask for money.”", "5 UPI SHARES · 0 CHASING", MINT),
        ("LIVE TRACK", "One rider, live map,\none stage at a time.", "“I know exactly\nwhen to walk down.”", "SSE · 8 STAGES · 1 ETA", MINT),
        ("PICKUP", "Code at the counter,\nbag labelled for you.", "“Hot food, three\nminutes away.”", "CODE 4821 · GATE 2", AMBER),
    ]
    x, y, cw, gap = M, 2.05, 2.0, 0.11
    hline(s, M + 0.2, y + 0.17, 6 * (cw + gap) - gap - 0.4, RGBColor(0x33, 0x34, 0x42), 1.2)
    for i, (title, action, feel, hint, color) in enumerate(screens):
        cx = x + i * (cw + gap)
        oval(s, cx + cw / 2 - 0.1, y + 0.06, 0.22, BG, line=color, lw=1.6)
        oval(s, cx + cw / 2 - 0.035, y + 0.125, 0.09, color)
        text(s, cx, y + 0.44, cw, 0.2, f"0{i + 1}", 7.4, color, SANS, True, PP_ALIGN.CENTER, track=120)
        text(s, cx, y + 0.64, cw, 0.22, title, 8.2, WHITE, SANS, True, PP_ALIGN.CENTER, track=90)
        rect(s, cx, y + 0.94, cw, 1.18, PANEL, LINE, radius=0.07)
        text(s, cx + 0.12, y + 1.04, cw - 0.24, 0.62, action, 7.6, SOFT, SANS, line=1.36)
        text(s, cx + 0.12, y + 1.72, cw - 0.24, 0.26, hint, 5.6, RGBColor(0x63, 0x62, 0x71), MONO, track=30)
        text(s, cx + 0.12, y + 2.26, cw - 0.24, 0.7, feel, 7.0, RGBColor(0x8E, 0x8C, 0x9A), SERIF, line=1.3)

    # split payment visual
    rect(s, M, 4.62, 7.36, 2.02, PANEL, LINE, radius=0.05)
    text(s, M + 0.24, 4.78, 4.4, 0.22, "THE MOMENT THAT MATTERS: THE SPLIT", 7.4, SOFT, SANS, True, track=140)
    names = [("AR", "₹212", ORANGE, "paid"), ("PR", "₹138", VIOLET, "paid"), ("FZ", "₹96", MINT, "paid"), ("ME", "₹74", ROSE, "pending"), ("RO", "₹58", AMBER, "paid")]
    xx = M + 0.26
    for ini, amt, color, state in names:
        oval(s, xx, 5.12, 0.44, color, alpha=24, line=color, lw=0.8)
        text(s, xx, 5.245, 0.44, 0.16, ini, 6.6, WHITE, SANS, True, PP_ALIGN.CENTER)
        text(s, xx - 0.12, 5.62, 0.68, 0.18, amt, 7.4, WHITE, SANS, True, PP_ALIGN.CENTER)
        text(s, xx - 0.12, 5.8, 0.68, 0.16, state, 5.8, MINT if state == "paid" else AMBER, SANS, False, PP_ALIGN.CENTER)
        xx += 0.74
    text(s, M + 0.26, 6.02, 6.7, 0.2, "₹578 collected of ₹716 · settles before the kitchen is locked", 7.4, SOFT, SANS)
    rect(s, M + 0.26, 6.28, 6.6, 0.1, RGBColor(0x22, 0x23, 0x2C), None, 0.5)
    rect(s, M + 0.26, 6.28, 6.6 * 0.807, 0.1, MINT, None, 0.5)

    # receipt card
    x0 = 8.2
    rect(s, x0, 4.62, 4.52, 2.02, RGBColor(0x11, 0x15, 0x13), RGBColor(0x27, 0x3D, 0x33), radius=0.05)
    text(s, x0 + 0.24, 4.78, 3.4, 0.2, "RECEIPT + PICKUP CODE", 7.2, MINT, SANS, True, track=140)
    text(s, x0 + 0.24, 5.02, 3.8, 0.24, "Circle order locked · 1:00 PM", 9.6, WHITE, SERIF)
    text(s, x0 + 0.24, 5.38, 2.2, 0.2, "PICKUP", 6.6, FAINT, SANS, track=100)
    text(s, x0 + 0.24, 5.54, 2.2, 0.34, "4 8 2 1", 19, AMBER, MONO, True, track=200)
    text(s, x0 + 2.62, 5.38, 1.7, 0.62, "Gate 2 · Nandhini\ncounter · 3 min walk", 6.8, SOFT, SANS, line=1.4)
    text(s, x0 + 0.24, 6.16, 4.0, 0.34,
         "Emailed automatically to every member, with their\nindividual share and the counter map link.",
         6.8, FAINT, SANS, line=1.35)

    notes(s, (
        "Walk the judge through the emotional sequence, not the feature list. Invite: one code, "
        "no new group chat. Shared menu: everyone picks their own food, which kills the committee "
        "problem. Copilot: the agent finds the cheapest one-dish add that unlocks the next tier — that "
        "is the moment the fee becomes a game instead of a tax. Split pay: each member authorises their "
        "exact share before dispatch, so there is no debt and no chasing. Live track: one rider and one "
        "ETA, not three. Pickup: a code at a staffed counter, bag labelled per student. On the right is "
        "the actual receipt the prototype emails. Everything on this slide is clickable in the build we "
        "submitted; the tracker and ops wall update from the same server row over SSE."
    ))
    return s


# ─── slide 4 · business impact ──────────────────────────────────────────────
def slide_impact(prs):
    s = prs.slides.add_slide(prs.slide_layouts[6])
    chrome(s, 4, "Business impact")

    headline(s, "₹9 delivery. ₹12.8 Cr GOV.\n58% less delivery cost.", 0.88, 30, 9.6, font=SANS)
    # (Arial/Noto carry the rupee glyph; Georgia does not on every platform)
    text(s, 10.0, 1.0, 2.7, 0.5, "Modelled on one 4,800-student campus, then three.", 8.4, SOFT, SANS, line=1.4)

    tiles = [
        ("₹12.8 Cr", "GOV / year at 3 campuses · 55% adoption", AMBER),
        ("₹23.3", "delivery cost per meal, down from ₹55", MINT),
        ("620 to 417", "rider trips per campus per day", WHITE),
        ("114 days", "pilot payback on ₹19 L", VIOLET),
    ]
    x, y, tw, gap = M, 2.02, 2.96, 0.16
    for i, (big, label, color) in enumerate(tiles):
        cx = x + i * (tw + gap)
        rect(s, cx, y, tw, 1.06, PANEL, LINE, radius=0.06)
        text(s, cx + 0.2, y + 0.16, tw - 0.35, 0.42, big, 20 if len(big) < 8 else 17, color, SANS, True)
        text(s, cx + 0.2, y + 0.68, tw - 0.36, 0.3, label, 7.2, SOFT, SANS, line=1.25)

    # cost chart
    rect(s, M, 3.3, 5.1, 2.72, PANEL, LINE, radius=0.05)
    text(s, M + 0.24, 3.46, 4.2, 0.22, "DELIVERY COST PER MEAL", 7.3, SOFT, SANS, True, track=140)
    bars = [("Today · on-demand", 55.0, ROSE), ("Circles · 55% adoption", 23.3, ORANGE)]
    for i, (label, val, color) in enumerate(bars):
        by = 3.86 + i * 0.92
        text(s, M + 0.24, by, 3.4, 0.2, label, 7.8, WHITE, SANS)
        text(s, M + 4.0, by - 0.03, 0.85, 0.24, f"₹{val:g}", 9.6, color, SANS, True, PP_ALIGN.RIGHT)
        rect(s, M + 0.24, by + 0.28, 4.55, 0.14, RGBColor(0x22, 0x23, 0x2C), None, 0.5)
        rect(s, M + 0.24, by + 0.28, 4.55 * val / 60, 0.14, color, None, 0.5)
    text(s, M + 0.24, 5.6, 4.4, 0.3, "Same kitchens, same rider supply. 58% less cost per meal.", 7.2, SOFT, SANS)

    # P&L table
    x0 = 5.94
    rect(s, x0, 3.3, 6.76, 2.72, PANEL, LINE, radius=0.05)
    text(s, x0 + 0.26, 3.46, 4.0, 0.22, "CAMPUS P&L · ONE DAY · 55% ADOPTION", 7.3, SOFT, SANS, True, track=140)
    cols = [("", 0.0), ("TODAY", 2.9), ("CIRCLES", 3.8)]
    for label, dx in cols[1:]:
        text(s, x0 + dx - 0.5, 3.76, 1.0, 0.2, label, 6.7, FAINT, SANS, True, PP_ALIGN.RIGHT, track=100)
    rows = [
        ("Meals served / day", "620", "750", "+21%"),
        ("Orders / day", "620", "417", "−33%"),
        ("GOV / day", "₹1.10 L", "₹1.17 L", "+5.9%"),
        ("Delivery cost / meal", "₹55", "₹23.3", "−58%"),
        ("Delivery cost avoided / yr", "—", "₹60.8 L", "per campus"),
    ]
    yy = 4.04
    for label, now, new, delta in rows:
        text(s, x0 + 0.26, yy, 2.6, 0.2, label, 7.6, SOFT, SANS)
        text(s, x0 + 2.4, yy, 0.86, 0.2, now, 8.0, RGBColor(0x6E, 0x6C, 0x7B), SANS, align=PP_ALIGN.RIGHT)
        text(s, x0 + 3.32, yy, 1.05, 0.2, new, 8.4, WHITE, SANS, True, PP_ALIGN.RIGHT)
        text(s, x0 + 4.44, yy, 1.0, 0.2, delta, 7.4, MINT if delta.startswith("−") or delta.startswith("+") else FAINT, SANS, align=PP_ALIGN.RIGHT)
        hline(s, x0 + 0.26, yy + 0.33, 6.2, RGBColor(0x22, 0x23, 0x28), 0.6)
        yy += 0.4

    # sensitivity
    rect(s, M, 6.16, W - 2 * M, 0.7, PANEL2, LINE, radius=0.2)
    text(s, M + 0.26, 6.31, 1.6, 0.2, "SENSITIVITY", 7.2, ORANGE, SANS, True, track=140)
    text(s, M + 1.62, 6.29, 10.4, 0.24,
         "35% adoption: ₹12.5 Cr GOV   ·   55%: ₹12.8 Cr   ·   75%: ₹13.1 Cr   ·   even at 35% the pilot pays back inside 6 months",
         8.3, WHITE, SANS)

    notes(s, (
        "This is the slide a judge will interrogate, so keep the arithmetic in the room. Solo today: "
        "₹178 average order, ₹59 in fees, ₹55 of rider cost. A circle basket is ₹486 across 3.4 people, "
        "pays ₹9 of delivery, and costs ₹15.1 to run because eight orders share one ₹65 run plus ₹7 of "
        "counter handling. At 55% adoption that is ₹23.3 per meal against ₹55 — 58% lower — while serving "
        "21% more meals from the same kitchens. GOV rises 5.9% per campus to ₹12.8 Cr across three "
        "campuses. The pilot costs ₹19 lakh and pays back in 114 days from delivery cost avoided alone, "
        "before any new GOV. If adoption stalls at 35%, the model still pays back inside six months."
    ))
    return s


# ─── slide 5 · execution plan ───────────────────────────────────────────────
def slide_plan(prs):
    s = prs.slides.add_slide(prs.slide_layouts[6])
    chrome(s, 5, "Execution plan")

    headline(s, "Three campuses.\nTwelve weeks.\nNineteen lakh rupees.", 0.88, 30, 6.4)
    text(s, M, 3.02, 5.6, 0.6,
         "One campus proves the frequency lift; three prove the operating model. The pilot is designed to replace every assumption on slide 4 with measured data.",
         8.8, SOFT, SANS, line=1.45)

    # gantt
    x0, y0, gw = 6.34, 1.86, 6.34
    rect(s, x0, y0, gw, 2.72, PANEL, LINE, radius=0.05)
    text(s, x0 + 0.24, y0 + 0.16, 4.6, 0.22, "12-WEEK PILOT · THREE CAMPUSES", 7.3, SOFT, SANS, True, track=140)
    # week header
    for w in range(4):
        text(s, x0 + 2.32 + w * 0.975, y0 + 0.46, 0.8, 0.18, f"W{w * 3 + 1}", 6.2, FAINT, MONO)
    tracks = [
        ("Partner MoUs + counters", 0, 3, ORANGE),
        ("Instrument + baseline study", 1, 3, AMBER),
        ("Product build on MCP", 3, 5, VIOLET),
        ("Campus pilot · 3 sites", 6, 5, MINT),
        ("Measure + scale decision", 10, 2, ROSE),
    ]
    yy = y0 + 0.74
    for label, start, dur, color in tracks:
        text(s, x0 + 0.24, yy, 2.0, 0.2, label, 6.8, WHITE, SANS)
        rect(s, x0 + 2.32, yy + 0.03, 3.9, 0.17, RGBColor(0x20, 0x21, 0x2A), None, 0.5)
        rect(s, x0 + 2.32 + (start / 12) * 3.9, yy + 0.03, (dur / 12) * 3.9, 0.17, color, None, 0.5)
        yy += 0.38
    text(s, x0 + 0.24, y0 + 2.42, 5.8, 0.2, "Gate: 60%+ fee acceptance, 40%+ repeat circles by week 10.", 6.8, FAINT, SANS)

    # budget
    rect(s, M, 3.82, 5.5, 1.92, PANEL, LINE, radius=0.05)
    text(s, M + 0.24, 3.94, 3.2, 0.22, "₹19 L PILOT BUDGET", 7.3, SOFT, SANS, True, track=140)
    budget = [
        ("Counter fit-out + hosting", "₹6.0 L"),
        ("Rider batch incentives", "₹5.0 L"),
        ("Product + MCP integration", "₹3.0 L"),
        ("Research + measurement", "₹2.5 L"),
        ("Contingency", "₹2.5 L"),
    ]
    yy = 4.22
    for label, amt in budget:
        text(s, M + 0.24, yy, 3.9, 0.2, label, 7.2, SOFT, SANS)
        text(s, M + 4.3, yy, 0.9, 0.2, amt, 7.4, WHITE, SANS, True, PP_ALIGN.RIGHT)
        yy += 0.235
    hline(s, M + 0.24, yy + 0.03, 4.96, LINE, 0.6)
    text(s, M + 0.24, yy + 0.08, 3.6, 0.2, "TOTAL", 7.2, WHITE, SANS, True, track=100)
    text(s, M + 4.3, yy + 0.07, 0.9, 0.2, "₹19.0 L", 7.4, AMBER, SANS, True, PP_ALIGN.RIGHT)

    # metrics
    rect(s, M, 5.88, 5.5, 0.98, RGBColor(0x10, 0x1B, 0x16), RGBColor(0x25, 0x44, 0x38), radius=0.05)
    text(s, M + 0.22, 5.98, 3.0, 0.2, "WHAT WEEK 12 MUST PROVE", 6.9, MINT, SANS, True, track=130)
    text(s, M + 0.22, 6.18, 5.1, 0.58,
         "Fee acceptance 60%+  ·  repeat circles 40%+  ·  on-time 92%+\n\ncost per order ₹18 or less  ·  counter handoff under 90 seconds",
         7.2, WHITE, SANS, line=1.4)

    # risks
    rect(s, 6.34, 5.88, 6.34, 0.98, PANEL, LINE, radius=0.05)
    text(s, 6.56, 5.98, 3.0, 0.2, "RISK / MITIGATION", 6.9, ROSE, SANS, True, track=130)
    text(s, 6.56, 6.18, 5.9, 0.58,
         "Counter partner no-show: revenue share + SLA, two counters per campus.\nAdoption stalls: streak plus free delivery on the third circle order.",
         7.0, SOFT, SANS, line=1.4)

    text(s, M, 7.13, 0.1, 0.1, "", 1, FAINT)

    notes(s, (
        "Close on execution, not ambition. Twelve weeks, three campuses, nineteen lakh rupees. "
        "Weeks one to three we sign two staffed counters per campus on a revenue share, so there is no "
        "capex and somebody is accountable for the bags. Weeks one to four we run the baseline instrument "
        "again, this time with order-level data, so every assumption on the previous slide gets replaced. "
        "Weeks four to eight we ship the MCP-integrated circle flow. Weeks seven to eleven we run the pilot "
        "on three campuses. Week twelve is a scale or stop decision against four numbers: fee acceptance, "
        "repeat circles, on-time handoff and cost per order. If the frequency lift does not appear, we stop "
        "— that is the honest version of this plan."
    ))
    return s


# ─── build ──────────────────────────────────────────────────────────────────
def main():
    prs = Presentation()
    prs.slide_width = Inches(W)
    prs.slide_height = Inches(H)
    prs.core_properties.title = "Swiggy Circles — Food for Thought 2.0"
    prs.core_properties.author = "Swiggy Circles (student entry)"
    prs.core_properties.subject = "Campus group commerce: one kitchen run instead of thirty rider trips"

    slide_insight(prs)
    slide_solution(prs)
    slide_journey(prs)
    slide_impact(prs)
    slide_plan(prs)

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    prs.save(OUT)
    print(f"saved {OUT} · {len(prs.slides)} slides")


if __name__ == "__main__":
    main()
