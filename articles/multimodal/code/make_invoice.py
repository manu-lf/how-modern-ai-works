# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
"""
make_invoice.py  (maintainer script, Seeing and Hearing)

Draws the sample invoice used by the lab and by extract_invoice.py, from a
fictional vendor to a fictional customer, made to look like a light scan.
It also records where each field sits on the page, so the lab can highlight it.

Needs Pillow:  pip install pillow
Outputs: data/invoice.png and ../lab_data.js
"""

import base64
import json
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = Path(__file__).parent
W, H = 1000, 1300
F = "/usr/share/fonts/truetype/dejavu/"
font = lambda size, bold=False: ImageFont.truetype(F + ("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"), size)

INVOICE = {
    "vendor": "Harbor Lane Supply Co.",
    "invoice_number": "INV-20417",
    "invoice_date": "2026-10-14",
    "due_date": "2026-11-13",
    "po_number": "PO-7731",
    "bill_to": "Northfield Analytics",
    "line_items": [
        {"description": "Ergonomic office chair", "quantity": 4, "unit_price": 289.00, "amount": 1156.00},
        {"description": "27 inch monitor", "quantity": 6, "unit_price": 219.50, "amount": 1317.00},
        {"description": "USB-C docking station", "quantity": 6, "unit_price": 148.00, "amount": 888.00},
    ],
    "subtotal": 3361.00,
    "tax": 268.88,
    "total": 3629.88,
}


def money(x):
    return f"${x:,.2f}"


def main():
    img = Image.new("RGB", (W, H), (252, 251, 247))
    d = ImageDraw.Draw(img)
    boxes = {}

    def put(key, xy, s, f, fill=(25, 25, 25), anchor="la"):
        d.text(xy, s, font=f, fill=fill, anchor=anchor)
        x0, y0, x1, y1 = d.textbbox(xy, s, font=f, anchor=anchor)
        if key:
            boxes[key] = [round((x0 - 6) / W * 100, 2), round((y0 - 6) / H * 100, 2),
                          round((x1 - x0 + 12) / W * 100, 2), round((y1 - y0 + 12) / H * 100, 2)]

    put("vendor", (70, 70), INVOICE["vendor"], font(34, True), (20, 60, 90))
    put(None, (70, 120), "18 Wharf Street, Portsmouth", font(20), (80, 80, 80))
    put(None, (930, 70), "INVOICE", font(44, True), (20, 60, 90), "ra")
    d.line((70, 175, 930, 175), fill=(20, 60, 90), width=3)

    put(None, (70, 210), "Bill to", font(18, True), (90, 90, 90))
    put("bill_to", (70, 238), INVOICE["bill_to"], font(24))
    put(None, (70, 272), "Accounts Payable", font(20), (80, 80, 80))
    rows = [("Invoice no.", "invoice_number"), ("Invoice date", "invoice_date"), ("Due date", "due_date"), ("PO number", "po_number")]
    for i, (label, key) in enumerate(rows):
        y = 210 + i * 38
        put(None, (600, y), label, font(18, True), (90, 90, 90))
        put(key, (930, y), INVOICE[key], font(20), anchor="ra")

    top = 400
    d.rectangle((70, top, 930, top + 44), fill=(232, 238, 242))
    for x, s, a in [(85, "Description", "la"), (600, "Qty", "ra"), (760, "Unit price", "ra"), (915, "Amount", "ra")]:
        put(None, (x, top + 12), s, font(18, True), (40, 40, 40), a)
    for i, it in enumerate(INVOICE["line_items"]):
        y = top + 70 + i * 56
        put(f"line_items.{i}.description", (85, y), it["description"], font(21))
        put(f"line_items.{i}.quantity", (600, y), str(it["quantity"]), font(21), anchor="ra")
        put(f"line_items.{i}.unit_price", (760, y), money(it["unit_price"]), font(21), anchor="ra")
        put(f"line_items.{i}.amount", (915, y), money(it["amount"]), font(21), anchor="ra")
        d.line((70, y + 40, 930, y + 40), fill=(220, 220, 220), width=1)

    y = top + 70 + 3 * 56 + 30
    for label, key, b in [("Subtotal", "subtotal", False), ("Sales tax (8%)", "tax", False), ("Total due", "total", True)]:
        put(None, (700, y), label, font(21, b), (40, 40, 40), "ra")
        put(key, (915, y), money(INVOICE[key]), font(23 if b else 21, b), anchor="ra")
        y += 46 if not b else 0

    put(None, (70, 1080), "Payment terms: net 30. Please quote the invoice number with your payment.", font(18), (90, 90, 90))
    put(None, (70, 1110), "Bank transfer to account 00-4471-2290, sort code 40-12-77.", font(18), (90, 90, 90))

    # A light scan: speckle, a faint shadow at one edge, and a little blur.
    random.seed(7)
    px = img.load()
    for _ in range(9000):
        x, y = random.randrange(W), random.randrange(H)
        g = random.randint(150, 230)
        px[x, y] = (g, g, g)
    for x in range(30):
        for y in range(H):
            r, g_, b = px[x, y]
            k = 0.86 + 0.14 * x / 30
            px[x, y] = (int(r * k), int(g_ * k), int(b * k))
    img = img.filter(ImageFilter.GaussianBlur(0.6)).rotate(-0.4, fillcolor=(252, 251, 247))
    out = HERE / "data" / "invoice.png"
    img.save(out, optimize=True)

    raw = out.read_bytes()
    b64 = base64.b64encode(raw).decode("ascii")
    lab = {"image": "code/data/invoice.png", "width": W, "height": H, "bytes": len(raw),
           "base64Head": b64[:64], "base64Length": len(b64), "truth": INVOICE, "boxes": boxes}
    (HERE.parent / "lab_data.js").write_text(
        "/* Generated by code/make_invoice.py. The invoice is fictional. */\nwindow.MM_DATA = " + json.dumps(lab) + ";\n")
    print(out, len(raw), "bytes")


if __name__ == "__main__":
    main()
