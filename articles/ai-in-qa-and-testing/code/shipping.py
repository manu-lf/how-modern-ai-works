# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
def shipping_fee(subtotal, country, express):
    if subtotal >= 50 and country == "US":
        return 15 if express else 0
    base = 7 if country == "US" else 20
    return base * 2 if express else base
