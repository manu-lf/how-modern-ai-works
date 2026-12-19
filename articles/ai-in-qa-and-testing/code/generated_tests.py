# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
# Tests a model wrote when asked to "write unit tests for this function".
# All of them pass. Two of them check nothing. Run mutate.py to find out which.
from shipping import shipping_fee


def test_returns_a_number():
    assert isinstance(shipping_fee(30, "US", False), (int, float))


def test_free_shipping_for_large_us_orders():
    assert shipping_fee(80, "US", False) == 0


def test_international_standard_rate():
    assert shipping_fee(30, "DE", False) == 20


def test_express_doubles_the_rate():
    assert shipping_fee(30, "US", True) == 14


def test_result_is_consistent():
    r = shipping_fee(10, "US", False)
    assert r == r


def test_us_standard_under_50():
    assert shipping_fee(30, "US", False) == 7
