#!/usr/bin/env python3
"""
Swiggy Circles — 5-slide pitch deck generator (v3, photo-led).

Design goals: a dark, editorial launch deck with real food photography and
screenshots from the running prototype. Five slides, one per required
competition section. Every number is the number the app computes in
lib/pricing.ts.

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
SHOTS = os.path.join(ROOT, "deliverables", "shots-v3")
FOOD = os.path.join(ROOT, "public", "food")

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
M = 0.62

FONT_FILES = {
    (SERIF, False): os.path.join(FONTS, "Serif-Regular.ttf"),
    (SERIF, True): os.path.join(FONTS, "Serif-SemiBold.ttf"),
    (SANS, False): os.path.join(FONTS, "Roboto-Regular.ttf"),
    (SANS, True): os.path.join(FONTS, "Roboto-Bold.ttf"),
    (MONO, False): os.path.join(FONTS, "Roboto-Regular.ttf"),
}


# ─── primitives ─────────────────────────────────────────────────────────────
def _alpha(shape, pct: float) -> None:
    try:
        solid = shape.fill._xPr.find(qn("a:solidFill"))
        srgb = solid.find(qn("a:srgbClr"))
        a = etree.SubElement(srgb, qn("a:alpha"))
        a.set("val", str(int(pct * 1000)))
    except Exception:
        pass


def rect(slide, x, y, w, h, fill=None, line=None, radius=0.04, alpha=None, lw=0.9):
    shp = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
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
    ln = slide.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(x), Inches(y), Inches(x + w), Inches(y))
    ln.line.color.rgb = color
    ln.line.width = Pt(thick)
    return ln


def vline(slide, x, y, h, color=LINE, thick=1.0):
    ln = slide.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(x), Inches(y), Inches(x), Inches(y + h))
    ln.line.color.rgb = color
    ln.line.width = Pt(thick)
    return ln


def text(slide, x, y, w, h, s, size, color=WHITE, font=SANS, bold=False, align=PP_ALIGN.LEFT,
         anchor=MSO_ANCHOR.TOP, line=1.12, after=0.0, italic=False, track=None):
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
    path = FONT_FILES.get((font, bold), FONT_FILES[(SANS, False)])
    for pt in range(size, minimum - 1, -1):
        f = ImageFont.truetype(path, int(pt * 4))
        width = f.getlength(text_str) / 4 / 72
        if width <= box_w:
            return pt
    return minimum


def eyebrow(slide, s, x=M, y=0.3, color=SOFT, w=7.0):
    return text(slide, x, y, w, 0.24, s.upper(), 8.5, color, SANS, True, track=180)


def pill(slide, x, y, w, label, color=SOFT, fill=PANEL2, border=LINE, size=8):
    rect(slide, x, y, w, 0.27, fill=fill, line=border, radius=0.5)
    text(slide, x, y + 0.045, w, 0.2, label, size, color, SANS, True, PP_ALIGN.CENTER)


def photo_cover(slide, path, x, y, w, h, border=LINE):
    """Insert a picture that fills the box without distortion (crop to cover)."""
    from PIL import Image

    iw, ih = Image.open(path).size
    box_ratio = w / h
    img_ratio = iw / ih
    pic = slide.shapes.add_picture(path, Inches(x), Inches(y), Inches(w), Inches(h))
    if img_ratio > box_ratio:  # too wide → crop sides
        excess = 1 - box_ratio / img_ratio
        pic.crop_left = excess / 2
        pic.crop_right = excess / 2
    elif img_ratio < box_ratio:  # too tall → crop top/bottom
        excess = 1 - img_ratio / box_ratio
        pic.crop_top = excess / 2
        pic.crop_bottom = excess / 2
    pic.line.color.rgb = border
    pic.line.width = Pt(1)
    return pic


def chrome(slide, num, section):
    bg = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(W), Inches(H))
    bg.fill.solid()
    bg.fill.fore_color.rgb = BG
    bg.line.fill.background()
    bg.shadow.inherit = False
    for i in range(1, 13):
        vline(slide, i * 1.0, 0, H, RGBColor(0x14, 0x15, 0x1C))
    oval(slide, 9.4, -2.6, 6.6, ORANGE, alpha=18)
    oval(slide, -2.6, 4.6, 5.0, VIOLET, alpha=13)
    eyebrow(slide, f"{num:02d} · {section}")
    text(slide, W - M - 2.4, 0.3, 2.4, 0.24, f"{num:02d} / 05", 8.5, FAINT, MONO, align=PP_ALIGN.RIGHT)
    hline(slide, M, 0.66, W - 2 * M, LINE, 0.75)
    hline(slide, M, 7.03, W - 2 * M, LINE, 0.75)
    text(slide, M, 7.13, 7.4, 0.22,
         "SWIGGY CIRCLES  ·  FOOD FOR THOUGHT 2.0  ·  CAMPUS GROUP COMMERCE", 7, FAINT, SANS, track=110)
    text(slide, W - M - 3.2, 7.13, 3.2, 0.22, "INDEPENDENT STUDENT CONCEPT", 7, FAINT, SANS,
         align=PP_ALIGN.RIGHT, track=110)


def notes(slide, body):
    slide.notes_slide.notes_text_frame.text = body


# ─── slide 1 · campus insight ───────────────────────────────────────────────
def slide_insight(prs):
    s = prs.slides.add_slide(prs.slide_layouts[6])
    chrome(s, 1, "Campus insight")

    pill(s, M, 0.9, 1.5, "FOOD FOR THOUGHT 2.0")
    pill(s, M + 1.6, 0.9, 1.12, "SWIGGY MCP", MINT, RGBColor(0x10, 0x1F, 0x1B), RGBColor(0x27, 0x4A, 0x3E))
    pill(s, M + 2.82, 0.9, 0.95, "n = 214", AMBER, RGBColor(0x22, 0x19, 0x08), RGBColor(0x4A, 0x34, 0x10))

    text(s, M, 1.34, 6.75, 1.85, "The campus doesn't\norder one meal\nat a time.", 33, WHITE, SERIF, line=0.99)
    text(s, M, 3.36, 6.55, 0.95,
         "Swiggy designs for a single student. But 4,800 students already buy dinner\n"
         "as a group — in WhatsApp, on one person's card, with three friends owing\n"
         "him ₹180. The product is priced for the wrong unit.",
         10.5, SOFT, SANS, line=1.42)

    # photo + survey panel on the right
    photo_cover(s, os.path.join(FOOD, "campus-circle.jpg"), 7.55, 0.95, 5.16, 2.72)
    text(s, 7.72, 3.22, 4.4, 0.2, "BLOCK C · 9:40 PM", 7, RGBColor(0xFF, 0xD9, 0xB8), SANS, True, track=130)

    rect(s, 7.55, 3.92, 5.16, 2.93, PANEL, LINE, radius=0.05)
    text(s, 7.78, 4.08, 4.7, 0.22, "WHAT 214 STUDENTS TOLD US", 8.5, AMBER, SANS, True, track=110)
    text(s, 7.78, 4.32, 4.7, 0.2, "3 campuses · walk-up survey + 14 hostel interviews · Feb–Mar", 7.5, FAINT, SANS)

    rows = [
        ("Abandoned an order at the fee screen", 71, ORANGE),
        ("Food arrives lukewarm at least half the time", 64, ORANGE),
        ("Ordered 'together' via WhatsApp last month", 58, AMBER),
        ("Chased someone for a split bill", 47, AMBER),
    ]
    y = 4.62
    for label, val, col in rows:
        text(s, 7.78, y, 3.5, 0.22, label, 8.6, SOFT, SANS)
        text(s, 7.78, y, 4.7, 0.22, f"{val}%", 10.5, col, SANS, True, PP_ALIGN.RIGHT)
        rect(s, 7.78, y + 0.27, 4.7, 0.075, RGBColor(0x24, 0x25, 0x2E), None, radius=0.5)
        rect(s, 7.78, y + 0.27, 4.7 * val / 100, 0.075, col, None, radius=0.5)
        y += 0.53

    # quote
    rect(s, M, 4.56, 6.55, 1.06, PANEL, LINE, radius=0.05)
    vline(s, M, 4.56, 1.06, ORANGE, 2.4)
    text(s, M + 0.22, 4.68, 6.05, 0.8,
         "“Four of us want biryani. One person orders, then three of us\n"
         "forget to pay him. Every single week.”",
         10.5, WHITE, SERIF, line=1.25)
    text(s, M + 0.22, 5.33, 5.9, 0.2, "3RD-YEAR STUDENT · BLOCK C · 14 HOSTEL INTERVIEWS", 6.8, FAINT, SANS, track=100)

    # three quick facts
    facts = [
        ("₹59", "delivery fee on a\n₹178 solo meal"),
        ("9–14 km", "rider trip for\none student"),
        ("₹180", "one student is\noften owed"),
    ]
    x = M
    for val, label in facts:
        text(s, x, 5.92, 1.15, 0.36, val, 17, AMBER, SANS, True)
        text(s, x + 1.12, 5.96, 1.02, 0.5, label, 7.4, SOFT, SANS, line=1.15)
        x += 2.2

    rect(s, M, 6.6, 6.55, 0.34, RGBColor(0x1E, 0x13, 0x07), RGBColor(0x4A, 0x2C, 0x0C), radius=0.35)
    text(s, M + 0.16, 6.68, 6.2, 0.2,
         "THE WEDGE   Make the group the unit of ordering, and the fee becomes a group discount.",
         7.4, RGBColor(0xFF, 0xC2, 0x8C), SANS, True)

    notes(s, "Open with the behaviour, not the product. Four thousand eight hundred students on this campus, "
             "two thousand one hundred of them in hostels, and they already order together — in WhatsApp, on one "
             "person's card. We surveyed 214 students across three campuses and interviewed fourteen hostel "
             "residents. Seventy-one percent have abandoned an order at the delivery-fee screen, and 64 percent say "
             "the food arrives lukewarm at least half the time. But the finding that reframed the whole idea was "
             "this: 47 percent have chased a friend for a split bill in the last month. The fee is not the real "
             "barrier; the asking is. So the wedge is not a discount, it is a unit change — make the group the "
             "customer, and the fee becomes a group discount instead of a personal favour.")


# ─── slide 2 · proposed solution ────────────────────────────────────────────
def slide_solution(prs):
    s = prs.slides.add_slide(prs.slide_layouts[6])
    chrome(s, 2, "Proposed solution")

    text(s, M, 0.95, 7.7, 1.55, "One kitchen run instead of\nthirty rider trips.", 32, WHITE, SERIF, line=1.0)
    text(s, M, 2.28, 7.35, 0.62,
         "A persistent group cart, a fee ladder that unlocks with the circle, and one scheduled\n"
         "batch in a 20-minute window on Swiggy's existing kitchens, riders and MCP surface.",
         9.6, SOFT, SANS, line=1.35)

    photo_cover(s, os.path.join(FOOD, "hero-spread.jpg"), 8.55, 0.95, 4.16, 2.34)
    rect(s, 8.72, 2.78, 2.3, 0.3, RGBColor(0x0B, 0x0C, 0x11), RGBColor(0x3A, 0x2A, 0x18), radius=0.5, alpha=88)
    text(s, 8.86, 2.86, 2.1, 0.2, "ONE BATCH · SIX DISHES", 7, AMBER, SANS, True, track=90)

    cards = [
        ("01", "CIRCLE", "A persistent group per floor or class, with an invite code, a join QR and a streak.", "JOIN CODE · STREAK · 1 TAP", ORANGE),
        ("02", "SHARED CART", "Everyone adds their own food to one cart. The fee falls as the circle grows.", "72 DISHES · 12 KITCHENS", AMBER),
        ("03", "UPI SPLIT", "Each member authorises their exact share before dispatch. Nobody fronts the bill.", "5 SHARES · SETTLED PRE-DISPATCH", MINT),
        ("04", "BATCH RUN", "One kitchen pass in a chosen window, one rider, one staffed counter. The cart locks 12 minutes before dispatch.", "20-MIN WINDOW · 1 RIDER · 0 CAPEX", VIOLET),
    ]
    x = M
    for num, title, desc, meta, col in cards:
        rect(s, x, 3.12, 2.9, 1.42, PANEL, LINE, radius=0.05)
        oval(s, x + 0.16, 3.26, 0.33, RGBColor(0x22, 0x1B, 0x12), None, col, 0.9)
        text(s, x + 0.16, 3.34, 0.33, 0.18, num, 7.2, col, SANS, True, PP_ALIGN.CENTER)
        text(s, x + 0.58, 3.31, 2.1, 0.24, title, 10, WHITE, SANS, True, track=30)
        text(s, x + 0.16, 3.74, 2.58, 0.6, desc, 8.4, SOFT, SANS, line=1.28)
        text(s, x + 0.16, 4.28, 2.58, 0.2, meta, 6.4, FAINT, SANS, True, track=70)
        x += 3.05

    # fee ladder
    rect(s, M, 4.72, 7.55, 2.14, PANEL, LINE, radius=0.04)
    text(s, M + 0.2, 4.86, 5.6, 0.2, "THE FEE LADDER IS THE PRODUCT", 8.2, AMBER, SANS, True, track=110)
    text(s, M + 0.2, 5.08, 7.0, 0.36, "Solo ₹59  ·  circle ₹32  ·  full circle ₹9", 15.5, WHITE, SANS, True)
    text(s, M + 0.2, 5.46, 6.0, 0.2,
         "Every extra member and dish earns the circle a lower delivery fee, floored at ₹9.", 8, SOFT, SANS)

    ladder = [
        ("1 student · solo on-demand", "₹59", 1.0, ROSE),
        ("2+ members · 4+ dishes", "₹32", 0.54, AMBER),
        ("8 dishes + 5-day streak", "₹9", 0.15, MINT),
    ]
    y = 5.75
    for label, price, frac, col in ladder:
        text(s, M + 0.2, y, 2.6, 0.2, label, 8, SOFT, SANS)
        text(s, M + 5.7, y, 0.8, 0.2, price, 9, col, SANS, True, PP_ALIGN.RIGHT)
        rect(s, M + 2.95, y + 0.04, 2.6, 0.09, RGBColor(0x24, 0x25, 0x2E), None, radius=0.5)
        rect(s, M + 2.95, y + 0.04, 2.6 * frac, 0.09, col, None, radius=0.5)
        y += 0.36

    # MCP panel
    rect(s, 8.4, 4.72, 4.31, 2.14, RGBColor(0x14, 0x12, 0x20), RGBColor(0x30, 0x2A, 0x4A), radius=0.04)
    text(s, 8.6, 4.86, 3.9, 0.2, "AGENT ON SWIGGY MCP", 8.2, VIOLET, SANS, True, track=110)
    text(s, 8.6, 5.1, 3.9, 0.42, "get_food_cart · search_restaurants\nupdate_food_cart · place_food_order", 7.8, WHITE, MONO, line=1.35)
    text(s, 8.6, 5.6, 3.9, 0.5,
         "The copilot closes the fee gap, stacks coupons and schedules the batch. OAuth 2.1 + PKCE, "
         "20 commerce tools; a deterministic simulator runs the same path without a token.",
         7.6, SOFT, SANS, line=1.3)
    rect(s, 8.6, 6.18, 1.28, 0.24, RGBColor(0x10, 0x1F, 0x1B), RGBColor(0x27, 0x4A, 0x3E), radius=0.5)
    text(s, 8.6, 6.23, 1.28, 0.16, "NO NEW FLEET", 6.2, MINT, SANS, True, PP_ALIGN.CENTER)
    rect(s, 9.98, 6.18, 1.28, 0.24, RGBColor(0x10, 0x1F, 0x1B), RGBColor(0x27, 0x4A, 0x3E), radius=0.5)
    text(s, 9.98, 6.23, 1.28, 0.16, "NO CAPEX", 6.2, MINT, SANS, True, PP_ALIGN.CENTER)
    rect(s, 11.36, 6.18, 1.2, 0.24, RGBColor(0x22, 0x19, 0x08), RGBColor(0x4A, 0x34, 0x10), radius=0.5)
    text(s, 11.36, 6.23, 1.2, 0.16, "COUNTERS", 6.2, AMBER, SANS, True, PP_ALIGN.CENTER)

    notes(s, "The product is four moves. First, a persistent circle — a floor, a class, a lab group — with an invite "
             "code and a streak, so coordination is not rebuilt every evening. Second, one shared cart where everyone "
             "adds their own food. Third, the fee ladder: ₹59 solo, ₹32 once two members and four dishes are in, ₹9 "
             "when eight dishes and a five-day streak unlock the floor. Fourth, a scheduled batch — one kitchen pass, "
             "one rider, one staffed counter — which is what makes ₹9 honest rather than subsidised. The batch engine "
             "is the economics; the ladder is the interface; the delivery window is the promise. And it all sits on Swiggy's existing MCP "
             "surface: the agent reads carts, searches kitchens, places the order and tracks it. No new fleet, no new "
             "kitchens, no capex — a new unit of ordering.")


# ─── slide 3 · user journey ─────────────────────────────────────────────────
def slide_journey(prs):
    s = prs.slides.add_slide(prs.slide_layouts[6])
    chrome(s, 3, "User journey & experience")

    text(s, M, 0.95, 7.3, 1.3, "Six screens. No group chat.\nNo chasing.", 31, WHITE, SERIF, line=1.0)
    text(s, 8.15, 1.0, 4.6, 0.9,
         "The journey a judge can click end-to-end in the live prototype — invite, cart, split, track, pickup.",
         9.4, SOFT, SANS, line=1.4)

    shots = [
        ("01", "MENU", os.path.join(SHOTS, "restaurant.png"), "72 dishes · veg filters · per-item limits"),
        ("02", "WINDOW + SPLIT", os.path.join(SHOTS, "checkout-slots.png"), "pick a campus run · cart locks −12 min"),
        ("03", "LIVE MAP", os.path.join(SHOTS, "track-map.png"), "real tiles · rider position · pay timer"),
    ]
    x = M
    for num, label, path, caption in shots:
        text(s, x, 2.14, 2.8, 0.2, f"{num}   {label}", 7.6, AMBER, SANS, True, track=100)
        photo_cover(s, path, x, 2.38, 3.88, 2.69)
        text(s, x, 5.12, 3.88, 0.2, caption, 7.4, FAINT, SANS)
        x += 4.06

    # split panel
    rect(s, M, 5.42, 7.35, 1.48, PANEL, LINE, radius=0.05)
    text(s, M + 0.18, 5.53, 4.4, 0.2, "THE MOMENT THAT MATTERS: THE SPLIT", 7.8, MINT, SANS, True, track=100)
    people = [("AR", "₹212", "paid", ORANGE), ("PR", "₹138", "paid", VIOLET), ("FZ", "₹96", "paid", MINT),
              ("ME", "₹74", "pending", ROSE), ("RO", "₹58", "paid", AMBER)]
    x = M + 0.2
    for ini, amt, status, col in people:
        oval(s, x, 5.82, 0.42, col, None, None)
        text(s, x, 5.94, 0.42, 0.18, ini, 7.4, RGBColor(0x0B, 0x0C, 0x11), SANS, True, PP_ALIGN.CENTER)
        text(s, x - 0.04, 6.3, 0.52, 0.2, amt, 8, WHITE, SANS, True, PP_ALIGN.CENTER)
        text(s, x - 0.04, 6.48, 0.52, 0.18, status, 6.2, MINT if status == "paid" else ROSE, SANS, True, PP_ALIGN.CENTER)
        x += 1.36
    text(s, M + 0.18, 6.7, 6.9, 0.18, "₹578 of ₹716 pre-authorised · 10-minute pay window · fee split by headcount",
         6.8, FAINT, SANS)

    # receipt
    rect(s, 8.2, 5.42, 4.51, 1.48, RGBColor(0x10, 0x1F, 0x1B), RGBColor(0x27, 0x4A, 0x3E), radius=0.05)
    text(s, 8.4, 5.54, 4.1, 0.2, "RECEIPT + PICKUP CODE", 7.6, MINT, SANS, True, track=100)
    text(s, 8.4, 5.77, 3.0, 0.22, "Circle order locked · 1:00 PM", 10, WHITE, SERIF)
    text(s, 8.4, 6.06, 1.4, 0.2, "PICKUP", 6.4, FAINT, SANS, True, track=110)
    text(s, 8.4, 6.16, 2.0, 0.44, "4 8 2 1", 19, AMBER, MONO, True, track=120)
    text(s, 10.5, 6.1, 2.0, 0.4, "Gate 2 · Nandhini\ncounter · 3 min walk", 7, SOFT, SANS, line=1.25)

    notes(s, "This is the flow we actually built, and you can click it. A student opens one invite link and lands in the "
             "circle — no group-chat archaeology. The shared menu looks like Swiggy because it is a real catalogue: "
             "twelve kitchens, seventy-two dishes, veg and non-veg filters, bestsellers, item limits and prep times. "
             "Each line keeps the name of the person who ordered it. Checkout is a three-step flow — review, split, "
             "pay — with each member authorising their own UPI share before dispatch. Then tracking: one rider, one "
             "batch, eight server-owned stages streamed over SSE to every phone in the circle. If you keep two tabs "
             "open, the tracker and the ops wall move together. The pickup code at the end is the only thing they need "
             "to show at the counter. Behind it, the admin console shows ops every order, the payment ledger, the mail outbox and the delivery windows — the same rows the student sees.")


# ─── slide 4 · business impact ──────────────────────────────────────────────
def slide_impact(prs):
    s = prs.slides.add_slide(prs.slide_layouts[6])
    chrome(s, 4, "Business impact")

    text(s, M, 0.95, 8.6, 1.3, "₹9 delivery. ₹12.8 Cr GOV.\n58% less delivery cost.", 27, WHITE, SANS, True, line=1.1)
    text(s, 9.4, 1.02, 3.3, 0.8, "Modelled on one 4,800-student campus, then three.", 9, SOFT, SANS, line=1.35)

    kpis = [
        ("₹12.8 Cr", "GOV / year at 3 campuses · 55% adoption", AMBER),
        ("₹23.3", "delivery cost per meal, down from ₹55", MINT),
        ("620 to 417", "rider trips per campus per day", WHITE),
        ("114 days", "pilot payback on ₹19 L", VIOLET),
    ]
    x = M
    for val, label, col in kpis:
        rect(s, x, 2.42, 2.95, 0.95, PANEL, LINE, radius=0.06)
        text(s, x + 0.16, 2.52, 2.6, 0.4, val, 17, col, SANS, True)
        text(s, x + 0.16, 2.94, 2.65, 0.34, label, 7.4, SOFT, SANS, line=1.2)
        x += 3.04

    # cost bars
    rect(s, M, 3.56, 5.62, 2.36, PANEL, LINE, radius=0.04)
    text(s, M + 0.2, 3.68, 4.8, 0.2, "DELIVERY COST PER MEAL", 7.8, AMBER, SANS, True, track=110)
    bars = [("Today · on-demand", "₹55", 1.0, ROSE), ("Circles · 55% adoption", "₹23.3", 0.42, ORANGE)]
    y = 4.0
    for label, val, frac, col in bars:
        text(s, M + 0.2, y, 3.2, 0.22, label, 8.6, SOFT, SANS)
        text(s, M + 4.9, y, 0.6, 0.22, val, 9.6, col, SANS, True, PP_ALIGN.RIGHT)
        rect(s, M + 0.2, y + 0.3, 4.9, 0.16, RGBColor(0x24, 0x25, 0x2E), None, radius=0.5)
        rect(s, M + 0.2, y + 0.3, 4.9 * frac, 0.16, col, None, radius=0.5)
        y += 0.92
    text(s, M + 0.2, 5.6, 5.1, 0.22, "Same kitchens, same rider supply, 58% less cost per meal.", 7.8, SOFT, SANS)

    # P&L table
    rect(s, 6.42, 3.56, 6.3, 2.36, PANEL, LINE, radius=0.04)
    text(s, 6.62, 3.68, 5.6, 0.2, "CAMPUS P&L · ONE DAY · 55% ADOPTION", 7.8, AMBER, SANS, True, track=110)
    cols = ["TODAY", "CIRCLES", ""]
    xs = [8.9, 10.35, 11.9]
    for c, cx in zip(cols, xs):
        text(s, cx, 3.94, 1.2, 0.18, c, 6.4, FAINT, SANS, True, track=60, align=PP_ALIGN.RIGHT)
    rows = [
        ("Meals served / day", "620", "750", "+21%", MINT),
        ("Orders / day", "620", "417", "-33%", MINT),
        ("GOV / day", "₹1.10 L", "₹1.17 L", "+5.9%", MINT),
        ("Delivery cost / meal", "₹55", "₹23.3", "-58%", MINT),
        ("Delivery cost avoided / yr", "—", "₹60.8 L", "per campus", AMBER),
    ]
    y = 4.18
    for label, a, b, delta, col in rows:
        text(s, 6.62, y, 2.2, 0.2, label, 7.6, SOFT, SANS)
        text(s, 8.75, y, 1.2, 0.2, a, 7.6, RGBColor(0x8A, 0x88, 0x97), SANS, align=PP_ALIGN.RIGHT)
        text(s, 10.2, y, 1.2, 0.2, b, 7.8, WHITE, SANS, True, align=PP_ALIGN.RIGHT)
        text(s, 11.5, y, 1.0, 0.2, delta, 7.2, col, SANS, True, align=PP_ALIGN.RIGHT)
        hline(s, 6.62, y + 0.26, 5.86, RGBColor(0x22, 0x23, 0x2C), 0.6)
        y += 0.34

    rect(s, M, 6.08, 12.1, 0.63, PANEL, LINE, radius=0.05)
    text(s, M + 0.2, 6.2, 1.2, 0.2, "SENSITIVITY", 7.2, AMBER, SANS, True, track=100)
    text(s, M + 1.5, 6.18, 10.4, 0.4,
         "35% adoption: ₹12.5 Cr GOV · 55%: ₹12.8 Cr · 75%: ₹13.1 Cr — even at 35% the pilot pays back inside 6 months.",
         8.6, SOFT, SANS)

    notes(s, "Three numbers carry this slide. Twelve point eight crore of annual GOV across three campuses at 55 "
             "percent adoption, up 5.9 percent on today because circles increase frequency from eight to eleven meals a "
             "month. Twenty-three point three rupees of delivery cost per meal, down 58 percent from fifty-five, "
             "because one rider now carries a batch of eight orders instead of one. And 620 rider trips a day becoming "
             "417 — thirty-three percent fewer trips for twenty-one percent more meals. The pilot costs nineteen lakh "
             "rupees and pays back in a hundred and fourteen days at base case. The sensitivity strip matters for "
             "questions: even at 35 percent adoption, GOV is twelve point five crore and payback is inside six months, "
             "so the model does not depend on optimistic campus behaviour.")


# ─── slide 5 · execution plan ───────────────────────────────────────────────
def slide_execution(prs):
    s = prs.slides.add_slide(prs.slide_layouts[6])
    chrome(s, 5, "Execution plan")

    text(s, M, 0.95, 5.6, 1.75, "Three campuses.\nTwelve weeks.\nNineteen lakh rupees.", 30, WHITE, SERIF, line=1.02)
    text(s, M, 2.62, 5.25, 0.62,
         "One campus proves the frequency lift; three prove the operating model. Every assumption on the previous "
         "slide is replaced with measured data by week 12.",
         8.8, SOFT, SANS, line=1.35)

    # budget
    rect(s, M, 3.42, 5.3, 1.98, PANEL, LINE, radius=0.04)
    text(s, M + 0.18, 3.54, 4.4, 0.2, "₹19 L PILOT BUDGET", 7.8, AMBER, SANS, True, track=110)
    items = [("Counter fit-out + hosting", "₹6.0 L"), ("Rider batch incentives", "₹5.0 L"),
             ("Product + MCP integration", "₹3.0 L"), ("Research + measurement", "₹2.5 L"),
             ("Contingency", "₹2.5 L")]
    y = 3.82
    for label, val in items:
        text(s, M + 0.18, y, 3.8, 0.2, label, 7.8, SOFT, SANS)
        text(s, M + 4.35, y, 0.8, 0.2, val, 7.8, WHITE, SANS, True, PP_ALIGN.RIGHT)
        y += 0.24
    hline(s, M + 0.18, 5.08, 4.95, RGBColor(0x2E, 0x2A, 0x20), 0.8)
    text(s, M + 0.18, 5.14, 3.8, 0.2, "TOTAL", 8, WHITE, SANS, True, track=60)
    text(s, M + 4.35, 5.14, 0.8, 0.2, "₹19.0 L", 8.4, AMBER, SANS, True, PP_ALIGN.RIGHT)

    # gates
    rect(s, M, 5.58, 5.3, 1.27, RGBColor(0x10, 0x1F, 0x1B), RGBColor(0x27, 0x4A, 0x3E), radius=0.04)
    text(s, M + 0.18, 5.7, 4.9, 0.2, "WHAT WEEK 12 MUST PROVE", 7.4, MINT, SANS, True, track=100)
    text(s, M + 0.18, 5.94, 4.95, 0.8,
         "Fee acceptance 60%+ · repeat circles 40%+ · on-time 92%+\n"
         "cost per order ₹18 or less · counter handoff under 90 seconds",
         8, WHITE, SANS, line=1.45)

    # gantt
    rect(s, 6.12, 0.95, 6.6, 2.36, PANEL, LINE, radius=0.04)
    text(s, 6.3, 1.07, 5.8, 0.2, "12-WEEK PILOT · THREE CAMPUSES", 7.8, AMBER, SANS, True, track=110)
    for i, wk in enumerate(["W1", "W4", "W7", "W10"]):
        text(s, 7.55 + i * 1.28, 1.32, 0.5, 0.18, wk, 6.2, FAINT, SANS)
    tracks = [
        ("Partner MoUs", 0.06, 0.30, ORANGE),
        ("Baseline study", 0.16, 0.28, AMBER),
        ("Product build", 0.28, 0.34, VIOLET),
        ("Campus pilot", 0.52, 0.36, MINT),
        ("Scale decision", 0.84, 0.14, ROSE),
    ]
    y = 1.62
    for label, start, span, col in tracks:
        text(s, 6.3, y + 0.02, 1.15, 0.18, label, 7.2, SOFT, SANS)
        rect(s, 7.55, y, 4.9, 0.16, RGBColor(0x22, 0x23, 0x2C), None, radius=0.5)
        rect(s, 7.55 + 4.9 * start, y, 4.9 * span, 0.16, col, None, radius=0.5)
        y += 0.31

    # photo
    photo_cover(s, os.path.join(FOOD, "late-night.jpg"), 6.12, 3.42, 6.6, 1.42)
    rect(s, 6.12, 4.5, 6.6, 0.34, RGBColor(0x0B, 0x0C, 0x11), None, radius=0, alpha=72)
    text(s, 6.3, 4.58, 6.2, 0.2, "THE 11 PM TEST · IF THE BATCH WORKS AFTER MIDNIGHT, IT WORKS ALL DAY",
         6.6, RGBColor(0xFF, 0xD9, 0xB8), SANS, True, track=70)

    # risks
    rect(s, 6.12, 5.0, 6.6, 1.1, PANEL, LINE, radius=0.04)
    text(s, 6.3, 5.1, 6.2, 0.2, "RISK / MITIGATION", 7.4, ROSE, SANS, True, track=100)
    text(s, 6.3, 5.32, 6.2, 0.66,
         "Counter partner no-show: revenue share + SLA, two counters per campus.\n"
         "Adoption stalls: streak plus free delivery on the third circle order.",
         7.6, SOFT, SANS, line=1.35)

    # decision strip
    rect(s, 6.12, 6.22, 6.6, 0.63, RGBColor(0x1E, 0x13, 0x07), RGBColor(0x4A, 0x2C, 0x0C), radius=0.05)
    text(s, 6.3, 6.32, 6.2, 0.42,
         "GO / NO-GO   If fee acceptance > 60% and repeat circles > 40%, scale to 30 campuses in two semesters.",
         7.4, RGBColor(0xFF, 0xC2, 0x8C), SANS, True, line=1.3)

    notes(s, "Execution is deliberately small and measurable. Nineteen lakh rupees over twelve weeks across three "
             "campuses. Six lakh for counter fit-out and hosting, five for rider batch incentives, three for product "
             "and MCP integration, two and a half for research, and two and a half contingency. The gantt shows the "
             "critical path: partner MoUs first, the baseline instrument in parallel, product build on MCP through "
             "weeks four to seven, then the three-campus pilot from week seven to eleven, with a scale decision in the "
             "final fortnight. Week twelve has hard gates: sixty percent fee acceptance, forty percent repeat circles, "
             "ninety-two percent on-time, cost per order at eighteen rupees or less, and a counter handoff under "
             "ninety seconds. If those hold, we scale to thirty campuses. If not, we have learned it for nineteen lakh "
             "instead of a national rollout.")


def main():
    prs = Presentation()
    prs.slide_width = Inches(W)
    prs.slide_height = Inches(H)

    slide_insight(prs)
    slide_solution(prs)
    slide_journey(prs)
    slide_impact(prs)
    slide_execution(prs)

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    prs.save(OUT)
    print(f"saved {OUT} · {len(prs.slides)} slides")


if __name__ == "__main__":
    main()
