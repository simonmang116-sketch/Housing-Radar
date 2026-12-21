"""Tests for the plausibility notes, the package check and the municipality choice. Run: python scripts/test_builder.py"""
import unittest
from unittest.mock import patch

import builder_common
import build_municipality as b
import dataset_wizard

LAYERS = {k: ("official", "x") for k in ("districts", *b.OPTIONAL)}


def district(residents=1000, vacancy=4.0, coverage=60):
    return {"einwohner": residents, "leerstandsquote": vacancy, "abdeckung": coverage}


def notes(districts, prov=None, residents=2000, vacancy=4.0):
    r = b.plausibility(districts, {**LAYERS, **(prov or {})}, {"residents": residents, "vacancy": vacancy})
    assert len(r["de"]) == len(r["en"])
    return r["en"]


class Plausibility(unittest.TestCase):
    def test_good_result_has_no_notes(self):
        self.assertEqual(notes([district(), district()]), [])

    def test_vacancy_far_from_the_official_rate(self):
        self.assertIn("official rate is 3.7 %", notes([district(vacancy=14.5)] * 2, vacancy=3.69)[0])
        self.assertIn("official rate is 9.0 %", notes([district(vacancy=2)] * 2, vacancy=9)[0])

    def test_residents_far_from_the_official_count(self):
        self.assertIn("official census count is 3,000", notes([district()] * 2, residents=3000)[0])
        self.assertEqual(notes([district()] * 2, residents=2050), [])

    def test_missing_official_values_are_said(self):
        self.assertEqual(len(notes([district()] * 2, residents=None, vacancy=None)), 2)

    def test_thin_vacancy_coverage(self):
        self.assertIn("1 of 2 districts", notes([district(), district(coverage=5)])[0])

    def test_no_vacancy_values_at_all(self):
        self.assertEqual(len(notes([district(vacancy=None, coverage=0)] * 2)), 1)

    def test_single_district_and_missing_layers(self):
        n = notes([district(2000)], {"nature": ("missing", ""), "flood": ("skipped", "")})
        self.assertEqual(len(n), 3)
        self.assertEqual(len(notes([district(2000, coverage=5)])), 2)
        self.assertTrue(n[0].startswith("Districts"))


class MunicipalityChoice(unittest.TestCase):
    def test_a_7_digit_osm_id_is_not_taken_for_a_municipality_key(self):
        self.assertEqual(dataset_wizard.municipality_args({"osmId": 2796987}), ["--osm-id", "2796987"])
        self.assertEqual(dataset_wizard.municipality_args({"osmId": 12345678, "ags": "08416022"}), ["--osm-id", "12345678"])

    def test_a_typed_key_stays_a_key(self):
        self.assertEqual(dataset_wizard.municipality_args({"ags": "08416022"}), ["--ags", "08416022"])

    def test_anything_else_is_refused(self):
        for body in ({}, {"osmId": "--out"}, {"ags": "123"}):
            self.assertIsNone(dataset_wizard.municipality_args(body))


class Packages(unittest.TestCase):
    def test_names_what_is_missing(self):
        with patch.object(builder_common, "find_spec", lambda n: None if n in ("numpy", "shapely") else True):
            self.assertEqual(builder_common.missing_packages(), ["numpy", "shapely"])
        self.assertEqual(builder_common.missing_packages(), [])


if __name__ == "__main__":
    unittest.main()
