# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
# Tests written to kill the mutants that survived the generated suite.
from shipping import shipping_fee


def test_boundary_exactly_50_is_free():
    assert shipping_fee(50, "US", False) == 0


def test_express_on_a_free_shipping_order():
    assert shipping_fee(80, "US", True) == 15
