# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
"""
extract_invoice.py  (Seeing and Hearing)

Turns the sample invoice image into a structured record with a JSON Schema,
then checks it the way a production system should: required fields, dates,
line arithmetic, totals, and a lookup against known purchase orders.

  python extract_invoice.py            # example extraction (with one misread digit)
  OPENAI_API_KEY=sk-... python extract_invoice.py --live

Standard library only.
"""

import datetime
import json
import os
import sys
import urllib.request
from pathlib import Path

from describe_image import API_URL, image_part

HERE = Path(__file__).parent
KNOWN_POS = {"PO-7702", "PO-7729", "PO-7731", "PO-7740"}   # stands in for your purchasing system

LINE = {
    "type": "object",
    "properties": {
        "description": {"type": "string"},
        "quantity": {"type": "number"},
        "unit_price": {"type": "number"},
        "amount": {"type": "number"},
    },
    "required": ["description", "quantity", "unit_price", "amount"],
    "additionalProperties": False,
}
SCHEMA = {
    "type": "object",
    "properties": {
        "vendor": {"type": "string"},
        "invoice_number": {"type": "string"},
        "invoice_date": {"type": "string", "description": "YYYY-MM-DD"},
        "due_date": {"type": "string", "description": "YYYY-MM-DD"},
        "po_number": {"type": "string"},
        "bill_to": {"type": "string"},
        "line_items": {"type": "array", "items": LINE},
        "subtotal": {"type": "number"},
        "tax": {"type": "number"},
        "total": {"type": "number"},
    },
    "required": ["vendor", "invoice_number", "invoice_date", "due_date", "po_number", "bill_to",
                 "line_items", "subtotal", "tax", "total"],
    "additionalProperties": False,
}

# An example extraction in the shape the API returns. The dock's unit price was misread: 148.00 as 143.00.
EXAMPLE = {
    "vendor": "Harbor Lane Supply Co.", "invoice_number": "INV-20417",
    "invoice_date": "2026-10-14", "due_date": "2026-11-13", "po_number": "PO-7731",
    "bill_to": "Northfield Analytics",
    "line_items": [
        {"description": "Ergonomic office chair", "quantity": 4, "unit_price": 289.00, "amount": 1156.00},
        {"description": "27 inch monitor", "quantity": 6, "unit_price": 219.50, "amount": 1317.00},
        {"description": "USB-C docking station", "quantity": 6, "unit_price": 143.00, "amount": 888.00},
    ],
    "subtotal": 3361.00, "tax": 268.88, "total": 3629.88,
}


def close(a, b):
    return abs(a - b) < 0.005


def check(x):
    """Return a list of (passed, description). Plain code deciding whether to trust the model."""
    results = []
    d1 = datetime.date.fromisoformat(x["invoice_date"])
    d2 = datetime.date.fromisoformat(x["due_date"])
    results.append((d2 > d1, f"due date {d2} is after invoice date {d1}"))
    total = 0.0
    for i, it in enumerate(x["line_items"], start=1):
        calc = round(it["quantity"] * it["unit_price"], 2)
        total += it["amount"]
        results.append((close(calc, it["amount"]),
                        f"line {i}: {it['quantity']} x {it['unit_price']:.2f} = {calc:.2f} (amount says {it['amount']:.2f})"))
    results.append((close(total, x["subtotal"]), f"line amounts {total:.2f} = subtotal {x['subtotal']:.2f}"))
    results.append((close(round(x["subtotal"] * 0.08, 2), x["tax"]), f"tax {x['tax']:.2f} is 8% of subtotal"))
    results.append((close(x["subtotal"] + x["tax"], x["total"]), f"subtotal + tax = total {x['total']:.2f}"))
    results.append((x["po_number"] in KNOWN_POS, f"PO {x['po_number']} exists in purchasing"))
    return results


def main():
    body = {
        "model": "gpt-4o-mini",
        "messages": [
            {"role": "system", "content": "Extract the invoice into the schema. Copy numbers exactly as printed."},
            {"role": "user", "content": [{"type": "text", "text": "Extract this invoice."},
                                         image_part(HERE / "data" / "invoice.png")]},
        ],
        "response_format": {"type": "json_schema",
                            "json_schema": {"name": "invoice", "strict": True, "schema": SCHEMA}},
    }

    if "--live" in sys.argv:
        key = os.environ.get("OPENAI_API_KEY") or sys.exit("Set OPENAI_API_KEY to use --live.")
        req = urllib.request.Request(API_URL, method="POST", data=json.dumps(body).encode("utf-8"),
                                     headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=120) as resp:
            record = json.loads(json.loads(resp.read())["choices"][0]["message"]["content"])
    else:
        record = EXAMPLE

    print(json.dumps(record, indent=2))
    print("\nChecks:")
    results = check(record)
    for ok, text in results:
        print(f"  {'PASS' if ok else 'FAIL'}  {text}")
    if all(ok for ok, _ in results):
        print("\nAll checks passed. The record can go straight through.")
    else:
        print("\nAt least one check failed. Send this invoice to a person, with the failing fields highlighted.")


if __name__ == "__main__":
    main()
